import * as THREE from 'three';
import type { RoomNavigation } from './liminetteRoom';

import { CITY_BED, insideCityFootprint, insideCityBalcony } from './osCityLayout';
export { CITY_BED } from './osCityLayout';
export function cityFloorHeight(x: number, z: number) {
  return x >= CITY_BED.minX && x <= CITY_BED.maxX && z >= CITY_BED.minZ && z <= CITY_BED.maxZ ? CITY_BED.height : 0;
}
/** Deliberate climb at the mattress edge, then normal walking on its elevated surface. */
export function createCityNavigation(colliders: THREE.Box3[], guardrails: THREE.Box3[] = []): RoomNavigation {
  const radius = .24, eye = 1.65, walkSpeed = 2.4;
  const rails = new Set(guardrails), railEyeInset = .02;
  const reducedMotion = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };
  let lastJump = false, climbing = false, settling = false, progress = 0, lastPosition = new THREE.Vector3();
  let velX = 0, velZ = 0, stridePhase = 0, bobAmplitude = 0;
  const from = new THREE.Vector3(), to = new THREE.Vector3();
  function nearBed(p: THREE.Vector3) {
    const x = THREE.MathUtils.clamp(p.x, CITY_BED.minX + radius, CITY_BED.maxX - radius);
    return Math.hypot(p.x - x, p.z - CITY_BED.maxZ) < .85 && p.z > CITY_BED.maxZ - .15;
  }
  function clear(x: number, z: number, support: number) {
    // This position is the eye, above the waist-high guard. Allow the head to
    // lean over its cap, but contain it inside the slab. Keep ordinary body
    // clearance at the walls, doorway, planter and balcony's inner edges.
    if (!insideCityFootprint(x, z, radius)
      && !(rails.size && insideCityBalcony(x, z, radius, railEyeInset))) return false;
    for (const box of colliders) {
      if (rails.has(box)) continue;
      if (box.max.y < support + .18 || box.min.y > support + 1.8) continue;
      const nx = THREE.MathUtils.clamp(x, box.min.x, box.max.x), nz = THREE.MathUtils.clamp(z, box.min.z, box.max.z);
      if ((nx - x) ** 2 + (nz - z) ** 2 < radius ** 2) return false;
    }
    return true;
  }
  function nearestCornerNormal(x: number, z: number, support: number): [number, number] | null {
    let bestDistSq = (radius + .08) ** 2;
    let bestNx = 0, bestNz = 0, found = false;
    for (const box of colliders) {
      if (rails.has(box)) continue;
      if (box.max.y < support + .18 || box.min.y > support + 1.8) continue;
      const cx = THREE.MathUtils.clamp(x, box.min.x, box.max.x);
      const cz = THREE.MathUtils.clamp(z, box.min.z, box.max.z);
      const ox = x - cx, oz = z - cz;
      const distSq = ox * ox + oz * oz;
      if (distSq > 1e-6 && distSq < bestDistSq) {
        bestDistSq = distSq;
        const dist = Math.sqrt(distSq);
        bestNx = ox / dist;
        bestNz = oz / dist;
        found = true;
      }
    }
    return found ? [bestNx, bestNz] : null;
  }
  return {
    controls: 'Drag to look; WASD/arrows to walk; Space or Climb bed at the mattress edge; walk off to step down; Room guide for weather and viewpoints',
    reset(position) {
      climbing = false; settling = false; progress = 0; lastJump = false;
      velX = 0; velZ = 0; stridePhase = 0; bobAmplitude = 0;
      lastPosition.copy(position);
    },
    step(position, direction, dt, jump) {
      const safeDt = Math.max(0, Math.min(dt, .05));
      if (jump && !lastJump && !climbing && cityFloorHeight(position.x, position.z) === 0 && nearBed(position)) {
        from.copy(position); to.set(THREE.MathUtils.clamp(position.x, CITY_BED.minX + radius + .05, CITY_BED.maxX - radius - .05), eye + CITY_BED.height, CITY_BED.maxZ - .36);
        climbing = true; progress = 0; velX = 0; velZ = 0; bobAmplitude = 0;
      }
      lastJump = jump;
      let actualSpeed = 0;
      if (climbing) {
        progress = Math.min(1, progress + safeDt / .7);
        const t = THREE.MathUtils.smoothstep(progress, 0, 1);
        position.lerpVectors(from, to, t);
        if (progress === 1) climbing = false;
      } else {
        const hasInput = direction.lengthSq() > 0;
        const targetVx = hasInput ? direction.x * walkSpeed : 0;
        const targetVz = hasInput ? direction.z * walkSpeed : 0;
        const blend = 1 - Math.exp(-safeDt * (hasInput ? 14 : 18));
        velX += (targetVx - velX) * blend;
        velZ += (targetVz - velZ) * blend;
        if (!hasInput && Math.hypot(velX, velZ) < .03) {
          velX = 0; velZ = 0;
        }
        const dx = velX * safeDt, dz = velZ * safeDt;
        const requestedDist = Math.hypot(dx, dz);
        if (requestedDist > 1e-6) {
          const startX = position.x, startZ = position.z;
          const support = cityFloorHeight(startX, startZ);
          const tryMove = (x: number, z: number) => {
            const next = cityFloorHeight(x, z);
            return next <= support + .2 && clear(x, z, next);
          };
          if (tryMove(startX + dx, startZ + dz)) {
            position.x = startX + dx;
            position.z = startZ + dz;
          } else {
            const moveAxis = (axis: 'x' | 'z', distance: number) => {
              if (!distance) return 0;
              const start = position[axis];
              const allowed = (fraction: number) => tryMove(axis === 'x' ? start + distance * fraction : position.x, axis === 'z' ? start + distance * fraction : position.z);
              let fraction = 1;
              if (!allowed(1)) {
                // Resolve the remaining safe part of a step instead of stopping a
                // whole frame short of the rail (up to 12cm on a slow frame).
                let low = 0, high = 1;
                for (let i = 0; i < 8; i++) { const mid = (low + high) / 2; if (allowed(mid)) low = mid; else high = mid; }
                fraction = low;
              }
              position[axis] = start + distance * fraction;
              return fraction;
            };
            // Try the dominant axis first and retry the secondary axis so doorway edges glide smoothly.
            if (Math.abs(dx) >= Math.abs(dz)) {
              const fx = moveAxis('x', dx);
              const fz = moveAxis('z', dz);
              if (fx < .05 && fz > .05) moveAxis('x', dx * (1 - fx));
            } else {
              const fz = moveAxis('z', dz);
              const fx = moveAxis('x', dx);
              if (fz < .05 && fx > .05) moveAxis('z', dz * (1 - fz));
            }
            const movedSoFar = Math.hypot(position.x - startX, position.z - startZ);
            if (movedSoFar < requestedDist * .35) {
              const normal = nearestCornerNormal(position.x, position.z, support);
              if (normal) {
                const tx = -normal[1], tz = normal[0];
                const proj = dx * tx + dz * tz;
                const slideX = tx * proj, slideZ = tz * proj;
                if (Math.hypot(slideX, slideZ) > 1e-5) {
                  let low = 0, high = 1;
                  if (tryMove(position.x + slideX, position.z + slideZ)) {
                    low = 1;
                  } else {
                    for (let i = 0; i < 6; i++) {
                      const mid = (low + high) / 2;
                      if (tryMove(position.x + slideX * mid, position.z + slideZ * mid)) low = mid;
                      else high = mid;
                    }
                  }
                  if (low > .05) {
                    position.x += slideX * low;
                    position.z += slideZ * low;
                  }
                }
              }
            }
          }
          const actualDx = position.x - startX, actualDz = position.z - startZ;
          actualSpeed = safeDt > 1e-5 ? Math.hypot(actualDx, actualDz) / safeDt : 0;
          if (safeDt > 1e-5 && actualSpeed < Math.hypot(velX, velZ) * .85) {
            velX = actualDx / safeDt;
            velZ = actualDz / safeDt;
          }
          if (Math.hypot(actualDx, actualDz) > 1e-5) settling = true;
        }
      }
      if (!climbing) {
        const speedRatio = THREE.MathUtils.clamp(actualSpeed / walkSpeed, 0, 1);
        const targetBob = reducedMotion.matches ? 0 : speedRatio * .014;
        bobAmplitude = THREE.MathUtils.damp(bobAmplitude, targetBob, 12, safeDt);
        if (speedRatio > .05) {
          stridePhase = (stridePhase + safeDt * (2.6 + speedRatio * 7.2)) % (Math.PI * 2);
        } else if (bobAmplitude < .0004) {
          bobAmplitude = 0;
        }
        const bobOffset = bobAmplitude > 0 ? Math.sin(stridePhase) * bobAmplitude : 0;
        const baseHeight = eye + cityFloorHeight(position.x, position.z);
        if (settling || bobAmplitude > 0) {
          position.y = THREE.MathUtils.damp(position.y, baseHeight + bobOffset, 14, safeDt);
          if (bobAmplitude === 0 && Math.abs(position.y - baseHeight) < .0008) {
            position.y = baseHeight;
            settling = false;
          }
        }
      }
      lastPosition.copy(position);
    },
    snapshot: () => ({ mode: climbing ? 'climbing' : cityFloorHeight(lastPosition.x, lastPosition.z) > 0 ? 'on-bed' : 'walking', supportHeight: cityFloorHeight(lastPosition.x, lastPosition.z), canClimbBed: nearBed(lastPosition), climbProgress: progress }),
  };
}
