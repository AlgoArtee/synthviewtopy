import * as THREE from 'three';
import { insideCityBalcony } from './osCityLayout';

export const yieldCityLoading = () => new Promise<void>(resolve => setTimeout(resolve, 16));

/** Compile visible material variants without blocking on each GPU program.
 * The temporary hierarchy shares resources; it never reparents the live scene. */
export async function compileCityMaterials(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, target: THREE.WebGLRenderTarget) {
  const pending = new THREE.Group();
  scene.traverseVisible(object => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line || object instanceof THREE.Sprite) {
      pending.add(object.clone(false));
    }
  });
  const previousTarget = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel();
  let compiling: Promise<THREE.Object3D>;
  try {
    // The composer and probe use linear offscreen targets. Compiling against the
    // screen instead creates different tone-mapping/color-space programs.
    renderer.setRenderTarget(target);
    compiling = renderer.compileAsync(pending, camera, scene);
  } finally { renderer.setRenderTarget(previousTarget, face, mip); }
  try { await compiling; }
  finally { pending.clear(); }
}

/** Yield between the six probe faces, restoring renderer state before each yield. */
export async function captureCityProbe(renderer: THREE.WebGLRenderer, scene: THREE.Scene, probe: THREE.CubeCamera, cancelled: () => boolean) {
  probe.updateMatrixWorld();
  if (probe.coordinateSystem !== renderer.coordinateSystem) {
    probe.coordinateSystem = renderer.coordinateSystem;
    probe.updateCoordinateSystem();
  }
  const target = probe.renderTarget, mipmaps = target.texture.generateMipmaps;
  try {
    for (let face = 0; face < 6; face++) {
      await yieldCityLoading();
      if (cancelled()) return;
      const previousTarget = renderer.getRenderTarget(), previousFace = renderer.getActiveCubeFace();
      const previousMip = renderer.getActiveMipmapLevel(), xr = renderer.xr.enabled, environment = scene.environment;
      try {
        renderer.xr.enabled = false;
        scene.environment = null;
        target.texture.generateMipmaps = face === 5 && mipmaps;
        renderer.setRenderTarget(target, face, probe.activeMipmapLevel);
        renderer.render(scene, probe.children[face] as THREE.Camera);
      } finally {
        renderer.setRenderTarget(previousTarget, previousFace, previousMip);
        renderer.xr.enabled = xr;
        scene.environment = environment;
      }
    }
    target.texture.needsPMREMUpdate = true;
  } finally { target.texture.generateMipmaps = mipmaps; }
}

/** WebGL2 permits dynamic indexing of light uniforms. Keep the authored lights,
 * but don't copy the large PBR/LTC evaluation into every shader 38 times. */
export function prepareCityLightShaders(scene: THREE.Scene) {
  let points = 0, areas = 0;
  scene.traverseVisible(object => {
    if (object instanceof THREE.PointLight) points++;
    if (object instanceof THREE.RectAreaLight) areas++;
  });
  const chunk = THREE.ShaderChunk.lights_fragment_begin;
  const compact = chunk.replace(
    /#pragma unroll_loop_start\s+for \( int i = 0; i < NUM_RECT_AREA_LIGHTS; i \+\+ \) \{([\s\S]*?)\}\s+#pragma unroll_loop_end/,
    'for ( int i = 0; i < min( cityAreaLightCount, NUM_RECT_AREA_LIGHTS ); i ++ ) {$1}',
  ).replace(
    /#pragma unroll_loop_start\s+for \( int i = 0; i < NUM_POINT_LIGHTS; i \+\+ \) \{([\s\S]*?)\}\s+#pragma unroll_loop_end/,
    original => `#if NUM_POINT_LIGHT_SHADOWS == 0
      for ( int i = 0; i < min( cityPointLightCount, NUM_POINT_LIGHTS ); i ++ ) {
        pointLight = pointLights[ i ];
        getPointLightInfo( pointLight, geometryPosition, directLight );
        if ( directLight.visible ) {
          RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
        }
      }
      #else
      ${original}
      #endif`,
  );
  const materials = new Set<THREE.MeshStandardMaterial>();
  scene.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!(material instanceof THREE.MeshStandardMaterial) || materials.has(material)) continue;
      materials.add(material);
      const previous = material.onBeforeCompile, cacheKey = material.customProgramCacheKey();
      material.onBeforeCompile = (shader, renderer) => {
        previous.call(material, shader, renderer);
        shader.uniforms.cityPointLightCount = { value: points };
        shader.uniforms.cityAreaLightCount = { value: areas };
        shader.fragmentShader = 'uniform int cityPointLightCount;\nuniform int cityAreaLightCount;\n' +
          shader.fragmentShader.replace('#include <lights_fragment_begin>', compact);
      };
      material.customProgramCacheKey = () => cacheKey + '|city-compact-light-loops-v1';
      material.needsUpdate = true;
    }
  });
  return { points, areas, materials: materials.size };
}

/** Collect the highest subtrees under `root` that contain no THREE.Light nodes.
 * Hiding these nodes culls geometry without changing Three.js's visible light
 * count (which would otherwise trigger synchronous GLSL shader recompilation). */
export function collectNonLightRoots(root: THREE.Object3D): THREE.Object3D[] {
  const hasLight = new Set<THREE.Object3D>();
  root.traverse(object => {
    if (object instanceof THREE.Light) {
      for (let p: THREE.Object3D | null = object; p; p = p.parent) {
        hasLight.add(p);
        if (p === root) break;
      }
    }
  });
  const result: THREE.Object3D[] = [];
  function visit(node: THREE.Object3D) {
    if (!hasLight.has(node)) {
      result.push(node);
      return;
    }
    for (const child of node.children) {
      if (!(child instanceof THREE.Light)) visit(child);
    }
  }
  visit(root);
  return result;
}

/** Reflectors must not recursively render the city for AO/depth/probe cameras.
 * Exterior plaza/garden/bar reflectors also share a strict per-frame budget and
 * skip hidden indoor geometry and sub-pixel micro-details so walking stays fluid. */
export function restrictCityReflections(scene: THREE.Scene, camera: THREE.Camera) {
  const restore: (() => void)[] = [];
  let frame = 0;
  let exteriorRenderedFrame = -1;
  let roundRobinCursor = 0;
  const lastCamPos = new THREE.Vector3(Number.NaN, Number.NaN, Number.NaN);
  const lastCamQuat = new THREE.Quaternion(Number.NaN, Number.NaN, Number.NaN, Number.NaN);
  let cameraMoved = true;

  type ExteriorEntry = {
    mesh: THREE.Mesh;
    isGarden: boolean;
    lastUpdatedAt: number;
    run: (renderer: THREE.WebGLRenderer, renderScene: THREE.Scene, renderCamera: THREE.Camera, geometry: THREE.BufferGeometry, material: THREE.Material, group: THREE.Group) => void;
  };
  const exteriorEntries: ExteriorEntry[] = [];
  const hiddenAlwaysNames = [
    'O’s City Apartment · reference floor plan',
    'North City · behind the island',
    'Circuit Market · ten independent street vendors',
    'City residents · quiet standing activity',
    'Circuit Market · exterior weather beyond covered balcony',
  ];
  let cachedHiddenAlways: THREE.Object3D[] | undefined;
  let cachedGardenRoots: THREE.Object3D[] | undefined;

  function resolveHiddenTargets() {
    if (!cachedHiddenAlways) {
      cachedHiddenAlways = [];
      for (const name of hiddenAlwaysNames) {
        const target = scene.getObjectByName(name);
        if (target) cachedHiddenAlways.push(...collectNonLightRoots(target));
      }
    }
    if (!cachedGardenRoots) {
      const garden = scene.getObjectByName('Circuit Garden · southern balcony park');
      cachedGardenRoots = garden ? collectNonLightRoots(garden) : [];
    }
  }

  scene.traverse(object => {
    if (!(object instanceof THREE.Mesh) || !(object as THREE.Mesh & { isReflector?: boolean }).isReflector) return;
    const original = object.onBeforeRender;
    const isMirror = object.name === 'Round vanity planar mirror';
    if (isMirror) {
      let lastFrame = -1;
      object.onBeforeRender = function (renderer, renderScene, renderCamera, ...args) {
        if (renderCamera !== camera || renderScene.overrideMaterial !== null || lastFrame === frame) return;
        lastFrame = frame;
        original.call(this, renderer, renderScene, renderCamera, ...args);
      };
      restore.push(() => { object.onBeforeRender = original; });
      return;
    }

    const isGarden = object.name.startsWith('Circuit Garden');
    const entryIndex = exteriorEntries.length;
    const runHidden = (renderer: THREE.WebGLRenderer, renderScene: THREE.Scene, renderCamera: THREE.Camera, geometry: THREE.BufferGeometry, material: THREE.Material, group: THREE.Group) => {
      resolveHiddenTargets();
      const hidden: THREE.Object3D[] = [];
      for (const target of cachedHiddenAlways!) {
        if (target.visible) { target.visible = false; hidden.push(target); }
      }
      if (!isGarden) {
        for (const target of cachedGardenRoots!) {
          if (target.visible) { target.visible = false; hidden.push(target); }
        }
      }
      try {
        original.call(object, renderer, renderScene, renderCamera, geometry, material, group);
      } finally {
        for (const target of hidden) target.visible = true;
      }
    };
    const entry: ExteriorEntry = {
      mesh: object,
      isGarden,
      lastUpdatedAt: 0,
      run: runHidden,
    };
    exteriorEntries.push(entry);

    let lastFrame = -1;
    object.onBeforeRender = function (renderer, renderScene, renderCamera, geometry, material, group) {
      if (renderCamera !== camera || renderScene.overrideMaterial !== null || lastFrame === frame) return;
      const forceFull = renderScene.userData.forceFullUpdate === true;
      const cx = renderCamera.position.x, cy = renderCamera.position.y, cz = renderCamera.position.z;
      const nearBalconyView = insideCityBalcony(cx, cz, -0.35) || (cx >= 1.2 && cz <= 1.2) || cy < -15;
      if (!forceFull && !nearBalconyView) return;
      const now = performance.now();
      if (!forceFull) {
        if (exteriorRenderedFrame === frame) return;
        const minInterval = cameraMoved ? 90 : 250;
        if (entry.lastUpdatedAt > 0 && now - entry.lastUpdatedAt < minInterval) return;
        // Prefer round-robin fairness when multiple exterior reflectors are visible.
        if (exteriorEntries.length > 1 && entry.lastUpdatedAt > 0 && entryIndex !== roundRobinCursor) {
          const preferred = exteriorEntries[roundRobinCursor];
          if (preferred.mesh.visible && now - preferred.lastUpdatedAt >= minInterval) return;
        }
      }
      lastFrame = frame;
      exteriorRenderedFrame = frame;
      entry.lastUpdatedAt = now;
      roundRobinCursor = (entryIndex + 1) % Math.max(1, exteriorEntries.length);
      runHidden(renderer, renderScene, renderCamera, geometry, material, group);
    };
    restore.push(() => { object.onBeforeRender = original; });
  });

  return {
    beginFrame: () => {
      frame++;
      cameraMoved = camera.position.distanceToSquared(lastCamPos) > 1e-5
        || Math.abs(camera.quaternion.dot(lastCamQuat)) < 0.999995;
      lastCamPos.copy(camera.position);
      lastCamQuat.copy(camera.quaternion);
    },
    warmAll: (renderer: THREE.WebGLRenderer) => {
      const savedPos = camera.position.clone();
      const savedQuat = camera.quaternion.clone();
      try {
        camera.position.set(3.8, 1.65, -5);
        camera.lookAt(48, -26, 20);
        camera.updateMatrixWorld(true);
        for (const entry of exteriorEntries) {
          const prevVis = entry.mesh.visible;
          entry.mesh.visible = true;
          try {
            entry.run(renderer, scene, camera, entry.mesh.geometry, entry.mesh.material as THREE.Material, null as unknown as THREE.Group);
            entry.lastUpdatedAt = performance.now();
          } finally {
            entry.mesh.visible = prevVis;
          }
        }
      } finally {
        camera.position.copy(savedPos);
        camera.quaternion.copy(savedQuat);
        camera.updateMatrixWorld(true);
      }
    },
    dispose: () => restore.forEach(fn => fn()),
  };
}
