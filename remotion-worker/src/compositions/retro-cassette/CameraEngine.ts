import { Easing, interpolate } from 'remotion';

export interface CameraKeyframe {
  /** Frame index at 60 FPS */
  frame: number;
  /** World X coordinate looked at by the center of the 1080x1080 viewport */
  x: number;
  /** World Y coordinate looked at by the center of the 1080x1080 viewport */
  y: number;
  /** Camera zoom factor (1 = 100%, 2.4 = macro close-up) */
  zoom: number;
  /** Camera rotation in degrees (positive rotates viewport CW -> world appears CCW) */
  rotateDeg: number;
  /** Easing function transitioning FROM previous keyframe INTO this keyframe */
  easing?: (t: number) => number;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  rotateDeg: number;
}

/**
 * Evaluates smooth piecewise camera coordinates across a sequence of keyframes.
 * Ensures zero frame pops and cinema-grade ease-in-out motion across the giant canvas.
 */
export function evaluateCamera(
  frame: number,
  keyframes: CameraKeyframe[],
): CameraState {
  if (keyframes.length === 0) {
    return { x: 0, y: 0, zoom: 1, rotateDeg: 0 };
  }
  if (frame <= keyframes[0].frame) {
    const k = keyframes[0];
    return { x: k.x, y: k.y, zoom: k.zoom, rotateDeg: k.rotateDeg };
  }
  const last = keyframes[keyframes.length - 1];
  if (frame >= last.frame) {
    return { x: last.x, y: last.y, zoom: last.zoom, rotateDeg: last.rotateDeg };
  }

  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const span = Math.max(1, b.frame - a.frame);
      const rawT = (frame - a.frame) / span;
      const easeFn = b.easing ?? Easing.inOut(Easing.cubic);
      const t = easeFn(Math.max(0, Math.min(1, rawT)));

      return {
        x: interpolate(t, [0, 1], [a.x, b.x]),
        y: interpolate(t, [0, 1], [a.y, b.y]),
        zoom: interpolate(t, [0, 1], [a.zoom, b.zoom]),
        rotateDeg: interpolate(t, [0, 1], [a.rotateDeg, b.rotateDeg]),
      };
    }
  }

  return { x: last.x, y: last.y, zoom: last.zoom, rotateDeg: last.rotateDeg };
}

export interface HandheldDrift {
  dx: number;
  dy: number;
  dRot: number;
}

export function getHandheldDrift(frame?: number): HandheldDrift {
  if (frame === undefined) {
    return { dx: 0, dy: 0, dRot: 0 };
  }
  return {
    dx: Math.sin(frame * 0.032) * 2.2,
    dy: Math.cos(frame * 0.027) * 2.0,
    dRot: Math.sin(frame * 0.021) * 0.28,
  };
}

/**
 * Computes CSS transform string placing world point (cam.x, cam.y)
 * directly at the center (540, 540) of the 1080x1080 square viewport.
 */
export function getWorldCameraTransform(
  cam: CameraState,
  viewportW = 1080,
  viewportH = 1080,
  handheldFrame?: number,
): string {
  const { dx, dy, dRot } = getHandheldDrift(handheldFrame);
  const cx = viewportW / 2;
  const cy = viewportH / 2;

  return `translate(${cx + dx}px, ${cy + dy}px) scale(${cam.zoom}) rotate(${
    cam.rotateDeg + dRot
  }deg) translate(${-cam.x}px, ${-cam.y}px)`;
}
