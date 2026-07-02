import { DEFAULT_SOURCE_LANGUAGE } from "../core/models";
import { TranslationAdapter, TranslationRequest, TranslationResult } from "./translation-adapter";

type BuiltInAvailability = "available" | "downloadable" | "downloading" | "unavailable";

interface ChromeAiRoot {
  Translator?: {
    availability(options: { sourceLanguage: string; targetLanguage: string }): Promise<BuiltInAvailability>;
    create(options: {
      sourceLanguage: string;
      targetLanguage: string;
      monitor?: (monitor: EventTarget) => void;
    }): Promise<{ translate(text: string): Promise<string> }>;
  };
  LanguageDetector?: {
    availability(): Promise<BuiltInAvailability>;
    create(options?: {
      monitor?: (monitor: EventTarget) => void;
    }): Promise<{ detect(text: string): Promise<Array<{ detectedLanguage: string; confidence: number }>> }>;
  };
}

export class ChromeAiTranslationAdapter implements TranslationAdapter {
  readonly provider = "chrome-ai";

  constructor(private readonly root: ChromeAiRoot = globalThis as ChromeAiRoot) {}

  async translate(request: TranslationRequest): Promise<TranslationResult> {
    const targetLang = request.targetLang;
    const translatorApi = this.root.Translator;

    if (!translatorApi) {
      return {
        ok: false,
        provider: this.provider,
        reason: "unsupported",
        targetLang,
        message: "Chrome Translator API bu tarayicida kullanilamiyor."
      };
    }

    const sourceLang = request.sourceLang ?? (await this.detectSourceLanguage(request.text)) ?? DEFAULT_SOURCE_LANGUAGE;

    if (sourceLang.toLocaleLowerCase() === targetLang.toLocaleLowerCase()) {
      return {
        ok: false,
        provider: this.provider,
        reason: "same-language",
        sourceLang,
        targetLang,
        message: "Secilen metin zaten hedef dilde gorunuyor."
      };
    }

    try {
      const availability = await translatorApi.availability({
        sourceLanguage: sourceLang,
        targetLanguage: targetLang
      });

      if (availability === "unavailable") {
        return {
          ok: false,
          provider: this.provider,
          reason: "unavailable",
          sourceLang,
          targetLang,
          message: `${sourceLang} -> ${targetLang} dil cifti Chrome tarafindan desteklenmiyor.`
        };
      }

      const translator = await translatorApi.create({
        sourceLanguage: sourceLang,
        targetLanguage: targetLang
      });
      const translatedText = await translator.translate(request.text);

      return {
        ok: true,
        provider: this.provider,
        text: translatedText,
        sourceLang,
        targetLang
      };
    } catch (error) {
      return {
        ok: false,
        provider: this.provider,
        reason: "error",
        sourceLang,
        targetLang,
        message: error instanceof Error ? error.message : "Ceviri sirasinda beklenmeyen bir hata olustu."
      };
    }
  }

  private async detectSourceLanguage(text: string): Promise<string | undefined> {
    const detectorApi = this.root.LanguageDetector;
    if (!detectorApi || text.trim().length < 8) {
      return undefined;
    }

    try {
      const availability = await detectorApi.availability();
      if (availability === "unavailable") {
        return undefined;
      }

      const detector = await detectorApi.create();
      const [topResult] = await detector.detect(text);
      if (!topResult || topResult.confidence < 0.45) {
        return undefined;
      }

      return topResult.detectedLanguage;
    } catch {
      return undefined;
    }
  }
}
