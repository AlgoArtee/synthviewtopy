import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5178';
const output = process.env.CHECKPOINT_OUTPUT ?? 'output/checkpoint-controls';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROME_EXECUTABLE ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.setDefaultTimeout(120000);
const errors = [], checks = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
const check = name => { checks.push(name); console.log(`PASS ${name}`); };
const ready = async () => { await page.waitForFunction(() => window.labIsland && document.querySelector('#loading-screen')?.classList.contains('done')); await page.evaluate(() => window.labIsland.ready); };
const menu = async () => {
  if (await page.locator('#island-menu-toggle').getAttribute('aria-expanded') !== 'true') await page.locator('#island-menu-toggle').click();
};
const snapshot = () => page.evaluate(() => window.labIsland.getPersistenceSnapshot());
const layout = () => page.evaluate(() => {
  const world = window.labIsland, payload = world.takeSnapshotPayload();
  return { position: world.getObjectState('entry-logistics-building-e2').position,
    weather: payload.editor.weather, season: payload.editor.season, time: payload.editor.timeOfDay,
    imports: payload.objects.filter(object => object.category === 'imported').map(object => object.id) };
});
const waitSaved = revision => page.waitForFunction(previous => {
  const state = window.labIsland.getPersistenceSnapshot();
  return state.revision > previous && state.saveState === 'saved';
}, revision);
async function saveCheckpoint() {
  await menu(); const previous = (await snapshot()).manualSaveRevision;
  await page.getByRole('button', { name: 'Save checkpoint', exact: true }).click();
  await page.waitForFunction(previous => !document.querySelector('#save-project').disabled
    && window.labIsland.getPersistenceSnapshot().manualSaveRevision > previous, previous);
  return snapshot();
}
async function restore(accept = true) {
  await menu(); const previous = (await snapshot()).revision;
  page.once('dialog', dialog => { assert.match(dialog.message(), /Restore your saved checkpoint/); void (accept ? dialog.accept() : dialog.dismiss()); });
  await page.getByRole('button', { name: 'Restore checkpoint', exact: true }).click();
  if (accept) { await waitSaved(previous); await page.waitForFunction(() => !document.querySelector('#refresh-project').disabled); }
}
try {
  await page.goto(base, { waitUntil: 'domcontentloaded' }); await ready(); await menu();
  const defaults = await layout();
  assert(await page.getByRole('button', { name: 'Restore checkpoint', exact: true }).isDisabled());
  const noCheckpoint = await page.evaluate(async () => {
    try { await window.labIsland.restoreSavedCheckpoint(); } catch (error) { return error.message; }
  });
  assert.match(noCheckpoint, /No checkpoint/); assert.deepEqual(await layout(), defaults);
  check('No checkpoint cannot restore an autosave or change the scene');

  await page.locator('#env-weather').selectOption('rain');
  await waitSaved(0);
  const workingWithoutCheckpoint = await layout();
  assert(await page.getByRole('button', { name: 'Restore checkpoint', exact: true }).isDisabled());
  const noFallback = await page.evaluate(async () => {
    try { await window.labIsland.restoreSavedCheckpoint(); } catch (error) { return error.message; }
  });
  assert.match(noFallback, /No checkpoint/); assert.deepEqual(await layout(), workingWithoutCheckpoint);
  check('An autosave alone does not enable Restore checkpoint');

  const importedId = await page.evaluate(async () => {
    const world = window.labIsland;
    world.setObjectPosition('entry-logistics-building-e2', 'x', world.getObjectState('entry-logistics-building-e2').position.x + 12);
    world.setWeather('rain'); world.setSeason('winter'); world.setTimeOfDay('sunrise');
    const imported = await world.importFiles([new File(['o checkpoint\nv 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n'], 'checkpoint.obj')]);
    return imported[0].id;
  });
  const firstCheckpoint = await saveCheckpoint(), savedLayout = await layout();
  const checkpointText = await page.locator('#project-checkpoint-status').innerText();
  assert(firstCheckpoint.manualSaveAvailable); assert.match(checkpointText, /Checkpoint saved:/);
  check('Save checkpoint captures moved building, environment and imported file');

  let previous = (await snapshot()).revision;
  await page.locator('#env-season').selectOption('summer');
  await page.locator('#env-weather').selectOption('clear');
  await page.evaluate(() => window.labIsland.setObjectPosition('entry-logistics-building-e2', 'x', 200));
  await waitSaved(previous);
  assert.equal((await snapshot()).manualSaveRevision, firstCheckpoint.manualSaveRevision);
  assert.equal(await page.locator('#save-project .action-label').innerText(), 'Save checkpoint');
  assert.equal(await page.locator('#project-checkpoint-status').innerText(), checkpointText);
  check('Later autosaves leave checkpoint and button label unchanged');
  const laterLayout = await layout();
  await restore(false); assert.deepEqual(await layout(), laterLayout);
  check('Cancelling Restore leaves current work intact');
  await restore(); assert.deepEqual(await layout(), savedLayout);
  assert(await page.evaluate(id => !!window.labIsland.getDefinition(id), importedId));
  assert.equal((await snapshot()).manualSaveRevision, firstCheckpoint.manualSaveRevision);
  check('Restore selects checkpoint over newer autosaves and preserves imported geometry');
  await page.reload({ waitUntil: 'domcontentloaded' }); await ready();
  assert.deepEqual(await layout(), savedLayout);
  check('Browser reload retains the explicitly restored checkpoint');

  await menu();
  // Delay a real queued commit to cover Restore racing an in-flight autosave.
  await page.evaluate(() => {
    const world = window.labIsland, store = world.persistence;
    const original = store.commitProject.bind(store);
    store.commitProject = async (...args) => {
      store.commitProject = original;
      await new Promise(resolve => setTimeout(resolve, 2000));
      return original(...args);
    };
    world.setSeason('autumn');
    window.checkpointOldSave = world.saveProjectToLocalStorage(false);
  });
  assert.equal(await page.locator('#project-save-status').innerText(), 'Saving layout…');
  await restore(); await page.evaluate(() => window.checkpointOldSave);
  assert.deepEqual(await layout(), savedLayout);
  await page.reload({ waitUntil: 'domcontentloaded' }); await ready();
  assert.deepEqual(await layout(), savedLayout);
  check('In-flight autosave finishes before restored layout becomes the working save');

  await menu();
  await page.locator('#env-season').selectOption('autumn');
  const secondCheckpoint = await saveCheckpoint(), secondLayout = await layout();
  assert(secondCheckpoint.manualSaveRevision > firstCheckpoint.manualSaveRevision);
  check('Explicit Save checkpoint replaces the previous checkpoint');

  await page.locator('#env-season').selectOption('spring');
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#project-bundle-export').click();
  const download = await downloadPromise;
  await download.saveAs(`${output}/working-layout.zip`);
  await page.waitForFunction(() => !document.querySelector('#project-bundle-export').disabled);
  assert.equal((await snapshot()).manualSaveRevision, secondCheckpoint.manualSaveRevision);
  check('Export backup does not silently replace checkpoint');
  await page.locator('#project-bundle-file').setInputFiles(`${output}/working-layout.zip`);
  await page.waitForFunction(() => document.querySelector('#project-bundle-file').value === ''
    && window.labIsland.getPersistenceSnapshot().saveState === 'saved');
  assert.equal((await snapshot()).manualSaveRevision, secondCheckpoint.manualSaveRevision);
  check('Import backup preserves the explicit checkpoint');
  await page.evaluate(() => window.labIsland.restoreWelcomeDistrictDefaults());
  assert.equal((await snapshot()).manualSaveRevision, secondCheckpoint.manualSaveRevision);
  check('Restore district defaults preserves the explicit checkpoint');

  const beforeReset = await layout(); await menu();
  page.once('dialog', dialog => void dialog.dismiss());
  await page.getByRole('button', { name: 'Reset to app defaults', exact: true }).click();
  assert.deepEqual(await layout(), beforeReset);
  check('Cancelling Reset leaves current work intact');
  page.once('dialog', dialog => { assert.match(dialog.message(), /checkpoint and imported files are kept/); void dialog.accept(); });
  await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
    page.getByRole('button', { name: 'Reset to app defaults', exact: true }).click()]);
  await ready();
  assert.deepEqual(await layout(), defaults);
  const resetSnapshot = await snapshot();
  assert.equal(resetSnapshot.recoveryRevisionCount, 0);
  assert.equal(resetSnapshot.manualSaveRevision, secondCheckpoint.manualSaveRevision);
  assert.equal(resetSnapshot.assetCount, secondCheckpoint.assetCount);
  check('Reset loads app defaults and clears autosaves while retaining checkpoint and files');
  await menu(); previous = resetSnapshot.revision;
  await page.locator('#env-weather').selectOption('storm'); await waitSaved(previous);
  await restore(); assert.deepEqual(await layout(), secondLayout);
  check('Checkpoint remains restorable after reset and a new autosave');

  // Fault injection: a failed manual save must retain the old checkpoint and
  // expose an error state; the next Save must recover normally.
  await page.evaluate(() => {
    const store = window.labIsland.persistence, original = store.saveProject.bind(store);
    store.saveProject = (...args) => { store.saveProject = original; return Promise.reject(new Error('Simulated storage full')); };
  });
  await page.getByRole('button', { name: 'Save checkpoint', exact: true }).click();
  await page.waitForFunction(() => !document.querySelector('#save-project').disabled);
  assert.equal((await snapshot()).manualSaveRevision, secondCheckpoint.manualSaveRevision);
  assert.equal(await page.locator('#project-save-status').getAttribute('data-state'), 'error');
  await saveCheckpoint();
  assert.equal(await page.locator('#project-save-status').getAttribute('data-state'), 'saved');
  check('Failed checkpoint save retains previous checkpoint, shows failure and allows retry');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.project-controls').scrollIntoViewIfNeeded();
  const fits = await page.locator('.project-controls').evaluate(element => {
    const bounds = element.getBoundingClientRect();
    return bounds.left >= 0 && bounds.right <= innerWidth
      && [...element.querySelectorAll('button')].every(button => button.scrollWidth <= button.clientWidth);
  });
  assert(fits); await page.screenshot({ path: `${output}/mobile.png` });
  check('Checkpoint labels and status fit the mobile menu');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator('.project-controls').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${output}/desktop.png` });

  const beforeCorruption = await layout();
  await page.evaluate(async () => {
    const db = await window.labIsland.persistence.openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction('manualProjects', 'readwrite'), store = tx.objectStore('manualProjects');
      const request = store.get('default');
      request.onsuccess = () => { const record = request.result; record.checksum = 'corrupt'; store.put(record); };
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
  });
  page.once('dialog', dialog => void dialog.accept());
  await page.getByRole('button', { name: 'Restore checkpoint', exact: true }).click();
  await page.waitForFunction(() => !document.querySelector('#refresh-project').disabled
    && document.querySelector('.toast-region').textContent.includes('integrity verification'));
  assert.deepEqual(await layout(), beforeCorruption);
  check('Corrupt checkpoint reports failure without falling back to autosave or changing the scene');
  assert.deepEqual(errors, []);
  await writeFile(`${output}/report.json`, JSON.stringify({ base, checks, errors, firstCheckpoint, secondCheckpoint, resetSnapshot }, null, 2));
  await writeFile(`${output}/state.json`, await page.evaluate(() => window.render_game_to_text()));
  console.log(JSON.stringify({ passed: checks.length, errors }));
} finally { await browser.close(); }
