type TranslationResult =
  | {
      ok: true;
      text: string;
      sourceLang: string;
      targetLang: string;
    }
  | {
      ok: false;
      message: string;
      sourceLang?: string;
      targetLang: string;
    };

type SaveResponse =
  | {
      ok: true;
      payload: {
        entry: {
          id: string;
        };
        mode: "created" | "updated";
      };
    }
  | {
      ok: false;
      error: string;
    };

type Availability = "available" | "downloadable" | "downloading" | "unavailable";

interface BuiltInTranslatorApi {
  availability(options: { sourceLanguage: string; targetLanguage: string }): Promise<Availability>;
  create(options: { sourceLanguage: string; targetLanguage: string }): Promise<{ translate(text: string): Promise<string> }>;
}

interface BuiltInLanguageDetectorApi {
  availability(): Promise<Availability>;
  create(): Promise<{ detect(text: string): Promise<Array<{ detectedLanguage: string; confidence: number }>> }>;
}

interface ContentWindow extends Window {
  __vocablibraryInjected?: boolean;
  Translator?: BuiltInTranslatorApi;
  LanguageDetector?: BuiltInLanguageDetectorApi;
}

const vocabWindow = window as ContentWindow;

if (!vocabWindow.__vocablibraryInjected) {
  vocabWindow.__vocablibraryInjected = true;
  bootstrap();
}

function bootstrap(): void {
  const targetLang = "tr";
  const maxSelectionLength = 1200;
  const host = document.createElement("div");
  host.id = "vocablibrary-shadow-host";
  document.documentElement.append(host);

  const shadow = host.attachShadow({ mode: "open" });
  let selectedText = "";
  let lastRect: DOMRect | undefined;
  let translationResult: TranslationResult | undefined;
  let status: "idle" | "loading" | "ready" | "saving" | "saved" | "error" = "idle";
  let statusMessage = "";

  const styles = `
    :host {
      all: initial;
      color-scheme: light;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }

    button {
      font: inherit;
    }

    .vl-button {
      align-items: center;
      background: #0f766e;
      border: 1px solid rgba(255,255,255,0.32);
      border-radius: 999px;
      box-shadow: 0 10px 24px rgba(15, 23, 42, 0.2);
      color: white;
      cursor: pointer;
      display: flex;
      font-size: 13px;
      font-weight: 700;
      height: 34px;
      justify-content: center;
      line-height: 1;
      padding: 0;
      position: fixed;
      width: 34px;
      z-index: 2147483647;
    }

    .vl-popover {
      background: #fffdf8;
      border: 1px solid #d8d3c7;
      border-radius: 8px;
      box-shadow: 0 18px 48px rgba(15, 23, 42, 0.24);
      color: #1f2933;
      display: grid;
      gap: 10px;
      max-width: min(360px, calc(100vw - 24px));
      padding: 12px;
      position: fixed;
      width: 340px;
      z-index: 2147483647;
    }

    .vl-title {
      align-items: center;
      display: flex;
      font-size: 13px;
      font-weight: 700;
      justify-content: space-between;
      letter-spacing: 0;
    }

    .vl-close {
      background: transparent;
      border: 0;
      color: #475569;
      cursor: pointer;
      font-size: 18px;
      height: 26px;
      line-height: 1;
      padding: 0;
      width: 26px;
    }

    .vl-text,
    .vl-translation {
      border-radius: 6px;
      font-size: 13px;
      line-height: 1.45;
      max-height: 112px;
      overflow: auto;
      padding: 8px;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .vl-text {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      color: #334155;
    }

    .vl-translation {
      background: #ecfdf5;
      border: 1px solid #99f6e4;
      color: #134e4a;
      font-weight: 600;
    }

    .vl-status {
      color: #64748b;
      font-size: 12px;
      line-height: 1.35;
    }

    .vl-status.error {
      color: #b42318;
    }

    .vl-actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
    }

    .vl-action {
      align-items: center;
      background: #0f766e;
      border: 0;
      border-radius: 7px;
      color: white;
      cursor: pointer;
      display: inline-flex;
      font-size: 13px;
      font-weight: 700;
      gap: 6px;
      min-height: 34px;
      padding: 0 12px;
    }

    .vl-action.secondary {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      color: #334155;
    }

    .vl-action:disabled {
      cursor: not-allowed;
      opacity: 0.55;
    }
  `;

  document.addEventListener("mouseup", (event) => {
    if (isInsideHost(event)) {
      return;
    }
    window.setTimeout(readSelection, 10);
  });

  document.addEventListener("keyup", () => {
    window.setTimeout(readSelection, 10);
  });

  document.addEventListener("selectionchange", () => {
    if (!window.getSelection()?.toString().trim()) {
      hide();
    }
  });

  window.addEventListener("scroll", () => {
    if (status !== "ready" && status !== "loading" && status !== "saving") {
      hide();
    }
  }, true);

  function readSelection(): void {
    const selection = window.getSelection();
    const text = selection?.toString().trim() ?? "";
    if (!selection || selection.rangeCount === 0 || !text) {
      hide();
      return;
    }

    const rect = selection.getRangeAt(0).getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      hide();
      return;
    }

    selectedText = text;
    lastRect = rect;
    translationResult = undefined;
    status = "idle";
    statusMessage = "";
    renderButton();
  }

  function renderButton(): void {
    if (!lastRect) {
      return;
    }

    const point = getPosition(lastRect, 34, 34);
    shadow.innerHTML = `
      <style>${styles}</style>
      <button class="vl-button" type="button" style="left:${point.left}px;top:${point.top}px" aria-label="VocabLibrary ile cevir">V</button>
    `;

    shadow.querySelector(".vl-button")?.addEventListener("click", () => {
      status = "loading";
      statusMessage = "Ceviri hazirlaniyor...";
      renderPopover();
      void translateSelectedText();
    });
  }

  function renderPopover(): void {
    if (!lastRect) {
      return;
    }

    const point = getPosition(lastRect, 340, 240);
    const translationHtml = translationResult?.ok
      ? `<div class="vl-translation">${escapeHtml(translationResult.text)}</div>`
      : "";
    const errorClass = status === "error" ? " error" : "";
    const canSave = Boolean(translationResult?.ok && status !== "saving" && status !== "saved");

    shadow.innerHTML = `
      <style>${styles}</style>
      <section class="vl-popover" style="left:${point.left}px;top:${point.top}px" aria-live="polite">
        <div class="vl-title">
          <span>VocabLibrary -> Türkçe</span>
          <button class="vl-close" type="button" aria-label="Kapat">x</button>
        </div>
        <div class="vl-text">${escapeHtml(selectedText)}</div>
        ${translationHtml}
        <div class="vl-status${errorClass}">${escapeHtml(statusMessage)}</div>
        <div class="vl-actions">
          <button class="vl-action secondary" type="button" data-action="close">Kapat</button>
          <button class="vl-action" type="button" data-action="save" ${canSave ? "" : "disabled"}>Kaydet</button>
        </div>
      </section>
    `;

    shadow.querySelector(".vl-close")?.addEventListener("click", hide);
    shadow.querySelector('[data-action="close"]')?.addEventListener("click", hide);
    shadow.querySelector('[data-action="save"]')?.addEventListener("click", () => {
      void saveCurrentTranslation();
    });
  }

  async function translateSelectedText(): Promise<void> {
    if (selectedText.length > maxSelectionLength) {
      translationResult = {
        ok: false,
        targetLang,
        message: `Secim ${maxSelectionLength} karakterden uzun. Daha kisa bir metin sec.`
      };
      status = "error";
      statusMessage = translationResult.message;
      renderPopover();
      return;
    }

    translationResult = await translateWithChromeAi(selectedText, targetLang);
    if (translationResult.ok) {
      status = "ready";
      statusMessage = `${translationResult.sourceLang} -> ${translationResult.targetLang}`;
    } else {
      status = "error";
      statusMessage = translationResult.message;
    }
    renderPopover();
  }

  async function saveCurrentTranslation(): Promise<void> {
    if (!translationResult?.ok) {
      return;
    }

    status = "saving";
    statusMessage = "Kaydediliyor...";
    renderPopover();

    const response = await sendRuntimeMessage<SaveResponse>({
      type: "VOCAB_SAVE_ENTRY",
      payload: {
        text: selectedText,
        translation: translationResult.text,
        sourceLang: translationResult.sourceLang,
        targetLang: translationResult.targetLang,
        sourceUrl: location.href,
        pageTitle: document.title,
        type: inferType(selectedText),
        notes: "",
        tags: []
      }
    });

    if (response.ok) {
      status = "saved";
      statusMessage = response.payload.mode === "created" ? "Deftere kaydedildi." : "Defterdeki kayit guncellendi.";
    } else {
      status = "error";
      statusMessage = response.error;
    }

    renderPopover();
  }

  function hide(): void {
    shadow.innerHTML = `<style>${styles}</style>`;
    translationResult = undefined;
    status = "idle";
    statusMessage = "";
  }

  function isInsideHost(event: Event): boolean {
    return event.composedPath().includes(host);
  }
}

async function translateWithChromeAi(text: string, targetLang: string): Promise<TranslationResult> {
  const translatorApi = vocabWindow.Translator;
  if (!translatorApi) {
    return {
      ok: false,
      targetLang,
      message: "Chrome Translator API bu tarayicida kullanilamiyor."
    };
  }

  const sourceLang = (await detectLanguage(text)) ?? "en";
  if (sourceLang.toLocaleLowerCase() === targetLang.toLocaleLowerCase()) {
    return {
      ok: false,
      sourceLang,
      targetLang,
      message: "Secilen metin zaten Türkçe gorunuyor."
    };
  }

  try {
    const availability = await translatorApi.availability({ sourceLanguage: sourceLang, targetLanguage: targetLang });
    if (availability === "unavailable") {
      return {
        ok: false,
        sourceLang,
        targetLang,
        message: `${sourceLang} -> ${targetLang} dil cifti Chrome tarafindan desteklenmiyor.`
      };
    }

    const translator = await translatorApi.create({ sourceLanguage: sourceLang, targetLanguage: targetLang });
    const translated = await translator.translate(text);
    return {
      ok: true,
      text: translated,
      sourceLang,
      targetLang
    };
  } catch (error) {
    return {
      ok: false,
      sourceLang,
      targetLang,
      message: error instanceof Error ? error.message : "Ceviri sirasinda beklenmeyen bir hata olustu."
    };
  }
}

async function detectLanguage(text: string): Promise<string | undefined> {
  const detectorApi = vocabWindow.LanguageDetector;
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
    return topResult && topResult.confidence >= 0.45 ? topResult.detectedLanguage : undefined;
  } catch {
    return undefined;
  }
}

function sendRuntimeMessage<T>(message: unknown): Promise<T> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response: T) => {
      if (chrome.runtime.lastError) {
        resolve({
          ok: false,
          error: chrome.runtime.lastError.message ?? "Chrome runtime mesaji basarisiz oldu."
        } as T);
        return;
      }

      resolve(response);
    });
  });
}

function getPosition(rect: DOMRect, width: number, height: number): { left: number; top: number } {
  const margin = 12;
  const left = Math.min(Math.max(rect.right + 8, margin), window.innerWidth - width - margin);
  const preferredTop = rect.top - 8;
  const top = Math.min(Math.max(preferredTop, margin), window.innerHeight - height - margin);
  return { left, top };
}

function inferType(text: string): "word" | "sentence" {
  const normalized = text.trim();
  return normalized.split(/\s+/).filter(Boolean).length > 1 || normalized.length > 32 ? "sentence" : "word";
}

function escapeHtml(value: string): string {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}
