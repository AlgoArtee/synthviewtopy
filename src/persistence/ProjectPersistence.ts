import { readLocalStorage, writeLocalStorage } from './browserStorage';

export const PROJECT_SCHEMA_V2 = 'youtopy.lab-island/2.0' as const;
export const PROJECT_STORAGE_KEY = 'youtopy_saved_project';
export const LEGACY_PROJECT_BACKUP_KEY = 'youtopy_saved_project_v1_backup';

const DATABASE_NAME = 'synthviewtopy-projects';
const DATABASE_VERSION = 2;
const ACTIVE_PROJECT_ID = 'default';
const MANUAL_PROJECT_STORE = 'manualProjects';
const MAX_RECOVERY_REVISIONS = 10;

export interface PersistedAssetReference {
  assetId: string;
  sha256: string;
  filename: string;
  extension: string;
  mimeType: string;
  byteLength: number;
}

export interface PersistedAssetRecord extends PersistedAssetReference {
  blob: Blob;
  savedAt: string;
}

interface StoredProjectRecord {
  id: string;
  revision: number;
  savedAt: string;
  checksum: string;
  payload: any;
}

interface StoredRevisionRecord extends StoredProjectRecord {
  revisionId: string;
}

export interface LoadedProject {
  payload: any;
  revision: number;
  savedAt: string;
  source: 'current' | 'recovery' | 'manual' | 'local-storage';
  missingAssetIds: string[];
}

export interface ProjectPersistenceSnapshot {
  schema: typeof PROJECT_SCHEMA_V2;
  revision: number;
  savedAt: string | null;
  source: LoadedProject['source'] | 'none';
  recoveryRevisionCount: number;
  manualSaveAvailable: boolean;
  manualSaveRevision: number;
  manualSavedAt: string | null;
  assetCount: number;
  missingAssetIds: string[];
  persistentStorageGranted: boolean | null;
  lastError: string | null;
  compatibilityWarning?: string | null;
  saveState?: 'idle' | 'pending' | 'saving' | 'saved' | 'error';
  legacyBackupAvailable?: boolean;
  missingLegacyImportCount?: number;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed.'));
  });
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB transaction failed.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction was aborted.'));
  });
}

function bytesToHex(bytes: ArrayBuffer | Uint8Array) {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function sha256Blob(blob: Blob) {
  return sha256Bytes(new Uint8Array(await blob.arrayBuffer()));
}

export async function sha256Text(text: string) {
  return sha256Bytes(new TextEncoder().encode(text));
}

async function sha256Bytes(bytes: Uint8Array<ArrayBuffer>) {
  // LAN HTTP is supported by the app, but Web Crypto digest requires a secure
  // context. Keep the same SHA-256 format so existing saves/assets stay valid.
  if (globalThis.crypto?.subtle) {
    return bytesToHex(await globalThis.crypto.subtle.digest('SHA-256', bytes));
  }
  const { sha256 } = await import('@noble/hashes/sha2.js');
  return bytesToHex(sha256(bytes));
}

function assetReferencesFromPayload(payload: any): PersistedAssetReference[] {
  return Array.isArray(payload?.assets)
    ? payload.assets.filter((asset: unknown): asset is PersistedAssetReference => (
      Boolean(asset)
      && typeof (asset as PersistedAssetReference).assetId === 'string'
      && typeof (asset as PersistedAssetReference).sha256 === 'string'
    ))
    : [];
}

export class ProjectPersistenceStore {
  private databasePromise: Promise<IDBDatabase> | null = null;
  private revision = 0;
  private savedAt: string | null = null;
  private source: ProjectPersistenceSnapshot['source'] = 'none';
  private missingAssetIds: string[] = [];
  private persistentStorageGranted: boolean | null = null;
  private lastError: string | null = null;
  private writeQueue: Promise<void> = Promise.resolve();

  private openDatabase() {
    if (this.databasePromise) return this.databasePromise;
    this.databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
      let blocked = false;
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains('projects')) {
          database.createObjectStore('projects', { keyPath: 'id' });
        }
        if (!database.objectStoreNames.contains('revisions')) {
          const revisions = database.createObjectStore('revisions', { keyPath: 'revisionId' });
          revisions.createIndex('projectId', 'id', { unique: false });
        }
        if (!database.objectStoreNames.contains('assets')) {
          database.createObjectStore('assets', { keyPath: 'assetId' });
        }
        if (!database.objectStoreNames.contains(MANUAL_PROJECT_STORE)) {
          const manualProjects = database.createObjectStore(MANUAL_PROJECT_STORE, { keyPath: 'id' });
          const existingProjectRequest = request.transaction
            ?.objectStore('projects')
            .get(ACTIVE_PROJECT_ID) as IDBRequest<StoredProjectRecord | undefined> | undefined;
          if (existingProjectRequest) {
            existingProjectRequest.onsuccess = () => {
              if (existingProjectRequest.result) manualProjects.put(existingProjectRequest.result);
            };
          }
        }
      };
      request.onblocked = () => {
        blocked = true;
        reject(new Error('Project storage upgrade is blocked. Close other island tabs and retry.'));
      };
      request.onsuccess = () => {
        const database = request.result;
        if (blocked) { database.close(); return; }
        database.onversionchange = () => {
          database.close();
          this.databasePromise = null;
        };
        resolve(database);
      };
      request.onerror = () => reject(request.error ?? new Error('Unable to open project storage.'));
    }).catch((error) => {
      this.databasePromise = null;
      throw error;
    });
    return this.databasePromise;
  }

  async requestPersistentStorage() {
    try {
      this.persistentStorageGranted = typeof navigator.storage?.persist === 'function'
        ? await navigator.storage.persist()
        : null;
    } catch {
      this.persistentStorageGranted = false;
    }
    return this.persistentStorageGranted;
  }

  async putAsset(blob: Blob, filename: string): Promise<PersistedAssetReference> {
    const sha256 = await sha256Blob(blob);
    const extension = filename.includes('.') ? filename.split('.').pop()!.toLowerCase() : 'bin';
    const reference: PersistedAssetReference = {
      assetId: `sha256-${sha256}`,
      sha256,
      filename,
      extension,
      mimeType: blob.type || 'application/octet-stream',
      byteLength: blob.size,
    };
    const database = await this.openDatabase();
    const transaction = database.transaction('assets', 'readwrite');
    const completed = transactionComplete(transaction);
    transaction.objectStore('assets').put({
      ...reference,
      blob,
      savedAt: new Date().toISOString(),
    } satisfies PersistedAssetRecord);
    await completed;
    return reference;
  }

  async putAssetRecord(record: PersistedAssetRecord) {
    if (await sha256Blob(record.blob) !== record.sha256) {
      throw new Error(`Asset checksum mismatch for ${record.filename}.`);
    }
    const database = await this.openDatabase();
    const transaction = database.transaction('assets', 'readwrite');
    const completed = transactionComplete(transaction);
    transaction.objectStore('assets').put(record);
    await completed;
  }

  async getAsset(assetId: string): Promise<PersistedAssetRecord | null> {
    const database = await this.openDatabase();
    const transaction = database.transaction('assets', 'readonly');
    const completed = transactionComplete(transaction);
    const record = await requestResult(
      transaction.objectStore('assets').get(assetId) as IDBRequest<PersistedAssetRecord | undefined>,
    );
    await completed;
    if (!record) return null;
    if (record.byteLength !== record.blob.size || await sha256Blob(record.blob) !== record.sha256) {
      this.lastError = `Stored asset ${record.filename} failed integrity verification.`;
      return null;
    }
    return record;
  }

  private async missingAssets(payload: any) {
    const references = assetReferencesFromPayload(payload);
    const missing: string[] = [];
    for (const reference of references) {
      const record = await this.getAsset(reference.assetId);
      if (!record || record.sha256 !== reference.sha256) missing.push(reference.assetId);
    }
    return missing;
  }

  private enqueueWrite<T>(write: () => Promise<T>): Promise<T> {
    const result = this.writeQueue.then(write);
    this.writeQueue = result.then(() => undefined, () => undefined);
    return result.catch((error) => {
      this.lastError = error instanceof Error ? error.message : String(error);
      throw error;
    });
  }

  async saveProject(payload: any, options: { manual?: boolean } = {}) {
    // Capture the requested state before an earlier save yields to rendering.
    const document = structuredClone(payload);
    return this.enqueueWrite(() => this.commitProject(document, options.manual === true));
  }

  private async commitProject(payload: any, manual: boolean) {
    if (payload?.schema !== PROJECT_SCHEMA_V2 || !Array.isArray(payload?.objects)) {
      throw new Error('Project validation failed: unsupported or incomplete project document.');
    }
    // Referenced binaries are written before the document commit. Refuse to
    // replace the last known-good project if any reference is missing or
    // corrupt; unreferenced deduplicated blobs are safe to retain.
    const missingAssetIds = await this.missingAssets(payload);
    if (missingAssetIds.length) {
      this.missingAssetIds = missingAssetIds;
      this.lastError = `Project save blocked: ${missingAssetIds.length} referenced asset(s) are missing or corrupt.`;
      throw new Error(this.lastError);
    }
    const database = await this.openDatabase();
    const savedAt = new Date().toISOString();
    const checksum = await sha256Text(JSON.stringify(payload));
    const storeNames = manual
      ? ['projects', 'revisions', MANUAL_PROJECT_STORE]
      : ['projects', 'revisions'];
    const transaction = database.transaction(storeNames, 'readwrite');
    const completed = transactionComplete(transaction);
    const projects = transaction.objectStore('projects');
    const revisions = transaction.objectStore('revisions');
    let revision = 0;
    const previous = projects.get(ACTIVE_PROJECT_ID) as IDBRequest<StoredProjectRecord | undefined>;
    previous.onsuccess = () => {
      // Read and increment in the SAME write transaction, including across tabs.
      revision = Math.max(this.revision, previous.result?.revision ?? 0) + 1;
      const record: StoredProjectRecord = { id: ACTIVE_PROJECT_ID, revision, savedAt, checksum, payload };
      projects.put(record);
      revisions.put({ ...record, revisionId: `${ACTIVE_PROJECT_ID}:${String(revision).padStart(12, '0')}` });
      if (manual) transaction.objectStore(MANUAL_PROJECT_STORE).put(record);
      // Only inspect keys; cloning every recovery payload on every autosave
      // needlessly copied megabytes onto the rendering thread.
      let retained = 0;
      const cursor = revisions.index('projectId').openKeyCursor(IDBKeyRange.only(ACTIVE_PROJECT_ID), 'prev');
      cursor.onsuccess = () => {
        const entry = cursor.result;
        if (!entry) return;
        if (++retained > MAX_RECOVERY_REVISIONS) revisions.delete(entry.primaryKey);
        entry.continue();
      };
    };
    await completed;
    this.revision = revision;
    this.savedAt = savedAt;
    this.source = 'current';
    this.missingAssetIds = [];
    this.lastError = null;
    return {
      revision,
      savedAt,
      manual,
      missingAssetIds: [...this.missingAssetIds],
    };
  }

  private async getCurrentRecord() {
    const database = await this.openDatabase();
    const transaction = database.transaction('projects', 'readonly');
    const completed = transactionComplete(transaction);
    const record = await requestResult(
      transaction.objectStore('projects').get(ACTIVE_PROJECT_ID) as IDBRequest<StoredProjectRecord | undefined>,
    );
    await completed;
    return record ?? null;
  }

  private async getManualRecord() {
    const database = await this.openDatabase();
    const transaction = database.transaction(MANUAL_PROJECT_STORE, 'readonly');
    const completed = transactionComplete(transaction);
    const record = await requestResult(
      transaction.objectStore(MANUAL_PROJECT_STORE).get(ACTIVE_PROJECT_ID) as IDBRequest<StoredProjectRecord | undefined>,
    );
    await completed;
    return record ?? null;
  }

  private async getRecoveryRecords() {
    const database = await this.openDatabase();
    const transaction = database.transaction('revisions', 'readonly');
    const completed = transactionComplete(transaction);
    const records = await requestResult(
      transaction.objectStore('revisions').index('projectId').getAll(ACTIVE_PROJECT_ID) as IDBRequest<StoredRevisionRecord[]>,
    );
    await completed;
    return records.sort((a, b) => b.revision - a.revision);
  }

  async clearProjectDocuments() {
    return this.enqueueWrite(() => this.clearWorkingDocuments());
  }

  private async clearWorkingDocuments() {
    const database = await this.openDatabase();
    const transaction = database.transaction(['projects', 'revisions'], 'readwrite');
    const completed = transactionComplete(transaction);
    transaction.objectStore('projects').delete(ACTIVE_PROJECT_ID);
    const revisions = transaction.objectStore('revisions');
    const cursor = revisions.index('projectId').openKeyCursor(IDBKeyRange.only(ACTIVE_PROJECT_ID));
    cursor.onsuccess = () => {
      if (!cursor.result) return;
      revisions.delete(cursor.result.primaryKey);
      cursor.result.continue();
    };
    await completed;
    this.revision = 0;
    this.savedAt = null;
    this.source = 'none';
    this.missingAssetIds = [];
    this.lastError = null;
  }

  private async verifyProjectRecord(record: StoredProjectRecord) {
    if (!record?.payload || record.payload.schema !== PROJECT_SCHEMA_V2) return null;
    if (await sha256Text(JSON.stringify(record.payload)) !== record.checksum) return null;
    const missingAssetIds = await this.missingAssets(record.payload);
    return { record, missingAssetIds };
  }

  async loadProject(): Promise<LoadedProject | null> {
    try {
      const current = await this.getCurrentRecord();
      if (current) {
        const verified = await this.verifyProjectRecord(current);
        if (verified) {
          this.revision = current.revision;
          this.savedAt = current.savedAt;
          this.source = 'current';
          this.missingAssetIds = verified.missingAssetIds;
          this.lastError = verified.missingAssetIds.length
            ? `Project loaded with ${verified.missingAssetIds.length} missing asset(s).`
            : null;
          return {
            payload: current.payload,
            revision: current.revision,
            savedAt: current.savedAt,
            source: 'current',
            missingAssetIds: verified.missingAssetIds,
          };
        }
      }
      const recoveries = await this.getRecoveryRecords();
      for (const recovery of recoveries) {
        const verified = await this.verifyProjectRecord(recovery);
        if (!verified) continue;
        this.revision = recovery.revision;
        this.savedAt = recovery.savedAt;
        this.source = 'recovery';
        this.missingAssetIds = verified.missingAssetIds;
        this.lastError = 'The active project was invalid; a recovery revision was loaded.';
        return {
          payload: recovery.payload,
          revision: recovery.revision,
          savedAt: recovery.savedAt,
          source: 'recovery',
          missingAssetIds: verified.missingAssetIds,
        };
      }
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : String(error);
    }
    return null;
  }

  async loadManualProject(): Promise<LoadedProject | null> {
    try {
      const manual = await this.getManualRecord();
      if (!manual) return null;
      const verified = await this.verifyProjectRecord(manual);
      if (!verified) {
        this.lastError = 'The protected manual save failed integrity verification.';
        return null;
      }
      this.revision = manual.revision;
      this.savedAt = manual.savedAt;
      this.source = 'manual';
      this.missingAssetIds = verified.missingAssetIds;
      this.lastError = verified.missingAssetIds.length
        ? `Manual save loaded with ${verified.missingAssetIds.length} missing asset(s).`
        : null;
      return {
        payload: manual.payload,
        revision: manual.revision,
        savedAt: manual.savedAt,
        source: 'manual',
        missingAssetIds: verified.missingAssetIds,
      };
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : String(error);
      return null;
    }
  }

  async backupLegacyPayload(payload: any) {
    if (!payload || payload.schema !== 'youtopy.lab-island/1.0') return;
    if (!readLocalStorage(LEGACY_PROJECT_BACKUP_KEY)) {
      // The original legacy key remains intact until the verified database
      // migration commits, even if this optional extra copy cannot be written.
      writeLocalStorage(LEGACY_PROJECT_BACKUP_KEY, JSON.stringify(payload));
    }
  }

  async getReferencedAssets(payload: any) {
    const records: PersistedAssetRecord[] = [];
    for (const reference of assetReferencesFromPayload(payload)) {
      const record = await this.getAsset(reference.assetId);
      if (record) records.push(record);
    }
    return records;
  }

  async getSnapshot(): Promise<ProjectPersistenceSnapshot> {
    let recoveryRevisionCount = 0;
    let assetCount = 0;
    let manualRecord: StoredProjectRecord | null = null;
    try {
      const database = await this.openDatabase();
      const transaction = database.transaction(['assets', 'revisions', MANUAL_PROJECT_STORE], 'readonly');
      const completed = transactionComplete(transaction);
      [recoveryRevisionCount, assetCount, manualRecord] = await Promise.all([
        requestResult(transaction.objectStore('revisions').index('projectId').count(ACTIVE_PROJECT_ID)),
        requestResult(transaction.objectStore('assets').count()),
        requestResult(transaction.objectStore(MANUAL_PROJECT_STORE).get(ACTIVE_PROJECT_ID))
          .then((record) => record ?? null),
      ]);
      await completed;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : String(error);
    }
    return {
      schema: PROJECT_SCHEMA_V2,
      revision: this.revision,
      savedAt: this.savedAt,
      source: this.source,
      recoveryRevisionCount,
      manualSaveAvailable: manualRecord !== null,
      manualSaveRevision: manualRecord?.revision ?? 0,
      manualSavedAt: manualRecord?.savedAt ?? null,
      assetCount,
      missingAssetIds: [...this.missingAssetIds],
      persistentStorageGranted: this.persistentStorageGranted,
      lastError: this.lastError,
    };
  }
}
