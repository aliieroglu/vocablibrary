import { VocabularyRepository } from "../storage/vocabulary-repository";
import { RuntimeRequest, RuntimeResponse } from "../shared/messages";

const repository = new VocabularyRepository();

chrome.runtime.onInstalled.addListener(() => {
  console.info("VocabLibrary installed.");
});

chrome.runtime.onMessage.addListener((message: RuntimeRequest, _sender, sendResponse) => {
  handleMessage(message)
    .then((payload) => {
      sendResponse({ ok: true, payload } satisfies RuntimeResponse<unknown>);
    })
    .catch((error) => {
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : "Beklenmeyen bir hata olustu."
      } satisfies RuntimeResponse<never>);
    });

  return true;
});

async function handleMessage(message: RuntimeRequest): Promise<unknown> {
  switch (message.type) {
    case "VOCAB_SAVE_ENTRY": {
      const result = await repository.save(message.payload);
      return {
        entry: result.entry,
        mode: result.mode
      };
    }

    case "VOCAB_LIST_RECENT": {
      const entries = await repository.list({ limit: message.payload?.limit ?? 8 });
      return { entries };
    }

    default:
      throw new Error("Bilinmeyen VocabLibrary mesaji.");
  }
}
