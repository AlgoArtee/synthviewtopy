import * as THREE from 'three';
import type { createCityNeonAtmosphere } from './osCityNeonAtmosphere';
import { createCityStreamClock } from './osCityStreamClock';

type StreamPart = 'root' | 'trunk' | 'branch' | 'hanging strand' | 'canopy';
type StreamPath = { curve: THREE.Curve<THREE.Vector3>; color: string; tree: number; part: StreamPart; scale: number };

/** Bake the actual tree curves once; the GPU moves packets and their tails along them. */
export function createOsCityTreeStreams(neon: ReturnType<typeof createCityNeonAtmosphere>) {
  const paths: StreamPath[] = [];
  const time = { value: 0 };
  const clock = createCityStreamClock();
  clock.setSpeed(.2);
  const targetScale = { value: 1 };
  const samples = 96, tailLength = 12;
  let particleCount = 0;

  function add(curve: THREE.Curve<THREE.Vector3>, color: string, tree: number, part: StreamPart, scale = 1) {
    paths.push({ curve, color, tree, part, scale });
  }

  function build() {
    const routeData = new Float32Array(samples * paths.length * 4);
    const positions: number[] = [], colors: number[] = [], routes: number[] = [], packets: number[] = [];
    const bounds = new THREE.Box3();
    paths.forEach((path, row) => {
      const length = path.curve.getLength(), speed = (3.6 + (row % 7) * .22) * path.scale;
      for (let sample = 0; sample < samples; sample++) {
        const point = path.curve.getPointAt(sample / (samples - 1));
        const offset = (row * samples + sample) * 4;
        routeData.set([point.x, point.y, point.z, 1], offset);
        bounds.expandByPoint(point);
      }
      const count = Math.max(1, Math.ceil(length / 7));
      const tint = new THREE.Color(path.color).lerp(new THREE.Color('#ffffff'), .28).multiplyScalar(3.8);
      const tailSpacing = Math.min(.09, length / speed * .65 / (tailLength - 1));
      for (let packet = 0; packet < count; packet++) for (let tail = 0; tail < tailLength; tail++) {
        positions.push(0, 0, 0);
        colors.push(tint.r, tint.g, tint.b);
        routes.push((row + .5) / paths.length, speed / Math.max(length, .1), packet / count + (row * .618034) % 1);
        packets.push(tail * tailSpacing, tail === 0 ? 1.05 * path.scale : .58 * path.scale * (1 - tail * .045), Math.pow(1 - tail / tailLength, 1.25), tail === 0 ? 1 : 0);
      }
    });
    particleCount = positions.length / 3;
    const routeMap = new THREE.DataTexture(routeData, samples, paths.length, THREE.RGBAFormat, THREE.FloatType);
    routeMap.name = 'Data Park · sampled tree stream curves';
    routeMap.needsUpdate = true;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('streamRoute', new THREE.Float32BufferAttribute(routes, 3));
    geometry.setAttribute('streamPacket', new THREE.Float32BufferAttribute(packets, 4));
    geometry.boundingBox = bounds.clone().expandByScalar(1);
    geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere());

    const material = new THREE.PointsMaterial({
      color: '#ffffff', size: 1, vertexColors: true, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true,
    });
    material.name = 'Data Park · travelling sparkle streams';
    neon.register(material, 'neon', material.name);
    const previous = material.onBeforeCompile, cacheKey = material.customProgramCacheKey();
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer);
      shader.uniforms.treeStreamTime = time;
      shader.uniforms.streamTargetScale = targetScale;
      shader.uniforms.treeStreamPaths = { value: routeMap };
      shader.vertexShader = `
        uniform float treeStreamTime;
        uniform float streamTargetScale;
        uniform sampler2D treeStreamPaths;
        attribute vec3 streamRoute;
        attribute vec4 streamPacket;
        varying float streamAlpha;
        varying float streamHead;
      ` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        float progress = fract((treeStreamTime - streamPacket.x) * streamRoute.y + streamRoute.z);
        float routeIndex = progress * ${samples - 1}.0;
        float sampleIndex = floor(routeIndex);
        vec3 start = texture2D(treeStreamPaths, vec2((sampleIndex + 0.5) / ${samples}.0, streamRoute.x)).xyz;
        vec3 end = texture2D(treeStreamPaths, vec2((min(sampleIndex + 1.0, ${samples - 1}.0) + 0.5) / ${samples}.0, streamRoute.x)).xyz;
        vec3 transformed = mix(start, end, fract(routeIndex));
        streamAlpha = streamPacket.z * smoothstep(0.0, 0.035, progress) * (1.0 - smoothstep(0.94, 1.0, progress));
        streamAlpha *= 0.8 + 0.2 * sin(treeStreamTime * 4.0 + streamRoute.z * 31.0);
        streamHead = streamPacket.w;
      `).replace('#include <project_vertex>', `
        #include <project_vertex>
        mvPosition.xyz += normalize(-mvPosition.xyz) * 0.16;
        gl_Position = projectionMatrix * mvPosition;
      `).replace('#include <logdepthbuf_vertex>', `
        float minimumSize = mix(3.5, 8.0, streamPacket.w) * size;
        gl_PointSize = min(36.0 * size, max(gl_PointSize * streamPacket.y, minimumSize)) * streamTargetScale;
        #include <logdepthbuf_vertex>
      `);
      shader.fragmentShader = 'varying float streamAlpha;\nvarying float streamHead;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', `
        vec2 sparkle = abs(gl_PointCoord - 0.5) * 2.0;
        float radius = length(sparkle);
        float halo = exp(-radius * radius * 5.5) * 0.35;
        float core = 1.0 - smoothstep(0.12, 0.52, radius);
        float rays = exp(-min(sparkle.x, sparkle.y) * 26.0) * pow(max(0.0, 1.0 - max(sparkle.x, sparkle.y)), 2.0);
        diffuseColor.a *= streamAlpha * min(1.0, halo + core + rays * streamHead * 0.7);
        float whiteCore = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(whiteCore), core * streamHead * 0.65);
        if (radius > 1.0 || diffuseColor.a < 0.008) discard;
        #include <alphatest_fragment>
      `);
    };
    material.customProgramCacheKey = () => cacheKey + '|tree-sparkle-streams-v2';
    material.addEventListener('dispose', () => routeMap.dispose());
    const points = new THREE.Points(geometry, material);
    points.name = material.name;
    points.onBeforeRender = renderer => {
      targetScale.value = (renderer.getRenderTarget()?.height ?? renderer.domElement.height) / renderer.domElement.height;
    };
    return points;
  }

  const snapshot = () => ({
    paths: paths.length, trees: new Set(paths.map(path => path.tree)).size,
    parts: Object.fromEntries(['root', 'trunk', 'branch', 'hanging strand', 'canopy'].map(part => [part, paths.filter(path => path.part === part).length])),
    particles: particleCount, drawCalls: 1, animationTime: time.value, speed: clock.getSpeed(),
    direction: 'roots inward, trunks upward, branches outward, willow strands downward',
  });
  return { add, build, snapshot, getSpeed: clock.getSpeed, setSpeed: clock.setSpeed,
    update(elapsed: number) { time.value = clock.step(elapsed); } };
}
