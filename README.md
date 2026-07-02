# VocabLibrary

A Chrome extension that lets you translate selected words or sentences while browsing and save them into a local vocabulary notebook.

## MVP

- Manifest V3 Chrome extension.
- Select web text, click the floating VocabLibrary button, translate to Turkish, and save the result.
- Local-first storage with IndexedDB.
- JSON and CSV export/import.
- Sync adapter boundary for a future Google Drive AppDataFolder implementation.

## Development

```bash
npm install
npm run build
npm test
```

Load `dist/` as an unpacked extension from `chrome://extensions`.

The first translation adapter uses Chrome's built-in Translator API when available. If Chrome does not expose that API or cannot translate the selected language pair, the extension shows a fallback message and does not save a fake translation.
