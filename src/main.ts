import { CachedMetadata, Plugin, TFile } from "obsidian";
import {
	DEFAULT_SETTINGS,
	PropertyHistoryTrackerSettingTab,
	PropertyHistoryTrackerSettings,
} from "./settings";

export default class PropertyHistoryTrackerPlugin extends Plugin {
	settings: PropertyHistoryTrackerSettings;
	private readonly lastSeenValues = new Map<string, string>();
	private readonly writeLocks = new Set<string>();

	async onload() {
		await this.loadSettings();
		await this.rebuildPropertyCache();

		this.addSettingTab(new PropertyHistoryTrackerSettingTab(this.app, this));

		this.registerEvent(this.app.metadataCache.on("changed", (file, _data, cache) => {
			if (!(file instanceof TFile) || file.extension !== "md") {
				return;
			}

			void this.handleFileChange(file, cache);
		}));

		this.registerEvent(this.app.vault.on("rename", (file, oldPath) => {
			if (!(file instanceof TFile) || file.extension !== "md") {
				return;
			}

			const lastValue = this.lastSeenValues.get(oldPath);
			this.lastSeenValues.delete(oldPath);
			if (lastValue !== undefined) {
				this.lastSeenValues.set(file.path, lastValue);
			}
		}));

		this.registerEvent(this.app.vault.on("delete", (file) => {
			if (file instanceof TFile) {
				this.lastSeenValues.delete(file.path);
				this.writeLocks.delete(file.path);
			}
		}));
	}

	async rebuildPropertyCache() {
		this.lastSeenValues.clear();

		for (const file of this.app.vault.getMarkdownFiles()) {
			this.lastSeenValues.set(file.path, this.readTrackedProperty(file));
		}
	}

	async loadSettings() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			await this.loadData() as Partial<PropertyHistoryTrackerSettings>,
		);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	private async handleFileChange(file: TFile, cache?: CachedMetadata) {
		if (this.writeLocks.has(file.path)) {
			this.writeLocks.delete(file.path);
			this.lastSeenValues.set(file.path, this.readTrackedProperty(file, cache));
			return;
		}

		const currentValue = this.readTrackedProperty(file, cache);
		const previousValue = this.lastSeenValues.get(file.path);

		this.lastSeenValues.set(file.path, currentValue);

		if (previousValue === undefined || previousValue === currentValue) {
			return;
		}

		if (!currentValue.trim()) {
			return;
		}

		this.writeLocks.add(file.path);

		try {
			await this.app.vault.process(file, (content) => this.insertHistoryEntry(content, currentValue));
		} catch (error) {
			this.writeLocks.delete(file.path);
			throw error;
		}
	}

	private readTrackedProperty(file: TFile, cache?: CachedMetadata): string {
		const frontmatter = (cache ?? this.app.metadataCache.getFileCache(file))?.frontmatter as Record<string, unknown> | undefined;
		const propertyName = this.settings.trackedProperty;

		if (!frontmatter || !(propertyName in frontmatter)) {
			return "";
		}

		const rawValue: unknown = frontmatter[propertyName];
		return this.normalizePropertyValue(rawValue);
	}

	private normalizePropertyValue(value: unknown): string {
		if (value == null) {
			return "";
		}

		if (typeof value === "string") {
			return value.trim();
		}

		if (typeof value === "number" || typeof value === "boolean") {
			return String(value);
		}

		if (Array.isArray(value)) {
			return value
				.map((item) => this.normalizePropertyValue(item))
				.filter((item) => item.length > 0)
				.join(", ")
				.trim();
		}

		try {
			return JSON.stringify(value).trim();
		} catch {
			return "";
		}
	}

	private insertHistoryEntry(content: string, propertyValue: string): string {
		const marker = this.settings.logMarker;
		const entry = `- ${this.formatTimestamp(new Date())}: ${propertyValue}`;
		const markerIndex = content.indexOf(marker);

		if (markerIndex === -1) {
			const trimmedContent = content.replace(/\s*$/, "");
			const prefix = trimmedContent.length > 0 ? `${trimmedContent}\n\n` : "";
			return `${prefix}${marker}\n${entry}\n`;
		}

		const insertAt = markerIndex + marker.length;
		const beforeMarker = content.slice(0, insertAt);
		const afterMarker = content.slice(insertAt);

		return `${beforeMarker}\n${entry}${afterMarker}`;
	}

	private formatTimestamp(date: Date): string {
		const replacements: Record<string, string> = {
			YYYY: String(date.getFullYear()),
			MM: this.pad(date.getMonth() + 1),
			DD: this.pad(date.getDate()),
			HH: this.pad(date.getHours()),
			mm: this.pad(date.getMinutes()),
			ss: this.pad(date.getSeconds()),
		};

		return this.settings.timestampFormat.replace(/YYYY|MM|DD|HH|mm|ss/g, (token) => replacements[token] ?? token);
	}

	private pad(value: number): string {
		return value.toString().padStart(2, "0");
	}
}
