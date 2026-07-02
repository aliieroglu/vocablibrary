import {
  CreateVocabularyEntryInput,
  DEFAULT_SOURCE_LANGUAGE,
  DEFAULT_TARGET_LANGUAGE,
  VocabularyEntry,
  VocabularyEntryType,
  inferEntryType,
  normalizeTags
} from "../core/models";
import { SaveEntryResult, VocabularyRepository } from "./vocabulary-repository";

export type ImportFormat = "json" | "csv";

export interface ImportSummary {
  created: number;
  updated: number;
  skipped: number;
}

type RawEntry = Partial<Record<keyof VocabularyEntry, unknown>>;

export class ImportService {
  constructor(private readonly repository: VocabularyRepository) {}

  async importText(content: string, format: ImportFormat): Promise<ImportSummary> {
    const rawEntries = format === "json" ? parseJsonEntries(content) : parseCsvEntries(content);
    const summary: ImportSummary = { created: 0, updated: 0, skipped: 0 };

    for (const rawEntry of rawEntries) {
      const candidate = normalizeImportEntry(rawEntry);
      if (!candidate) {
        summary.skipped += 1;
        continue;
      }

      const result = await this.repository.save(candidate);
      incrementSummary(summary, result);
    }

    return summary;
  }
}

export function detectImportFormat(fileName: string, content: string): ImportFormat {
  if (fileName.toLocaleLowerCase().endsWith(".csv")) {
    return "csv";
  }

  return content.trimStart().startsWith("{") || content.trimStart().startsWith("[") ? "json" : "csv";
}

function incrementSummary(summary: ImportSummary, result: SaveEntryResult): void {
  if (result.mode === "created") {
    summary.created += 1;
  } else {
    summary.updated += 1;
  }
}

function parseJsonEntries(content: string): RawEntry[] {
  const parsed = JSON.parse(content) as unknown;
  if (Array.isArray(parsed)) {
    return parsed as RawEntry[];
  }

  if (isRecord(parsed) && Array.isArray(parsed.entries)) {
    return parsed.entries as RawEntry[];
  }

  throw new Error("JSON dosyasında entries dizisi bulunamadı.");
}

function parseCsvEntries(content: string): RawEntry[] {
  const rows = parseCsvRows(content).filter((row) => row.some((cell) => cell.trim()));
  const [header, ...body] = rows;
  if (!header) {
    return [];
  }

  return body.map((row) => {
    const entry: RawEntry = {};
    header.forEach((field, index) => {
      entry[field.trim() as keyof VocabularyEntry] = row[index] ?? "";
    });
    return entry;
  });
}

export function parseCsvRows(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const next = input[index + 1];

    if (char === '"' && inQuotes && next === '"') {
      cell += '"';
      index += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === "," && !inQuotes) {
      row.push(cell);
      cell = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        index += 1;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }

    cell += char;
  }

  row.push(cell);
  rows.push(row);
  return rows;
}

function normalizeImportEntry(rawEntry: RawEntry): CreateVocabularyEntryInput | undefined {
  const text = toStringValue(rawEntry.text).trim();
  const translation = toStringValue(rawEntry.translation).trim();
  if (!text || !translation) {
    return undefined;
  }

  const type = toStringValue(rawEntry.type) as VocabularyEntryType;
  const tags = Array.isArray(rawEntry.tags)
    ? rawEntry.tags.map(String)
    : toStringValue(rawEntry.tags)
        .split("|")
        .map((tag) => tag.trim());

  return {
    id: toStringValue(rawEntry.id).trim() || undefined,
    text,
    translation,
    sourceLang: toStringValue(rawEntry.sourceLang).trim() || DEFAULT_SOURCE_LANGUAGE,
    targetLang: toStringValue(rawEntry.targetLang).trim() || DEFAULT_TARGET_LANGUAGE,
    sourceUrl: toStringValue(rawEntry.sourceUrl).trim(),
    pageTitle: toStringValue(rawEntry.pageTitle).trim(),
    type: type === "word" || type === "sentence" ? type : inferEntryType(text),
    notes: toStringValue(rawEntry.notes).trim(),
    tags: normalizeTags(tags)
  };
}

function toStringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
