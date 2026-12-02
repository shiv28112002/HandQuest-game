import { CalibrationProfile, ImuReading, MiniGameId, NormalizedLandmark } from '../types/handquest';
import { DEFAULT_DESKTOP_INSETS, StageSafeInsets } from './arViewport';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function clamp01(val: number): number {
  return clamp(val, 0, 1);
}

export function computeCalibratedOpenRatio(
  fingerSpread: number,
  calibration: Pick<CalibrationProfile, 'openHandTargetSpread' | 'closedHandTargetSpread'>,
  therapistTargetExtensionPct = 68
): number {
  const closed = clamp(calibration.closedHandTargetSpread ?? 0.25, 0.08, 0.55);
  const therapistOpen = clamp((therapistTargetExtensionPct / 100) * 0.88, 0.46, 0.86);
  const calOpen = clamp(
    Math.max(calibration.openHandTargetSpread ?? 0.68, therapistOpen * 0.92),
    closed + 0.16,
    0.92
  );
  return clamp01((fingerSpread - closed) / Math.max(0.12, calOpen - closed));
}

// ============================================================================
// GAME 1: WINDMILL GARDEN
// ============================================================================

export interface WindmillState {
  prevFingerAngleRad: number | null;
  prevTipAngleAroundWristRad: number | null;
  prevWristPx: { x: number; y: number } | null;
  lapStartAngleRad: number | null;
  netCircleAngleRad: number;
  bladeAngleRad: number;
  bladeVelRadPerSec: number;
  gearSnapAnim: number;
  waterPulseAnim: number;
  fountainFillPct: number;
  turnsCompleted: number;
  lastTipAngleRad: number | null;
  lastTipRadiusPx: number;
}

export interface WindmillStepResult {
  turnCompleted: boolean;
  turnsDelta: number;
  addedProgress: boolean;
  wristOutOfBounds: boolean;
  trackingLost: boolean;
  angularDeltaRad: number;
  circleProgress01: number;
  hubPx: { x: number; y: number };
  wristPx: { x: number; y: number };
  tipPx: { x: number; y: number };
}

export const WINDMILL_CUE = 'Keep your wrist in place. Trace one full circle with your index finger.';
export const WINDMILL_TURN_COMPLETE_CUE = 'One full turn.';
export const WINDMILL_FULL_CIRCLE_RAD = Math.PI * 2;
const WINDMILL_JITTER_RAD = 0.015; // ~0.86 deg jitter filter without discarding accumulated slow motion
const WINDMILL_MIN_CENTER_RADIUS_PX = 28;

export function getWindmillHubPx(
  hubNorm: { x: number; y: number },
  canvasW = 640,
  canvasH = 480,
  insets?: StageSafeInsets
): { x: number; y: number; guideR: number; calibratedAreaR: number } {
  const isClassicDesktop = !insets && canvasW === 640 && canvasH === 480;
  if (isClassicDesktop) {
    const guideR = Math.round(Math.min(canvasW, canvasH) * 0.275);
    const calibratedAreaR = Math.round(Math.min(canvasW, canvasH) * 0.24);
    const minX = guideR + 28;
    const maxX = Math.max(minX + 20, canvasW - guideR - 110);
    const minY = guideR + 24;
    const maxY = Math.max(minY + 20, canvasH - guideR - 26);

    return {
      x: Math.round(clamp(hubNorm.x * canvasW, minX, maxX)),
      y: Math.round(clamp(hubNorm.y * canvasH, minY, maxY)),
      guideR,
      calibratedAreaR,
    };
  }

  const ins = insets ?? DEFAULT_DESKTOP_INSETS;
  const playLeft = ins.left;
  const playRight = Math.max(playLeft + 200, canvasW - ins.right);
  const playTop = ins.top;
  const playBottom = Math.max(playTop + 160, canvasH - ins.bottom);
  const playW = playRight - playLeft;
  const playH = playBottom - playTop;
  const isPortrait = canvasH > canvasW;

  const fountainReserveRight = isPortrait ? 0 : playW >= 460 ? 104 : 74;
  const fountainReserveBottom = isPortrait ? 78 : 8;
  const availW = Math.max(140, playW - fountainReserveRight - 24);
  const availH = Math.max(140, playH - fountainReserveBottom - 20);

  const guideR = Math.round(clamp(Math.min(availW * 0.41, availH * 0.42), 54, 128));
  const calibratedAreaR = Math.round(guideR * 0.87);

  const minX = playLeft + guideR + 12;
  const maxX = Math.max(minX, playRight - fountainReserveRight - guideR - 12);
  const minY = playTop + guideR + 12;
  const maxY = Math.max(minY, playBottom - fountainReserveBottom - guideR - 8);

  const desiredX = isPortrait ? playLeft + playW * 0.5 : hubNorm.x * canvasW;
  const desiredY = isPortrait ? minY + (maxY - minY) * 0.5 : hubNorm.y * canvasH;

  return {
    x: Math.round(clamp(desiredX, minX, maxX)),
    y: Math.round(clamp(desiredY, minY, maxY)),
    guideR,
    calibratedAreaR,
  };
}

export function createInitialWindmillState(): WindmillState {
  return {
    prevFingerAngleRad: null,
    prevTipAngleAroundWristRad: null,
    prevWristPx: null,
    lapStartAngleRad: null,
    netCircleAngleRad: 0,
    bladeAngleRad: 0,
    bladeVelRadPerSec: 0,
    gearSnapAnim: 0,
    waterPulseAnim: 0,
    fountainFillPct: 0,
    turnsCompleted: 0,
    lastTipAngleRad: null,
    lastTipRadiusPx: 0,
  };
}

export function discardUnfinishedWindmillCircle(state: WindmillState): void {
  state.prevFingerAngleRad = null;
  state.prevTipAngleAroundWristRad = null;
  state.prevWristPx = null;
  state.lapStartAngleRad = null;
  state.netCircleAngleRad = 0;
  state.lastTipAngleRad = null;
  state.lastTipRadiusPx = 0;
}

export function stepWindmillGarden(
  state: WindmillState,
  landmarks: NormalizedLandmark[],
  dtSec: number,
  canvasW: number,
  canvasH: number,
  targetTurns: number,
  hubNorm: { x: number; y: number } = { x: 0.45, y: 0.56 },
  options?: {
    insets?: StageSafeInsets;
    projectedWristPx?: { x: number; y: number } | null;
    projectedTipPx?: { x: number; y: number } | null;
  }
): WindmillStepResult {
  const safeDt = clamp(dtSec, 0.012, 0.12);
  const hub = getWindmillHubPx(hubNorm, canvasW, canvasH, options?.insets);
  const hubPx = { x: hub.x, y: hub.y };

  state.gearSnapAnim = Math.max(0, state.gearSnapAnim - safeDt * 1.9);
  state.waterPulseAnim = Math.max(0, state.waterPulseAnim - safeDt * 0.85);

  const coastBlades = () => {
    state.bladeVelRadPerSec *= Math.pow(0.06, safeDt);
    if (Math.abs(state.bladeVelRadPerSec) < 0.025) state.bladeVelRadPerSec = 0;
    state.bladeAngleRad += state.bladeVelRadPerSec * safeDt;
  };

  if (!landmarks || landmarks.length < 9) {
    discardUnfinishedWindmillCircle(state);
    coastBlades();
    return {
      turnCompleted: false,
      turnsDelta: 0,
      addedProgress: false,
      wristOutOfBounds: false,
      trackingLost: true,
      angularDeltaRad: 0,
      circleProgress01: 0,
      hubPx,
      wristPx: hubPx,
      tipPx: { x: hubPx.x, y: hubPx.y - hub.guideR },
    };
  }

  const wrist = landmarks[0];
  const indexTip = landmarks[8];
  const wx = options?.projectedWristPx ? options.projectedWristPx.x : (1 - wrist.x) * canvasW;
  const wy = options?.projectedWristPx ? options.projectedWristPx.y : wrist.y * canvasH;
  const ix = options?.projectedTipPx ? options.projectedTipPx.x : (1 - indexTip.x) * canvasW;
  const iy = options?.projectedTipPx ? options.projectedTipPx.y : indexTip.y * canvasH;
  const wristPx = { x: wx, y: wy };
  const tipPx = { x: ix, y: iy };

  // Check if wrist moved outside its calibrated area around the windmill hub
  const wristDriftPx = Math.hypot(wx - hubPx.x, wy - hubPx.y);
  if (wristDriftPx > hub.calibratedAreaR) {
    discardUnfinishedWindmillCircle(state);
    coastBlades();
    return {
      turnCompleted: false,
      turnsDelta: 0,
      addedProgress: false,
      wristOutOfBounds: true,
      trackingLost: false,
      angularDeltaRad: 0,
      circleProgress01: 0,
      hubPx,
      wristPx,
      tipPx,
    };
  }

  // Track fingertip relative to calibrated wrist center (hubPx)
  const rx = ix - hubPx.x;
  const ry = iy - hubPx.y;
  const radiusPx = Math.hypot(rx, ry);
  const fingerFromWristPx = Math.hypot(ix - wx, iy - wy);

  const thetaWrist = Math.atan2(iy - wy, ix - wx);
  const wristShiftPx = state.prevWristPx
    ? Math.hypot(wx - state.prevWristPx.x, wy - state.prevWristPx.y)
    : 0;
  const deltaWrist =
    state.prevTipAngleAroundWristRad !== null
      ? Math.atan2(
          Math.sin(thetaWrist - state.prevTipAngleAroundWristRad),
          Math.cos(thetaWrist - state.prevTipAngleAroundWristRad)
        )
      : 0;

  let turnsDelta = 0;
  let addedProgress = false;
  let angularDeltaRad = 0;

  if (radiusPx < WINDMILL_MIN_CENTER_RADIUS_PX || fingerFromWristPx < 22) {
    // Movement too close to center -> ignore jitter/center wobble, coast blades
    state.prevFingerAngleRad = null;
    state.prevTipAngleAroundWristRad = null;
    state.prevWristPx = wristPx;
    state.lastTipRadiusPx = radiusPx;
    coastBlades();
  } else {
    const theta = Math.atan2(ry, rx);
    state.lastTipAngleRad = theta;
    state.lastTipRadiusPx = radiusPx;

    if (state.prevFingerAngleRad === null) {
      state.prevFingerAngleRad = theta;
      state.prevTipAngleAroundWristRad = thetaWrist;
      state.prevWristPx = wristPx;
      if (state.lapStartAngleRad === null) {
        state.lapStartAngleRad = theta;
      }
      coastBlades();
    } else {
      const rawDelta = Math.atan2(
        Math.sin(theta - state.prevFingerAngleRad),
        Math.cos(theta - state.prevFingerAngleRad)
      );

      // Guard against implausible single-frame landmark jumps (> ~100 deg)
      if (Math.abs(rawDelta) > 1.75) {
        state.prevFingerAngleRad = theta;
        state.prevTipAngleAroundWristRad = thetaWrist;
        state.prevWristPx = wristPx;
        coastBlades();
      } else if (Math.abs(rawDelta) < WINDMILL_JITTER_RAD) {
        // Ignore tiny jitter without overwriting prevFingerAngleRad so slow sweeps don't lose degrees
        coastBlades();
      } else if (wristShiftPx > 3 && Math.abs(deltaWrist) < 0.01) {
        // Pure whole-hand translation without rotating finger around wrist -> do not spin or score
        state.prevFingerAngleRad = theta;
        state.prevTipAngleAroundWristRad = thetaWrist;
        state.prevWristPx = wristPx;
        coastBlades();
      } else {
        state.prevFingerAngleRad = theta;
        state.prevTipAngleAroundWristRad = thetaWrist;
        state.prevWristPx = wristPx;
        if (state.lapStartAngleRad === null) {
          state.lapStartAngleRad = theta - rawDelta;
        }

        angularDeltaRad = rawDelta;
        addedProgress = true;

        // Blade animation responds immediately to fingertip angular velocity (separate from scoring)
        const instantVel = clamp(rawDelta / safeDt, -14, 14);
        state.bladeVelRadPerSec = state.bladeVelRadPerSec * 0.3 + instantVel * 0.7;
        state.bladeAngleRad += state.bladeVelRadPerSec * safeDt;

        // Signed net rotation for circle scoring (reversing subtracts from unfinished circle)
        state.netCircleAngleRad += rawDelta;

        while (Math.abs(state.netCircleAngleRad) >= WINDMILL_FULL_CIRCLE_RAD - 1e-6) {
          const dir = Math.sign(state.netCircleAngleRad) || 1;
          state.netCircleAngleRad -= dir * WINDMILL_FULL_CIRCLE_RAD;
          if (Math.abs(state.netCircleAngleRad) < 1e-5) state.netCircleAngleRad = 0;
          state.turnsCompleted += 1;
          turnsDelta += 1;
          state.lapStartAngleRad = theta - state.netCircleAngleRad;
          state.gearSnapAnim = 1;
          state.waterPulseAnim = 1;
          state.fountainFillPct = clamp(
            (state.turnsCompleted / Math.max(1, targetTurns)) * 100,
            0,
            100
          );
        }
      }
    }
  }

  const circleProgress01 = clamp01(Math.abs(state.netCircleAngleRad) / WINDMILL_FULL_CIRCLE_RAD);

  return {
    turnCompleted: turnsDelta > 0,
    turnsDelta,
    addedProgress,
    wristOutOfBounds: false,
    trackingLost: false,
    angularDeltaRad,
    circleProgress01,
    hubPx,
    wristPx,
    tipPx,
  };
}

// ============================================================================
// GAME 2: CATCH THE FIREFLIES (6 Free-Flying Fireflies + Open->Close Catch)
// ============================================================================

export const FIREFLY_TARGET_COUNT = 6;
export const FIREFLY_CUE_MOVE = 'Move your open hand over a firefly.';
export const FIREFLY_CUE_CATCH = 'Close your hand to catch it.';
export const FIREFLY_CUE_REOPEN = 'Open your hand for the next firefly.';
export const FIREFLY_CUE = FIREFLY_CUE_MOVE;
export const FIREFLY_COMPLETE_CUE = 'All six fireflies caught.';

export type FireflyEntityStatus = 'flying' | 'to_lantern' | 'caught';

export interface FireflyEntity {
  id: number;
  x: number;
  y: number;
  headingRad: number;
  baseSpeedPxPerSec: number;
  turnFreq: number;
  turnPhase: number;
  turnAmp: number;
  status: FireflyEntityStatus;
  inReach: boolean;
  isClosestTarget: boolean;
  trail: Array<{ x: number; y: number }>;
  flyStartX: number;
  flyStartY: number;
  flyProgress: number;
  targetPaneIdx: number;
}

export interface FireflyState {
  fireflies: FireflyEntity[];
  catchesCompleted: number;
  litPanes: number;
  handReadyOpen: boolean;
  needsReopenCue: boolean;
  isOpenPose: boolean;
  openRatio: number;
  palmX: number;
  palmY: number;
  catchRadiusPx: number;
  flightSpeedScale: number;
  elapsedSec: number;
  lanternGlowAnim: number;
}

export interface FireflyReachConfig {
  catchRadiusPx: number;
  flightSpeedScale: number;
}

export function getFireflyPlayBounds(
  canvasW = 640,
  canvasH = 480,
  insets?: StageSafeInsets
): { minX: number; maxX: number; minY: number; maxY: number } {
  const isClassicDesktop = !insets && canvasW === 640 && canvasH === 480;
  if (isClassicDesktop) {
    return { minX: 58, maxX: canvasW - 58, minY: 128, maxY: canvasH - 72 };
  }
  const ins = insets ?? DEFAULT_DESKTOP_INSETS;
  const padX = Math.round(clamp(canvasW * 0.09, 28, 56));
  const minX = Math.round(ins.left + padX);
  const maxX = Math.max(minX + 80, Math.round(canvasW - ins.right - padX));
  const minY = Math.round(ins.top + 26);
  const maxY = Math.max(minY + 80, Math.round(canvasH - ins.bottom - 24));
  return { minX, maxX, minY, maxY };
}

export function getFireflyLanternPosition(
  canvasW = 640,
  canvasH = 480,
  insets?: StageSafeInsets
): { x: number; y: number } {
  const isClassicDesktop = !insets && canvasW === 640 && canvasH === 480;
  if (isClassicDesktop) {
    return {
      x: Math.round(canvasW * 0.84),
      y: Math.round(canvasH * 0.2),
    };
  }
  const ins = insets ?? DEFAULT_DESKTOP_INSETS;
  return {
    x: Math.round(clamp(canvasW - ins.right - 44, ins.left + 80, canvasW - 36)),
    y: Math.round(clamp(ins.top + 46, 56, canvasH * 0.42)),
  };
}

export function computeFireflyReachConfig(params: {
  calibration: Pick<CalibrationProfile, 'openHandTargetSpread' | 'closedHandTargetSpread'>;
  targetExtensionPct?: number;
  palmScale?: number;
  adaptiveSizeMultiplier?: number;
  catchRadiusOverridePx?: number;
  flightSpeedOverride?: number;
  stageMinDim?: number;
}): FireflyReachConfig {
  const closed = clamp(params.calibration.closedHandTargetSpread ?? 0.25, 0.08, 0.55);
  const open = clamp(params.calibration.openHandTargetSpread ?? 0.68, closed + 0.16, 0.92);
  const reachSpan = clamp((open - closed) / 0.5, 0.6, 1.35);
  const extScale = clamp((params.targetExtensionPct ?? 68) / 68, 0.78, 1.25);
  const handSizeScale = clamp((params.palmScale ?? 0.22) / 0.22, 0.86, 1.24);
  const adaptMult = clamp(params.adaptiveSizeMultiplier ?? 1, 0.82, 1.35);
  const viewportScale =
    typeof params.stageMinDim === 'number'
      ? clamp(params.stageMinDim / 480, 0.78, 1.05)
      : 1;

  const computedRadius = Math.round(
    clamp(66 * handSizeScale * adaptMult * viewportScale * (1.08 - (extScale - 1) * 0.35), 44, 92)
  );
  const computedSpeed = Number(
    clamp(0.86 * reachSpan * (0.9 + (extScale - 0.8) * 0.35) * clamp(viewportScale + 0.12, 0.82, 1.05), 0.52, 1.35).toFixed(2)
  );

  return {
    catchRadiusPx: params.catchRadiusOverridePx ?? computedRadius,
    flightSpeedScale: params.flightSpeedOverride ?? computedSpeed,
  };
}

export function createInitialFireflyState(options?: {
  canvasW?: number;
  canvasH?: number;
  insets?: StageSafeInsets;
  initialPalmPx?: { x: number; y: number };
  catchRadiusPx?: number;
  flightSpeedScale?: number;
}): FireflyState {
  const canvasW = options?.canvasW ?? 640;
  const canvasH = options?.canvasH ?? 480;
  const catchRadiusPx = options?.catchRadiusPx ?? 66;
  const flightSpeedScale = options?.flightSpeedScale ?? 1.0;
  const bounds = getFireflyPlayBounds(canvasW, canvasH, options?.insets);
  const playW = Math.max(80, bounds.maxX - bounds.minX);
  const playH = Math.max(80, bounds.maxY - bounds.minY);
  const palmX = options?.initialPalmPx?.x ?? bounds.minX + playW * 0.5;
  const palmY = options?.initialPalmPx?.y ?? bounds.minY + playH * 0.58;

  const minPalmClearance = Math.min(Math.max(catchRadiusPx + 36, 92), Math.min(playW, playH) * 0.42);

  // 6 distinct spread positions across the reachable playfield, away from the palm
  const seedAnchors = [
    { xFrac: 0.14, yFrac: 0.22, heading: 0.42, speed: 58, freq: 1.35, phase: 0.3, amp: 1.55 },
    { xFrac: 0.44, yFrac: 0.18, heading: 2.35, speed: 64, freq: 1.15, phase: 1.4, amp: 1.4 },
    { xFrac: 0.72, yFrac: 0.28, heading: 1.75, speed: 56, freq: 1.5, phase: 2.5, amp: 1.65 },
    { xFrac: 0.16, yFrac: 0.78, heading: -0.68, speed: 62, freq: 1.25, phase: 3.6, amp: 1.5 },
    { xFrac: 0.86, yFrac: 0.58, heading: -2.45, speed: 60, freq: 1.45, phase: 4.4, amp: 1.45 },
    { xFrac: 0.72, yFrac: 0.84, heading: -1.85, speed: 57, freq: 1.3, phase: 5.2, amp: 1.6 },
  ];

  const fireflies: FireflyEntity[] = seedAnchors.map((spec, id) => {
    let x = clamp(bounds.minX + spec.xFrac * playW, bounds.minX, bounds.maxX);
    let y = clamp(bounds.minY + spec.yFrac * playH, bounds.minY, bounds.maxY);

    const dx = x - palmX;
    const dy = y - palmY;
    const dist = Math.hypot(dx, dy);
    if (dist < minPalmClearance) {
      const pushAngle = dist > 1 ? Math.atan2(dy, dx) : (id * Math.PI) / 3;
      x = clamp(palmX + Math.cos(pushAngle) * minPalmClearance, bounds.minX, bounds.maxX);
      y = clamp(palmY + Math.sin(pushAngle) * minPalmClearance, bounds.minY, bounds.maxY);
    }

    const trail = [3, 2, 1, 0].map((step) => ({
      x: clamp(x - Math.cos(spec.heading) * step * 6, bounds.minX, bounds.maxX),
      y: clamp(y - Math.sin(spec.heading) * step * 6, bounds.minY, bounds.maxY),
    }));

    return {
      id,
      x,
      y,
      headingRad: spec.heading,
      baseSpeedPxPerSec: spec.speed,
      turnFreq: spec.freq,
      turnPhase: spec.phase,
      turnAmp: spec.amp,
      status: 'flying',
      inReach: false,
      isClosestTarget: false,
      trail,
      flyStartX: x,
      flyStartY: y,
      flyProgress: 0,
      targetPaneIdx: id,
    };
  });

  return {
    fireflies,
    catchesCompleted: 0,
    litPanes: 0,
    handReadyOpen: false,
    needsReopenCue: false,
    isOpenPose: false,
    openRatio: 0.5,
    palmX,
    palmY,
    catchRadiusPx,
    flightSpeedScale,
    elapsedSec: 0,
    lanternGlowAnim: 0,
  };
}

/**
 * Keeps all active fireflies and palm bounds inside the reachable viewport
 * when the phone rotates or resizes.
 */
export function repositionFirefliesForViewport(
  state: FireflyState,
  prevW: number,
  prevH: number,
  nextW: number,
  nextH: number,
  nextInsets?: StageSafeInsets
): void {
  const bounds = getFireflyPlayBounds(nextW, nextH, nextInsets);
  const safePrevW = Math.max(1, prevW);
  const safePrevH = Math.max(1, prevH);
  const playW = Math.max(80, bounds.maxX - bounds.minX);
  const playH = Math.max(80, bounds.maxY - bounds.minY);

  for (const ff of state.fireflies) {
    if (ff.status === 'flying') {
      const rx = clamp01(ff.x / safePrevW);
      const ry = clamp01(ff.y / safePrevH);
      ff.x = clamp(bounds.minX + rx * playW, bounds.minX, bounds.maxX);
      ff.y = clamp(bounds.minY + ry * playH, bounds.minY, bounds.maxY);
      ff.trail = [{ x: ff.x, y: ff.y }];
    } else if (ff.status === 'to_lantern') {
      ff.flyStartX = clamp(ff.flyStartX, bounds.minX, bounds.maxX);
      ff.flyStartY = clamp(ff.flyStartY, bounds.minY, bounds.maxY);
    }
  }

  state.palmX = clamp(state.palmX, bounds.minX, bounds.maxX);
  state.palmY = clamp(state.palmY, bounds.minY, bounds.maxY);
}

export function getCatchFirefliesCue(state: FireflyState): string {
  if (state.catchesCompleted >= FIREFLY_TARGET_COUNT) {
    return FIREFLY_COMPLETE_CUE;
  }
  // A held fist stays on the reopen cue and never repeats the catch cue
  if (state.needsReopenCue) {
    return FIREFLY_CUE_REOPEN;
  }
  const hasReachableTarget =
    state.handReadyOpen &&
    state.openRatio > 0.34 &&
    state.fireflies.some((f) => f.status === 'flying' && f.inReach);
  if (hasReachableTarget) {
    return FIREFLY_CUE_CATCH;
  }
  return FIREFLY_CUE_MOVE;
}

export interface FireflyStepResult {
  catchCompleted: boolean;
  caughtFireflyId: number | null;
  closedOnEmpty: boolean;
  enteredReach: boolean;
  paneIlluminated: boolean;
  allCaught: boolean;
}

export function stepCatchFireflies(
  state: FireflyState,
  params: {
    normalizedOpen: number;
    palmPx: { x: number; y: number };
    handDetected: boolean;
    dtSec: number;
    canvasW?: number;
    canvasH?: number;
    insets?: StageSafeInsets;
    catchRadiusPx?: number;
    flightSpeedScale?: number;
  }
): FireflyStepResult {
  const safeDt = clamp(params.dtSec, 0.012, 0.12);
  const canvasW = params.canvasW ?? 640;
  const canvasH = params.canvasH ?? 480;
  const { minX, maxX, minY, maxY } = getFireflyPlayBounds(canvasW, canvasH, params.insets);
  const lanternPos = getFireflyLanternPosition(canvasW, canvasH, params.insets);

  if (typeof params.catchRadiusPx === 'number') {
    state.catchRadiusPx = clamp(params.catchRadiusPx, 40, 100);
  }
  if (typeof params.flightSpeedScale === 'number') {
    state.flightSpeedScale = clamp(params.flightSpeedScale, 0.4, 1.8);
  }

  state.elapsedSec += safeDt;
  state.lanternGlowAnim = Math.max(0, state.lanternGlowAnim - safeDt * 1.4);

  const prevInReachCount = state.fireflies.filter((f) => f.status === 'flying' && f.inReach).length;
  let paneIlluminated = false;

  // 1. Move all active flying fireflies & advance lantern-bound trails independently
  for (const ff of state.fireflies) {
    if (ff.status === 'flying') {
      ff.headingRad += Math.sin(state.elapsedSec * ff.turnFreq + ff.turnPhase) * ff.turnAmp * safeDt;

      // Soft curved steering back inside reachable playfield bounds
      const margin = 44;
      let steerX = 0;
      let steerY = 0;
      if (ff.x < minX + margin) steerX += (minX + margin - ff.x) / margin;
      if (ff.x > maxX - margin) steerX -= (ff.x - (maxX - margin)) / margin;
      if (ff.y < minY + margin) steerY += (minY + margin - ff.y) / margin;
      if (ff.y > maxY - margin) steerY -= (ff.y - (maxY - margin)) / margin;

      // Gently steer around the hanging lantern so fireflies stay reachable
      const ldx = ff.x - lanternPos.x;
      const ldy = ff.y - lanternPos.y;
      const lDist = Math.hypot(ldx, ldy);
      if (lDist < 84 && lDist > 1) {
        steerX += (ldx / lDist) * ((84 - lDist) / 48);
        steerY += (ldy / lDist) * ((84 - lDist) / 48);
      }

      if (steerX !== 0 || steerY !== 0) {
        const desiredAngle = Math.atan2(steerY, steerX);
        const turnDiff = Math.atan2(
          Math.sin(desiredAngle - ff.headingRad),
          Math.cos(desiredAngle - ff.headingRad)
        );
        ff.headingRad += turnDiff * clamp(safeDt * 4.2, 0, 0.45);
      }

      const speed = ff.baseSpeedPxPerSec * state.flightSpeedScale;
      ff.x = clamp(ff.x + Math.cos(ff.headingRad) * speed * safeDt, minX, maxX);
      ff.y = clamp(ff.y + Math.sin(ff.headingRad) * speed * safeDt, minY, maxY);

      const lastPt = ff.trail[ff.trail.length - 1];
      if (!lastPt || Math.hypot(ff.x - lastPt.x, ff.y - lastPt.y) >= 3.5) {
        ff.trail.push({ x: ff.x, y: ff.y });
        if (ff.trail.length > 14) ff.trail.shift();
      }
    } else if (ff.status === 'to_lantern') {
      ff.flyProgress = Math.min(1, ff.flyProgress + safeDt * 1.85);
      const p = ff.flyProgress;
      const ctrlX = (ff.flyStartX + lanternPos.x) * 0.5 - 38;
      const ctrlY = Math.min(ff.flyStartY, lanternPos.y) - 52;
      const oneMinus = 1 - p;
      ff.x = oneMinus * oneMinus * ff.flyStartX + 2 * oneMinus * p * ctrlX + p * p * lanternPos.x;
      ff.y = oneMinus * oneMinus * ff.flyStartY + 2 * oneMinus * p * ctrlY + p * p * lanternPos.y;

      ff.trail.push({ x: ff.x, y: ff.y });
      if (ff.trail.length > 16) ff.trail.shift();

      if (ff.flyProgress >= 1) {
        ff.status = 'caught';
        state.litPanes = Math.min(FIREFLY_TARGET_COUNT, Math.max(state.litPanes, ff.targetPaneIdx + 1));
        state.lanternGlowAnim = 1;
        paneIlluminated = true;
      }
    }
    ff.inReach = false;
    ff.isClosestTarget = false;
  }

  // 2. Update tracked palm pose and overlap catch logic
  const openRatio = clamp01(params.normalizedOpen);
  state.openRatio = openRatio;
  const isOpenPose = openRatio >= 0.56;
  const isClosedPose = openRatio <= 0.34;
  state.isOpenPose = isOpenPose;

  let catchCompleted = false;
  let caughtFireflyId: number | null = null;
  let closedOnEmpty = false;

  if (!params.handDetected) {
    return {
      catchCompleted: false,
      caughtFireflyId: null,
      closedOnEmpty: false,
      enteredReach: false,
      paneIlluminated,
      allCaught: state.catchesCompleted >= FIREFLY_TARGET_COUNT,
    };
  }

  state.palmX = clamp(params.palmPx.x, Math.max(24, minX - 16), Math.min(canvasW - 24, maxX + 16));
  state.palmY = clamp(params.palmPx.y, Math.max(40, minY - 16), Math.min(canvasH - 24, maxY + 16));

  if (isOpenPose) {
    state.handReadyOpen = true;
    state.needsReopenCue = false;
  }

  // Identify closest flying firefly inside catch area
  let closestFf: FireflyEntity | null = null;
  let closestDist = Infinity;
  const overlapping: FireflyEntity[] = [];

  for (const ff of state.fireflies) {
    if (ff.status !== 'flying') continue;
    const d = Math.hypot(ff.x - state.palmX, ff.y - state.palmY);
    if (d <= state.catchRadiusPx) {
      overlapping.push(ff);
      if (d < closestDist) {
        closestDist = d;
        closestFf = ff;
      }
    }
  }

  // Only show reach glow/amber ring when hand is open & ready to catch (never when already closed)
  if (state.handReadyOpen && !isClosedPose) {
    for (const ff of overlapping) {
      ff.inReach = true;
    }
    if (closestFf) {
      closestFf.isClosestTarget = true;
    }
  }

  // Register catch strictly on OPEN -> CLOSED transition while a firefly is within reach
  if (state.handReadyOpen && isClosedPose) {
    state.handReadyOpen = false; // Require reopening before next catch (even on empty close)
    if (closestFf && state.catchesCompleted < FIREFLY_TARGET_COUNT) {
      closestFf.status = 'to_lantern';
      closestFf.flyProgress = 0;
      closestFf.flyStartX = closestFf.x;
      closestFf.flyStartY = closestFf.y;
      closestFf.targetPaneIdx = state.catchesCompleted;
      closestFf.inReach = false;
      closestFf.isClosestTarget = false;
      closestFf.trail = [{ x: closestFf.x, y: closestFf.y }];
      state.catchesCompleted += 1;
      catchCompleted = true;
      caughtFireflyId = closestFf.id;
      state.needsReopenCue = state.catchesCompleted < FIREFLY_TARGET_COUNT;
    } else {
      closedOnEmpty = true;
      state.needsReopenCue = state.catchesCompleted < FIREFLY_TARGET_COUNT;
    }
  }

  const nextInReachCount = state.fireflies.filter((f) => f.status === 'flying' && f.inReach).length;
  const enteredReach = prevInReachCount === 0 && nextInReachCount > 0;

  return {
    catchCompleted,
    caughtFireflyId,
    closedOnEmpty,
    enteredReach,
    paneIlluminated,
    allCaught: state.catchesCompleted >= FIREFLY_TARGET_COUNT,
  };
}

// ============================================================================
// GAME 3: DRAGON EGG RESCUE
// ============================================================================

export type DragonEggPhase =
  | 'REACH_EGG'
  | 'CARRY_TO_NET'
  | 'FALLING'
  | 'LANDED'
  | 'MISSED'
  | 'HATCHING';

export interface DragonEggState {
  phase: DragonEggPhase;
  roundIndex: number;
  rescuesCompleted: number;
  handX: number;
  handY: number;
  handVisible: boolean;
  eggX: number;
  eggY: number;
  eggVx: number;
  eggVy: number;
  pedestalX: number;
  pedestalY: number;
  netX: number;
  netY: number;
  outsideEggObserved: boolean;
  palmOverlapsEggOnEntry: boolean;
  eggScoredThisAttempt: boolean;
  alignedOverNet: boolean;
  pitchAtNetAlign: number | null;
  backwardHoldFrames: number;
  earlyTiltFrames: number;
  closedFramesWhileCarrying: number;
  phaseTimerSec: number;
  settleAnim: number;
  netDipAnim: number;
  palmReleasePitchDeg: number;
  eggRollAngleRad: number;
  dropReason: 'closed' | 'early_tilt' | 'missed_basket' | null;
}

export const DRAGON_CUE_PICKUP = 'Touch the egg with your open palm.';
export const DRAGON_CUE_MOVE_AWAY = 'Move your hand away, then touch the egg.';
export const DRAGON_CUE_AIM = 'Guide the egg above the net.';
export const DRAGON_CUE_RELEASE = 'Tip your palm backward to release it.';
export const DRAGON_CUE_RESCUED = 'Egg rescued.';
export const DRAGON_CUE_EARLY_DROP = 'Landed on the leaves — try this egg again.';
export const DRAGON_CUE_HATCHING = 'Egg rescued.';

// Matches visible woven basket opening in renderDragonEggRescue (ellipse rx=54, rim stroke=4.2)
export const DRAGON_NET_OPENING_HALF_WIDTH = 50;
export const DRAGON_NET_RIM_Y = 344;
export const DRAGON_LEAF_FLOOR_Y = 404;

// Proportional horizontal net positions across rounds (exact original 640px values on desktop!)
const NET_ROUND_X_RATIOS = [
  152 / 640,
  488 / 640,
  198 / 640,
  442 / 640,
  168 / 640,
  496 / 640,
  232 / 640,
  408 / 640,
];

export interface DragonViewportMetrics {
  netHalfW: number;
  netRimY: number;
  leafFloorY: number;
  playLeft: number;
  playRight: number;
  playTop: number;
  playBottom: number;
  eggSpawnMinY: number;
  eggSpawnMaxY: number;
  carryMinY: number;
  carryMaxY: number;
  handMinX: number;
  handMaxX: number;
  handMinY: number;
  handMaxY: number;
}

export function getDragonViewportMetrics(
  canvasW = 640,
  canvasH = 480,
  insets?: StageSafeInsets
): DragonViewportMetrics {
  const isClassicDesktop = !insets && canvasW === 640 && canvasH === 480;
  if (isClassicDesktop) {
    return {
      netHalfW: DRAGON_NET_OPENING_HALF_WIDTH,
      netRimY: DRAGON_NET_RIM_Y,
      leafFloorY: DRAGON_LEAF_FLOOR_Y,
      playLeft: 16,
      playRight: 624,
      playTop: 66,
      playBottom: 422,
      eggSpawnMinY: 184,
      eggSpawnMaxY: 256,
      carryMinY: 172,
      carryMaxY: 254,
      handMinX: 64,
      handMaxX: 576,
      handMinY: 96,
      handMaxY: 360,
    };
  }

  const ins = insets ?? DEFAULT_DESKTOP_INSETS;
  const playLeft = ins.left;
  const playRight = Math.max(playLeft + 220, canvasW - ins.right);
  const playTop = ins.top;
  const playBottom = Math.max(playTop + 170, canvasH - ins.bottom);
  const playW = playRight - playLeft;
  const playH = playBottom - playTop;

  const netHalfW = Math.round(clamp(playW * 0.135, 38, 52));
  const leafFloorY = Math.round(playBottom - clamp(playH * 0.05, 14, 24));
  const netRimY = Math.round(leafFloorY - clamp(playH * 0.16, 42, 62));

  const eggSpawnMinY = Math.round(playTop + clamp(playH * 0.14, 28, 60));
  const eggSpawnMaxY = Math.round(
    Math.max(eggSpawnMinY + 12, Math.min(netRimY - 72, playTop + playH * 0.44))
  );
  const carryMinY = Math.round(playTop + clamp(playH * 0.12, 24, 52));
  const carryMaxY = Math.round(Math.max(carryMinY + 12, netRimY - 64));

  return {
    netHalfW,
    netRimY,
    leafFloorY,
    playLeft,
    playRight,
    playTop,
    playBottom,
    eggSpawnMinY,
    eggSpawnMaxY,
    carryMinY,
    carryMaxY,
    handMinX: Math.round(playLeft + Math.min(54, playW * 0.14)),
    handMaxX: Math.round(playRight - Math.min(54, playW * 0.14)),
    handMinY: Math.round(playTop + 20),
    handMaxY: Math.round(Math.max(playTop + 80, netRimY - 12)),
  };
}

export function getDragonNetXForRound(
  roundIndex: number,
  canvasW = 640,
  insets?: StageSafeInsets
): number {
  const ratio =
    NET_ROUND_X_RATIOS[
      ((roundIndex % NET_ROUND_X_RATIOS.length) + NET_ROUND_X_RATIOS.length) %
        NET_ROUND_X_RATIOS.length
    ];
  if (!insets && canvasW === 640) {
    return Math.round(ratio * canvasW);
  }
  const metrics = getDragonViewportMetrics(canvasW, 480, insets);
  const minNetX = metrics.playLeft + metrics.netHalfW + 10;
  const maxNetX = Math.max(minNetX, metrics.playRight - metrics.netHalfW - 10);
  const playW = metrics.playRight - metrics.playLeft;
  return Math.round(clamp(metrics.playLeft + ratio * playW, minNetX, maxNetX));
}

export function getDragonEggSpawnForRound(
  roundIndex: number,
  calibratedWristSpot: { x: number; y: number } = { x: 0.5, y: 0.62 },
  canvasW = 640,
  canvasH = 480,
  insets?: StageSafeInsets
): { x: number; y: number } {
  const metrics = getDragonViewportMetrics(canvasW, canvasH, insets);
  const netX = getDragonNetXForRound(roundIndex, canvasW, insets);
  const playMidX = (metrics.playLeft + metrics.playRight) * 0.5;
  const playW = metrics.playRight - metrics.playLeft;
  const oppositeSideX = netX < playMidX ? metrics.playLeft + playW * 0.7 : metrics.playLeft + playW * 0.3;
  const calX = clamp(
    calibratedWristSpot.x * canvasW,
    metrics.playLeft + playW * 0.24,
    metrics.playLeft + playW * 0.76
  );

  const minEggX = !insets && canvasW === 640 ? 160 : Math.round(metrics.playLeft + clamp(playW * 0.2, 48, 120));
  const maxEggX = !insets && canvasW === 640 ? canvasW - 160 : Math.max(minEggX, Math.round(metrics.playRight - clamp(playW * 0.2, 48, 120)));

  const eggX = Math.round(clamp(oppositeSideX * 0.72 + calX * 0.28, minEggX, maxEggX));
  const desiredY =
    !insets && canvasW === 640 && canvasH === 480
      ? calibratedWristSpot.y * canvasH - 44
      : metrics.playTop + (metrics.netRimY - metrics.playTop) * 0.44;
  const eggY = Math.round(clamp(desiredY, metrics.eggSpawnMinY, metrics.eggSpawnMaxY));
  return { x: eggX, y: eggY };
}

export function createInitialDragonEggState(
  calibration: Pick<CalibrationProfile, 'calibratedWristSpot'>,
  canvasW = 640,
  canvasH = 480,
  insets?: StageSafeInsets
): DragonEggState {
  const metrics = getDragonViewportMetrics(canvasW, canvasH, insets);
  const spawn = getDragonEggSpawnForRound(0, calibration.calibratedWristSpot, canvasW, canvasH, insets);
  const netX = getDragonNetXForRound(0, canvasW, insets);
  return {
    phase: 'REACH_EGG',
    roundIndex: 0,
    rescuesCompleted: 0,
    handX: clamp(calibration.calibratedWristSpot.x * canvasW, metrics.handMinX, metrics.handMaxX),
    handY: clamp(calibration.calibratedWristSpot.y * canvasH - 38, metrics.carryMinY, metrics.carryMaxY),
    handVisible: false,
    eggX: spawn.x,
    eggY: spawn.y,
    eggVx: 0,
    eggVy: 0,
    pedestalX: spawn.x,
    pedestalY: spawn.y,
    netX,
    netY: metrics.netRimY,
    outsideEggObserved: false,
    palmOverlapsEggOnEntry: false,
    eggScoredThisAttempt: false,
    alignedOverNet: false,
    pitchAtNetAlign: null,
    backwardHoldFrames: 0,
    earlyTiltFrames: 0,
    closedFramesWhileCarrying: 0,
    phaseTimerSec: 0,
    settleAnim: 0,
    netDipAnim: 0,
    palmReleasePitchDeg: 0,
    eggRollAngleRad: 0,
    dropReason: null,
  };
}

/**
 * Recalculates basket, pedestal, and egg positions whenever the mobile viewport resizes or rotates
 * so the basket, egg, and leaf floor always stay cleanly visible and reachable.
 */
export function repositionDragonEggForViewport(
  state: DragonEggState,
  calibratedWristSpot: { x: number; y: number },
  canvasW: number,
  canvasH: number,
  insets?: StageSafeInsets
): void {
  const metrics = getDragonViewportMetrics(canvasW, canvasH, insets);
  const spawn = getDragonEggSpawnForRound(
    state.roundIndex,
    calibratedWristSpot,
    canvasW,
    canvasH,
    insets
  );
  state.netX = getDragonNetXForRound(state.roundIndex, canvasW, insets);
  state.netY = metrics.netRimY;
  state.pedestalX = spawn.x;
  state.pedestalY = spawn.y;

  if (state.phase === 'REACH_EGG') {
    state.eggX = spawn.x;
    state.eggY = spawn.y;
  } else if (state.phase === 'LANDED') {
    state.eggX = state.netX;
    state.eggY = state.netY + 12;
  } else if (state.phase === 'MISSED') {
    state.eggX = clamp(state.eggX, metrics.handMinX, metrics.handMaxX);
    state.eggY = metrics.leafFloorY;
  } else {
    state.eggX = clamp(state.eggX, metrics.handMinX, metrics.handMaxX);
    state.eggY = clamp(state.eggY, metrics.playTop + 16, metrics.leafFloorY);
  }
  state.handX = clamp(state.handX, metrics.handMinX, metrics.handMaxX);
  state.handY = clamp(state.handY, metrics.carryMinY, metrics.handMaxY);
}

/**
 * Forces a fresh outside-then-enter palm movement before picking up the egg on pedestal
 * (used on round start, retry, pause resume, and tracking recovery).
 */
export function resetDragonEggPickupGate(state: DragonEggState): void {
  state.outsideEggObserved = false;
  state.palmOverlapsEggOnEntry = false;
  state.backwardHoldFrames = 0;
  state.earlyTiltFrames = 0;
  state.closedFramesWhileCarrying = 0;
}

export function getDragonEggCue(state: DragonEggState): string {
  if (state.phase === 'HATCHING' || state.phase === 'LANDED') return DRAGON_CUE_RESCUED;
  if (state.phase === 'MISSED') return DRAGON_CUE_EARLY_DROP;
  if (state.phase === 'FALLING') {
    return DRAGON_CUE_RELEASE;
  }
  if (state.phase === 'REACH_EGG') {
    return !state.outsideEggObserved && state.palmOverlapsEggOnEntry
      ? DRAGON_CUE_MOVE_AWAY
      : DRAGON_CUE_PICKUP;
  }
  if (state.alignedOverNet) return DRAGON_CUE_RELEASE;
  return DRAGON_CUE_AIM;
}

export interface DragonEggStepResult {
  eggSettledOnPalm: boolean;
  releasedFromPalm: boolean;
  droppedEarly: boolean;
  rescueLanded: boolean;
  startedHatching: boolean;
}

export function stepDragonEggRescue(
  state: DragonEggState,
  params: {
    handDetected?: boolean;
    trackingConfidence?: number;
    normalizedOpen: number;
    palmCenterMirroredX: number; // 0..canvasW
    palmCenterY: number; // 0..canvasH
    palmScale?: number;
    imu: Pick<ImuReading, 'roll' | 'pitch' | 'gy'>;
    calibratedWristSpot: { x: number; y: number };
    targetWristRomDeg: number;
    targetRescues: number;
    dtSec: number;
    canvasW: number;
    canvasH: number;
    insets?: StageSafeInsets;
  }
): DragonEggStepResult {
  const safeDt = clamp(params.dtSec, 0.012, 0.12);
  const metrics = getDragonViewportMetrics(params.canvasW, params.canvasH, params.insets);
  state.netX = getDragonNetXForRound(state.roundIndex, params.canvasW, params.insets);
  state.netY = metrics.netRimY;

  const romDeg = clamp(params.targetWristRomDeg || 24, 12, 42);
  const backwardPitchThresh = clamp(romDeg * 0.56, 11, 22);
  const hasValidHand =
    (params.handDetected ?? true) && (params.trackingConfidence ?? 0.9) >= 0.5;
  state.handVisible = hasValidHand;

  state.settleAnim = Math.max(0, state.settleAnim - safeDt * 3.2);
  if (state.phase !== 'LANDED') {
    state.netDipAnim = Math.max(0, state.netDipAnim - safeDt * 1.4);
  }

  const out: DragonEggStepResult = {
    eggSettledOnPalm: false,
    releasedFromPalm: false,
    droppedEarly: false,
    rescueLanded: false,
    startedHatching: false,
  };

  if (state.phase === 'HATCHING') {
    state.phaseTimerSec += safeDt;
    return out;
  }

  // MISSED: Egg settled on leaves below -> zero points, reset SAME round egg back on pedestal
  if (state.phase === 'MISSED') {
    state.phaseTimerSec += safeDt;
    state.palmReleasePitchDeg *= 0.88;
    if (state.phaseTimerSec >= 0.85) {
      const spawn = getDragonEggSpawnForRound(
        state.roundIndex,
        params.calibratedWristSpot,
        params.canvasW,
        params.canvasH,
        params.insets
      );
      state.phase = 'REACH_EGG';
      state.eggX = spawn.x;
      state.eggY = spawn.y;
      state.eggVx = 0;
      state.eggVy = 0;
      state.pedestalX = spawn.x;
      state.pedestalY = spawn.y;
      state.eggScoredThisAttempt = false;
      state.alignedOverNet = false;
      state.pitchAtNetAlign = null;
      state.palmReleasePitchDeg = 0;
      state.eggRollAngleRad = 0;
      state.dropReason = null;
      state.phaseTimerSec = 0;
      resetDragonEggPickupGate(state);
    }
    return out;
  }

  // LANDED: Net dips & settles while keeping counter incremented exactly once and basket stationary
  if (state.phase === 'LANDED') {
    state.phaseTimerSec += safeDt;
    const settleDur = 0.68;
    state.netDipAnim = Math.max(0, 1 - state.phaseTimerSec / settleDur);
    state.palmReleasePitchDeg *= 0.86;
    state.eggX = state.eggX * 0.84 + state.netX * 0.16;
    state.eggY =
      state.netY +
      12 +
      Math.sin((state.phaseTimerSec / settleDur) * Math.PI * 2.2) *
        (1 - state.phaseTimerSec / settleDur) *
        14;

    if (state.phaseTimerSec >= settleDur) {
      // Advance to the next egg and move the basket ONLY after landing & settle resolve
      state.roundIndex += 1;
      state.netX = getDragonNetXForRound(state.roundIndex, params.canvasW, params.insets);
      const nextSpawn = getDragonEggSpawnForRound(
        state.roundIndex,
        params.calibratedWristSpot,
        params.canvasW,
        params.canvasH,
        params.insets
      );
      state.eggX = nextSpawn.x;
      state.eggY = nextSpawn.y;
      state.eggVx = 0;
      state.eggVy = 0;
      state.pedestalX = nextSpawn.x;
      state.pedestalY = nextSpawn.y;
      state.phase = 'REACH_EGG';
      state.eggScoredThisAttempt = false;
      state.alignedOverNet = false;
      state.pitchAtNetAlign = null;
      state.palmReleasePitchDeg = 0;
      state.eggRollAngleRad = 0;
      state.netDipAnim = 0;
      state.dropReason = null;
      state.phaseTimerSec = 0;
      resetDragonEggPickupGate(state);
    }
    return out;
  }

  // FALLING: Egg moves independently of the hand; swept crossing check detects landing inside basket opening
  if (state.phase === 'FALLING') {
    state.phaseTimerSec += safeDt;
    const prevX = state.eggX;
    const prevY = state.eggY;

    state.palmReleasePitchDeg = Math.max(-28, state.palmReleasePitchDeg - 135 * safeDt);
    state.eggVy = Math.min(920, state.eggVy + 960 * safeDt);
    state.eggX = clamp(
      state.eggX + state.eggVx * safeDt,
      metrics.playLeft + 24,
      metrics.playRight - 24
    );
    state.eggY += state.eggVy * safeDt;
    state.eggRollAngleRad += (state.eggVx >= 0 ? 1 : -1) * 2.4 * safeDt;

    // Swept crossing check from above basket opening rim -> handles fast frames cleanly
    const rimY = state.netY;
    if (!state.eggScoredThisAttempt && prevY <= rimY && state.eggY >= rimY) {
      const frac = clamp01((rimY - prevY) / Math.max(0.0001, state.eggY - prevY));
      const crossX = prevX + (state.eggX - prevX) * frac;
      const distFromBasketCenter = Math.abs(crossX - state.netX);

      if (distFromBasketCenter <= metrics.netHalfW) {
        state.eggScoredThisAttempt = true;
        state.rescuesCompleted += 1;
        state.netDipAnim = 1;
        state.eggX = crossX;
        state.eggY = state.netY + 12;
        state.eggVx = 0;
        state.eggVy = 0;
        out.rescueLanded = true;

        if (state.rescuesCompleted >= params.targetRescues) {
          state.phase = 'HATCHING';
          state.phaseTimerSec = 0;
          out.startedHatching = true;
        } else {
          state.phase = 'LANDED';
          state.phaseTimerSec = 0;
        }
        return out;
      }
    }

    // Missed basket opening -> hits sanctuary leaf bed below (zero points, retry same egg)
    if (state.eggY >= metrics.leafFloorY) {
      state.eggY = metrics.leafFloorY;
      state.eggVx = 0;
      state.eggVy = 0;
      state.phase = 'MISSED';
      state.phaseTimerSec = 0;
      if (!state.dropReason) {
        state.dropReason = 'missed_basket';
      }
      out.droppedEarly = true;
    }
    return out;
  }

  // REACH_EGG: Require missing-hand safety + fresh open-palm movement from outside into contact
  if (state.phase === 'REACH_EGG') {
    const spawn = getDragonEggSpawnForRound(
      state.roundIndex,
      params.calibratedWristSpot,
      params.canvasW,
      params.canvasH,
      params.insets
    );
    state.pedestalX = spawn.x;
    state.pedestalY = spawn.y;
    state.palmReleasePitchDeg = 0;
    state.eggRollAngleRad = 0;
    state.eggX = state.pedestalX;
    state.eggY = state.pedestalY;
    state.eggVx = 0;
    state.eggVy = 0;
    state.eggScoredThisAttempt = false;

    if (!hasValidHand) {
      state.palmOverlapsEggOnEntry = false;
      return out;
    }

    const trackedHandX = clamp(params.palmCenterMirroredX, metrics.handMinX, metrics.handMaxX);
    const trackedHandY = clamp(params.palmCenterY, metrics.handMinY, metrics.handMaxY);
    state.handX = state.handX * 0.45 + trackedHandX * 0.55;
    state.handY = state.handY * 0.45 + trackedHandY * 0.55;

    const palmAreaRadius = clamp((params.palmScale ?? 0.15) * 165, 24, 42);
    const contactRadius = palmAreaRadius + 24;
    const distToEgg = Math.hypot(trackedHandX - state.eggX, trackedHandY - state.eggY);
    const isOverlappingEgg = distToEgg <= contactRadius;
    const isClearOutsideEgg = distToEgg > contactRadius + 16;
    const isPalmOpen = params.normalizedOpen >= 0.56;

    if (!state.outsideEggObserved) {
      if (isOverlappingEgg) {
        state.palmOverlapsEggOnEntry = true;
      } else if (isPalmOpen && isClearOutsideEgg) {
        state.outsideEggObserved = true;
        state.palmOverlapsEggOnEntry = false;
      } else {
        state.palmOverlapsEggOnEntry = false;
      }
      return out;
    }

    if (isPalmOpen && isOverlappingEgg) {
      state.phase = 'CARRY_TO_NET';
      state.handX = trackedHandX;
      state.handY = trackedHandY;
      state.eggX = state.handX;
      state.eggY = state.handY - 22;
      state.outsideEggObserved = false;
      state.palmOverlapsEggOnEntry = false;
      state.eggScoredThisAttempt = false;
      state.alignedOverNet = false;
      state.pitchAtNetAlign = null;
      state.backwardHoldFrames = 0;
      state.earlyTiltFrames = 0;
      state.closedFramesWhileCarrying = 0;
      state.settleAnim = 1;
      out.eggSettledOnPalm = true;
    }
    return out;
  }

  // CARRY_TO_NET: Held on open palm; wrist stays near calibrated height; sideways roll steers horizontally
  if (!hasValidHand) {
    return out;
  }

  const carryAnchorY = clamp(
    !params.insets && params.canvasW === 640 && params.canvasH === 480
      ? params.calibratedWristSpot.y * params.canvasH - 38
      : metrics.playTop + (metrics.netRimY - metrics.playTop) * 0.44,
    metrics.carryMinY,
    metrics.carryMaxY
  );
  state.handY = state.handY * 0.78 + carryAnchorY * 0.22;

  const rollDeadband = 3.5;
  const absRoll = Math.abs(params.imu.roll);
  const steerNorm =
    absRoll <= rollDeadband
      ? 0
      : (params.imu.roll - Math.sign(params.imu.roll) * rollDeadband) /
        Math.max(12, romDeg * 0.82);

  const steerSpeed = clamp((metrics.playRight - metrics.playLeft) * 0.4, 150, 240);
  state.handX = clamp(
    state.handX + clamp(steerNorm, -1.35, 1.35) * steerSpeed * safeDt,
    metrics.handMinX,
    metrics.handMaxX
  );
  state.eggX = state.handX;
  state.eggY = state.handY - 22 - state.settleAnim * 6;
  state.eggRollAngleRad = clamp(((params.imu.roll * Math.PI) / 180) * 0.25, -0.14, 0.14);
  state.palmReleasePitchDeg = clamp(params.imu.pitch, -22, 12);

  const launchFall = (reason: 'closed' | 'early_tilt' | null, vxBias = 0) => {
    state.phase = 'FALLING';
    state.phaseTimerSec = 0;
    state.eggScoredThisAttempt = false;
    state.dropReason = reason;
    state.eggVx = clamp(vxBias, -36, 36);
    state.eggVy = 85;
    state.alignedOverNet = false;
    state.pitchAtNetAlign = null;
    state.backwardHoldFrames = 0;
    state.earlyTiltFrames = 0;
    state.closedFramesWhileCarrying = 0;
    out.releasedFromPalm = true;
  };

  // Fingers must stay open while balancing the egg (4-frame debounce avoids micro-flicker drops)
  if (params.normalizedOpen < 0.34) {
    state.closedFramesWhileCarrying += 1;
    if (state.closedFramesWhileCarrying >= 4) {
      launchFall('closed', 0);
      return out;
    }
  } else {
    state.closedFramesWhileCarrying = 0;
  }

  const isAboveNet = Math.abs(state.eggX - state.netX) <= metrics.netHalfW;
  if (isAboveNet) {
    state.earlyTiltFrames = 0;
    if (!state.alignedOverNet) {
      state.alignedOverNet = true;
      state.pitchAtNetAlign = params.imu.pitch;
      state.backwardHoldFrames = 0;
    }

    const isSteadyLaterally = Math.abs(params.imu.gy) < 68;
    const alignPitch = state.pitchAtNetAlign ?? 0;
    const arrivedNeutralOrForward = alignPitch > -backwardPitchThresh + 4;
    const tiltedDeeperFromArrival = params.imu.pitch <= alignPitch - 6;
    const isBackwardTilt =
      isSteadyLaterally &&
      params.imu.pitch <= -backwardPitchThresh &&
      (arrivedNeutralOrForward || tiltedDeeperFromArrival);

    if (isBackwardTilt) {
      state.backwardHoldFrames += 1;
      if (state.backwardHoldFrames >= 2) {
        launchFall(null, params.imu.roll * 0.45);
      }
    } else {
      state.backwardHoldFrames = 0;
    }
  } else {
    state.alignedOverNet = false;
    state.pitchAtNetAlign = null;
    state.backwardHoldFrames = 0;

    // Deliberate early backward tilt drops egg from current X into FALLING (hits leaves -> miss)
    const isIntentionalEarlyBackwardTip =
      params.imu.pitch <= -(backwardPitchThresh + 10) &&
      Math.abs(params.imu.gy) < 35 &&
      Math.abs(params.imu.roll) < 28;

    if (isIntentionalEarlyBackwardTip) {
      state.earlyTiltFrames += 1;
      if (state.earlyTiltFrames >= 3) {
        launchFall('early_tilt', params.imu.roll * 0.6);
      }
    } else {
      state.earlyTiltFrames = 0;
    }
  }

  return out;
}

// ============================================================================
// RECOVERY TO READY POSITION AFTER TRACKING LOSS
// ============================================================================

export function getReadyRecoveryCue(activityId: MiniGameId): string {
  if (activityId === 'windmill_garden') {
    return 'Return your wrist to the wheel center to continue';
  }
  if (activityId === 'catch_fireflies') {
    return 'Show your open hand inside the view to continue';
  }
  if (activityId === 'dragon_egg_rescue') {
    return 'Center your open palm upright to continue';
  }
  return 'Hold your hand steady inside the camera view to continue';
}

export function checkReadyPositionSatisfied(params: {
  activityId: MiniGameId;
  handDetected: boolean;
  trackingConfidence: number;
  normalizedOpen: number;
  wristMirroredPos: { x: number; y: number }; // 0..1
  calibratedWristSpot: { x: number; y: number }; // 0..1
  imuPitch: number;
  canvasW?: number;
  canvasH?: number;
  insets?: StageSafeInsets;
  wristPx?: { x: number; y: number };
}): boolean {
  if (!params.handDetected || params.trackingConfidence < 0.52) return false;

  if (params.activityId === 'windmill_garden') {
    const cw = params.canvasW ?? 640;
    const ch = params.canvasH ?? 480;
    const hub = getWindmillHubPx(params.calibratedWristSpot, cw, ch, params.insets);
    const wristPxX = params.wristPx ? params.wristPx.x : params.wristMirroredPos.x * cw;
    const wristPxY = params.wristPx ? params.wristPx.y : params.wristMirroredPos.y * ch;
    const distPx = Math.hypot(wristPxX - hub.x, wristPxY - hub.y);
    return distPx <= hub.calibratedAreaR * 0.85;
  }

  if (params.activityId === 'catch_fireflies') {
    return params.normalizedOpen >= 0.52;
  }

  if (params.activityId === 'dragon_egg_rescue') {
    return params.normalizedOpen >= 0.5 && Math.abs(params.imuPitch) < 14;
  }

  return true;
}
