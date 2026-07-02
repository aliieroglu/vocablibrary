import { useCallback, useEffect, useMemo, useState } from "react";
import { VocabularyEntry, VocabularyEntryType } from "../../core/models";
import { VocabularyRepository } from "../../storage/vocabulary-repository";

export type EntryTypeFilter = VocabularyEntryType | "all";

export interface UseVocabularyEntriesResult {
  entries: VocabularyEntry[];
  loading: boolean;
  error: string;
  repository: VocabularyRepository;
  refresh: () => Promise<void>;
}

export function useVocabularyEntries(query: string, type: EntryTypeFilter, limit?: number): UseVocabularyEntriesResult {
  const repository = useMemo(() => new VocabularyRepository(), []);
  const [entries, setEntries] = useState<VocabularyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const nextEntries = await repository.list({ query, type, limit });
      setEntries(nextEntries);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Kayitlar yuklenemedi.");
    } finally {
      setLoading(false);
    }
  }, [limit, query, repository, type]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    entries,
    loading,
    error,
    repository,
    refresh
  };
}
