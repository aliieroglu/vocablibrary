import { Download, FileJson, Filter, Search } from "lucide-react";
import { useState } from "react";
import { entriesToCsv, entriesToJson, downloadTextFile } from "../../storage/export-service";
import { ImportSummary } from "../../storage/import-service";
import { EntryCard } from "../components/EntryCard";
import { FileImportButton } from "../components/FileImportButton";
import { EntryTypeFilter, useVocabularyEntries } from "../hooks/useVocabularyEntries";

export function OptionsApp(): JSX.Element {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<EntryTypeFilter>("all");
  const [notice, setNotice] = useState("");
  const { entries, loading, error, repository, refresh } = useVocabularyEntries(query, type);

  async function exportJson(): Promise<void> {
    const allEntries = await repository.list();
    downloadTextFile("vocablibrary.json", entriesToJson(allEntries), "application/json");
  }

  async function exportCsv(): Promise<void> {
    const allEntries = await repository.list();
    downloadTextFile("vocablibrary.csv", entriesToCsv(allEntries), "text/csv");
  }

  async function deleteEntry(id: string): Promise<void> {
    await repository.delete(id);
    setNotice("Kayıt silindi.");
    await refresh();
  }

  async function saveEntry(id: string, patch: { notes: string; tags: string[] }): Promise<void> {
    await repository.update(id, patch);
    setNotice("Kayıt güncellendi.");
    await refresh();
  }

  function handleImported(summary: ImportSummary): void {
    setNotice(`${summary.created} yeni, ${summary.updated} güncel, ${summary.skipped} atlandı.`);
    void refresh();
  }

  return (
    <main className="library-shell">
      <header className="library-header">
        <div>
          <h1>VocabLibrary Defter</h1>
          <p>Webde karşılaştığın kelime ve cümleleri burada düzenle.</p>
        </div>
        <div className="toolbar">
          <button className="button secondary" type="button" onClick={exportJson}>
            <FileJson aria-hidden="true" size={16} />
            JSON
          </button>
          <button className="button secondary" type="button" onClick={exportCsv}>
            <Download aria-hidden="true" size={16} />
            CSV
          </button>
          <FileImportButton repository={repository} onImported={handleImported} onError={(message) => setNotice(`İçe aktarma başarısız: ${message}`)} />
        </div>
      </header>

      <section className="controls-band">
        <label className="search-field wide">
          <Search aria-hidden="true" size={16} />
          <input value={query} placeholder="Kelime, çeviri, not veya etikette ara" onChange={(event) => setQuery(event.target.value)} />
        </label>
        <div className="segmented" aria-label="Kayıt türü filtresi">
          <Filter aria-hidden="true" size={16} />
          <button className={type === "all" ? "active" : ""} type="button" onClick={() => setType("all")}>
            Tümü
          </button>
          <button className={type === "word" ? "active" : ""} type="button" onClick={() => setType("word")}>
            Kelime
          </button>
          <button className={type === "sentence" ? "active" : ""} type="button" onClick={() => setType("sentence")}>
            Cümle
          </button>
        </div>
      </section>

      {notice && <p className="notice">{notice}</p>}
      {error && <p className="error-text">{error}</p>}
      {loading && <p className="muted">Yükleniyor...</p>}

      {!loading && entries.length === 0 && <p className="empty-state">Bu filtreyle eşleşen kayıt yok.</p>}

      <section className="entry-grid">
        {entries.map((entry) => (
          <EntryCard key={entry.id} entry={entry} onDelete={(id) => void deleteEntry(id)} onSave={(id, patch) => void saveEntry(id, patch)} />
        ))}
      </section>
    </main>
  );
}
