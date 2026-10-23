import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const output = 'output/playwright/north-city-lounge-radio';
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.setDefaultTimeout(90000);
try {
  await page.route('**/src/apartments/room.ts*', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace('await room.ready;', `await room.ready; window.__qaRoom=room;
      room.viewpoints.push({id:'entry-shelf-wide',label:'Entry shelf context',position:room.spawn.clone().set(-2.2,1.65,3.63),target:room.spawn.clone().set(-3.83,1.95,5.96)});`);
    await route.fulfill({ response, body });
  });
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment');
  await page.waitForFunction(() => window.render_game_to_text && JSON.parse(window.render_game_to_text()).ready);
  const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
  const show = async () => { if ((await state()).controlsCollapsed) await page.locator('#city-controls-toggle').click(); };
  const view = async id => { await show();await page.locator('#room-menu-toggle').click();await page.locator(`[data-viewpoint="${id}"]`).click();await page.locator('#city-controls-toggle').click(); };
  const capture = async name => { await page.screenshot({ path: `${output}/${name}.png` }); };
  const navigation = await page.evaluate(() => {
    const room = window.__qaRoom;
    const position = room.spawn.clone().set(-2.5, 1.65, 2.98);
    const direction = room.spawn.clone().set(-1, 0, 0);
    room.navigation.reset(position);
    for (let i=0;i<60;i++) room.navigation.step(position,direction,1/60,false);
    const tableStop = position.toArray();
    position.set(1.91,1.65,4.9);direction.set(0,0,1);room.navigation.reset(position);
    for (let i=0;i<25;i++) room.navigation.step(position,direction,1/60,false);
    const formerLocation = position.toArray();
    room.navigation.reset(room.spawn);
    const shelf = room.scene.getObjectByName('Entry bookshelf · liminality and systems');
    return { tableStop, formerLocation, shelf: shelf.userData.bookshelf };
  });
  assert(navigation.tableStop[0] >= -2.741 && navigation.tableStop[0] < -2.70, 'Walking stops at the relocated table');
  assert(navigation.formerLocation[2] > 5.8, 'Former radio location is walkable');
  assert(navigation.shelf.bottom > 2.34, 'Shelf clears the door and reveal');
  await view('lounge');await capture('final-lounge-day');
  await view('radio');await capture('final-radio-day');
  await page.locator('#apartment-viewport canvas').click();assert((await state()).radio.panelOpen, 'Final radio remains clickable');await page.keyboard.press('Escape');
  await view('bookshelf');await capture('final-bookshelf-day');
  await view('entry-shelf-wide');await capture('final-entry-context');
  await show();await page.locator('#city-time-select').selectOption('night');
  await page.waitForFunction(() => !JSON.parse(window.render_game_to_text()).performance.environmentPending);
  await view('lounge');await capture('final-lounge-night');
  assert.equal(errors.length,0);
  await writeFile(`${output}/final-checks.json`, JSON.stringify({ passed: true, navigation, errors },null,2));
  console.log('PASS table collision, old location clearance, doorway clearance, final canvas click, day/night captures, zero browser errors');
} finally { await browser.close(); }
