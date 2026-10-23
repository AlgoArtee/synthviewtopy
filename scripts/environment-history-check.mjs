import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const output = 'output/environment-camera/history'; await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, channel: 'msedge', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }); page.setDefaultTimeout(120000);
const report = { checks: [], errors: [] }; page.on('pageerror', e => report.errors.push(e.message));
const check = name => { report.checks.push(name); console.log(`PASS ${name}`); };
const state = () => page.evaluate(() => { const s = window.labIsland.getEnvironmentSnapshot(); return [s.season, s.timeOfDay, s.weather, s.precipitation]; });
try {
  await page.goto('http://127.0.0.1:5178', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.labIsland && document.querySelector('#loading-screen')?.classList.contains('done'));
  const orders = await page.evaluate(() => {
    const w = window.labIsland, results = [];
    for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
      w.setSeason('winter'); w.setTimeOfDay('night'); w.setWeather('snow');
      const actions = [() => w.setSeason('spring'), () => w.setTimeOfDay('sunrise'), () => w.setWeather('academic-rainy-dusk')];
      order.forEach(index => actions[index]());
      const s = w.getEnvironmentSnapshot(); results.push([s.season, s.timeOfDay, s.weather, s.precipitation, s.targets]);
    }
    return results;
  });
  orders.forEach(result => assert.deepEqual(result, orders[0])); check('All six selection orders produce the same resolved environment');
  await page.locator('#island-menu-toggle').click();
  await page.locator('#env-season').selectOption('summer'); await page.locator('#env-time').selectOption('noon'); await page.locator('#env-weather').selectOption('snow');
  const original = await state();
  await page.locator('#env-weather').selectOption('academic-foggy-night'); const changed = await state();
  await page.locator('#undo-action').click(); assert.deepEqual(await state(), original); check('Undo restores summer/noon/snow');
  await page.locator('#redo-action').click(); assert.deepEqual(await state(), changed); check('Redo restores summer/noon/dense fog');
  assert.equal(await page.locator('#env-season').inputValue(), 'summer'); assert.equal(await page.locator('#env-time').inputValue(), 'noon'); assert.equal(await page.locator('#env-weather').inputValue(), 'academic-foggy-night'); check('History synchronizes all selectors');
  await page.locator('#undo-action').click(); await page.locator('#env-weather').selectOption('rain');
  assert.equal(await page.locator('#redo-action').isDisabled(), true); check('A new selection clears redo history');
  await page.locator('#island-menu-close').click(); await page.keyboard.press('Control+z'); assert.deepEqual(await state(), original);
  await page.keyboard.press('Control+Shift+z'); assert.equal((await state())[2], 'rain'); check('Keyboard undo and redo restore environment settings');
  await page.keyboard.press('4'); await page.setViewportSize({ width: 2560, height: 720 });
  await page.waitForTimeout(150);
  const lens = await page.evaluate(async () => { const w = window.labIsland; await w.saveProjectToLocalStorage(true); return w.takeSnapshotPayload().editor.camera; });
  assert.equal(lens.requestedFieldOfView, 45); assert.ok(lens.fieldOfView < 45); check('Wide-screen save stores requested and effective lenses separately');
  await page.setViewportSize({ width: 1280, height: 800 }); await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.labIsland && document.querySelector('#loading-screen')?.classList.contains('done'));
  const restored = await page.evaluate(() => [window.labIsland.camera.userData.requestedFieldOfView, window.labIsland.camera.fov]);
  assert.deepEqual(restored, [45, 45]); check('Reload on a narrower display restores requested zoom');
  await page.setViewportSize({ width: 390, height: 844 }); await page.locator('#island-menu-toggle').click();
  await page.locator('#env-weather').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${output}/mobile-environment.png` });
  const bounds = await page.locator('#env-weather').boundingBox(); assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 390); check('Mobile selectors fit the viewport');
  assert.deepEqual(report.errors, []);
} catch (error) { report.failure = error.stack ?? String(error); }
finally { await writeFile(`${output}/results.json`, JSON.stringify(report, null, 2)); await browser.close(); }
assert.equal(report.failure, undefined, report.failure);
console.log(JSON.stringify({ passed: true, checks: report.checks.length }));
