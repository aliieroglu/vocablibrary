import { describe, expect, it } from "vitest";
import { entriesToCsv, entriesToJson } from "./export-service";
import { detectImportFormat, ImportService, parseCsvRows } from "./import-service";
import { VocabularyRepository } from "./vocabulary-repository";

function createTestRepository(): VocabularyRepository {
  return new VocabularyRepository(`vocablibrary-import-test-${crypto.randomUUID()}`);
}

describe("export and import services", () => {
  it("exports JSON payloads and imports them back", async () => {
    const repository = createTestRepository();
    await repository.create({
      id: "entry-one",
      text: "resilient",
      translation: "dayanıklı",
      sourceLang: "en",
      targetLang: "tr",
      tags: ["work"]
    });

    const json = entriesToJson(await repository.list());
    const targetRepository = createTestRepository();
    const summary = await new ImportService(targetRepository).importText(json, "json");

    expect(summary).toEqual({ created: 1, updated: 0, skipped: 0 });
    expect(await targetRepository.list({ query: "dayanıklı" })).toHaveLength(1);
  });

  it("exports CSV with quotes and parses rows", async () => {
    const repository = createTestRepository();
    await repository.create({
      text: "hello, friend",
      translation: "merhaba dostum",
      sourceLang: "en",
      targetLang: "tr",
      notes: "contains, comma"
    });

    const csv = entriesToCsv(await repository.list());
    const rows = parseCsvRows(csv);

    expect(rows[0]).toContain("text");
    expect(rows[1]).toContain("hello, friend");
    expect(rows[1]).toContain("contains, comma");
  });

  it("imports CSV and merges duplicate rows", async () => {
    const repository = createTestRepository();
    const csv = [
      "id,text,translation,sourceLang,targetLang,sourceUrl,pageTitle,type,notes,tags,createdAt,updatedAt",
      "entry-a,focus,odak,en,tr,,,word,,study,,",
      "entry-b,focus,konsantrasyon,en,tr,,,word,,study,,"
    ].join("\n");

    const summary = await new ImportService(repository).importText(csv, "csv");
    const entries = await repository.list();

    expect(summary).toEqual({ created: 1, updated: 1, skipped: 0 });
    expect(entries).toHaveLength(1);
    expect(entries[0].translation).toBe("konsantrasyon");
  });

  it("detects import format from file names or content", () => {
    expect(detectImportFormat("backup.csv", "{}")).toBe("csv");
    expect(detectImportFormat("backup.txt", '{"entries":[]}')).toBe("json");
    expect(detectImportFormat("backup.txt", "id,text")).toBe("csv");
  });
});
