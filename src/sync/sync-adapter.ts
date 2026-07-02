import { VocabularyEntry } from "../core/models";

export interface SyncStatus {
  provider: string;
  connected: boolean;
  lastSyncedAt?: string;
  message: string;
}

export interface SyncAdapter {
  readonly provider: string;
  getStatus(): Promise<SyncStatus>;
  pull(): Promise<VocabularyEntry[]>;
  push(entries: VocabularyEntry[]): Promise<SyncStatus>;
}

export class LocalOnlySyncAdapter implements SyncAdapter {
  readonly provider = "local-only";

  async getStatus(): Promise<SyncStatus> {
    return {
      provider: this.provider,
      connected: true,
      message: "Veriler bu cihazdaki IndexedDB içinde tutuluyor."
    };
  }

  async pull(): Promise<VocabularyEntry[]> {
    return [];
  }

  async push(): Promise<SyncStatus> {
    return this.getStatus();
  }
}

export class GoogleDriveAppDataFolderAdapter implements SyncAdapter {
  readonly provider = "google-drive-appdata";

  async getStatus(): Promise<SyncStatus> {
    return {
      provider: this.provider,
      connected: false,
      message: "Google Drive AppDataFolder senkronizasyonu faz 2 icin ayrildi."
    };
  }

  async pull(): Promise<VocabularyEntry[]> {
    throw new Error("Google Drive AppDataFolder adapter is not implemented in the MVP.");
  }

  async push(): Promise<SyncStatus> {
    throw new Error("Google Drive AppDataFolder adapter is not implemented in the MVP.");
  }
}
