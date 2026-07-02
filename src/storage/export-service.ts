import { VocabularyEntry } from "../core/models";

const CSV_FIELDS: Array<keyof VocabularyEntry> = [
  "id",
  "text",
  "translation",
  "sourceLang",
  "targetLang",
  "sourceUrl",
  "pageTitle",
  "type",
  "notes",
  "tags",
  "createdAt",
  "updatedAt"
];

export interface VocabularyExportPayload {
  schemaVersion: 1;
  exportedAt: string;
  entries: VocabularyEntry[];
}

export function entriesToJson(entries: VocabularyEntry[]): string {
  const payload: VocabularyExportPayload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    entries
  };

  return JSON.stringify(payload, null, 2);
}

export function entriesToCsv(entries: VocabularyEntry[]): string {
  const header = CSV_FIELDS.join(",");
  const rows = entries.map((entry) =>
    CSV_FIELDS.map((field) => {
      const value = entry[field];
      return escapeCsv(Array.isArray(value) ? value.join("|") : String(value ?? ""));
    }).join(",")
  );

  return [header, ...rows].join("\n");
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function escapeCsv(value: string): string {
  const needsQuotes = /[",\n\r]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}
