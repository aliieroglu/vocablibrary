import { createId } from "./id";

export const DEFAULT_TARGET_LANGUAGE = "tr";
export const DEFAULT_SOURCE_LANGUAGE = "en";

export type VocabularyEntryType = "word" | "sentence";

export interface VocabularyEntry {
  id: string;
  text: string;
  translation: string;
  sourceLang: string;
  targetLang: string;
  sourceUrl: string;
  pageTitle: string;
  type: VocabularyEntryType;
  notes: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export type CreateVocabularyEntryInput = Partial<
  Pick<VocabularyEntry, "id" | "sourceLang" | "targetLang" | "sourceUrl" | "pageTitle" | "type" | "notes" | "tags">
> &
  Pick<VocabularyEntry, "text" | "translation">;

export type UpdateVocabularyEntryInput = Partial<
  Pick<VocabularyEntry, "text" | "translation" | "sourceLang" | "targetLang" | "sourceUrl" | "pageTitle" | "type" | "notes" | "tags">
>;

export function inferEntryType(text: string): VocabularyEntryType {
  const normalized = text.trim();
  const wordCount = normalized.split(/\s+/).filter(Boolean).length;
  return wordCount > 1 || normalized.length > 32 ? "sentence" : "word";
}

export function normalizeLookupText(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

export function normalizeTags(tags?: string[]): string[] {
  if (!tags) {
    return [];
  }

  return Array.from(new Set(tags.map((tag) => tag.trim()).filter(Boolean)));
}

export function createVocabularyEntry(input: CreateVocabularyEntryInput, now = new Date().toISOString()): VocabularyEntry {
  const text = input.text.trim();
  const translation = input.translation.trim();

  return {
    id: input.id ?? createId(),
    text,
    translation,
    sourceLang: input.sourceLang?.trim() || DEFAULT_SOURCE_LANGUAGE,
    targetLang: input.targetLang?.trim() || DEFAULT_TARGET_LANGUAGE,
    sourceUrl: input.sourceUrl?.trim() || "",
    pageTitle: input.pageTitle?.trim() || "",
    type: input.type ?? inferEntryType(text),
    notes: input.notes?.trim() || "",
    tags: normalizeTags(input.tags),
    createdAt: now,
    updatedAt: now
  };
}
