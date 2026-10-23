import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const base = process.env.BASE_URL ?? 'http://127.0.0.1:5178';
const output = process.env.AUDIT_OUTPUT ?? 'output/app-audit/rooms';
await mkdir(output, { recursive: true });
const server = await chromium.launchServer({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROME_EXECUTABLE ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const browser = await chromium.connect(server.wsEndpoint());
const deadline = setTimeout(() => { console.error('Room audit exceeded its time limit'); void server.kill(); }, 240000);
const report = [];
try {
  for (const [name, path, expectedModule] of [
    ['north-city-directory', '/north-city.html'],
    ['apartments-directory', '/apartments.html'],
    ['styled', '/room.html?id=room-001', 'styledRoom'],
    ['liminette', '/liminette.html', 'liminetteRoom'],
    ['community', '/room.html?id=lux-umbrarum-community-room', 'communityRoom'],
    ['pool', '/room.html?id=lux-umbrarum-pool-commons', 'poolCommons'],
    ['city', '/room.html?id=os-city-apartment', 'osCityApartment'],
    ['unknown', '/room.html?id=not-a-room'],
  ]) {
    if (process.env.ROOM_AUDIT_SCENE && !process.env.ROOM_AUDIT_SCENE.split(',').includes(name)) continue;
    const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
    page.setDefaultTimeout(30000);
    console.log(`${name}: opening`);
    if (process.env.ROOM_AUDIT_DIAGNOSTICS) {
      await page.route('**/src/apartments/room.ts*', async route => {
        const response = await route.fetch();
        const body = (await response.text())
          .replace('const room = createRoom(definition);', 'console.log("AUDIT: constructing room"); const room = createRoom(definition); console.log("AUDIT: room constructed");')
          .replace('await room.ready;', 'console.log("AUDIT: loading textures"); await room.ready; console.log("AUDIT: textures ready");')
          .replace('const rendering = createRoomRendering(renderer, room.scene, camera);', 'console.log("AUDIT: rendering setup"); const rendering = createRoomRendering(renderer, room.scene, camera); console.log("AUDIT: rendering ready");');
        await route.fulfill({ response, body });
      });
      page.on('console', message => { if (message.text().startsWith('AUDIT:')) console.log(message.text()); });
    }
    const errors = [], modules = new Set();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(`${message.text()} ${message.location().url}`); });
    page.on('response', response => { if (response.status() >= 400) console.log(`${name}: HTTP ${response.status()} ${response.url()}`); });
    page.on('request', request => { const match = request.url().match(/\/src\/apartments\/([^/?]+)\.ts/); if (match) modules.add(match[1]); });
    const started = performance.now();
    await page.goto(`${base}${path}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    let state = null;
    if (expectedModule) {
      await page.waitForFunction(() => window.render_game_to_text && JSON.parse(window.render_game_to_text()).ready, null, { timeout: 180000 });
      console.log(`${name}: ready`);
      state = await page.evaluate(() => JSON.parse(window.render_game_to_text()));
      assert.equal(await page.locator('#apartment-viewport canvas').count(), 1);
      for (const scene of ['styledRoom', 'liminetteRoom', 'communityRoom', 'poolCommons', 'osCityApartment']) {
        assert.equal(modules.has(scene), scene === expectedModule, `${name}: requested scene code only (${scene})`);
      }
      await page.keyboard.press('w');
      await page.evaluate(() => window.advanceTime?.(100));
      await page.screenshot({ path: `${output}/${name}.png` });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('#room-menu-toggle').click();
      assert(await page.locator('#room-menu').isVisible());
      await page.keyboard.press('Escape');
    } else if (name === 'unknown') {
      await page.waitForFunction(() => window.render_game_to_text && JSON.parse(window.render_game_to_text()).error === 'unknown-room');
      assert.equal(modules.has('osCityApartment'), false);
    } else {
      assert(await page.locator('a[href*="room.html"],a[href*="liminette.html"]').count() > 0);
      assert.equal(modules.has('osCityApartment'), false);
    }
    assert.deepEqual(errors, []);
    const result = { name, path, elapsedMs: performance.now() - started, modules: [...modules], state, errors };
    report.push(result); await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ name, passed: true, elapsedMs: result.elapsedMs }));
    await page.close();
  }
} finally { clearTimeout(deadline); await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2)); await server.kill(); }
