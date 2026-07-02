interface Window {
  Translator?: {
    availability(options: { sourceLanguage: string; targetLanguage: string }): Promise<"available" | "downloadable" | "downloading" | "unavailable">;
    create(options: {
      sourceLanguage: string;
      targetLanguage: string;
      monitor?: (monitor: EventTarget) => void;
    }): Promise<{ translate(text: string): Promise<string> }>;
  };
  LanguageDetector?: {
    availability(): Promise<"available" | "downloadable" | "downloading" | "unavailable">;
    create(options?: {
      monitor?: (monitor: EventTarget) => void;
    }): Promise<{ detect(text: string): Promise<Array<{ detectedLanguage: string; confidence: number }>> }>;
  };
}
