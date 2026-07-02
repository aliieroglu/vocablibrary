import { Check, ExternalLink, Pencil, Save, Tag, Trash2, X } from "lucide-react";
import { useState } from "react";
import { VocabularyEntry } from "../../core/models";

interface EntryCardProps {
  entry: VocabularyEntry;
  compact?: boolean;
  onDelete?: (id: string) => void;
  onSave?: (id: string, patch: { notes: string; tags: string[] }) => void;
}

export function EntryCard({ entry, compact = false, onDelete, onSave }: EntryCardProps): JSX.Element {
  const [editing, setEditing] = useState(false);
  const [notes, setNotes] = useState(entry.notes);
  const [tags, setTags] = useState(entry.tags.join(", "));

  function saveEdits(): void {
    onSave?.(entry.id, {
      notes,
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)
    });
    setEditing(false);
  }

  function cancelEdits(): void {
    setNotes(entry.notes);
    setTags(entry.tags.join(", "));
    setEditing(false);
  }

  return (
    <article className={`entry-card${compact ? " compact" : ""}`}>
      <div className="entry-card-main">
        <div>
          <div className="entry-text">{entry.text}</div>
          <div className="entry-translation">{entry.translation}</div>
        </div>
        <span className={`type-pill ${entry.type}`}>{entry.type === "word" ? "Kelime" : "Cümle"}</span>
      </div>

      {!compact && (
        <>
          <div className="entry-meta">
            <span>{entry.sourceLang} -&gt; {entry.targetLang}</span>
            <span>{new Date(entry.createdAt).toLocaleDateString("tr-TR")}</span>
            {entry.sourceUrl && (
              <a href={entry.sourceUrl} target="_blank" rel="noreferrer">
                <ExternalLink aria-hidden="true" size={14} />
                Kaynak
              </a>
            )}
          </div>

          {editing ? (
            <div className="entry-edit">
              <label>
                Not
                <textarea value={notes} rows={3} onChange={(event) => setNotes(event.target.value)} />
              </label>
              <label>
                Etiketler
                <input value={tags} placeholder="reading, business" onChange={(event) => setTags(event.target.value)} />
              </label>
              <div className="entry-actions">
                <button className="icon-text-button secondary" type="button" onClick={cancelEdits}>
                  <X aria-hidden="true" size={16} />
                  Vazgeç
                </button>
                <button className="icon-text-button" type="button" onClick={saveEdits}>
                  <Save aria-hidden="true" size={16} />
                  Kaydet
                </button>
              </div>
            </div>
          ) : (
            <div className="entry-notes">
              {entry.notes && <p>{entry.notes}</p>}
              {entry.tags.length > 0 && (
                <div className="tag-list">
                  {entry.tags.map((tag) => (
                    <span key={tag}>
                      <Tag aria-hidden="true" size={12} />
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="entry-actions">
            {onSave && !editing && (
              <button className="icon-text-button secondary" type="button" onClick={() => setEditing(true)}>
                <Pencil aria-hidden="true" size={16} />
                Düzenle
              </button>
            )}
            {onDelete && (
              <button className="icon-button danger" type="button" title="Sil" aria-label="Sil" onClick={() => onDelete(entry.id)}>
                <Trash2 aria-hidden="true" size={16} />
              </button>
            )}
            {!onSave && (
              <span className="saved-indicator">
                <Check aria-hidden="true" size={14} />
                Kayıtlı
              </span>
            )}
          </div>
        </>
      )}
    </article>
  );
}
