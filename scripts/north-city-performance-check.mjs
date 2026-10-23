import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const output = process.env.CITY_OUTPUT ?? 'output/playwright/north-city-performance/current';
await mkdir(output, { recursive: true });
const errors = [], milestones = [], checks = [];
const check = (condition, name) => { assert(condition, name); checks.push(name); console.log('PASS '+name); };
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
page.setDefaultTimeout(120000);
const started = performance.now();
page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
page.on('console', m => {
  if (m.type() === 'error') errors.push(m.text());
  if (m.text().startsWith('CITY-PERF ')) {
    const item = { elapsedMs: performance.now() - started, message: m.text() };
    milestones.push(item); console.log(JSON.stringify(item));
    void writeFile(`${output}/milestones.json`, JSON.stringify(milestones, null, 2));
  }
});
await page.addInitScript(() => {
  window.__cityPerf = { longTasks: [], frames: [] };
  new PerformanceObserver(list => { for (const e of list.getEntries()) window.__cityPerf.longTasks.push({ start: e.startTime, duration: e.duration }); }).observe({ type: 'longtask', buffered: true });
});
const hook = `
  window.__perfRoom = room; window.__perfCamera = camera; window.__perfRenderer = renderer;
  const objects = [], lights = [], materials = new Set();
  room.scene.traverse(o => {
    if(o.isLight) lights.push({name:o.name,type:o.type,intensity:o.intensity});
    if(o.isMesh) { const m=Array.isArray(o.material)?o.material:[o.material];m.forEach(m=>materials.add(m));objects.push({name:o.name,parent:o.parent?.name,triangles:(o.geometry.index?.count??o.geometry.attributes.position?.count??0)/3*(o.isInstancedMesh?o.count:1)}); }
  });
  window.__cityPerf.scene={objects:objects.length,materials:materials.size,lights,triangles:objects.reduce((n,o)=>n+o.triangles,0),largest:objects.sort((a,b)=>b.triangles-a.triangles).slice(0,25)};
  console.log('CITY-PERF scene '+JSON.stringify({objects:objects.length,materials:materials.size,lights:lights.length,triangles:window.__cityPerf.scene.triangles}));
`;
try {
  await page.route('**/src/apartments/room.ts*', async route => {
    const response = await route.fetch();
    let body = (await response.text())
      .replace(/const room = (await )?createRoom\(definition\);/, match => 'console.log("CITY-PERF build-start"); '+match+' console.log("CITY-PERF build-done");')
      .replace('loadingStages.push({ label, atMs: performance.now() });', 'loadingStages.push({ label, atMs: performance.now() }); console.log("CITY-PERF stage "+label);')
      .replace('await room.ready;', 'await room.ready; console.log("CITY-PERF textures-ready");')
      .replace('const rendering = createRoomRendering(renderer, room.scene, camera);', hook+'console.log("CITY-PERF rendering-start"); const rendering = createRoomRendering(renderer, room.scene, camera); console.log("CITY-PERF rendering-done");')
      .replace('await rendering.ready;', 'await rendering.ready; console.log("CITY-PERF lighting-ready");')
      .replace('loading.hidden = true;', 'loading.hidden = true; console.log("CITY-PERF ready"); window.__cityPerf.readyMs=performance.now();');
    await route.fulfill({ response, body });
  });
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => window.render_game_to_text && JSON.parse(window.render_game_to_text()).ready, null, { timeout: 480000 });
  const views = [];
  for (const view of (process.env.CITY_PERF_VIEWS ?? 'entrance,balcony,bathroom').split(',')) {
    if (view !== 'entrance') {
      await page.locator('#room-menu-toggle').click();
      await page.locator(`[data-viewpoint="${view}"]`).click();
    }
    const sample = await page.evaluate(async () => {
      const times = []; let last = performance.now();
      for (let i=0;i<32;i++) { const now=await new Promise(requestAnimationFrame); times.push(now-last);last=now; }
      const sorted=times.slice(2).sort((a,b)=>a-b);
      const gl=window.__perfRenderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
      return { medianMs: sorted[Math.floor(sorted.length/2)], p95Ms:sorted[Math.floor(sorted.length*.95)], state:JSON.parse(window.render_game_to_text()), programs:window.__perfRenderer.info.programs.length,
        gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),parallelCompilation:!!gl.getExtension('KHR_parallel_shader_compile') };
    });
    views.push({ view, ...sample });
    console.log(JSON.stringify({ view, medianMs:sample.medianMs, p95Ms:sample.p95Ms, render:sample.state.render, programs:sample.programs }));
    await page.addStyleTag({content:'body.perf-photo>*:not(#apartment-viewport){visibility:hidden!important}'});
    await page.locator('body').evaluate(el=>el.classList.add('perf-photo'));
    await page.screenshot({ path:`${output}/${view}.png`,timeout:120000 });
    await page.locator('body').evaluate(el=>el.classList.remove('perf-photo'));
    await writeFile(`${output}/results.json`, JSON.stringify({ views, errors, milestones, checks, perf:await page.evaluate(()=>window.__cityPerf) },null,2));
  }
  if (process.env.CITY_PERF_INTERACTIONS === '1') {
    const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
    const settle = () => page.waitForFunction(() => !JSON.parse(window.render_game_to_text()).performance.environmentPending, null, { timeout: 60000 });
    const go = async id => { await page.locator('#room-menu-toggle').click(); await page.locator(`[data-viewpoint="${id}"]`).click(); };
    const choose = async (selector, value) => { const t=performance.now(); await page.locator(selector).selectOption(value); return performance.now()-t; };
    check((await state()).ready, 'room is ready');
    check((await page.evaluate(()=>window.__cityPerf.scene.objects)) === 1912, 'all original mesh objects retained');
    check((await page.evaluate(()=>window.__cityPerf.scene.lights.length)) === 38, 'all 38 authored lights retained');
    const pillows=await page.evaluate(()=>{let count=0;window.__perfRoom.scene.traverse(o=>{if(o.userData.pillow?.microstructure)count++;});return count;});
    check(pillows===13, 'all 13 pillows retain finished cotton normal maps after staged loading');
    await go('kitchen');
    const before=(await state()).position;
    await page.locator('canvas').focus();await page.keyboard.down('s');await page.waitForTimeout(160);await page.keyboard.up('s');
    check(JSON.stringify((await state()).position)!==JSON.stringify(before), 'keyboard walking responds');
    const look=(await state()).look;
    await page.mouse.move(500,400);await page.mouse.down();await page.mouse.move(570,420,{steps:4});await page.mouse.up();
    check((await state()).look.yaw!==look.yaw, 'drag look responds');
    await go('balcony');
    const interactionMs=[];
    for (const value of ['night','morning','evening','day']) { interactionMs.push(await choose('#city-time-select',value)); await settle(); check((await state()).weather.timeOfDay===value, `time ${value} finishes updating`); }
    for (const value of ['snow','fog','academic-autumn','clear','rain']) { interactionMs.push(await choose('#city-weather-select',value)); await settle(); check((await state()).weather.mode===value, `weather ${value} finishes updating`); }
    await page.evaluate(()=>{const el=document.querySelector('#city-weather-select'); for(const value of ['snow','fog','clear','rain']) { el.value=value;el.dispatchEvent(new Event('change',{bubbles:true})); }});
    await settle();check((await state()).weather.mode==='rain','rapid weather changes settle on the final choice');
    await choose('#city-holiday-select','halloween');check((await state()).holidays.active,'Halloween still enables');
    await page.screenshot({path:`${output}/halloween-balcony.png`});
    await choose('#city-holiday-select','none');check(!(await state()).holidays.active,'everyday decor restores');
    await go('radio');await page.locator('.city-radio-open').click();check(await page.locator('.city-radio-dialog').isVisible(),'radio chooser opens');
    await page.keyboard.press('Escape');check(!(await page.locator('.city-radio-dialog').isVisible()),'radio chooser closes with Escape');
    await choose('#city-window-select','open');check((await state()).windowFixture.mode==='open','window control remains available');
    await choose('#city-window-select','closed');
    await choose('#city-balcony-door-select','open');await page.waitForTimeout(800);check((await state()).balconyDoor.mode==='open','balcony door control remains available');
    await choose('#city-balcony-door-select','closed');
    await page.setViewportSize({width:3840,height:2160});await page.waitForTimeout(150);
    const highDpi=(await state()).render;check(highDpi.drawingBuffer[0]*highDpi.drawingBuffer[1]<=1920*1080,'4K display respects the 3D pixel budget');
    await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);
    check(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth),'mobile controls fit without horizontal overflow');
    await page.screenshot({path:`${output}/mobile.png`});
    await page.setViewportSize({width:1440,height:900});await go('bathroom');
    await page.screenshot({path:`${output}/final-bathroom.png`});
    const perf=await page.evaluate(()=>window.__cityPerf);
    check(perf.readyMs<60000,'cold start completes within 60 seconds on this test machine');
    check(Math.max(...perf.longTasks.filter(t=>t.start<perf.readyMs).map(t=>t.duration))<5000,'no startup main-thread task exceeds five seconds');
    await writeFile(`${output}/results.json`,JSON.stringify({views,checks,interactionMs,highDpi,errors,milestones,perf},null,2));
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
