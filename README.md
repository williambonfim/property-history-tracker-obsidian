# Property History Tracker

Property History Tracker is an Obsidian plugin that watches one frontmatter property and writes a timestamped history of the latest value into the note body.

The first version tracks a single configurable property. By default, that property is `comments`.

## What it does

- Watches markdown file changes.
- Reads the configured frontmatter property from the note metadata cache.
- Compares the current value against the last value seen for that file.
- When the value changes and is not empty, inserts a new log entry under a marker in the note body.
- Keeps the current property value in frontmatter and stores the history only in the note body.

## Default behavior

Default property: `comments`

Default marker:

```md
%% COMMENT_LOG %%
```

Default entry format:

```md
%% COMMENT_LOG %%
- 2026-04-17 14:30:45: latest comment text
- 2026-04-16 09:10:12: older comment text
```

Rules:

- If the marker exists, the newest entry is inserted directly below it.
- If the marker does not exist, the plugin appends the marker at the end of the file and then adds the entry below it.
- Newest entries stay at the top of the log block.
- The timestamp is taken from the current change being processed, not the previous saved value.
- Empty or whitespace-only values are ignored.
- Non-markdown files are ignored.

## Settings

The plugin settings tab currently supports:

- Tracked property name
- Log marker text
- Timestamp format

The current implementation is intentionally simple and centered on one tracked property at a time. Support for selecting different properties more dynamically can be added later without changing the core logging model.

## Build

From this plugin folder:

```bash
npm install
npm run build
```

For development with rebuild-on-change:

```bash
npm run dev
```

## Install into a test vault

1. Create or use a test vault, not your main vault.
2. Copy this folder into your vault at `.obsidian/plugins/property-history-tracker/`.
3. Run `npm install`.
4. Run `npm run build` or keep `npm run dev` running while developing.
5. In Obsidian, enable Community Plugins.
6. Enable `Property History Tracker`.
7. Reload Obsidian after changing `manifest.json`.

## Manual install files

Obsidian needs these files in `.obsidian/plugins/property-history-tracker/`:

- `manifest.json`
- `main.js`

`styles.css` is not required for this plugin.
