import { CreateVocabularyEntryInput, VocabularyEntry } from "../core/models";

export type RuntimeRequest =
  | {
      type: "VOCAB_SAVE_ENTRY";
      payload: CreateVocabularyEntryInput;
    }
  | {
      type: "VOCAB_LIST_RECENT";
      payload?: { limit?: number };
    };

export type RuntimeResponse<T> =
  | {
      ok: true;
      payload: T;
    }
  | {
      ok: false;
      error: string;
    };

export interface SaveEntryResponse {
  entry: VocabularyEntry;
  mode: "created" | "updated";
}

export interface ListRecentResponse {
  entries: VocabularyEntry[];
}
