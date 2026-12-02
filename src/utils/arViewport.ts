import { NormalizedLandmark } from '../types/handquest';

export interface StageSafeInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface VideoCoverTransform {
  videoW: number;
  videoH: number;
  stageW: number;
  stageH: number;
  scale: number;
  drawW: number;
  drawH: number;
  offsetX: number;
  offsetY: number;
}

export const DESKTOP_STAGE_W = 640;
export const DESKTOP_STAGE_H = 480;

export const DEFAULT_DESKTOP_INSETS: StageSafeInsets = {
  top: 66,
  bottom: 58,
  left: 16,
  right: 16,
};

/**
 * Determines whether the current viewport should use the full-screen mobile gameplay layout.
 * Covers portrait phones (e.g., 360x640, 390x844) and landscape phones (e.g., 640x360, 844x390),
 * while preserving the existing desktop/tablet layout on larger viewports.
 */
export function isMobileGameplayViewport(viewportW: number, viewportH: number): boolean {
  if (viewportW <= 0 || viewportH <= 0) return false;
  return viewportW < 768 || (viewportH <= 520 && viewportW <= 960);
}

/**
 * Default HUD safe-area insets inside the stage canvas so interactive game targets
 * never sit behind the top title/cue overlay or bottom controls.
 */
export function getDefaultStageInsets(
  stageW: number,
  stageH: number,
  isMobilePlay: boolean
): StageSafeInsets {
  if (!isMobilePlay) {
    return DEFAULT_DESKTOP_INSETS;
  }
  const isLandscape = stageW > stageH;
  if (isLandscape) {
    return {
      top: 78,
      bottom: 64,
      left: 18,
      right: 18,
    };
  }
  return {
    top: 112,
    bottom: 84,
    left: 14,
    right: 14,
  };
}

/**
 * Computes the exact `object-fit: cover` transform applied to the mirrored camera `<video>`
 * inside a stage box of `(stageW, stageH)`.
 */
export function computeVideoCoverTransform(
  videoW: number,
  videoH: number,
  stageW: number,
  stageH: number
): VideoCoverTransform {
  const safeVideoW = videoW > 0 ? videoW : DESKTOP_STAGE_W;
  const safeVideoH = videoH > 0 ? videoH : DESKTOP_STAGE_H;
  const safeStageW = stageW > 0 ? stageW : DESKTOP_STAGE_W;
  const safeStageH = stageH > 0 ? stageH : DESKTOP_STAGE_H;

  const scale = Math.max(safeStageW / safeVideoW, safeStageH / safeVideoH);
  const drawW = safeVideoW * scale;
  const drawH = safeVideoH * scale;
  const offsetX = (safeStageW - drawW) / 2;
  const offsetY = (safeStageH - drawH) / 2;

  return {
    videoW: safeVideoW,
    videoH: safeVideoH,
    stageW: safeStageW,
    stageH: safeStageH,
    scale,
    drawW,
    drawH,
    offsetX,
    offsetY,
  };
}

/**
 * Projects a normalized MediaPipe raw-camera point `(x, y)` (0..1, unmirrored) into
 * stage/canvas CSS pixels using the exact same `object-cover` crop, scale, and `-scale-x-100`
 * horizontal mirroring as the visible `<video>` element.
 */
export function projectCameraNormToStagePx(
  pt: { x: number; y: number },
  transform: VideoCoverTransform
): { x: number; y: number } {
  return {
    x: transform.offsetX + (1 - pt.x) * transform.drawW,
    y: transform.offsetY + pt.y * transform.drawH,
  };
}

/**
 * Projects a normalized MediaPipe landmark into mirrored normalized stage space (0..1 of stageW/stageH).
 */
export function projectCameraNormToStageNorm(
  pt: { x: number; y: number },
  transform: VideoCoverTransform
): { x: number; y: number } {
  const px = projectCameraNormToStagePx(pt, transform);
  return {
    x: px.x / transform.stageW,
    y: px.y / transform.stageH,
  };
}

/**
 * Projects all 21 MediaPipe landmarks into stage pixel coordinates in one pass.
 */
export function projectLandmarksToStagePx(
  landmarks: NormalizedLandmark[],
  transform: VideoCoverTransform
): Array<{ x: number; y: number; z: number }> {
  return landmarks.map((lm) => {
    const px = projectCameraNormToStagePx(lm, transform);
    return { x: px.x, y: px.y, z: lm.z };
  });
}
