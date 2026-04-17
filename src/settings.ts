import { App, PluginSettingTab, Setting } from "obsidian";
import PropertyHistoryTrackerPlugin from "./main";

export interface PropertyHistoryTrackerSettings {
	trackedProperty: string;
	logMarker: string;
	timestampFormat: string;
}

export const DEFAULT_SETTINGS: PropertyHistoryTrackerSettings = {
	trackedProperty: "comments",
	logMarker: "%% COMMENT_LOG %%",
	timestampFormat: "YYYY-MM-DD HH:mm:ss",
};

export class PropertyHistoryTrackerSettingTab extends PluginSettingTab {
	plugin: PropertyHistoryTrackerPlugin;

	constructor(app: App, plugin: PropertyHistoryTrackerPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName("Tracked property")
			.setDesc("Frontmatter property name to watch for changes.")
			.addText((text) =>
				text
					.setPlaceholder("Property name")
					.setValue(this.plugin.settings.trackedProperty)
					.onChange(async (value) => {
						this.plugin.settings.trackedProperty = value.trim() || DEFAULT_SETTINGS.trackedProperty;
						await this.plugin.saveSettings();
						await this.plugin.rebuildPropertyCache();
					}),
			);

		new Setting(containerEl)
			.setName("Log marker")
			.setDesc("Marker used inside the note body to anchor the history block.")
			.addText((text) =>
				text
					.setPlaceholder(DEFAULT_SETTINGS.logMarker)
					.setValue(this.plugin.settings.logMarker)
					.onChange(async (value) => {
						this.plugin.settings.logMarker = value.trim() || DEFAULT_SETTINGS.logMarker;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName("Timestamp format")
			.setDesc("Date and time format for log entries.")
			.addText((text) =>
				text
					.setPlaceholder(DEFAULT_SETTINGS.timestampFormat)
					.setValue(this.plugin.settings.timestampFormat)
					.onChange(async (value) => {
						this.plugin.settings.timestampFormat = value.trim() || DEFAULT_SETTINGS.timestampFormat;
						await this.plugin.saveSettings();
					}),
			);
	}
}
