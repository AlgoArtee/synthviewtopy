import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5178';
const output = process.env.AUDIT_OUTPUT ?? 'output/environment-camera';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, channel: 'msedge', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const report = { checks: [], errors: [], screenshots: [] };
let page;
const check = (condition, name) => { assert.ok(condition, name); report.checks.push(name); console.log(`PASS ${name}`); };
const capture = async name => { await page.screenshot({ path: `${output}/${name}.png` }); report.screenshots.push(name); };
const monitor = target => { target.setDefaultTimeout(120000); target.on('pageerror', e => report.errors.push(e.message)); };
const state = () => page.evaluate(() => window.labIsland.getEnvironmentSnapshot());
const menu = async () => { if (await page.locator('#island-menu-toggle').getAttribute('aria-expanded') !== 'true') await page.locator('#island-menu-toggle').click(); };
const settle = () => page.evaluate(() => { window.labIsland.update(1); window.labIsland.render(); });
try {
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } }); monitor(page);
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.labIsland && document.querySelector('#loading-screen')?.classList.contains('done'));
  console.log('Island ready');
  await menu();
  const options = await page.locator('#env-weather option').evaluateAll(nodes => nodes.map(n => ({ value: n.value, text: n.textContent })));
  check(options.length === 10 && options.some(o => o.value === 'snow') && options.some(o => o.value === 'cloudy'), 'Ten weather choices, including explicit Snow and Overcast');
  check(options.filter(o => o.value.startsWith('academic-')).map(o => o.text).join('|') === 'After rain|Soft overcast|Drizzle|Dense fog', 'Academic labels do not imply season or time');
  const failures = await page.evaluate(() => {
    const w = window.labIsland, failures = [];
    for (const season of ['spring', 'summer', 'autumn', 'winter']) {
      w.setSeason(season);
      for (const time of ['sunrise', 'noon', 'sunset', 'night']) {
        w.setTimeOfDay(time);
        for (const weather of Array.from(document.querySelector('#env-weather').options, o => o.value)) {
          w.setWeather(weather); const s = w.getEnvironmentSnapshot();
          if (s.season !== season || s.timeOfDay !== time || s.weather !== weather) failures.push([season, time, weather]);
          if ((weather === 'rain' && s.precipitation !== 'rain') || (weather === 'snow' && s.precipitation !== 'snow')) failures.push(['precipitation', season, weather]);
        }
      }
    }
    return failures;
  });
  check(failures.length === 0, 'All 160 runtime combinations preserve the three selections');
  for (const season of ['spring', 'summer', 'autumn', 'winter']) {
    await page.locator('#env-season').selectOption(season);
    await page.locator('#env-time').selectOption('noon');
    await page.locator('#env-weather').selectOption('clear');
    await page.locator('#island-menu-close').click(); await settle();
    report[season] = await state(); await capture(`island-${season}-noon`); await menu();
  }
  check(report.summer.targets.sun > report.winter.targets.sun * 1.8, 'Seasonal daylight strength and noon elevation differ');
  const before = await state();
  for (const option of options) {
    await page.locator('#env-weather').selectOption(option.value);
    const current = await state();
    check(current.season === before.season && current.timeOfDay === before.timeOfDay, `${option.text} keeps winter/noon`);
  }
  await page.locator('#env-weather').selectOption('rain'); await settle();
  check((await state()).precipitation === 'rain' && (await state()).precipitationVisible, 'Winter rain is visible rain');
  await page.locator('#env-weather').selectOption('snow'); await page.locator('#env-season').selectOption('summer'); await settle();
  check((await state()).precipitation === 'snow' && (await state()).precipitationVisible, 'Summer snow is visible snow');
  await capture('island-summer-snow-menu');
  await page.locator('#env-time').selectOption('night'); await page.locator('#env-weather').selectOption('academic-foggy-night');
  await page.locator('#island-menu-close').click(); await settle(); await capture('island-summer-dense-fog-night');
  const batched = await page.evaluate(() => {
    const w = window.labIsland;
    const colors = () => {
      const result = {};
      w.scene.traverse(o => {
        if (!o.userData.gpuRuntimeBatch || !o.geometry?.getAttribute('color')) return;
        const a = o.geometry.getAttribute('color');
        let r = 0, g = 0, b = 0;
        for (let i = 0; i < a.count; i++) { r += a.getX(i); g += a.getY(i); b += a.getZ(i); }
        result[o.uuid] = [r, g, b];
      }); return result;
    };
    w.setSeason('summer'); const summer = colors(); w.setSeason('winter'); const winter = colors(); w.setSeason('summer'); const restored = colors();
    const changed = Object.keys(summer).filter(id => JSON.stringify(summer[id]) !== JSON.stringify(winter[id]));
    return { changed: changed.length, restored: changed.every(id => JSON.stringify(summer[id]) === JSON.stringify(restored[id])) };
  });
  check(batched.changed > 0 && batched.restored, 'Batched colors change for winter and restore exactly to summer');
  await menu(); await page.locator('#env-time').selectOption('sunrise'); await page.locator('#env-weather').selectOption('snow');
  const saved = await state();
  await page.evaluate(async () => { await window.labIsland.saveProjectToLocalStorage(true); });
  await page.locator('#env-weather').selectOption('academic-rainy-dusk');
  const undo = await page.evaluate(() => window.labIsland.undo());
  check(undo && (await state()).weather === 'snow', 'Undo restores independent snow selection');
  await page.locator('#redo-action').click();
  check((await state()).weather === 'academic-rainy-dusk', 'Redo restores independent drizzle selection');
  await page.locator('#undo-action').click();
  await page.evaluate(async () => { window.labIsland.setSeason('winter'); window.labIsland.setTimeOfDay('night'); await window.labIsland.restoreSavedCheckpoint(); });
  check((await state()).season === saved.season && (await state()).timeOfDay === saved.timeOfDay && (await state()).weather === saved.weather, 'Checkpoint restores the exact environment combination');
  await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.labIsland && document.querySelector('#loading-screen')?.classList.contains('done'));
  check((await state()).season === saved.season && (await state()).timeOfDay === saved.timeOfDay && (await state()).weather === saved.weather, 'Reload preserves independent selections');
  await page.evaluate(() => { const w = window.labIsland; w.setWeather('clear'); w.setTimeOfDay('noon'); w.setMode('walk'); });
  const camera = () => page.evaluate(() => { const w = window.labIsland; return { fov: w.camera.fov, requested: w.camera.userData.requestedFieldOfView, aspect: w.camera.aspect, position: w.camera.position.toArray(), rotation: w.camera.quaternion.toArray(), matrix: w.camera.projectionMatrix.elements.slice() }; });
  const initialCamera = await camera(); check(initialCamera.requested === 45, 'Island Walk uses the natural 45-degree lens');
  await page.keyboard.down('w'); await page.waitForTimeout(500); await page.keyboard.up('w');
  check(JSON.stringify((await camera()).matrix) === JSON.stringify(initialCamera.matrix), 'Walking keeps the projection fixed');
  await page.locator('canvas').first().click({ position: { x: 800, y: 450 } }); await page.mouse.move(920, 500, { steps: 8 }); await page.keyboard.press('Escape');
  check(JSON.stringify((await camera()).matrix) === JSON.stringify(initialCamera.matrix), 'Island turning keeps the projection fixed');
  await settle(); await capture('island-walk-natural');
  for (const viewport of [{ width: 2100, height: 900 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport); await page.waitForTimeout(100);
    const c = await camera(), horizontal = 2 * Math.atan(Math.tan(c.fov * Math.PI / 360) * c.aspect) * 180 / Math.PI;
    check(c.requested === 45 && horizontal <= 80 + 1e-8, `Island lens stays bounded at ${viewport.width}x${viewport.height}`);
  }
  const legacy = await page.evaluate(() => { const w = window.labIsland, payload = w.takeSnapshotPayload(); delete payload.editor.camera.requestedFieldOfView; payload.editor.camera.fieldOfView = 55; w.loadProject(payload); return w.camera.userData.requestedFieldOfView; });
  check(legacy === 45, 'Legacy standard Walk lens migrates to 45 degrees');
  await page.evaluate(() => window.labIsland.enterSyntheticShore()); await page.waitForFunction(() => !!window.labIsland.syntheticShore);
  const shore = await page.evaluate(() => window.labIsland.syntheticShore.getSnapshot());
  check(shore.camera.requestedFieldOfView === 45, 'Synthetic Shore uses the shared lens'); await capture('shore-natural');
  await page.close();

  page = await browser.newPage({ viewport: { width: 1600, height: 900 } }); monitor(page);
  await page.route('**/src/apartments/room.ts*', async route => {
    const response = await route.fetch(); const body = await response.text();
    assert.ok(body.includes('const camera = new THREE.PerspectiveCamera('));
    await route.fulfill({ response, body: body.replace('const camera = new THREE.PerspectiveCamera(', 'const camera = window.__cameraAudit = new THREE.PerspectiveCamera(') });
  });
  await page.goto(`${base}/room.html?id=os-city-apartment`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.render_game_to_text && JSON.parse(window.render_game_to_text()).ready);
  const roomState = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
  check((await roomState()).look.requestedFieldOfView === 45, 'Apartment uses the natural 45-degree lens');
  await page.keyboard.press('h'); await capture('apartment-natural');
  const matrix = await page.evaluate(() => window.__cameraAudit.projectionMatrix.elements.slice());
  await page.mouse.move(900, 500); await page.mouse.down(); await page.mouse.move(1030, 550, { steps: 8 }); await page.mouse.up();
  const turned = await roomState();
  check(JSON.stringify(await page.evaluate(() => window.__cameraAudit.projectionMatrix.elements.slice())) === JSON.stringify(matrix) && turned.look.verticalShift === 0 && turned.look.roll === 0, 'Apartment free look preserves centered projection without roll');
  await capture('apartment-natural-turned');
  await page.keyboard.down('w'); await page.waitForTimeout(500); await page.keyboard.up('w');
  check((await roomState()).look.requestedFieldOfView === 45, 'Apartment movement preserves requested lens');
  await page.mouse.wheel(0, 1000); await page.waitForTimeout(100);
  check((await roomState()).look.requestedFieldOfView === 55 && (await roomState()).look.horizontalFieldOfView <= 80 + 1e-8, 'Zoom out is bounded');
  for (const viewport of [{ width: 2100, height: 900 }, { width: 390, height: 844 }, { width: 1600, height: 900 }]) {
    await page.setViewportSize(viewport); await page.waitForTimeout(100);
    const look = (await roomState()).look;
    check(look.requestedFieldOfView === 55 && look.horizontalFieldOfView <= 80 + 1e-8, `Apartment resize preserves zoom at ${viewport.width}x${viewport.height}`);
  }
  await page.mouse.wheel(0, -1000); await page.waitForTimeout(100);
  check((await roomState()).look.requestedFieldOfView === 30, 'Zoom in remains available');
  await page.setViewportSize({ width: 390, height: 844 }); await capture('apartment-portrait');
  check(report.errors.length === 0, 'No browser exceptions');
} catch (error) {
  report.failure = error.stack ?? String(error);
  if (page && !page.isClosed()) await capture('failure').catch(() => {});
} finally {
  await writeFile(`${output}/results.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
assert.equal(report.failure, undefined, report.failure);
console.log(JSON.stringify({ passed: true, checks: report.checks.length, screenshots: report.screenshots.length, output }));
