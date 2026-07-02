# VocabLibrary

VocabLibrary is a local-first Chrome extension for collecting the words and sentences you meet while reading on the web.

Select text on any webpage, open the small VocabLibrary popover, translate it to Turkish, and save it into your personal vocabulary notebook. The project is currently an MVP, built to explore a clean learning workflow before adding cloud sync and richer study features.

## Features

- **Selection popover**: select a word or sentence on a webpage and click the floating `V` button.
- **Turkish translation flow**: uses Chrome's built-in Translator API when it is available.
- **Local vocabulary notebook**: saved entries are stored in IndexedDB on your device.
- **Popup view**: quickly review recent saved entries from the extension toolbar.
- **Library page**: search, filter, edit notes/tags, and delete saved entries.
- **Import and export**: back up or move your notebook with JSON or CSV files.
- **Sync-ready architecture**: includes a sync adapter boundary for a future Google Drive AppDataFolder integration.

## Current Status

This is an early MVP. The extension does not use a backend, does not embed API keys, and does not send your saved vocabulary to a server.

Translation depends on Chrome's built-in AI/Translator APIs. If your Chrome version or language pair does not support the API, VocabLibrary shows a fallback message instead of saving a fake translation.

## Tech Stack

- Manifest V3 Chrome extension
- React + TypeScript
- Vite
- IndexedDB
- Vitest

## Getting Started

Install dependencies:

```bash
npm install
```

Build the extension:

```bash
npm run build
```

Load it in Chrome:

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select the generated `dist/` folder.
5. Open a normal webpage, select text, and click the floating `V` button.

## Development

Run a production build:

```bash
npm run build
```

Run tests:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

During development, rebuild the extension and then press reload on the extension card in `chrome://extensions`.

## Data Model

Each saved entry includes:

- original text
- translation
- source and target language
- source URL and page title
- entry type: word or sentence
- notes and tags
- created and updated timestamps

## Privacy

VocabLibrary is local-first:

- Saved vocabulary is stored in browser IndexedDB.
- JSON/CSV exports are created locally by your browser.
- No API keys are committed to this repository.
- No cloud sync is active in the MVP.

Future cloud sync should be implemented as an explicit opt-in feature.

## Roadmap

- Google Drive AppDataFolder sync
- Better translation provider fallback options
- Spaced repetition review mode
- Bulk edit and tag management
- Optional source language/target language settings
- Chrome Web Store packaging

## Contributing

Issues and pull requests are welcome. For larger changes, please open an issue first so the direction can be discussed.

Before opening a pull request, run:

```bash
npm test
npm run build
```

## License

MIT
