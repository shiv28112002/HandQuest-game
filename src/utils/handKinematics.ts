import { HandFeatures, HandSide, NormalizedLandmark, VirtualRigControls } from '../types/handquest';

export const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [0, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [0, 13], [13, 14], [14, 15], [15, 16],// Ring
  [0, 17], [17, 18], [18, 19], [19, 20],// Pinky
  [5, 9], [9, 13], [13, 17],            // Palm arch
];

export const LANDMARK_NAMES: string[] = [
  '0 · Wrist',
  '1 · Thumb CMC',
  '2 · Thumb MCP',
  '3 · Thumb IP',
  '4 · Thumb Tip',
  '5 · Index MCP',
  '6 · Index PIP',
  '7 · Index DIP',
  '8 · Index Tip',
  '9 · Middle MCP',
  '10 · Middle PIP',
  '11 · Middle DIP',
  '12 · Middle Tip',
  '13 · Ring MCP',
  '14 · Ring PIP',
  '15 · Ring DIP',
  '16 · Ring Tip',
  '17 · Pinky MCP',
  '18 · Pinky PIP',
  '19 · Pinky DIP',
  '20 · Pinky Tip',
];

function dist3D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = (a.z - b.z) * 0.5;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function fingerCurlFromLandmarks(
  wrist: NormalizedLandmark,
  mcp: NormalizedLandmark,
  pip: NormalizedLandmark,
  tip: NormalizedLandmark,
  palmScale: number,
  expectedScale = 1
): number {
  const tipToWrist = dist3D(tip, wrist);
  const mcpToWrist = dist3D(mcp, wrist);
  const pipToTip = dist3D(pip, tip);
  const ratio = (tipToWrist - mcpToWrist * 0.85) / Math.max(palmScale * 1.15 * expectedScale, 0.04);
  const compactBonus = pipToTip < palmScale * 0.45 * expectedScale ? 0.15 : 0;
  return clamp01(1 - ratio + compactBonus);
}

/**
 * Extracts Section 3.2 geometric hand features from 21 MediaPipe landmarks.
 */
export function extractHandFeatures(
  landmarks: NormalizedLandmark[] | null,
  confidence = 0,
  simulateLowLight = false,
  mirroredCamera = true
): HandFeatures {
  if (!landmarks || landmarks.length < 21) {
    return {
      handDetected: false,
      trackingConfidence: 0,
      lightingQuality: 'unreliable',
      fingerSpread: 0,
      indexCurl: 0,
      middleCurl: 0,
      ringCurl: 0,
      pinkyCurl: 0,
      thumbCurl: 0,
      thumbIndexDistance: 1,
      thumbMiddleDistance: 1,
      thumbRingDistance: 1,
      thumbPinkyDistance: 1,
      wristPos: { x: 0.5, y: 0.75 },
      palmCenter: { x: 0.5, y: 0.55 },
      palmScale: 0.15,
      wristTiltDeg: 0,
      wristPitchDeg: 0,
    };
  }

  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  const palmScale = Math.max(dist3D(wrist, middleMcp), 0.05);

  const indexCurl = fingerCurlFromLandmarks(wrist, landmarks[5], landmarks[6], landmarks[8], palmScale, 0.9);
  const middleCurl = fingerCurlFromLandmarks(wrist, landmarks[9], landmarks[10], landmarks[12], palmScale, 1.0);
  const ringCurl = fingerCurlFromLandmarks(wrist, landmarks[13], landmarks[14], landmarks[16], palmScale, 0.9);
  const pinkyCurl = fingerCurlFromLandmarks(wrist, landmarks[17], landmarks[18], landmarks[20], palmScale, 0.72);

  const thumbSpread = dist3D(landmarks[4], landmarks[17]) / palmScale;
  const thumbCurl = clamp01(1 - (thumbSpread - 0.55) / 1.1);

  const tipSpread =
    (dist3D(landmarks[4], landmarks[8]) +
      dist3D(landmarks[8], landmarks[12]) +
      dist3D(landmarks[12], landmarks[16]) +
      dist3D(landmarks[16], landmarks[20])) /
    (4 * palmScale);

  const avgExtension = 1 - (indexCurl + middleCurl + ringCurl + pinkyCurl) / 4;
  const fingerSpread = clamp01(avgExtension * 0.7 + clamp01(tipSpread / 1.15) * 0.3);

  const thumbIndexDistance = Number((dist3D(landmarks[4], landmarks[8]) / palmScale).toFixed(3));
  const thumbMiddleDistance = Number((dist3D(landmarks[4], landmarks[12]) / palmScale).toFixed(3));
  const thumbRingDistance = Number((dist3D(landmarks[4], landmarks[16]) / palmScale).toFixed(3));
  const thumbPinkyDistance = Number((dist3D(landmarks[4], landmarks[20]) / palmScale).toFixed(3));

  const palmCenter = {
    x: (landmarks[0].x + landmarks[5].x + landmarks[9].x + landmarks[13].x + landmarks[17].x) / 5,
    y: (landmarks[0].y + landmarks[5].y + landmarks[9].y + landmarks[13].y + landmarks[17].y) / 5,
  };

  // Compute lateral wrist tilt angle (wrist -> middle knuckle axis) & pitch from camera 3D landmarks
  const rawDx = middleMcp.x - wrist.x;
  const tiltDx = mirroredCamera ? -rawDx : rawDx;
  const tiltDy = -(middleMcp.y - wrist.y);
  const rawTiltDeg = (Math.atan2(tiltDx, Math.max(0.025, tiltDy)) * 180) / Math.PI;
  const wristTiltDeg = Number(Math.max(-65, Math.min(65, rawTiltDeg)).toFixed(1));

  const dzPitch = (wrist.z - middleMcp.z) * 145;
  const elevationPitch = (0.72 - wrist.y) * 55;
  const wristPitchDeg = Number(
    Math.max(-55, Math.min(55, dzPitch * 0.65 + elevationPitch * 0.35)).toFixed(1)
  );

  const effectiveConfidence = simulateLowLight ? Math.min(confidence, 0.42) : confidence;
  const lightingQuality =
    effectiveConfidence >= 0.75 ? 'good' : effectiveConfidence >= 0.55 ? 'dim' : 'unreliable';

  return {
    handDetected: true,
    trackingConfidence: Number(effectiveConfidence.toFixed(2)),
    lightingQuality,
    fingerSpread: Number(fingerSpread.toFixed(3)),
    indexCurl: Number(indexCurl.toFixed(3)),
    middleCurl: Number(middleCurl.toFixed(3)),
    ringCurl: Number(ringCurl.toFixed(3)),
    pinkyCurl: Number(pinkyCurl.toFixed(3)),
    thumbCurl: Number(thumbCurl.toFixed(3)),
    thumbIndexDistance,
    thumbMiddleDistance,
    thumbRingDistance,
    thumbPinkyDistance,
    wristPos: { x: Number(wrist.x.toFixed(3)), y: Number(wrist.y.toFixed(3)) },
    palmCenter: { x: Number(palmCenter.x.toFixed(3)), y: Number(palmCenter.y.toFixed(3)) },
    palmScale: Number(palmScale.toFixed(3)),
    wristTiltDeg,
    wristPitchDeg,
  };
}

/**
 * Generates an anatomically coherent 21-landmark hand skeleton for Virtual Sensor Rig mode
 * so every Point 3 feature (left/right hand, finger flexion/extension, thumb opposition, pinch, wrist tilt)
 * can be tested without requiring a physical webcam.
 */
export function generateVirtualLandmarks(
  controls: VirtualRigControls,
  affectedHand: HandSide,
  timeSec: number
): NormalizedLandmark[] {
  const mirror = affectedHand === 'left' ? -1 : 1;
  const scale = 0.22;
  const swayX = Math.sin(timeSec * 1.4) * 0.004;
  const swayY = Math.cos(timeSec * 1.1) * 0.004;
  const rollRad = (controls.wristRoll * Math.PI) / 180;
  const pitchFactor = 1 - Math.abs(controls.wristPitch) / 120;

  const wrist: NormalizedLandmark = {
    x: controls.palmX + swayX,
    y: controls.palmY + 0.16 + swayY,
    z: 0,
  };

  const rotateOffset = (dx: number, dy: number, dz = 0): NormalizedLandmark => {
    const mx = dx * mirror;
    const my = dy * pitchFactor;
    const rx = mx * Math.cos(rollRad) - my * Math.sin(rollRad);
    const ry = mx * Math.sin(rollRad) + my * Math.cos(rollRad);
    return {
      x: wrist.x + rx * scale,
      y: wrist.y + ry * scale,
      z: dz,
    };
  };

  const baseSpread = 0.22 + controls.handOpen * 0.18;

  const buildFinger = (
    mcpX: number,
    mcpY: number,
    angleRad: number,
    lengthScale: number,
    curl: number
  ): [NormalizedLandmark, NormalizedLandmark, NormalizedLandmark, NormalizedLandmark] => {
    const mcp = rotateOffset(mcpX, mcpY, -0.01);
    const ext = 1 - curl * 0.72;
    const s1 = 0.34 * lengthScale * ext;
    const s2 = 0.25 * lengthScale * (1 - curl * 0.8);
    const s3 = 0.2 * lengthScale * (1 - curl * 0.85);

    const dirX = Math.sin(angleRad);
    const dirY = -Math.cos(angleRad);

    const pip = rotateOffset(
      mcpX + dirX * s1,
      mcpY + dirY * s1 * (1 - curl * 0.35),
      -0.02 - curl * 0.04
    );
    const dip = rotateOffset(
      mcpX + dirX * (s1 + s2 * (1 - curl * 0.45)),
      mcpY + dirY * (s1 + s2 * (1 - curl * 0.65)) + curl * 0.14,
      -0.03 - curl * 0.06
    );
    const tip = rotateOffset(
      mcpX + dirX * (s1 + s2 + s3) * (1 - curl * 0.55),
      mcpY + dirY * (s1 + s2 + s3) * (1 - curl * 0.78) + curl * 0.28,
      -0.04 - curl * 0.08
    );

    return [mcp, pip, dip, tip];
  };

  const effectiveIndexCurl = Math.max(controls.indexCurl, 1 - controls.handOpen, controls.pinchAmount * 0.42);
  const effectiveMiddleCurl = Math.max(controls.middleCurl, 1 - controls.handOpen);
  const effectiveRingCurl = Math.max(controls.ringCurl, 1 - controls.handOpen);
  const effectivePinkyCurl = Math.max(controls.pinkyCurl, 1 - controls.handOpen);

  const index = buildFinger(-0.28, -0.78, -baseSpread * 0.75, 0.96, effectiveIndexCurl);
  const middle = buildFinger(-0.08, -0.84, -baseSpread * 0.15, 1.04, effectiveMiddleCurl);
  const ring = buildFinger(0.14, -0.8, baseSpread * 0.35, 0.96, effectiveRingCurl);
  const pinky = buildFinger(0.34, -0.72, baseSpread * 0.95, 0.8, effectivePinkyCurl);

  // Thumb base joints
  const thumbCmc = rotateOffset(-0.34, -0.22, -0.02);
  const thumbMcp = rotateOffset(-0.56, -0.45, -0.03);
  let thumbIp = rotateOffset(-0.74 - controls.handOpen * 0.08, -0.66 - controls.handOpen * 0.06, -0.04);
  let thumbTip = rotateOffset(-0.88 - controls.handOpen * 0.12, -0.84 - controls.handOpen * 0.08, -0.05);

  // Pull thumb tip toward selected finger for thumb opposition or pinch, or flex across palm for thumbCurl
  let oppositionTip: NormalizedLandmark | null = null;
  let oppositionWeight = 0;

  if (controls.pinchAmount > 0.02) {
    oppositionTip = index[3];
    oppositionWeight = controls.pinchAmount;
  } else if (controls.thumbOppositionTarget !== 'none' && controls.thumbOppositionProgress > 0.02) {
    oppositionWeight = controls.thumbOppositionProgress;
    if (controls.thumbOppositionTarget === 'index') oppositionTip = index[3];
    if (controls.thumbOppositionTarget === 'middle') oppositionTip = middle[3];
    if (controls.thumbOppositionTarget === 'ring') oppositionTip = ring[3];
    if (controls.thumbOppositionTarget === 'pinky') oppositionTip = pinky[3];
  } else if ((controls.thumbCurl ?? 0) > 0.15) {
    // Flex thumb across palm toward pinky MCP (landmarks[17]) so thumbCurl extraction responds accurately
    oppositionTip = rotateOffset(0.24, -0.58, -0.08);
    oppositionWeight = clamp01(controls.thumbCurl);
  }

  if (oppositionTip && oppositionWeight > 0) {
    thumbTip = {
      x: thumbTip.x * (1 - oppositionWeight) + oppositionTip.x * oppositionWeight,
      y: thumbTip.y * (1 - oppositionWeight) + oppositionTip.y * oppositionWeight,
      z: thumbTip.z * (1 - oppositionWeight) + oppositionTip.z * oppositionWeight - 0.02,
    };
    thumbIp = {
      x: thumbIp.x * (1 - oppositionWeight * 0.65) + (oppositionTip.x + thumbMcp.x) * 0.5 * (oppositionWeight * 0.65),
      y: thumbIp.y * (1 - oppositionWeight * 0.65) + (oppositionTip.y + thumbMcp.y) * 0.5 * (oppositionWeight * 0.65),
      z: thumbIp.z,
    };
  }

  return [
    wrist,
    thumbCmc,
    thumbMcp,
    thumbIp,
    thumbTip,
    ...index,
    ...middle,
    ...ring,
    ...pinky,
  ];
}
