import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5178';
const output = process.env.AUDIT_OUTPUT ?? 'output/app-audit';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROME_EXECUTABLE ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.setDefaultTimeout(120000);
const errors = [], checks = [], samples = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
const ready = async () => { await page.waitForFunction(() => window.labIsland && document.querySelector('#loading-screen')?.classList.contains('done')); await page.evaluate(() => window.labIsland.ready); };
const snapshot = () => page.evaluate(() => window.labIsland.getPersistenceSnapshot());
async function reload() { const t = performance.now(); await page.reload({ waitUntil: 'domcontentloaded' }); await ready(); return performance.now() - t; }
async function openMenu() { if (await page.locator('#island-menu-toggle').getAttribute('aria-expanded') !== 'true') await page.locator('#island-menu-toggle').click(); }
// Count real scene construction calls, without changing their behavior.
await page.route('**/src/world/IslandWorld.ts*', async route => {
  const response = await route.fetch();
  await route.fulfill({ response, body: `${await response.text()}\nconst auditBuild = IslandWorld.prototype.initializeProgressiveWorld; IslandWorld.prototype.initializeProgressiveWorld = function (...args) { window.__auditBuildCount = (window.__auditBuildCount || 0) + 1; return auditBuild.apply(this, args); };` });
});
try {
  const started = performance.now();
  await page.goto(base, { waitUntil: 'domcontentloaded' }); await ready();
  const initialReadyMs = performance.now() - started;
  await openMenu();
  // Use the actual selects and let the debounced autosave run after each change.
  for (const [selector, values] of [
    ['#env-weather', ['clear', 'rain', 'fog', 'storm', 'academic-autumn', 'academic-overcast', 'academic-rainy-dusk', 'academic-foggy-night']],
    ['#env-season', ['spring', 'summer', 'autumn', 'winter']],
    ['#env-time', ['noon', 'sunrise', 'sunset', 'night']],
  ]) {
    for (const value of values) {
      const previous = (await snapshot()).revision;
      await page.locator(selector).selectOption(value);
      await page.waitForFunction(revision => window.labIsland.getPersistenceSnapshot().revision > revision, previous);
      assert.equal((await snapshot()).lastError, null);
      checks.push(`${selector}=${value} autosaved`);
    }
  }
  await page.screenshot({ path: `${output}/island-environment.png` });
  // A shared unnamed green material must return to its original color, too.
  const seasonal = await page.evaluate(async () => {
    const world = window.labIsland;
    let template;
    world.scene.traverse(node => { if (!template && node.type === 'Mesh' && node.material?.isMeshStandardMaterial && node.geometry.attributes.position.count < 1000) template = node; });
    const mesh = template.clone();
    const material = template.material.clone(); material.userData = {}; material.name = ''; material.color.set('#207b30');
    const geometry = template.geometry.clone(); mesh.geometry = geometry; mesh.material = material;
    mesh.name = 'audit unnamed green material'; world.scene.add(mesh);
    const original = material.color.getHex();
    world.setSeason('winter'); const winter = material.color.getHex();
    world.setSeason('summer'); const summer = material.color.getHex();
    mesh.removeFromParent(); material.dispose(); geometry.dispose();
    return { original, winter, summer };
  });
  assert.equal(seasonal.original, seasonal.summer); assert.notEqual(seasonal.original, seasonal.winter);
  checks.push('Winter → summer restores unnamed foliage');
  const manual = await page.evaluate(async () => {
    const world = window.labIsland;
    world.setWeather('rain'); world.setSeason('winter'); world.setTimeOfDay('sunrise');
    const id = 'entry-logistics-building-e2';
    const previous = world.getObjectState(id);
    world.setObjectPosition(id, 'x', previous.position.x + 12);
    const imported = await world.importFiles([new File(['o audit\nv 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n'], 'audit.obj')]);
    const glb = await world.createUnrealPlaceholderGlb(imported[0].id);
    const saved = await world.saveProjectToLocalStorage(true);
    return { id, moved: world.getObjectState(id), importedId: imported[0].id, saved, glbBytes: glb.byteLength };
  });
  assert(manual.glbBytes > 100); checks.push('Lazy OBJ import and GLB export');
  const savedReadyMs = await reload();
  const restored = await page.evaluate(({ id, importedId }) => ({
    builds: window.__auditBuildCount, state: window.labIsland.getObjectState(id), imported: !!window.labIsland.getDefinition(importedId),
    editor: window.labIsland.takeSnapshotPayload().editor, persistence: window.labIsland.getPersistenceSnapshot(),
  }), manual);
  assert.equal(restored.builds, 1); assert.deepEqual(restored.state.position, manual.moved.position); assert(restored.imported);
  assert.equal(restored.editor.weather, 'rain'); assert.equal(restored.editor.season, 'winter'); assert.equal(restored.editor.timeOfDay, 'sunrise');
  checks.push('Saved project hydrates one authored build, with transforms/imports/environment intact');
  const quota = await page.evaluate(async () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) { if (key === 'youtopy_saved_project') throw new DOMException('test full', 'QuotaExceededError'); return original.call(this, key, value); };
    try { window.labIsland.setTimeOfDay('noon'); return await window.labIsland.saveProjectToLocalStorage(false); }
    finally { Storage.prototype.setItem = original; }
  });
  assert.equal(quota.lastError, null); assert(quota.compatibilityWarning); assert(quota.revision > manual.saved.revision);
  checks.push('Full optional mirror cannot invalidate database commit');
  await page.addInitScript(() => { Storage.prototype.getItem = () => { throw new DOMException('test denied', 'SecurityError'); }; });
  await reload();
  assert.equal(await page.evaluate(() => window.labIsland.takeSnapshotPayload().editor.timeOfDay), 'noon');
  checks.push('Blocked local-storage reads do not prevent loading verified project');
  for (const mode of ['plan', 'walk', 'edit', 'explore']) {
    await openMenu(); await page.locator(`.mode[data-mode="${mode}"]`).click();
    await page.waitForTimeout(500);
    const stats = await page.evaluate(() => ({ mode: window.labIsland.getMode(), stats: window.labIsland.getSceneStatistics() }));
    assert.equal(stats.mode, mode); samples.push(stats);
    checks.push(`${mode} mode renders`);
  }
  await page.evaluate(() => { window.labIsland.setWeather('clear'); window.labIsland.setSeason('summer'); window.labIsland.setTimeOfDay('noon'); window.labIsland.overview(); });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.labIsland.advanceTime(6000));
  await page.screenshot({ path: `${output}/island-overview.png` });
  await page.setViewportSize({ width: 390, height: 844 }); await openMenu();
  assert(await page.locator('#island-menu').isVisible());
  await page.locator('#env-weather').selectOption('rain');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${output}/island-mobile.png` });
  checks.push('Mobile environment control works');
  assert.deepEqual(errors, []);
  const report = { base, initialReadyMs, savedReadyMs, checks, manual, restored, quota, samples, errors };
  await writeFile(`${output}/island.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ passed: checks.length, initialReadyMs, savedReadyMs, errors }));
} finally { await browser.close(); }
