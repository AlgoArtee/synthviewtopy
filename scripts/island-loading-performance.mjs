import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5178';
const output = process.env.ISLAND_PERFORMANCE_OUTPUT ?? 'test-artifacts/island-performance-implementation';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true,
  executablePath: process.env.PLAYWRIGHT_BROWSER_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
});
const report = { base, viewport: '1920x1080, DPR 1', checks: [], samples: [], errors: [],
  notes: ['Fresh browser context; GPU/driver caches are not cleared.', 'Frame intervals use real requestAnimationFrame time; no advanceTime calls.'] };
const check = (condition, message) => { assert(condition, message); report.checks.push(message); console.log('PASS', message); };
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.setDefaultTimeout(180000);
page.on('pageerror', error => report.errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') report.errors.push(message.text()); });
await page.addInitScript(() => {
  window.__islandPerformance = { tasks: [], frames: [] };
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) window.__islandPerformance.tasks.push({ start: entry.startTime, ms: entry.duration });
  }).observe({ type: 'longtask', buffered: true });
  let previous;
  const frame = time => {
    if (previous !== undefined) window.__islandPerformance.frames.push({ start: time, ms: time - previous });
    previous = time;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
});
const mark = () => page.evaluate(() => performance.now());
async function sample(name, startedAt, settleMs = 0) {
  if (settleMs) await page.waitForTimeout(settleMs);
  const result = await page.evaluate(({ name, startedAt }) => {
    const audit = window.__islandPerformance;
    const frames = audit.frames.filter(entry => entry.start >= startedAt).map(entry => entry.ms).sort((a,b) => a-b);
    const tasks = audit.tasks.filter(entry => entry.start >= startedAt).sort((a,b) => b.ms-a.ms);
    const stats = window.labIsland.getSceneStatistics();
    return { name, elapsedMs: performance.now()-startedAt, frames: frames.length,
      p50Ms: frames[Math.floor(frames.length*.5)] ?? null, p95Ms: frames[Math.floor(frames.length*.95)] ?? null,
      maxFrameMs: frames.at(-1) ?? null, above50: frames.filter(ms => ms>50).length,
      above100: frames.filter(ms => ms>100).length, maxTaskMs: tasks[0]?.ms ?? 0,
      longTasks: tasks.slice(0,8), calls: stats.drawCalls, submittedTriangles: window.labIsland.renderer.info.render.triangles,
      visibleTriangles: stats.triangles, heapBytes: performance.memory?.usedJSHeapSize ?? null,
      geometries: stats.rendererGeometries, textures: stats.textureCount, timing: stats.frameTiming,
      renderer: stats.renderer, loading: stats.loading,
      packages: { total: stats.streaming.totalPackages, loaded: stats.streaming.loadedPackageCount,
        resident: stats.streaming.residentPackageCount, proxies: stats.streaming.proxyPackageCount },
    };
  }, { name, startedAt });
  report.samples.push(result);
  console.log('SAMPLE', JSON.stringify(result));
  return result;
}
try {
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => window.labIsland?.getLoadingSnapshot().interactive);
  const interactive = await page.evaluate(() => ({ navigationMs: performance.now(), ...window.labIsland.getLoadingSnapshot(),
    packages: window.labIsland.getStreamingSnapshot().totalPackages,
    editingGated: document.querySelector('#inspector-content').inert,
  }));
  report.interactive = interactive;
  check(interactive.interactive && !interactive.ready && interactive.completed < 41, 'Overview is interactive before exact geometry finishes');
  check(interactive.packages === 41 && interactive.editingGated, 'All 41 package proxies exist and authoring is gated');
  check(await page.evaluate(async () => { try { await window.labIsland.ensurePackageReady('missing-package'); return false; } catch { return true; } }),
    'Unknown packages reject rather than reporting false readiness');
  const backgroundStart = await mark();
  await page.evaluate(() => { window.labIsland.select('forensic-cyberforensic-lab', 'system'); return window.labIsland.ensurePackageReady('forensic-cyberforensic-lab'); });
  const priority = await page.evaluate(() => window.labIsland.getLoadingSnapshot());
  check(priority.completed < 41, 'Requested district prepares ahead of the background queue');
  await page.evaluate(() => window.labIsland.ready);
  await sample('background-construction', backgroundStart);
  const content = await page.evaluate(() => ({ loading: window.labIsland.getLoadingSnapshot(),
    buildings: window.labIsland.getDefinitions().filter(item => ['academic-building','entry-logistics-building','authored-exterior-building'].includes(item.category)).length,
    pending: [...window.labIsland.objectGroups.values()].filter(group => group.userData.constructionPending).length,
  }));
  report.content = content;
  check(content.loading.completed === 41 && content.pending === 0 && content.buildings >= 410, 'All authored buildings replace placeholders with stable identities');
  await page.evaluate(() => { const w=window.labIsland; w.clearSelection('system'); w.setMode('explore'); w.overview(); });
  await page.waitForTimeout(1500);
  await sample('streamed-overview', await mark(), 2500);
  await page.screenshot({ path: `${output}/streamed-overview.png` });

  const entryStart = await mark();
  await page.evaluate(() => {
    const w=window.labIsland;w.select('forensic-cyberforensic-lab','system');w.cameraTween=null;
    const position=w.objectGroups.get('forensic-cyberforensic-lab').getWorldPosition(w.camera.position.clone());
    w.camera.position.set(position.x+13,position.y+9,position.z+12);w.controls.target.copy(position);w.camera.lookAt(position);
    w.camera.updateMatrixWorld(true);w.updateWorldStreaming(false,true);
  });
  await page.waitForFunction(() => window.labIsland.getStreamingSnapshot().packages.find(pkg => pkg.id === 'forensic-cyberforensic-lab')?.detailResident);
  await sample('district-entry', entryStart, 1500);
  await page.evaluate(() => {
    const w=window.labIsland;
    const building=w.getDefinitions().find(item => item.parentDistrictId==='forensic-cyberforensic-lab' && item.category==='authored-exterior-building');
    if (building) { w.select(building.id,'system'); w.focus(building.id); }
  });
  await page.waitForTimeout(1300);
  await page.screenshot({ path: `${output}/district-close.png` });
  check(await page.evaluate(() => window.labIsland.getStreamingSnapshot().loadedPackageCount <= 8), 'Streamed GPU residency remains within eight packages');

  await page.evaluate(() => { window.labIsland.clearSelection('system'); window.labIsland.overview(); });
  await page.waitForTimeout(1300);
  const fullStart = await mark();
  await page.evaluate(() => window.labIsland.setFullIslandDetail(true));
  let monitoring = false;
  const monitor = setInterval(async () => {
    if (monitoring || page.isClosed()) return;
    monitoring = true;
    try { console.log('ACTIVATION', await page.evaluate(() => {
      const s=window.labIsland.getStreamingSnapshot();
      return { ready:s.fullIslandDetailProgress.ready, current:s.fullIslandDetailProgress.currentPackageId, shaders:window.labIsland.renderer.info.programs.length };
    })); } catch {} finally { monitoring = false; }
  }, 10000);
  try { await page.waitForFunction(() => window.labIsland.getStreamingSnapshot().fullIslandDetailReady); }
  finally { clearInterval(monitor); }
  await sample('full-activation', fullStart);
  await page.waitForTimeout(3000);
  await sample('full-overview', await mark(), 3500);
  check(await page.evaluate(() => { const s=window.labIsland.getStreamingSnapshot(); return s.residentPackageCount===41 && s.proxyPackageCount===0; }), 'Full Island Detail reaches 41 complete packages');
  await page.screenshot({ path: `${output}/full-overview.png` });
  for (const [time, weather] of [['noon','clear'], ['night','rain']]) {
    await page.evaluate(([time,weather])=>{window.labIsland.setTimeOfDay(time);window.labIsland.setWeather(weather);},[time,weather]);
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `${output}/full-${time}-${weather}.png` });
  }
  await page.evaluate(() => window.labIsland.setFullIslandDetail(false));
  await page.waitForTimeout(1000);
  check(await page.evaluate(() => { const s=window.labIsland.getStreamingSnapshot(); return s.loadedPackageCount<=8 && s.residentPackageCount+s.proxyPackageCount===41; }), 'Returning to streamed mode restores bounded residency without holes');

  await page.evaluate(() => {
    const w=window.labIsland;
    w.setTimeOfDay('noon');w.setWeather('clear');
    const building=w.getDefinitions().find(item=>item.parentDistrictId==='forensic-cyberforensic-lab' && item.category==='authored-exterior-building');
    w.select(building.id,'system');w.focus(building.id);
  });
  await page.waitForFunction(() => window.labIsland.getStreamingSnapshot().packages.find(pkg=>pkg.id==='forensic-cyberforensic-lab')?.detailResident);
  for (const quality of ['low','medium','high']) {
    await page.evaluate(quality=>window.labIsland.setGraphicsQuality(quality),quality);
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `${output}/close-noon-clear-${quality}.png` });
    check(await page.evaluate(quality=>window.labIsland.getGraphicsQuality()===quality,quality), `${quality} quality retains the detailed selected district`);
  }
  await page.evaluate(() => { const w=window.labIsland;w.setGraphicsQuality('medium');w.setTimeOfDay('night');w.setWeather('rain'); });
  await page.waitForTimeout(1200);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.labIsland?.getLoadingSnapshot().interactive);
  report.repeatInteractive = await page.evaluate(() => ({ navigationMs: performance.now(), ...window.labIsland.getLoadingSnapshot() }));
  await page.evaluate(() => window.labIsland.ready);
  check(await page.evaluate(() => window.labIsland.getWeather()==='rain'), 'Saved environment survives progressive reload');

  await page.evaluate(async () => {
    const payload=window.labIsland.takeSnapshotPayload();
    await window.labIsland.clearPersistedProjectForCurrentBuild();
    localStorage.setItem('youtopy_saved_project',JSON.stringify(payload));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.labIsland?.getLoadingSnapshot().interactive);
  await page.evaluate(() => window.labIsland.ready);
  check(await page.evaluate(() => window.labIsland.getWeather()==='rain' && window.labIsland.getPersistenceSnapshot().revision>0),
    'Local-storage fallback migrates after hydration without a readiness deadlock');

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.labIsland?.getLoadingSnapshot().interactive);
  const cancellation = await page.evaluate(async () => {
    const w=window.labIsland;
    const ready=w.ready.then(()=> 'resolved', error=>error.name);
    const pending=w.ensurePackageReady('academic-libraries-theoretical-labs').then(()=> 'resolved', error=>error.name);
    w.dispose();
    return Promise.all([ready,pending]);
  });
  check(cancellation.every(result => result==='AbortError'), 'Disposal cancels both readiness and pending package requests');
  await page.waitForTimeout(300);
  check(report.errors.length===0, 'No browser or WebGL errors');
} finally {
  await writeFile(`${output}/report.json`, JSON.stringify(report,null,2));
  await browser.close();
}
