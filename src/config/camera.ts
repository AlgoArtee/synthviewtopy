import type { PerspectiveCamera } from 'three';

/** A comfortable walking lens; very wide displays must not widen it indefinitely. */
export const NATURAL_VERTICAL_FOV = 45;
export const MAX_HORIZONTAL_FOV = 80;
export const MIN_ZOOM_FOV = 30;
export const MAX_ZOOM_FOV = 55;

export function effectiveVerticalFov(requested: number, aspect: number) {
  const safeRequest = Number.isFinite(requested) ? Math.max(1, Math.min(120, requested)) : NATURAL_VERTICAL_FOV;
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const horizontalLimit = 2 * Math.atan(Math.tan(MAX_HORIZONTAL_FOV * Math.PI / 360) / safeAspect) * 180 / Math.PI;
  return Math.min(safeRequest, horizontalLimit);
}

export function requestedFieldOfView(camera: PerspectiveCamera): number {
  return camera.userData.requestedFieldOfView ?? camera.fov;
}

/** Keep the requested lens separate, so repeated landscape/portrait resizes are reversible. */
export function applyPerspectiveLens(camera: PerspectiveCamera, requested = requestedFieldOfView(camera)) {
  camera.userData.requestedFieldOfView = Number.isFinite(requested) ? requested : NATURAL_VERTICAL_FOV;
  camera.fov = effectiveVerticalFov(camera.userData.requestedFieldOfView, camera.aspect);
  camera.updateProjectionMatrix();
}

export function perspectiveLensSnapshot(camera: PerspectiveCamera) {
  return {
    requestedFieldOfView: requestedFieldOfView(camera),
    effectiveFieldOfView: camera.getEffectiveFOV(),
    horizontalFieldOfView: 2 * Math.atan(Math.tan(camera.getEffectiveFOV() * Math.PI / 360) * camera.aspect) * 180 / Math.PI,
    aspect: camera.aspect,
  };
}
