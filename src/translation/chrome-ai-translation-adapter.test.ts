import { describe, expect, it } from "vitest";
import { ChromeAiTranslationAdapter } from "./chrome-ai-translation-adapter";

describe("ChromeAiTranslationAdapter", () => {
  it("returns unsupported when Chrome Translator is missing", async () => {
    const adapter = new ChromeAiTranslationAdapter({});
    const result = await adapter.translate({ text: "hello", targetLang: "tr" });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("unsupported");
    }
  });

  it("translates with explicit source language", async () => {
    const adapter = new ChromeAiTranslationAdapter({
      Translator: {
        availability: async () => "available",
        create: async () => ({
          translate: async (text: string) => `tr:${text}`
        })
      }
    });

    const result = await adapter.translate({ text: "hello", sourceLang: "en", targetLang: "tr" });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.text).toBe("tr:hello");
      expect(result.sourceLang).toBe("en");
    }
  });

  it("uses language detection when source language is not provided", async () => {
    const adapter = new ChromeAiTranslationAdapter({
      LanguageDetector: {
        availability: async () => "available",
        create: async () => ({
          detect: async () => [{ detectedLanguage: "de", confidence: 0.91 }]
        })
      },
      Translator: {
        availability: async ({ sourceLanguage }) => {
          expect(sourceLanguage).toBe("de");
          return "available";
        },
        create: async ({ sourceLanguage }) => ({
          translate: async () => `${sourceLanguage}:hallo`
        })
      }
    });

    const result = await adapter.translate({ text: "Guten Morgen", targetLang: "tr" });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.sourceLang).toBe("de");
      expect(result.text).toBe("de:hallo");
    }
  });

  it("does not create fake translations for unavailable language pairs", async () => {
    const adapter = new ChromeAiTranslationAdapter({
      Translator: {
        availability: async () => "unavailable",
        create: async () => ({
          translate: async () => "should not run"
        })
      }
    });

    const result = await adapter.translate({ text: "hello", sourceLang: "en", targetLang: "tr" });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("unavailable");
    }
  });
});
