import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5178';
const output = process.env.AUDIT_OUTPUT ?? 'output/app-audit';
const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROME_EXECUTABLE ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const results = [];
const vectors = ['', 'abc', 'Climate ☀️ / 冬', 'x'.repeat(1000000)].map(text => ({ text, hash: createHash('sha256').update(text).digest('hex') }));
await mkdir(output, { recursive: true });
try {
  // Exercise native Web Crypto and the identical non-secure-context fallback.
  for (const fallback of [false, true]) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/__persistence_test__', route => route.fulfill({ contentType: 'text/html', body: '<title>Persistence regression</title>' }));
    await page.goto(`${base}/__persistence_test__`);
    const checks = await page.evaluate(async ({ fallback, vectors }) => {
      if (fallback) Object.defineProperty(crypto, 'subtle', { value: undefined });
      const { ProjectPersistenceStore, PROJECT_SCHEMA_V2, sha256Text, sha256Blob } = await import('/src/persistence/ProjectPersistence.ts');
      const checks = [];
      const check = (condition, name) => { if (!condition) throw new Error(name); checks.push(name); };
      for (const vector of vectors) {
        check(await sha256Text(vector.text) === vector.hash, `SHA-256 text ${vector.text.length}`);
        check(await sha256Blob(new Blob([vector.text])) === vector.hash, `SHA-256 blob ${vector.text.length}`);
      }
      const store = new ProjectPersistenceStore();
      const other = new ProjectPersistenceStore();
      const payload = (n, assets = []) => ({ schema: PROJECT_SCHEMA_V2, objects: [{ id: 'test', value: n }], assets, editor: { season: 'winter' } });
      const requestValue = request => new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
      const db = await store.openDatabase();
      const mutate = (name, key, fn) => new Promise((resolve, reject) => {
        const tx = db.transaction(name, 'readwrite');
        const collection = tx.objectStore(name);
        const req = collection.get(key);
        req.onsuccess = () => collection.put(fn(req.result));
        tx.oncomplete = resolve; tx.onabort = tx.onerror = () => reject(tx.error);
      });
      await store.saveProject(payload('manual'), { manual: true });
      const originalGetAll = IDBIndex.prototype.getAll;
      IDBIndex.prototype.getAll = function () { throw new Error('Save/snapshot must not read recovery payloads'); };
      const started = performance.now();
      const saved = await Promise.all(Array.from({ length: 24 }, (_, n) => (n % 2 ? store : other).saveProject(payload(n))));
      check(new Set(saved.map(save => save.revision)).size === 24, 'Concurrent writers receive unique revisions');
      const snapshot = await store.getSnapshot();
      check(snapshot.recoveryRevisionCount === 10, 'Recovery history stays bounded at ten');
      check(snapshot.manualSaveRevision === 1, 'Autosaves preserve manual checkpoint');
      const batchMs = performance.now() - started;
      IDBIndex.prototype.getAll = originalGetAll;
      const current = await store.loadProject();
      check(current.revision === 25, 'Latest concurrent commit loads');
      await mutate('projects', 'default', record => ({ ...record, checksum: 'corrupt' }));
      const recovered = await store.loadProject();
      check(recovered.source === 'recovery' && recovered.revision === 25, 'Corrupt current falls back to verified recovery');
      const asset = await store.putAsset(new Blob(['test mesh']), 'mesh.obj');
      await store.saveProject(payload('asset', [asset]));
      const goodRevision = (await store.getSnapshot()).revision;
      await mutate('assets', asset.assetId, record => ({ ...record, blob: new Blob(['bad mesh!']) }));
      let rejected = false;
      try { await store.saveProject(payload('bad', [asset])); } catch { rejected = true; }
      check(rejected && (await store.getSnapshot()).revision === goodRevision, 'Corrupt assets cannot overwrite a good revision');
      await store.putAsset(new Blob(['test mesh']), 'mesh.obj');
      const originalTransaction = IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction = function (names, mode, ...rest) {
        if (mode === 'readwrite') throw new DOMException('Storage full (test)', 'QuotaExceededError');
        return originalTransaction.call(this, names, mode, ...rest);
      };
      rejected = false;
      try { await store.saveProject(payload('quota')); } catch { rejected = true; }
      IDBDatabase.prototype.transaction = originalTransaction;
      check(rejected && (await store.loadProject()).revision === goodRevision, 'Storage failure preserves last good save');
      await store.saveProject(payload('retry'));
      check((await store.loadProject()).payload.objects[0].value === 'retry', 'Queue recovers after failed write');
      const lateSave = store.saveProject(payload('before reset'));
      await store.clearProjectDocuments(); await lateSave;
      check(await store.loadProject() === null, 'Reset waits for pending saves then clears working state');
      check((await store.loadManualProject()).payload.objects[0].value === 'manual', 'Reset preserves protected manual save');
      check((await store.getAsset(asset.assetId)) !== null, 'Reset preserves imported files');
      const retryStore = new ProjectPersistenceStore();
      const originalOpen = indexedDB.open.bind(indexedDB);
      indexedDB.open = () => { throw new DOMException('Temporarily unavailable', 'UnknownError'); };
      try { await retryStore.saveProject(payload('open fails')); } catch { /* Expected */ }
      indexedDB.open = originalOpen;
      await retryStore.saveProject(payload('open retry'));
      check((await retryStore.loadProject()).payload.objects[0].value === 'open retry', 'Database can reopen after transient failure');
      if (fallback) {
        Object.defineProperty(crypto, 'randomUUID', { value: undefined });
        const { createOsCityAmbience } = await import('/src/apartments/osCityAmbience.ts');
        const audio = createOsCityAmbience(() => {}, 'rain');
        const wave = new ArrayBuffer(44 + 16000 * 2), view = new DataView(wave);
        const label = (offset, value) => [...value].forEach((char, i) => view.setUint8(offset + i, char.charCodeAt(0)));
        label(0, 'RIFF'); view.setUint32(4, wave.byteLength - 8, true); label(8, 'WAVE'); label(12, 'fmt ');
        view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
        view.setUint32(24, 8000, true); view.setUint32(28, 16000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
        label(36, 'data'); view.setUint32(40, 32000, true);
        await audio.upload(new File([wave], 'audit.wav', { type: 'audio/wav' }));
        const audioState = audio.getSnapshot();
        check(audioState.uploadCount === 1 && audioState.custom && audioState.uploadStorage.state === 'ready', 'Apartment audio upload works without secure-context UUID API');
        audio.dispose();
      }
      db.close(); (await other.openDatabase()).close(); (await retryStore.openDatabase()).close();
      return { checks, batchMs, secureContext: isSecureContext, nativeDigest: !!crypto.subtle };
    }, { fallback, vectors });
    assert.deepEqual(errors, []);
    results.push({ fallback, ...checks, errors });
    console.log(JSON.stringify({ fallback, passed: checks.checks.length, batchMs: checks.batchMs }));
    await context.close();
  }
  await writeFile(`${output}/persistence.json`, JSON.stringify(results, null, 2));
} finally { await browser.close(); }
