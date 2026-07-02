import { describe, expect, it } from "vitest";
import { VocabularyRepository } from "./vocabulary-repository";

function createTestRepository(): VocabularyRepository {
  return new VocabularyRepository(`vocablibrary-test-${crypto.randomUUID()}`);
}

describe("VocabularyRepository", () => {
  it("creates, lists, updates, and deletes entries", async () => {
    const repository = createTestRepository();
    const created = await repository.create({
      text: "hello",
      translation: "merhaba",
      sourceLang: "en",
      targetLang: "tr",
      sourceUrl: "https://example.com",
      pageTitle: "Example"
    });

    expect(created.type).toBe("word");
    expect(await repository.list()).toHaveLength(1);

    const updated = await repository.update(created.id, {
      notes: "common greeting",
      tags: ["daily", "daily", "greeting"]
    });

    expect(updated.notes).toBe("common greeting");
    expect(updated.tags).toEqual(["daily", "greeting"]);
    expect(await repository.list({ query: "greeting" })).toHaveLength(1);

    await repository.delete(created.id);
    expect(await repository.list()).toHaveLength(0);
  });

  it("merges duplicate saves by exact text and target language", async () => {
    const repository = createTestRepository();
    const first = await repository.save({
      text: "Nice to meet you",
      translation: "Tanıştığımıza memnun oldum",
      sourceLang: "en",
      targetLang: "tr"
    });
    const second = await repository.save({
      text: " nice   to meet you ",
      translation: "Memnun oldum",
      sourceLang: "en",
      targetLang: "tr"
    });

    const entries = await repository.list();

    expect(first.mode).toBe("created");
    expect(second.mode).toBe("updated");
    expect(entries).toHaveLength(1);
    expect(entries[0].id).toBe(first.entry.id);
    expect(entries[0].translation).toBe("Memnun oldum");
  });

  it("filters entries by type", async () => {
    const repository = createTestRepository();
    await repository.create({ text: "library", translation: "kütüphane", sourceLang: "en", targetLang: "tr" });
    await repository.create({ text: "Where is the library?", translation: "Kütüphane nerede?", sourceLang: "en", targetLang: "tr" });

    expect(await repository.list({ type: "word" })).toHaveLength(1);
    expect(await repository.list({ type: "sentence" })).toHaveLength(1);
  });
});
