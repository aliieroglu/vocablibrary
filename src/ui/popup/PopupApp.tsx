import { BookOpen, Download, FileJson, Search } from "lucide-react";
import { useState } from "react";
import { entriesToCsv, entriesToJson, downloadTextFile } from "../../storage/export-service";
import { ImportSummary } from "../../storage/import-service";
import { EntryCard } from "../components/EntryCard";
import { FileImportButton } from "../components/FileImportButton";
import { useVocabularyEntries } from "../hooks/useVocabularyEntries";

export function PopupApp(): JSX.Element {
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const { entries, loading, error, repository, refresh } = useVocabularyEntries(query, "all", 8);

  async function exportJson(): Promise<void> {
    const allEntries = await repository.list();
    downloadTextFile("vocablibrary.json", entriesToJson(allEntries), "application/json");
  }

  async function exportCsv(): Promise<void> {
    const allEntries = await repository.list();
    downloadTextFile("vocablibrary.csv", entriesToCsv(allEntries), "text/csv");
  }

  function handleImported(summary: ImportSummary): void {
    setNotice(`${summary.created} yeni, ${summary.updated} güncel, ${summary.skipped} atlandı.`);
    void refresh();
  }

  function openLibrary(): void {
    chrome.runtime.openOptionsPage();
  }

  return (
    <main className="popup-shell">
      <header className="popup-header">
        <div>
          <h1>VocabLibrary</h1>
          <p>{entries.length} son kayıt</p>
        </div>
        <button className="icon-button" type="button" title="Defter" aria-label="Defter" onClick={openLibrary}>
          <BookOpen aria-hidden="true" size={18} />
        </button>
      </header>

      <label className="search-field">
        <Search aria-hidden="true" size={16} />
        <input value={query} placeholder="Ara" onChange={(event) => setQuery(event.target.value)} />
      </label>

      <div className="toolbar compact-toolbar">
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

      {notice && <p className="notice">{notice}</p>}
      {error && <p className="error-text">{error}</p>}
      {loading && <p className="muted">Yükleniyor...</p>}

      {!loading && entries.length === 0 && <p className="empty-state">Henüz kayıt yok.</p>}

      <section className="entry-list">
        {entries.map((entry) => (
          <EntryCard key={entry.id} entry={entry} compact />
        ))}
      </section>
    </main>
  );
}
