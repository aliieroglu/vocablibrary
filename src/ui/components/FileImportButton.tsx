import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { detectImportFormat, ImportService, ImportSummary } from "../../storage/import-service";
import { VocabularyRepository } from "../../storage/vocabulary-repository";

interface FileImportButtonProps {
  repository: VocabularyRepository;
  onImported: (summary: ImportSummary) => void;
  onError: (message: string) => void;
}

export function FileImportButton({ repository, onImported, onError }: FileImportButtonProps): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    const [file] = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!file) {
      return;
    }

    setBusy(true);
    try {
      const content = await file.text();
      const format = detectImportFormat(file.name, content);
      const summary = await new ImportService(repository).importText(content, format);
      onImported(summary);
    } catch (error) {
      onError(error instanceof Error ? error.message : "Dosya içe aktarılamadı.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <input ref={inputRef} className="visually-hidden" type="file" accept=".json,.csv" onChange={handleFileChange} />
      <button className="button secondary" type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
        <Upload aria-hidden="true" size={16} />
        {busy ? "Alınıyor" : "İçe Aktar"}
      </button>
    </>
  );
}
