import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import * as THREE from 'three';

const modules = new Map();
async function moduleUrl(path) {
  path = resolve(path);
  if (modules.has(path)) return modules.get(path);
  let code = ts.transpileModule(await readFile(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  for (const match of [...code.matchAll(/from ['"]([^'"]+)['"]/g)]) {
    const specifier = match[1];
    const url = specifier === 'three' ? pathToFileURL(resolve('node_modules/three/build/three.module.js')).href : await moduleUrl(resolve(dirname(path), `${specifier}.ts`));
    code = code.replace(match[0], `from ${JSON.stringify(url)}`);
  }
  const url = 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
  modules.set(path, url); return url;
}
const { ISLAND_SEASONS, ISLAND_TIMES, ISLAND_WEATHER_OPTIONS, resolveIslandEnvironment: resolveEnvironment } = await import(await moduleUrl('src/world/islandEnvironment.ts'));
const { applyPerspectiveLens, perspectiveLensSnapshot } = await import(await moduleUrl('src/config/camera.ts'));
const luminance = color => color.r * .2126 + color.g * .7152 + color.b * .0722;
let combinations = 0, cameraSamples = 0;
for (const season of ISLAND_SEASONS) for (const timeOfDay of ISLAND_TIMES) for (const { id: weather } of ISLAND_WEATHER_OPTIONS) {
  const input = Object.freeze({ season, timeOfDay, weather });
  const profile = resolveEnvironment(input), walking = resolveEnvironment(input, true);
  assert.equal(profile, resolveEnvironment(input));
  assert.ok(profile.sky.every(color => color.toArray().every(value => Number.isFinite(value) && value >= 0)));
  for (const value of [profile.sunIntensity, profile.hemisphereIntensity, profile.fogDensity, profile.exposure]) assert.ok(Number.isFinite(value) && value > 0);
  assert.equal(profile.precipitation, weather === 'snow' ? 'snow' : ['rain', 'storm', 'academic-rainy-dusk'].includes(weather) ? 'rain' : 'none');
  assert.equal(profile.rainAudio > 0, profile.precipitation === 'rain');
  assert.equal(walking.precipitation, profile.precipitation);
  const day = resolveEnvironment({ ...input, timeOfDay: 'noon' }), night = resolveEnvironment({ ...input, timeOfDay: 'night' });
  assert.ok(luminance(day.sky[1]) > luminance(night.sky[1]) * 4, `${season}/${weather}: visible day/night distinction`);
  if (timeOfDay !== 'night') {
    const summer = resolveEnvironment({ ...input, season: 'summer' }), winter = resolveEnvironment({ ...input, season: 'winter' });
    assert.ok(summer.sunIntensity > winter.sunIntensity * 1.8);
    assert.ok(summer.hemisphereIntensity > winter.hemisphereIntensity);
  }
  combinations++;
}
assert.equal(combinations, 160);
assert.equal(resolveEnvironment({ season: 'summer', timeOfDay: 'noon', weather: 'academic-autumn' }).precipitationAmount, 0);
assert.ok(resolveEnvironment({ season: 'summer', timeOfDay: 'noon', weather: 'academic-rainy-dusk' }).precipitationAmount < 1);
for (const requested of [30, 34, 42, 45, 55, 62, 82]) {
  const camera = new THREE.PerspectiveCamera(requested, 16 / 9, .015, 3600);
  for (const aspect of [390 / 844, 1, 16 / 9, 21 / 9, 32 / 9, 16 / 9]) {
    camera.aspect = aspect; applyPerspectiveLens(camera, requested);
    const info = perspectiveLensSnapshot(camera), baseline = camera.projectionMatrix.elements.slice();
    assert.equal(info.requestedFieldOfView, requested);
    assert.ok(info.horizontalFieldOfView <= 80 + 1e-9);
    const reference = new THREE.PerspectiveCamera(Math.min(requested, 2 * Math.atan(Math.tan(40 * Math.PI / 180) / aspect) * 180 / Math.PI), aspect, .015, 3600);
    for (const pitch of [-1.25, -.7, -.38, 0, .38, .7, 1.25]) {
      camera.position.set(2, 1.65, -4); camera.rotation.set(pitch, .8, 0, 'YXZ'); camera.updateMatrixWorld(true);
      applyPerspectiveLens(camera);
      reference.position.copy(camera.position); reference.rotation.copy(camera.rotation); reference.updateMatrixWorld(true);
      assert.deepEqual(camera.projectionMatrix.elements, baseline);
      for (const point of [[0, 0], [.8, -.7]]) {
        const a = new THREE.Raycaster(), b = new THREE.Raycaster();
        a.setFromCamera(new THREE.Vector2(...point), camera); b.setFromCamera(new THREE.Vector2(...point), reference);
        assert.ok(a.ray.direction.distanceTo(b.ray.direction) < 1e-9);
      }
      const identity = camera.projectionMatrix.clone().multiply(camera.projectionMatrixInverse).elements;
      assert.ok(identity.every((n, i) => Math.abs(n - (i % 5 === 0 ? 1 : 0)) < 1e-9));
      cameraSamples++;
    }
  }
}
console.log(JSON.stringify({ passed: true, environmentCombinations: combinations, cameraSamples }));
