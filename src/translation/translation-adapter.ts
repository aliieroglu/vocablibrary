export interface TranslationRequest {
  text: string;
  sourceLang?: string;
  targetLang: string;
}

export type TranslationResult =
  | {
      ok: true;
      provider: string;
      text: string;
      sourceLang: string;
      targetLang: string;
    }
  | {
      ok: false;
      provider: string;
      reason: "unsupported" | "unavailable" | "same-language" | "error";
      message: string;
      sourceLang?: string;
      targetLang: string;
    };

export interface TranslationAdapter {
  readonly provider: string;
  translate(request: TranslationRequest): Promise<TranslationResult>;
}
