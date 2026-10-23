import * as THREE from 'three';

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

/** Reflectors must not recursively render the city for AO/depth/probe cameras.
 * Main-view reflection textures are reused by those auxiliary passes. */
export function restrictCityReflections(scene: THREE.Scene, camera: THREE.Camera) {
  const restore: (() => void)[] = [];
  let frame = 0;
  scene.traverse(object => {
    if (!(object as THREE.Mesh & { isReflector?: boolean }).isReflector) return;
    const original = object.onBeforeRender;
    let lastFrame = -1;
    object.onBeforeRender = function (renderer, renderScene, renderCamera, ...args) {
      if (renderCamera !== camera || renderScene.overrideMaterial !== null || lastFrame === frame) return;
      lastFrame = frame;
      original.call(this, renderer, renderScene, renderCamera, ...args);
    };
    restore.push(() => { object.onBeforeRender = original; });
  });
  return { beginFrame: () => { frame++; }, dispose: () => restore.forEach(fn => fn()) };
}
