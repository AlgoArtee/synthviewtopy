import * as THREE from 'three';
import type { createCityNeonAtmosphere } from './osCityNeonAtmosphere';

/** White pinpoints fixed to the foliage, with independently phased, gentle twinkles. */
export function createOsCityCrownSparkles(neon: ReturnType<typeof createCityNeonAtmosphere>) {
  const positions: number[] = [], settings: number[] = [], trees = new Set<number>();
  const time = { value: 0 };
  const targetScale = { value: 1 };
  let seed = 72483;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

  function add(point: THREE.Vector3, tree: number, scale = 1) {
    positions.push(point.x, point.y, point.z);
    settings.push(random() * Math.PI * 2, .9 + random() * 1.2, (.64 + random() * .36) * scale);
    trees.add(tree);
  }

  function build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('crownTwinkle', new THREE.Float32BufferAttribute(settings, 3));
    geometry.computeBoundingSphere();
    geometry.boundingSphere!.radius += 1;
    const material = new THREE.PointsMaterial({
      color: new THREE.Color('#ffffff').multiplyScalar(6.0), size: 1,
      transparent: true, blending: THREE.AdditiveBlending, depthTest: true, depthWrite: false,
    });
    material.name = 'Data Park · white crown sparkles';
    neon.register(material, 'neon', material.name);
    const previous = material.onBeforeCompile, cacheKey = material.customProgramCacheKey();
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer);
      shader.uniforms.crownSparkleTime = time;
      shader.uniforms.crownTargetScale = targetScale;
      shader.vertexShader = `
        uniform float crownSparkleTime;
        uniform float crownTargetScale;
        attribute vec3 crownTwinkle;
        varying float crownBrightness;
      ` + shader.vertexShader;
      // Pull the light core just clear of its own petal/fiber while preserving scene occlusion.
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        mvPosition.xyz += normalize(-mvPosition.xyz) * 0.18;
        gl_Position = projectionMatrix * mvPosition;
      `).replace('#include <logdepthbuf_vertex>', `
        float pulse = pow(0.5 + 0.5 * sin(crownSparkleTime * crownTwinkle.y + crownTwinkle.x), 4.0);
        crownBrightness = 0.05 + pulse * 0.95;
        // PointsMaterial's size uniform includes pixel ratio: keep a readable CSS-pixel core.
        float minimumSize = mix(5.0, 10.5, pulse) * size;
        gl_PointSize = min(32.0 * size, max(gl_PointSize * crownTwinkle.z, minimumSize)) * crownTargetScale;
        #include <logdepthbuf_vertex>
      `);
      shader.fragmentShader = 'varying float crownBrightness;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', `
        vec2 sparkle = abs(gl_PointCoord - 0.5) * 2.0;
        float radius = length(sparkle);
        float core = 1.0 - smoothstep(0.16, 0.48, radius);
        float halo = exp(-radius * radius * 5.0) * 0.22;
        float rays = exp(-min(sparkle.x, sparkle.y) * 28.0) * pow(max(0.0, 1.0 - max(sparkle.x, sparkle.y)), 1.8);
        diffuseColor.a *= crownBrightness * min(1.0, core + halo + rays * 0.8);
        if (radius > 1.0 || diffuseColor.a < 0.008) discard;
        #include <alphatest_fragment>
      `);
    };
    material.customProgramCacheKey = () => cacheKey + '|white-crown-sparkles-v2';
    const points = new THREE.Points(geometry, material);
    points.name = material.name;
    // Low-resolution reflection/probe targets must not magnify the screen-size floor.
    points.onBeforeRender = renderer => {
      targetScale.value = (renderer.getRenderTarget()?.height ?? renderer.domElement.height) / renderer.domElement.height;
    };
    return points;
  }

  return { add, build, update(elapsed: number) { time.value = elapsed; },
    snapshot: () => ({ points: positions.length / 3, trees: trees.size, color: '#ffffff', animationTime: time.value, drawCalls: 1 }),
  };
}
