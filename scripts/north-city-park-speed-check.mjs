import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const output = process.env.CITY_OUTPUT ?? 'output/north-city-park-speed/validation';
await mkdir(output, { recursive: true });
const report = { checks: [], errors: [], rates: [] };
const check = (pass, name, evidence) => {
  report.checks.push({ pass: !!pass, name, evidence });
  assert.ok(pass, name);
  console.log('PASS ' + name);
};
const browser = await chromium.launch({ headless: true, channel: 'msedge', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
page.setDefaultTimeout(60000);
page.on('pageerror', e => report.errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') report.errors.push(m.text()); });
await page.route('**/src/apartments/room.ts*', async route => {
  const response = await route.fetch();
  await route.fulfill({ response, body: (await response.text()).replace('await room.ready;', 'await room.ready; window.__qaRoom=room;') });
});
await page.route('**/src/apartments/osCityTreeStreams.ts*', async route => {
  const response = await route.fetch();
  await route.fulfill({ response, body: (await response.text()).replace('shader.uniforms.treeStreamTime = time;', 'shader.uniforms.treeStreamTime = time; window.__qaParkShader=shader;') });
});
const ready = () => page.waitForFunction(() => window.render_game_to_text && JSON.parse(window.render_game_to_text()).ready, null, { timeout: 240000 });
const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
const show = async () => { if ((await state()).controlsCollapsed) await page.locator('#city-controls-toggle').click(); };
const hide = async () => { if (!(await state()).controlsCollapsed) await page.locator('#city-controls-toggle').click(); };
const park = page.getByLabel('Data Park stream speed', { exact: true });
async function setSpeed(selector, speed) {
  await show();
  const phase = await page.locator(selector).evaluate((input, value) => {
    const before = window.__qaParkShader.uniforms.treeStreamTime.value;
    input.value = String(value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return { before, after: window.__qaParkShader.uniforms.treeStreamTime.value };
  }, speed);
  check(phase.before === phase.after, `Changing ${selector} to ${speed} preserves the rendered park phase`, phase);
}
async function sampleMotion() {
  return page.evaluate(async () => {
    const read = () => {
      const s = JSON.parse(window.render_game_to_text()), trees = s.balconyExterior.garden.trees;
      const garden = window.__qaRoom.scene.getObjectByName('Circuit Garden · southern balcony park');
      return {
        stream: window.__qaParkShader.uniforms.treeStreamTime.value,
        grove: trees.animationTime, crowns: trees.crownSparkles.animationTime,
        plaza: s.balconyExterior.life.stream.elapsedSeconds,
        petals: Array.from(garden.getObjectByName('Data Park · drifting pink petals').instanceMatrix.array.slice(0, 16)),
      };
    };
    const before = read();
    await new Promise(resolve => setTimeout(resolve, 750));
    return { before, after: read() };
  });
}
try {
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment', { waitUntil: 'domcontentloaded' });
  await ready();
  await show();
  if (!(await state()).menuOpen) await page.locator('#room-menu-toggle').click();
  await page.locator('[data-viewpoint="balcony-garden"]').click();
  await page.waitForFunction(() => window.__qaParkShader && !JSON.parse(window.render_game_to_text()).performance.environmentPending);
  check((await state()).parkStreams.speed === .2 && await park.inputValue() === '0.2', 'New sessions start at one fifth speed');
  await park.scrollIntoViewIfNeeded();
  check(Number(await park.getAttribute('min')) === 0 && Number(await park.getAttribute('max')) === 3 && Number(await park.getAttribute('step')) === .1, 'Park slider exposes the requested speed range');
  await page.screenshot({ path: `${output}/speed-controls-desktop.png` });
  await hide();
  await page.screenshot({ path: `${output}/balcony-default-slow.png` });

  for (const speed of [.2, 0, 3, .4]) {
    await setSpeed('#city-park-stream-speed', speed);
    await hide();
    const motion = await sampleMotion();
    const ratio = (motion.after.stream - motion.before.stream) / (motion.after.grove - motion.before.grove);
    report.rates.push({ speed, ratio, motion });
    check(Math.abs(ratio - speed) < .0001, `Actual rendered streams advance at ${speed}×`, ratio);
    if (speed === 0) {
      check(motion.after.crowns > motion.before.crowns && motion.after.plaza > motion.before.plaza && JSON.stringify(motion.after.petals) !== JSON.stringify(motion.before.petals), 'Pausing park flow keeps white twinkles, Plaza flow and petals moving');
    }
  }
  await show();
  const position = (await state()).position;
  await park.focus();
  await page.keyboard.press('Home');
  check((await state()).parkStreams.speed === 0 && await park.getAttribute('aria-valuetext') === 'Paused', 'Native Home pauses with an accessible paused value');
  await page.keyboard.press('End');
  check((await state()).parkStreams.speed === 3, 'Native End chooses maximum speed');
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  check((await state()).parkStreams.speed === .2 && JSON.stringify((await state()).position) === JSON.stringify(position), 'Arrow keys adjust speed without moving the player');

  await setSpeed('#city-stream-speed', 1.7);
  check((await state()).parkStreams.speed === .2, 'Plaza slider leaves park speed unchanged');
  await setSpeed('#city-park-stream-speed', .4);
  check((await state()).plazaStreams.speed === 1.7, 'Park slider leaves Plaza speed unchanged');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  await page.waitForFunction(() => window.__qaParkShader);
  check((await state()).parkStreams.speed === .4 && (await state()).plazaStreams.speed === 1.7, 'Both speeds restore independently after reload');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(150);
  const frozen = await sampleMotion();
  check(frozen.before.stream === frozen.after.stream && frozen.before.crowns === frozen.after.crowns, 'Reduced motion holds rendered park streams and crown twinkles');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const resumed = await sampleMotion();
  check(resumed.after.stream > resumed.before.stream && Math.abs((resumed.after.stream - resumed.before.stream) - .4 * (resumed.after.grove - resumed.before.grove)) < .0001, 'Resuming continues at the chosen speed without catching up');

  await page.evaluate(() => { window.__qaStorageSet = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new DOMException('Unavailable', 'SecurityError'); }; });
  await setSpeed('#city-park-stream-speed', .2);
  check((await state()).parkStreams.speed === .2, 'Live speed control works when storage is unavailable');
  await page.evaluate(() => { Storage.prototype.setItem = window.__qaStorageSet; });
  await setSpeed('#city-park-stream-speed', .2);
  await page.setViewportSize({ width: 390, height: 844 });
  await show();
  await park.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${output}/speed-controls-mobile.png` });
  const bounds = await park.boundingBox();
  check(bounds && bounds.y >= 0 && bounds.y + bounds.height <= 844 && await page.evaluate(() => document.documentElement.scrollWidth === innerWidth), 'Mobile speed slider is reachable without horizontal overflow');
  await park.focus();
  await page.keyboard.press('ArrowRight');
  check((await state()).parkStreams.speed === .3, 'Mobile slider remains interactive');
  check(report.errors.length === 0, 'No browser or WebGL errors', report.errors);
} catch (error) {
  report.failure = error.stack ?? String(error);
  await page.screenshot({ path: `${output}/failure.png` }).catch(() => {});
} finally {
  await writeFile(`${output}/results.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
assert.equal(report.failure, undefined, report.failure);
console.log(JSON.stringify({ pass: true, checks: report.checks.length, output }));
