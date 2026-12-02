import {
  CalibrationProfile,
  ImuReading,
  MiniGameId,
  NormalizedLandmark,
} from '../types/handquest';
import { DEFAULT_DESKTOP_INSETS, StageSafeInsets } from './arViewport';
import { computeCalibratedOpenRatio } from './level3Mechanics';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function clamp01(val: number): number {
  return clamp(val, 0, 1);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// ============================================================================
// LEVEL 2 GAME 1: TURN THE GARDEN TAP
// First hold the tap by curling fingers halfway, then twist the wrist.
// ============================================================================

export type GardenTapPhase =
  | 'GRIP_TO_OPEN'
  | 'TWIST_TO_OPEN'
  | 'BLOOMING'
  | 'GRIP_TO_CLOSE'
  | 'TWIST_TO_CLOSE'
  | 'CYCLE_SETTLE';

export const TAP_CUE_GRIP = 'Turn your palm to open the tap.';
export const TAP_CUE_OPEN = 'Turn your palm to open the tap.';
export const TAP_CUE_BLOOM = 'Relax while the flowers bloom.';
export const TAP_CUE_GRIP_CLOSE = 'Turn back to close the tap.';
export const TAP_CUE_CLOSE = 'Turn back to close the tap.';

export interface GardenTapState {
  phase: GardenTapPhase;
  openBaselineRollDeg: number | null;
  closeBaselineRollDeg: number | null;
  openTurnSign: 1 | -1;
  previewTurnSign: 1 | -1;
  isGrippingTap: boolean;
  gripRatio: number; // 0 = open, ~0.5 = half curl, 1 = fist
  gripLostFrames: number;
  tapOpenRatio: number; // 0 = closed, 1 = full open
  waterFlowRatio: number; // 0..1 flowing stream in channel
  streamAnimOffset: number;
  bloomProgress: number; // 0..1 across final flower
  budProgress: [number, number, number, number];
  settleTimerSec: number;
  cyclesCompleted: number;
}

export interface GardenTapStepResult {
  grippedTap: boolean;
  releasedEarly: boolean;
  tapLatchedOpen: boolean;
  finalFlowerBloomed: boolean;
  cycleCompleted: boolean;
  cue: string;
}

export function createInitialGardenTapState(): GardenTapState {
  return {
    phase: 'GRIP_TO_OPEN',
    openBaselineRollDeg: null,
    closeBaselineRollDeg: null,
    openTurnSign: 1,
    previewTurnSign: 1,
    isGrippingTap: false,
    gripRatio: 0,
    gripLostFrames: 0,
    tapOpenRatio: 0,
    waterFlowRatio: 0,
    streamAnimOffset: 0,
    bloomProgress: 0,
    budProgress: [0, 0, 0, 0],
    settleTimerSec: 0,
    cyclesCompleted: 0,
  };
}

export function resetGardenTapRecoveryGate(state: GardenTapState): void {
  state.gripLostFrames = 0;
  state.isGrippingTap = false;
  if (state.phase === 'TWIST_TO_OPEN' || state.phase === 'GRIP_TO_OPEN') {
    state.phase = 'GRIP_TO_OPEN';
    state.openBaselineRollDeg = null;
    state.tapOpenRatio = 0;
  } else if (state.phase === 'TWIST_TO_CLOSE' || state.phase === 'GRIP_TO_CLOSE') {
    state.phase = 'GRIP_TO_CLOSE';
    state.closeBaselineRollDeg = null;
    state.tapOpenRatio = 1;
  }
}

export function getGardenTapCue(state: GardenTapState): string {
  if (state.phase === 'TWIST_TO_OPEN') return TAP_CUE_OPEN;
  if (state.phase === 'BLOOMING') return TAP_CUE_BLOOM;
  if (state.phase === 'GRIP_TO_CLOSE') return TAP_CUE_GRIP_CLOSE;
  if (state.phase === 'TWIST_TO_CLOSE') return TAP_CUE_CLOSE;
  return TAP_CUE_GRIP;
}

export function stepTurnGardenTap(
  state: GardenTapState,
  params: {
    handDetected: boolean;
    trackingConfidence: number;
    indexCurl: number;
    middleCurl: number;
    ringCurl: number;
    pinkyCurl: number;
    fingerSpread: number;
    imuRollDeg: number;
    targetWristRomDeg: number;
    dtSec: number;
  }
): GardenTapStepResult {
  const safeDt = clamp(params.dtSec, 0.008, 0.12);
  const trackingOk = params.handDetected && params.trackingConfidence >= 0.5;

  const out: GardenTapStepResult = {
    grippedTap: false,
    releasedEarly: false,
    tapLatchedOpen: false,
    finalFlowerBloomed: false,
    cycleCompleted: false,
    cue: getGardenTapCue(state),
  };

  if (!trackingOk) {
    state.isGrippingTap = false;
    return out;
  }

  const fourCurl = clamp01(
    (params.indexCurl + params.middleCurl + params.ringCurl + params.pinkyCurl) / 4
  );
  state.gripRatio = fourCurl;

  // Half-curl grip: fingers curled around the tap handle (rejects flat open hand)
  const isHalfCurlGrip = fourCurl >= 0.24 && fourCurl <= 0.88 && params.fingerSpread <= 0.72;
  const isGripReleased = fourCurl < 0.19 || params.fingerSpread > 0.77;

  // Water continues flowing & blooming once latched open, even when player relaxes hand
  if (state.phase === 'BLOOMING') {
    state.isGrippingTap = false;
    state.waterFlowRatio = 1;
    state.tapOpenRatio = 1;
    state.streamAnimOffset = (state.streamAnimOffset + safeDt * 110) % 1000;
    state.bloomProgress = clamp01(state.bloomProgress + safeDt / 2.2);
    const b0 = clamp01(state.bloomProgress / 0.28);
    const b1 = clamp01((state.bloomProgress - 0.22) / 0.28);
    const b2 = clamp01((state.bloomProgress - 0.46) / 0.28);
    const b3 = clamp01((state.bloomProgress - 0.70) / 0.30);
    state.budProgress = [b0, b1, b2, b3];

    if (state.bloomProgress >= 1 && b3 >= 1) {
      state.phase = 'GRIP_TO_CLOSE';
      state.closeBaselineRollDeg = null;
      state.gripLostFrames = 0;
      out.finalFlowerBloomed = true;
    }
    out.cue = getGardenTapCue(state);
    return out;
  }

  if (state.phase === 'CYCLE_SETTLE') {
    state.isGrippingTap = false;
    state.waterFlowRatio = Math.max(0, state.waterFlowRatio - safeDt * 3.5);
    state.tapOpenRatio = 0;
    state.settleTimerSec += safeDt;
    if (state.settleTimerSec >= 0.45) {
      state.phase = 'GRIP_TO_OPEN';
      state.openBaselineRollDeg = null;
      state.closeBaselineRollDeg = null;
      state.bloomProgress = 0;
      state.budProgress = [0, 0, 0, 0];
      state.waterFlowRatio = 0;
      state.settleTimerSec = 0;
    }
    out.cue = getGardenTapCue(state);
    return out;
  }

  const openTargetDeg = clamp(params.targetWristRomDeg * 0.8, 14, 32);
  const closeTargetDeg = clamp(params.targetWristRomDeg * 0.7, 12, 26);

  if (state.phase === 'GRIP_TO_OPEN') {
    state.tapOpenRatio = lerp(state.tapOpenRatio, 0, 0.35);
    state.isGrippingTap = false;
    if (isHalfCurlGrip) {
      state.phase = 'TWIST_TO_OPEN';
      state.isGrippingTap = true;
      state.gripLostFrames = 0;
      state.openBaselineRollDeg = params.imuRollDeg;
      out.grippedTap = true;
    }
    out.cue = getGardenTapCue(state);
    return out;
  }

  if (state.phase === 'TWIST_TO_OPEN') {
    if (isGripReleased) {
      state.gripLostFrames += 1;
      if (state.gripLostFrames >= 3) {
        state.phase = 'GRIP_TO_OPEN';
        state.isGrippingTap = false;
        state.gripLostFrames = 0;
        state.openBaselineRollDeg = null;
        state.tapOpenRatio = 0;
        out.releasedEarly = true;
        out.cue = getGardenTapCue(state);
        return out;
      }
    } else {
      state.gripLostFrames = 0;
      state.isGrippingTap = true;
    }

    if (state.openBaselineRollDeg === null) {
      state.openBaselineRollDeg = params.imuRollDeg;
    }
    const delta = params.imuRollDeg - state.openBaselineRollDeg;
    if (Math.abs(delta) >= 2) {
      state.previewTurnSign = delta >= 0 ? 1 : -1;
    }
    state.tapOpenRatio = clamp01(Math.abs(delta) / openTargetDeg);

    if (Math.abs(delta) >= openTargetDeg) {
      state.openTurnSign = delta >= 0 ? 1 : -1;
      state.previewTurnSign = state.openTurnSign;
      state.tapOpenRatio = 1;
      state.waterFlowRatio = 1;
      state.bloomProgress = 0;
      state.budProgress = [0, 0, 0, 0];
      state.isGrippingTap = false;
      state.phase = 'BLOOMING';
      out.tapLatchedOpen = true;
    }
    out.cue = getGardenTapCue(state);
    return out;
  }

  if (state.phase === 'GRIP_TO_CLOSE') {
    state.waterFlowRatio = 1;
    state.streamAnimOffset = (state.streamAnimOffset + safeDt * 110) % 1000;
    state.tapOpenRatio = lerp(state.tapOpenRatio, 1, 0.35);
    state.isGrippingTap = false;
    if (isHalfCurlGrip) {
      state.phase = 'TWIST_TO_CLOSE';
      state.isGrippingTap = true;
      state.gripLostFrames = 0;
      // Capture fresh wrist angle on grip entry so holding a pose never auto-closes
      state.closeBaselineRollDeg = params.imuRollDeg;
      out.grippedTap = true;
    }
    out.cue = getGardenTapCue(state);
    return out;
  }

  if (state.phase === 'TWIST_TO_CLOSE') {
    state.waterFlowRatio = 1;
    state.streamAnimOffset = (state.streamAnimOffset + safeDt * 110) % 1000;

    if (isGripReleased) {
      state.gripLostFrames += 1;
      if (state.gripLostFrames >= 3) {
        state.phase = 'GRIP_TO_CLOSE';
        state.isGrippingTap = false;
        state.gripLostFrames = 0;
        state.closeBaselineRollDeg = null;
        state.tapOpenRatio = 1;
        out.releasedEarly = true;
        out.cue = getGardenTapCue(state);
        return out;
      }
    } else {
      state.gripLostFrames = 0;
      state.isGrippingTap = true;
    }

    if (state.closeBaselineRollDeg === null) {
      state.closeBaselineRollDeg = params.imuRollDeg;
    }
    const closingDelta =
      (params.imuRollDeg - state.closeBaselineRollDeg) * -state.openTurnSign;
    state.tapOpenRatio = clamp01(1 - Math.max(0, closingDelta) / closeTargetDeg);

    if (closingDelta >= closeTargetDeg) {
      state.tapOpenRatio = 0;
      state.waterFlowRatio = 0;
      state.isGrippingTap = false;
      state.cyclesCompleted += 1;
      state.phase = 'CYCLE_SETTLE';
      state.settleTimerSec = 0;
      out.cycleCompleted = true;
    }
  }

  out.cue = getGardenTapCue(state);
  return out;
}

// ============================================================================
// LEVEL 2 GAME 2: UNLOCK THE GARDEN DOOR
// Pinch the key with thumb & index finger, place into keyhole, twist fingers to turn key.
// ============================================================================

export type GardenDoorPhase =
  | 'PICK_UP'
  | 'CARRY_TO_LOCK'
  | 'TURN_TO_UNLOCK'
  | 'DOOR_OPENING';

export const DOOR_CUE_PICKUP = 'Pinch to pick up the key.';
export const DOOR_CUE_PLACE = 'Guide the key into the lock.';
export const DOOR_CUE_GRIP_LOCK = 'Turn your palm to unlock the door.';
export const DOOR_CUE_TURN = 'Turn your palm to unlock the door.';

export interface FingerKeyTwistSample {
  thumbIndexShearDeg: number; // thumb rolling vertically past index finger during key twist
  knuckleTwistDeg: number; // index-to-pinky knuckle pronation/supination twist
  zPronationDeg: number; // 3D depth twist when twisting a key straight into a camera-facing door
  imuRollDeg: number; // forearm/wrist roll
}

export function computeFingerKeyTwistSample(
  landmarks: NormalizedLandmark[],
  palmScale: number,
  imuRollDeg: number
): FingerKeyTwistSample {
  const safeScale = Math.max(0.05, palmScale || 0.15);
  if (!landmarks || landmarks.length < 21) {
    return {
      thumbIndexShearDeg: 0,
      knuckleTwistDeg: 0,
      zPronationDeg: 0,
      imuRollDeg,
    };
  }

  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const indexMcp = landmarks[5];
  const pinkyMcp = landmarks[17];

  // Vertical thumb-vs-index shear changes strongly when twisting a key between thumb & index finger
  const thumbIndexShearDeg = clamp(((thumbTip.y - indexTip.y) / safeScale) * 62, -65, 65);

  // Across-knuckle rotation angle
  const kdx = (1 - indexMcp.x) - (1 - pinkyMcp.x);
  const kdy = indexMcp.y - pinkyMcp.y;
  const knuckleTwistDeg = clamp((Math.atan2(kdy, Math.hypot(kdx, 0.04)) * 180) / Math.PI, -65, 65);

  // Depth pronation/supination when turning a key head-on
  const tipZTwist = ((thumbTip.z - indexTip.z) / safeScale) * 48;
  const knuckleZTwist = ((indexMcp.z - pinkyMcp.z) / safeScale) * 38;
  const zPronationDeg = clamp(tipZTwist + knuckleZTwist, -65, 65);

  return {
    thumbIndexShearDeg,
    knuckleTwistDeg,
    zPronationDeg,
    imuRollDeg,
  };
}

export interface GardenDoorState {
  phase: GardenDoorPhase;
  hookX: number;
  hookY: number;
  lockX: number;
  lockY: number;
  handX: number;
  handY: number;
  keyX: number;
  keyY: number;
  apartObservedOnEntry: boolean;
  isPinchingVisual: boolean;
  holdingKeyInLock: boolean;
  pinchReleaseFrames: number;
  insertProgress: number; // 0 -> 1 sliding into keyhole
  unlockBaselineTwist: FingerKeyTwistSample | null;
  keyTurnProgress: number; // 0 -> 1 rotating key in lock
  keyTurnSign: 1 | -1;
  boltRetractProgress: number; // 0 -> 1 bolt slid open
  doorOpenProgress: number; // 0 -> 1 door swung open
  doorsUnlocked: number;
}

export interface GardenDoorStepResult {
  keyPickedUp: boolean;
  returnedToHook: boolean;
  keySeatedInLock: boolean;
  doorUnlocked: boolean;
  cue: string;
}

export function getGardenDoorLayout(
  canvasW = 640,
  canvasH = 480,
  insets?: StageSafeInsets
): {
  hookX: number;
  hookY: number;
  lockX: number;
  lockY: number;
  pickupRadius: number;
  lockSnapRadius: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  const isClassicDesktop = !insets && canvasW === 640 && canvasH === 480;
  if (isClassicDesktop) {
    return {
      hookX: Math.round(canvasW * 0.22),
      hookY: Math.round(canvasH * 0.56),
      lockX: Math.round(canvasW * 0.72),
      lockY: Math.round(canvasH * 0.56),
      pickupRadius: 105,
      lockSnapRadius: 56,
      minX: 48,
      maxX: canvasW - 48,
      minY: 76,
      maxY: canvasH - 64,
    };
  }

  const ins = insets ?? DEFAULT_DESKTOP_INSETS;
  const playLeft = ins.left;
  const playRight = Math.max(playLeft + 200, canvasW - ins.right);
  const playTop = ins.top;
  const playBottom = Math.max(playTop + 160, canvasH - ins.bottom);
  const playW = playRight - playLeft;
  const playH = playBottom - playTop;

  const hookX = Math.round(playLeft + clamp(playW * 0.18, 36, 126));
  const lockX = Math.round(
    clamp(playLeft + playW * 0.73, hookX + Math.min(132, playW * 0.44), playRight - 56)
  );
  const midY = Math.round(playTop + playH * 0.54);

  return {
    hookX,
    hookY: midY,
    lockX,
    lockY: midY,
    pickupRadius: Math.round(clamp(playW * 0.2, 68, 105)),
    lockSnapRadius: Math.round(clamp(playW * 0.13, 44, 58)),
    minX: Math.round(playLeft + 24),
    maxX: Math.round(playRight - 24),
    minY: Math.round(playTop + 20),
    maxY: Math.round(playBottom - 20),
  };
}

export function createInitialGardenDoorState(
  _calibration?: Pick<CalibrationProfile, 'calibratedWristSpot'>,
  canvasW = 640,
  canvasH = 480,
  insets?: StageSafeInsets
): GardenDoorState {
  const layout = getGardenDoorLayout(canvasW, canvasH, insets);
  return {
    phase: 'PICK_UP',
    hookX: layout.hookX,
    hookY: layout.hookY,
    lockX: layout.lockX,
    lockY: layout.lockY,
    handX: layout.hookX + 40,
    handY: layout.hookY,
    keyX: layout.hookX,
    keyY: layout.hookY,
    apartObservedOnEntry: false,
    isPinchingVisual: false,
    holdingKeyInLock: false,
    pinchReleaseFrames: 0,
    insertProgress: 0,
    unlockBaselineTwist: null,
    keyTurnProgress: 0,
    keyTurnSign: 1,
    boltRetractProgress: 0,
    doorOpenProgress: 0,
    doorsUnlocked: 0,
  };
}

export function repositionGardenDoorForViewport(
  state: GardenDoorState,
  canvasW: number,
  canvasH: number,
  insets?: StageSafeInsets
): void {
  const layout = getGardenDoorLayout(canvasW, canvasH, insets);
  state.hookX = layout.hookX;
  state.hookY = layout.hookY;
  state.lockX = layout.lockX;
  state.lockY = layout.lockY;
  if (state.phase === 'PICK_UP') {
    state.keyX = layout.hookX;
    state.keyY = layout.hookY;
  } else if (state.phase === 'TURN_TO_UNLOCK' || state.phase === 'DOOR_OPENING') {
    state.keyX = layout.lockX - 22;
    state.keyY = layout.lockY;
  } else {
    state.keyX = clamp(state.keyX, layout.minX, layout.lockX - 10);
    state.keyY = clamp(state.keyY, layout.minY, layout.maxY);
  }
  state.handX = clamp(state.handX, layout.minX, layout.maxX);
  state.handY = clamp(state.handY, layout.minY, layout.maxY);
}

export function resetGardenDoorRecoveryGate(state: GardenDoorState): void {
  state.pinchReleaseFrames = 0;
  if (state.phase === 'PICK_UP') {
    state.apartObservedOnEntry = false;
  } else if (state.phase === 'CARRY_TO_LOCK') {
    state.phase = 'PICK_UP';
    state.keyX = state.hookX;
    state.keyY = state.hookY;
    state.insertProgress = 0;
    state.apartObservedOnEntry = false;
  } else if (state.phase === 'TURN_TO_UNLOCK') {
    state.unlockBaselineTwist = null;
    state.holdingKeyInLock = false;
    state.keyTurnProgress = 0;
  }
}

export function getGardenDoorCue(state: GardenDoorState): string {
  if (state.phase === 'CARRY_TO_LOCK') return DOOR_CUE_PLACE;
  if (state.phase === 'TURN_TO_UNLOCK') {
    return state.holdingKeyInLock ? DOOR_CUE_TURN : DOOR_CUE_GRIP_LOCK;
  }
  if (state.phase === 'DOOR_OPENING') return DOOR_CUE_TURN;
  return DOOR_CUE_PICKUP;
}

export function stepUnlockGardenDoor(
  state: GardenDoorState,
  params: {
    handDetected: boolean;
    trackingConfidence: number;
    pinchMidMirroredPx: { x: number; y: number };
    thumbIndexDistance: number;
    pinchThreshold: number;
    landmarks: NormalizedLandmark[];
    palmScale: number;
    imu: Pick<ImuReading, 'roll' | 'pitch'>;
    targetWristRomDeg: number;
    dtSec: number;
    canvasW: number;
    canvasH: number;
    insets?: StageSafeInsets;
  }
): GardenDoorStepResult {
  const safeDt = clamp(params.dtSec, 0.008, 0.12);
  const layout = getGardenDoorLayout(params.canvasW, params.canvasH, params.insets);
  state.hookX = layout.hookX;
  state.hookY = layout.hookY;
  state.lockX = layout.lockX;
  state.lockY = layout.lockY;

  const trackingOk = params.handDetected && params.trackingConfidence >= 0.5;
  const out: GardenDoorStepResult = {
    keyPickedUp: false,
    returnedToHook: false,
    keySeatedInLock: false,
    doorUnlocked: false,
    cue: getGardenDoorCue(state),
  };

  if (state.phase === 'DOOR_OPENING') {
    state.doorOpenProgress = clamp01(state.doorOpenProgress + safeDt / 0.65);
    if (state.doorOpenProgress >= 1) {
      state.phase = 'PICK_UP';
      state.keyX = state.hookX;
      state.keyY = state.hookY;
      state.apartObservedOnEntry = false;
      state.holdingKeyInLock = false;
      state.insertProgress = 0;
      state.unlockBaselineTwist = null;
      state.keyTurnProgress = 0;
      state.boltRetractProgress = 0;
      state.doorOpenProgress = 0;
    }
    out.cue = getGardenDoorCue(state);
    return out;
  }

  if (!trackingOk) {
    return out;
  }

  const pinchCloseThresh = clamp(params.pinchThreshold || 0.36, 0.24, 0.58);
  const pinchHoldThresh = pinchCloseThresh + 0.09; // slightly forgiving while holding & twisting key
  const pinchOpenThresh = pinchCloseThresh + 0.06;
  const isPinching = params.thumbIndexDistance <= pinchCloseThresh;
  const isHoldingKeyPinch = params.thumbIndexDistance <= pinchHoldThresh;
  const isApart = params.thumbIndexDistance > pinchOpenThresh;
  state.isPinchingVisual = isHoldingKeyPinch;

  const fingerX = clamp(params.pinchMidMirroredPx.x, layout.minX, layout.maxX);
  const fingerY = clamp(params.pinchMidMirroredPx.y, layout.minY, layout.maxY);
  state.handX = lerp(state.handX, fingerX, 0.52);
  state.handY = lerp(state.handY, fingerY, 0.52);

  if (state.phase === 'PICK_UP') {
    state.keyX = state.hookX;
    state.keyY = state.hookY;
    state.insertProgress = 0;
    state.keyTurnProgress = 0;
    state.boltRetractProgress = 0;
    state.holdingKeyInLock = false;

    if (!state.apartObservedOnEntry) {
      if (isApart) {
        state.apartObservedOnEntry = true;
      }
      out.cue = getGardenDoorCue(state);
      return out;
    }

    const distToHook = Math.hypot(fingerX - state.hookX, fingerY - state.hookY);
    if (isPinching && (distToHook <= layout.pickupRadius || fingerX <= state.hookX + layout.pickupRadius * 0.9)) {
      state.phase = 'CARRY_TO_LOCK';
      state.keyX = fingerX;
      state.keyY = fingerY;
      state.apartObservedOnEntry = false;
      state.pinchReleaseFrames = 0;
      state.insertProgress = 0;
      out.keyPickedUp = true;
    }
    out.cue = getGardenDoorCue(state);
    return out;
  }

  const currentTwist = computeFingerKeyTwistSample(
    params.landmarks,
    params.palmScale,
    params.imu.roll
  );

  if (state.phase === 'CARRY_TO_LOCK') {
    if (!isHoldingKeyPinch) {
      state.pinchReleaseFrames += 1;
      if (state.pinchReleaseFrames >= 3) {
        state.phase = 'PICK_UP';
        state.keyX = state.hookX;
        state.keyY = state.hookY;
        state.insertProgress = 0;
        state.pinchReleaseFrames = 0;
        state.apartObservedOnEntry = false;
        out.returnedToHook = true;
        out.cue = getGardenDoorCue(state);
        return out;
      }
    } else {
      state.pinchReleaseFrames = 0;
    }

    // Key tracks the player's pinched thumb-index fingers directly on camera
    state.keyX = lerp(state.keyX, clamp(fingerX, layout.minX, state.lockX - 10), 0.45);
    state.keyY = lerp(state.keyY, clamp(fingerY, layout.minY, layout.maxY), 0.45);

    const keyTipX = state.keyX + 28;
    const distToLock = Math.hypot(keyTipX - state.lockX, state.keyY - state.lockY);
    const tipLinedUp = distToLock <= layout.lockSnapRadius;

    if (tipLinedUp || state.insertProgress > 0) {
      if (!tipLinedUp && state.insertProgress < 0.45) {
        state.insertProgress = Math.max(0, state.insertProgress - safeDt * 3.2);
      } else {
        state.keyX = lerp(state.keyX, state.lockX - 24, 0.35);
        state.keyY = lerp(state.keyY, state.lockY, 0.42);
        state.insertProgress = clamp01(state.insertProgress + safeDt / 0.22);

        if (state.insertProgress >= 1) {
          state.phase = 'TURN_TO_UNLOCK';
          state.holdingKeyInLock = true;
          // Capture exact finger-twist orientation on seat so carrying/inserting alone never unlocks
          state.unlockBaselineTwist = currentTwist;
          state.keyTurnProgress = 0;
          out.keySeatedInLock = true;
        }
      }
    }

    out.cue = getGardenDoorCue(state);
    return out;
  }

  // TURN_TO_UNLOCK: Keep pinching the key with fingers & twist your fingers to turn it!
  if (state.phase === 'TURN_TO_UNLOCK') {
    state.keyX = state.lockX - 22;
    state.keyY = state.lockY;

    if (!isHoldingKeyPinch) {
      state.pinchReleaseFrames += 1;
      if (state.pinchReleaseFrames >= 3) {
        state.holdingKeyInLock = false;
        state.unlockBaselineTwist = null;
        state.keyTurnProgress = lerp(state.keyTurnProgress, 0, 0.25);
        state.boltRetractProgress = state.keyTurnProgress * 0.8;
      }
      out.cue = getGardenDoorCue(state);
      return out;
    }

    state.pinchReleaseFrames = 0;
    if (!state.holdingKeyInLock || state.unlockBaselineTwist === null) {
      state.holdingKeyInLock = true;
      state.unlockBaselineTwist = currentTwist;
      out.cue = getGardenDoorCue(state);
      return out;
    }

    const base = state.unlockBaselineTwist;
    const dShear = currentTwist.thumbIndexShearDeg - base.thumbIndexShearDeg;
    const dKnuckle = currentTwist.knuckleTwistDeg - base.knuckleTwistDeg;
    const dZ = currentTwist.zPronationDeg - base.zPronationDeg;
    const dRoll = currentTwist.imuRollDeg - base.imuRollDeg;

    // Combine natural finger-pinch twist + knuckle/pronation twist + wrist roll
    const signedDominant =
      Math.abs(dShear) >= Math.abs(dRoll) && Math.abs(dShear) >= Math.abs(dZ)
        ? dShear
        : Math.abs(dZ) >= Math.abs(dRoll)
        ? dZ
        : dRoll;
    if (Math.abs(signedDominant) >= 2) {
      state.keyTurnSign = signedDominant >= 0 ? 1 : -1;
    }

    const combinedTwistDeg = Math.max(
      Math.abs(dShear) * 1.15,
      Math.abs(dKnuckle) * 1.1,
      Math.abs(dZ) * 1.15,
      Math.abs(dRoll),
      (Math.abs(dShear) + Math.abs(dRoll)) * 0.72
    );

    const unlockTargetDeg = clamp(params.targetWristRomDeg * 0.72, 13, 25);
    state.keyTurnProgress = clamp01(combinedTwistDeg / unlockTargetDeg);
    state.boltRetractProgress = clamp01(state.keyTurnProgress * 0.85);

    if (combinedTwistDeg >= unlockTargetDeg) {
      state.keyTurnProgress = 1;
      state.boltRetractProgress = 1;
      state.doorsUnlocked += 1;
      state.phase = 'DOOR_OPENING';
      state.doorOpenProgress = 0;
      out.doorUnlocked = true;
    }
  }

  out.cue = getGardenDoorCue(state);
  return out;
}

// ============================================================================
// LEVEL 2 GAME 3: RAKE THE GARDEN PATH
// Straighten fingers to reach leaves, curl four fingers to gather, reopen to drop in basket.
// ============================================================================

export type RakePathPhase =
  | 'WAIT_REACH'
  | 'CURL_GATHER'
  | 'OPEN_COLLECT'
  | 'DEPOSITING';

export const RAKE_CUE_REACH = 'Straighten your fingers to reach the leaves.';
export const RAKE_CUE_CURL = 'Curl your fingers to rake them in.';
export const RAKE_CUE_COLLECT = 'Open your fingers to drop the leaves.';

export interface RakePathState {
  phase: RakePathPhase;
  rakeReach01: number; // 0 = near basket, 1 = extended over leaf pile
  rakeLift01: number; // 0 = on ground, 1 = lifted up
  gatherProgress01: number; // 0 = spread on stone, 1 = gathered at basket
  depositProgress01: number; // 0 -> 1 leaves flying into basket
  curlStartRef: number;
  fourFingerCurl: number;
  emptySweepDetected: boolean;
  pilesCleared: number;
  basketLeafCount: number;
  recoveredFreshGate: boolean;
}

export interface RakePathStepResult {
  reachedLeaves: boolean;
  gatheredLeaves: boolean;
  pileCollected: boolean;
  emptySweep: boolean;
  cue: string;
}

export function createInitialRakePathState(): RakePathState {
  return {
    phase: 'WAIT_REACH',
    rakeReach01: 0.3,
    rakeLift01: 0.15,
    gatherProgress01: 0,
    depositProgress01: 0,
    curlStartRef: 0.25,
    fourFingerCurl: 0.3,
    emptySweepDetected: false,
    pilesCleared: 0,
    basketLeafCount: 0,
    recoveredFreshGate: true,
  };
}

export function resetRakePathRecoveryGate(state: RakePathState): void {
  state.recoveredFreshGate = false;
  if (state.phase === 'CURL_GATHER') {
    state.gatherProgress01 = 0;
    state.rakeReach01 = 0.85;
  }
}

export function getRakePathCue(state: RakePathState): string {
  if (state.phase === 'CURL_GATHER') return RAKE_CUE_CURL;
  if (state.phase === 'OPEN_COLLECT' || state.phase === 'DEPOSITING') return RAKE_CUE_COLLECT;
  return RAKE_CUE_REACH;
}

export function stepRakeGardenPath(
  state: RakePathState,
  params: {
    handDetected: boolean;
    trackingConfidence: number;
    indexCurl: number;
    middleCurl: number;
    ringCurl: number;
    pinkyCurl: number;
    fingerSpread: number;
    calibration: Pick<CalibrationProfile, 'openHandTargetSpread' | 'closedHandTargetSpread'>;
    targetExtensionPct: number;
    dtSec: number;
  }
): RakePathStepResult {
  const safeDt = clamp(params.dtSec, 0.008, 0.12);
  const trackingOk = params.handDetected && params.trackingConfidence >= 0.5;

  const out: RakePathStepResult = {
    reachedLeaves: false,
    gatheredLeaves: false,
    pileCollected: false,
    emptySweep: false,
    cue: getRakePathCue(state),
  };

  if (state.phase === 'DEPOSITING') {
    state.depositProgress01 = clamp01(state.depositProgress01 + safeDt / 0.52);
    state.rakeLift01 = lerp(0.85, 0.35, state.depositProgress01);
    state.rakeReach01 = lerp(0.18, 0.32, state.depositProgress01);
    if (state.depositProgress01 >= 1) {
      state.phase = 'WAIT_REACH';
      state.gatherProgress01 = 0;
      state.depositProgress01 = 0;
      state.rakeLift01 = 0.12;
      state.emptySweepDetected = false;
    }
    out.cue = getRakePathCue(state);
    return out;
  }

  if (!trackingOk) {
    return out;
  }

  const fourCurl = clamp01(
    (params.indexCurl + params.middleCurl + params.ringCurl + params.pinkyCurl) / 4
  );
  state.fourFingerCurl = fourCurl;

  const normalizedOpen = computeCalibratedOpenRatio(
    params.fingerSpread,
    params.calibration,
    params.targetExtensionPct
  );

  const straightMaxCurl = clamp(
    Math.max(0.28, (1 - (params.calibration.openHandTargetSpread ?? 0.68)) * 0.85 + 0.09),
    0.26,
    0.42
  );
  const closedExpectedCurl = clamp(
    1 - (params.calibration.closedHandTargetSpread ?? 0.26) * 0.8,
    0.52,
    0.85
  );
  const curlSpan = clamp((closedExpectedCurl - straightMaxCurl) * 0.62, 0.16, 0.30);

  const isStraight = fourCurl <= straightMaxCurl && normalizedOpen >= 0.54;
  const isDistinctlyCurled = fourCurl >= straightMaxCurl + 0.13;

  if (!state.recoveredFreshGate) {
    if (state.phase === 'OPEN_COLLECT' && !isStraight) {
      state.recoveredFreshGate = true;
    } else if (state.phase === 'CURL_GATHER' && fourCurl < straightMaxCurl + curlSpan * 0.5) {
      state.recoveredFreshGate = true;
    } else if (state.phase === 'WAIT_REACH' && !isStraight) {
      state.recoveredFreshGate = true;
    } else {
      return out;
    }
  }

  if (state.phase === 'WAIT_REACH') {
    const extProgress = clamp01(1 - Math.max(0, fourCurl - straightMaxCurl) / 0.42);
    state.rakeLift01 = lerp(state.rakeLift01, 0.08, 0.3);
    state.rakeReach01 = lerp(state.rakeReach01, 0.2 + extProgress * 0.8, 0.35);
    state.gatherProgress01 = 0;

    if (isDistinctlyCurled) {
      if (!state.emptySweepDetected) {
        state.emptySweepDetected = true;
        out.emptySweep = true;
      }
      return out;
    }
    state.emptySweepDetected = false;

    if (isStraight && state.rakeReach01 >= 0.8) {
      state.phase = 'CURL_GATHER';
      state.rakeReach01 = 1;
      state.curlStartRef = fourCurl;
      state.gatherProgress01 = 0;
      out.reachedLeaves = true;
    }
    out.cue = getRakePathCue(state);
    return out;
  }

  if (state.phase === 'CURL_GATHER') {
    const curlDelta = Math.max(0, fourCurl - Math.min(state.curlStartRef, straightMaxCurl));
    const gather = clamp01(curlDelta / curlSpan);
    state.gatherProgress01 = lerp(state.gatherProgress01, gather, 0.48);
    state.rakeReach01 = lerp(1, 0.22, state.gatherProgress01);
    state.rakeLift01 = 0;

    if (gather >= 0.96) {
      state.gatherProgress01 = 1;
      state.rakeReach01 = 0.22;
      state.phase = 'OPEN_COLLECT';
      out.gatheredLeaves = true;
    }
    out.cue = getRakePathCue(state);
    return out;
  }

  if (state.phase === 'OPEN_COLLECT') {
    state.gatherProgress01 = 1;
    state.rakeReach01 = lerp(state.rakeReach01, 0.2, 0.25);

    if (isStraight) {
      state.phase = 'DEPOSITING';
      state.depositProgress01 = 0;
      state.rakeLift01 = 0.85;
      state.pilesCleared += 1;
      state.basketLeafCount += 1;
      out.pileCollected = true;
    }
  }

  out.cue = getRakePathCue(state);
  return out;
}

// ============================================================================
// LEVEL 2 RECOVERY HELPER
// ============================================================================

export function getLevel2ReadyRecoveryCue(activityId: MiniGameId): string {
  if (activityId === 'turn_garden_tap') {
    return 'Show your hand in view to hold and turn the tap';
  }
  if (activityId === 'unlock_garden_door') {
    return 'Show your hand in view to pinch and twist the key';
  }
  if (activityId === 'rake_garden_path') {
    return 'Show your hand in view to rake the path';
  }
  return 'Hold your hand steady inside the camera view to continue';
}

export function checkLevel2ReadySatisfied(params: {
  handDetected: boolean;
  trackingConfidence: number;
}): boolean {
  return params.handDetected && params.trackingConfidence >= 0.52;
}
