import { DEFAULT_DESKTOP_INSETS, StageSafeInsets } from './arViewport';
import {
  GardenDoorState,
  GardenTapState,
  RakePathState,
} from './level2Mechanics';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function drawLevel1FlowerBud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bloom: number,
  petalColor: string,
  petalRim: string,
  t: number,
  scale = 1
) {
  const sway = Math.sin(t * 2 + x * 0.03) * (1.2 + bloom * 1.4);
  const stemH = 26 + bloom * 26;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Comic-inked leaves matching Level 1 Grow a Flower
  ctx.fillStyle = '#34A853';
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(-10, -10, 9.5, 4.5, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(10, -13, 9.5, 4.5, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Stem
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway * 0.4, -stemH * 0.5, sway, -stemH);
  ctx.stroke();
  ctx.strokeStyle = '#4ADE80';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.translate(sway, -stemH);

  if (bloom < 0.2) {
    ctx.fillStyle = '#3B8A53';
    ctx.strokeStyle = '#1E2420';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -4, 6.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = petalColor;
    ctx.beginPath();
    ctx.ellipse(0, -8, 4, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const openScale = clamp01((bloom - 0.15) / 0.85);
    const petalCount = 6;
    const radius = 8 + openScale * 13;

    if (openScale > 0.65) {
      const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, radius + 16);
      aura.addColorStop(0, 'rgba(253, 224, 71, 0.45)');
      aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 16, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < petalCount; i++) {
      const a = (Math.PI * 2 * i) / petalCount + openScale * 0.25;
      const px = Math.cos(a) * radius * 0.68;
      const py = Math.sin(a) * radius * 0.68;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? petalColor : petalRim;
      ctx.strokeStyle = '#1E2420';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5 + openScale * 5.2, 4.2 + openScale * 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#1E2420';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5 + openScale * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// ============================================================================
// SCENE 1 (LEVEL 2 AR): TURN THE GARDEN TAP
// Transparent AR overlay over live camera feed, responsive across desktop & mobile.
// ============================================================================

export function renderTurnGardenTap(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  params: {
    state: GardenTapState;
    imuRollDeg: number;
    handDetected: boolean;
    insets?: StageSafeInsets;
  }
) {
  const { state } = params;
  const ins = params.insets ?? DEFAULT_DESKTOP_INSETS;
  const playLeft = ins.left;
  const playRight = Math.max(playLeft + 220, w - ins.right);
  const playTop = ins.top;
  const playBottom = Math.max(playTop + 170, h - ins.bottom);
  const playW = playRight - playLeft;
  const playH = playBottom - playTop;

  const isDesktopLike = !params.insets && w === 640 && h === 480;
  const s = isDesktopLike ? 1 : clamp(Math.min(playW / 540, playH / 320), 0.62, 1);

  ctx.save();

  // Warm wooden & grassy garden shelf along lower play area
  const shelfY = isDesktopLike ? h * 0.82 : playBottom - Math.round(28 * s);
  const shelfPadX = isDesktopLike ? 20 : Math.max(10, playLeft - 4);
  const shelfW = w - shelfPadX * 2;
  const shelfH = Math.max(24, Math.min(h - shelfY - 4, Math.round(42 * s)));

  ctx.fillStyle = '#3B6E47';
  ctx.beginPath();
  ctx.roundRect(shelfPadX, shelfY - 7 * s, shelfW, 14 * s, 7);
  ctx.fill();
  const shelfGrad = ctx.createLinearGradient(0, shelfY, 0, shelfY + shelfH);
  shelfGrad.addColorStop(0, '#8D5B39');
  shelfGrad.addColorStop(1, '#583721');
  ctx.fillStyle = shelfGrad;
  ctx.beginPath();
  ctx.roundRect(shelfPadX, shelfY, shelfW, shelfH, 12);
  ctx.fill();
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Stone wall pillar on left side holding the brass garden tap
  const pillarW = Math.round(72 * s);
  const pillarX = isDesktopLike ? 72 : Math.round(shelfPadX + pillarW * 0.5 + 8);
  const channelY = isDesktopLike ? 382 : Math.round(shelfY - 8 * s);
  const pillarH = isDesktopLike ? 246 : Math.round(clamp(playH * 0.62, 138, 246));
  const pillarTop = isDesktopLike ? 144 : Math.max(playTop + 34 * s, channelY - pillarH + 8);
  const actualPillarH = channelY - pillarTop + 8;

  const pipeY = Math.round(pillarTop + actualPillarH * 0.34);
  const tapSpoutX = Math.round(pillarX + 76 * s);
  const tapSpoutY = Math.round(pipeY + 30 * s);

  ctx.fillStyle = '#94A39D';
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(pillarX - pillarW / 2, pillarTop, pillarW, actualPillarH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(30, 36, 32, 0.25)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i <= 4; i++) {
    const ly = pillarTop + (actualPillarH * i) / 5;
    ctx.beginPath();
    ctx.moveTo(pillarX - pillarW / 2 + 3, ly);
    ctx.lineTo(pillarX + pillarW / 2 - 3, ly);
    ctx.stroke();
  }

  // Stone water channel running rightward across the garden bench
  const channelLeft = Math.round(pillarX + pillarW * 0.42);
  const channelRight = Math.round(w - shelfPadX - 8);
  const channelW = Math.max(120, channelRight - channelLeft);
  const channelH = Math.round(38 * s);

  ctx.fillStyle = '#7B8C87';
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(channelLeft, channelY - channelH * 0.52, channelW, channelH, 10);
  ctx.fill();
  ctx.stroke();

  const innerPad = Math.round(10 * s);
  ctx.fillStyle = '#2B3E3D';
  ctx.beginPath();
  ctx.roundRect(
    channelLeft + innerPad,
    channelY - channelH * 0.32,
    Math.max(60, channelW - innerPad * 2),
    channelH * 0.58,
    6
  );
  ctx.fill();

  // Flowing water stream when tap is latched open
  if (state.waterFlowRatio > 0.05) {
    const streamW = Math.max(8, Math.round(14 * s));
    const streamGrad = ctx.createLinearGradient(
      tapSpoutX - streamW * 0.5,
      tapSpoutY,
      tapSpoutX + streamW * 0.5,
      channelY
    );
    streamGrad.addColorStop(0, '#E0F2FE');
    streamGrad.addColorStop(0.5, '#38BDF8');
    streamGrad.addColorStop(1, '#0284C7');
    ctx.fillStyle = streamGrad;
    ctx.beginPath();
    ctx.roundRect(
      tapSpoutX - streamW * 0.5,
      tapSpoutY + 2,
      streamW,
      Math.max(10, channelY - tapSpoutY - 2),
      streamW * 0.5
    );
    ctx.fill();

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.82)';
    ctx.lineWidth = 2;
    const splashR = (8 + ((t * 28) % 14)) * s;
    ctx.beginPath();
    ctx.ellipse(tapSpoutX, channelY - 1, splashR, splashR * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();

    const waterLeft = channelLeft + innerPad + 2;
    const waterW = Math.max(50, channelW - innerPad * 2 - 4);
    const waterGrad = ctx.createLinearGradient(waterLeft, channelY - 8, waterLeft + waterW, channelY + 8);
    waterGrad.addColorStop(0, '#38BDF8');
    waterGrad.addColorStop(0.6, '#0EA5E9');
    waterGrad.addColorStop(1, '#0284C7');
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.roundRect(waterLeft, channelY - 7 * s, waterW, 14 * s, 6);
    ctx.fill();

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    const rippleSpan = Math.max(40, waterW - 26);
    for (let i = 0; i < 5; i++) {
      const rx = waterLeft + 8 + ((i * (rippleSpan / 5) + state.streamAnimOffset) % rippleSpan);
      ctx.beginPath();
      ctx.moveTo(rx, channelY - 2);
      ctx.lineTo(rx + Math.min(20 * s, waterLeft + waterW - rx - 4), channelY - 2);
      ctx.stroke();
    }
  }

  // Brass pipe & arched spout
  const pipeStartX = pillarX + 2;
  const pipeThick = Math.round(18 * s);
  const brassGrad = ctx.createLinearGradient(pipeStartX, pipeY - 12, tapSpoutX + 12, tapSpoutY + 10);
  brassGrad.addColorStop(0, '#FEF08A');
  brassGrad.addColorStop(0.48, '#D99B2B');
  brassGrad.addColorStop(1, '#8A5610');
  ctx.fillStyle = brassGrad;
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2.2;

  ctx.beginPath();
  ctx.moveTo(pipeStartX, pipeY);
  ctx.lineTo(tapSpoutX - 12 * s, pipeY);
  ctx.quadraticCurveTo(tapSpoutX + 8 * s, pipeY, tapSpoutX + 8 * s, tapSpoutY);
  ctx.lineTo(tapSpoutX - 8 * s, tapSpoutY);
  ctx.quadraticCurveTo(tapSpoutX - 8 * s, pipeY + pipeThick, tapSpoutX - 20 * s, pipeY + pipeThick);
  ctx.lineTo(pipeStartX, pipeY + pipeThick);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tap stem & cross handle with glowing grip/twist ring
  const handleX = Math.round(pillarX + 42 * s);
  const handleY = Math.round(pipeY - 30 * s);
  ctx.fillStyle = '#C98A22';
  ctx.fillRect(handleX - 6 * s, handleY + 4 * s, 12 * s, 26 * s);
  ctx.strokeRect(handleX - 6 * s, handleY + 4 * s, 12 * s, 26 * s);

  ctx.save();
  ctx.translate(handleX, handleY);
  ctx.scale(s, s);

  const auraR = state.isGrippingTap ? 44 : 36;
  const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, auraR);
  if (state.isGrippingTap) {
    aura.addColorStop(0, 'rgba(74, 222, 128, 0.7)');
    aura.addColorStop(1, 'rgba(74, 222, 128, 0)');
  } else {
    aura.addColorStop(0, 'rgba(250, 204, 21, 0.52)');
    aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
  }
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, auraR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = state.isGrippingTap ? '#4ADE80' : '#FACC15';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const ringFrac =
    state.phase === 'TWIST_TO_CLOSE'
      ? 1 - state.tapOpenRatio
      : state.phase === 'TWIST_TO_OPEN'
      ? state.tapOpenRatio
      : state.isGrippingTap
      ? 0.25
      : 0;
  if (ringFrac > 0.02) {
    ctx.beginPath();
    ctx.arc(0, 0, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ringFrac);
    ctx.stroke();
  }

  const handleAngle =
    state.tapOpenRatio * (Math.PI * 0.65) * state.previewTurnSign +
    (state.isGrippingTap ? ((params.imuRollDeg * Math.PI) / 180) * 0.35 : 0);
  ctx.rotate(handleAngle);

  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(24, 0);
  ctx.moveTo(0, -24);
  ctx.lineTo(0, 24);
  ctx.stroke();

  ctx.strokeStyle = state.isGrippingTap ? '#FDE047' : '#F59E0B';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(24, 0);
  ctx.moveTo(0, -24);
  ctx.lineTo(0, 24);
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Four vibrant Level-1-style flowers spaced proportionally along the water trough
  const flowerPalette = [
    { petal: '#FB7185', rim: '#E11D48' },
    { petal: '#FBBF24', rim: '#D97706' },
    { petal: '#C084FC', rim: '#9333EA' },
    { petal: '#F472B6', rim: '#DB2777' },
  ];
  const flowerStartX = isDesktopLike ? 230 : Math.round(tapSpoutX + Math.max(30, 42 * s));
  const flowerEndX = isDesktopLike ? 536 : Math.round(channelRight - Math.max(22, 30 * s));
  const flowerScale = isDesktopLike ? 1 : clamp(s * 1.05, 0.72, 1);

  flowerPalette.forEach((fl, idx) => {
    const fx = lerp(flowerStartX, Math.max(flowerStartX + 90, flowerEndX), idx / 3);
    drawLevel1FlowerBud(
      ctx,
      fx,
      channelY - 12 * s,
      state.budProgress[idx],
      fl.petal,
      fl.rim,
      t,
      flowerScale
    );
  });

  ctx.restore();
}

// ============================================================================
// SCENE 2 (LEVEL 2 AR): UNLOCK THE GARDEN DOOR
// Transparent AR overlay over live camera feed, responsive across desktop & mobile.
// ============================================================================

function drawBrassKeyAR(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  scale = 1,
  highlight = false
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.scale(scale, scale);

  if (highlight) {
    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 40);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.78)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#FACC15';

  ctx.beginPath();
  ctx.roundRect(-2, -4, 34, 8, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillRect(16, 4, 5, 8);
  ctx.strokeRect(16, 4, 5, 8);
  ctx.fillRect(24, 4, 5, 10);
  ctx.strokeRect(24, 4, 5, 10);

  ctx.beginPath();
  ctx.arc(-13, 0, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(30, 36, 32, 0.72)';
  ctx.beginPath();
  ctx.arc(-13, 0, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function renderUnlockGardenDoor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  params: {
    state: GardenDoorState;
    handDetected: boolean;
    insets?: StageSafeInsets;
  }
) {
  const { state } = params;
  const ins = params.insets ?? DEFAULT_DESKTOP_INSETS;
  const playTop = ins.top;
  const playBottom = Math.max(playTop + 170, h - ins.bottom);
  const playH = playBottom - playTop;
  const playW = Math.max(220, w - ins.left - ins.right);

  const isDesktopLike = !params.insets && w === 640 && h === 480;
  const s = isDesktopLike ? 1 : clamp(Math.min(playW / 520, playH / 330), 0.66, 1);

  ctx.save();

  // Wooden key post on far left (keeps central camera hand area completely clear!)
  const postW = Math.round(72 * s);
  const postH = isDesktopLike ? 272 : Math.round(clamp(playH * 0.76, 150, 290));
  const postTop = isDesktopLike ? 128 : Math.round(state.hookY - postH * 0.52);

  ctx.fillStyle = '#8B5A32';
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(state.hookX - postW / 2, postTop, postW, postH, 12);
  ctx.fill();
  ctx.stroke();

  // Brass hook on post
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 7 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(state.hookX - 7 * s, state.hookY - 4 * s, 8.5 * s, Math.PI * 0.2, Math.PI * 1.35);
  ctx.stroke();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3.5 * s;
  ctx.stroke();

  // Greenhouse Door on right side
  const doorLeft = Math.round(state.lockX - 38 * s);
  const doorH = isDesktopLike ? 318 : Math.round(clamp(playH * 0.86, 168, 340));
  const doorTop = isDesktopLike
    ? 94
    : Math.round(clamp(state.lockY - doorH * 0.54, playTop + 6, playBottom - doorH - 6));
  const doorW = Math.max(82, Math.min(Math.round(206 * s), w - doorLeft - Math.max(10, ins.right * 0.6)));

  // Sunlit greenhouse garden glow behind door as it swings open
  const interiorGrad = ctx.createRadialGradient(
    doorLeft + doorW * 0.5,
    doorTop + doorH * 0.48,
    10,
    doorLeft + doorW * 0.5,
    doorTop + doorH * 0.48,
    doorW * 0.85
  );
  interiorGrad.addColorStop(0, '#FEF08A');
  interiorGrad.addColorStop(0.55, '#86EFAC');
  interiorGrad.addColorStop(1, '#2E6B47');
  ctx.fillStyle = interiorGrad;
  ctx.beginPath();
  ctx.roundRect(doorLeft, doorTop, doorW, doorH, 12);
  ctx.fill();

  // Swinging Greenhouse Door Leaf
  const swingScaleX = Math.max(0.16, 1 - state.doorOpenProgress * 0.82);
  ctx.save();
  ctx.translate(doorLeft + doorW, doorTop);
  ctx.scale(swingScaleX, 1);
  ctx.translate(-(doorLeft + doorW), -doorTop);

  ctx.fillStyle = '#3B7A57';
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(doorLeft, doorTop, doorW, doorH, 12);
  ctx.fill();
  ctx.stroke();

  // Sunlit glass panes in upper door
  const paneMargin = Math.max(8, Math.round(12 * s));
  const paneW = Math.max(16, (doorW - paneMargin * 3) / 2);
  const paneH = Math.max(36, Math.round(doorH * 0.31));
  [0, 1].forEach((col) => {
    const px = doorLeft + paneMargin + col * (paneW + paneMargin);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.82)';
    ctx.fillRect(px, doorTop + paneMargin + 4, paneW, paneH);
    ctx.strokeStyle = '#1E2420';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(px, doorTop + paneMargin + 4, paneW, paneH);
  });

  // Brass escutcheon lock plate
  const plateW = Math.round(46 * s);
  const plateH = Math.round(72 * s);
  const plateX = state.lockX - plateW / 2;
  const plateY = state.lockY - plateH / 2;
  ctx.fillStyle = '#EAB308';
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(plateX, plateY, plateW, plateH, 10);
  ctx.fill();
  ctx.stroke();

  // Retracting silver deadbolt
  const boltOffset = state.boltRetractProgress * 22 * s;
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(doorLeft - 12 * s + boltOffset, state.lockY - 7 * s, 22 * s, 14 * s, 4);
  ctx.fill();
  ctx.stroke();

  // Keyhole slot
  ctx.fillStyle = '#1E2420';
  ctx.beginPath();
  ctx.arc(state.lockX, state.lockY - 5 * s, 7 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(state.lockX - 4 * s, state.lockY - 3 * s);
  ctx.lineTo(state.lockX + 4 * s, state.lockY - 3 * s);
  ctx.lineTo(state.lockX + 6 * s, state.lockY + 16 * s);
  ctx.lineTo(state.lockX - 6 * s, state.lockY + 16 * s);
  ctx.closePath();
  ctx.fill();

  // Seated rotating key + twist progress ring around lock
  if (state.phase === 'TURN_TO_UNLOCK' || state.phase === 'DOOR_OPENING') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(state.lockX, state.lockY, 40 * s, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = state.holdingKeyInLock ? '#4ADE80' : '#FACC15';
    ctx.lineWidth = 4.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(
      state.lockX,
      state.lockY,
      40 * s,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * Math.max(0.06, state.keyTurnProgress)
    );
    ctx.stroke();
    ctx.restore();

    const rot = state.keyTurnProgress * (Math.PI * 0.5) * state.keyTurnSign;
    drawBrassKeyAR(ctx, state.lockX - 16 * s, state.lockY, rot, 1.04 * s, true);
  }

  ctx.restore();

  // Dashed Level-1-style guide path while carrying key to keyhole
  if (state.phase === 'CARRY_TO_LOCK') {
    ctx.save();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(state.keyX + 24 * s, state.keyY);
    ctx.lineTo(state.lockX - 6, state.lockY);
    ctx.stroke();
    ctx.setLineDash([]);

    const pulse = (28 + Math.sin(t * 5) * 4) * s;
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(state.lockX, state.lockY, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Draw key hanging on hook or held between the player's real thumb & index finger
  if (state.phase === 'PICK_UP' || state.phase === 'CARRY_TO_LOCK') {
    const hanging = state.phase === 'PICK_UP';
    drawBrassKeyAR(
      ctx,
      state.keyX,
      state.keyY,
      hanging ? Math.PI * 0.5 : (state.keyY - state.lockY) * 0.004,
      1.04 * s,
      true
    );
  }

  ctx.restore();
}

// ============================================================================
// SCENE 3 (LEVEL 2 AR): RAKE THE GARDEN PATH
// Transparent AR overlay over live camera feed, responsive across desktop & mobile.
// ============================================================================

const COPPER_LEAF_OFFSETS = [
  { dx: -26, dy: -6, rot: -0.4, c: '#D97706' },
  { dx: -10, dy: -14, rot: 0.3, c: '#EA580C' },
  { dx: 8, dy: -8, rot: -0.2, c: '#B45309' },
  { dx: 24, dy: -12, rot: 0.5, c: '#F59E0B' },
  { dx: -16, dy: 4, rot: 0.15, c: '#C2410C' },
  { dx: 4, dy: 5, rot: -0.35, c: '#D97706' },
  { dx: 20, dy: 6, rot: 0.25, c: '#EA580C' },
];

export function renderRakeGardenPath(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  _t: number,
  params: {
    state: RakePathState;
    handDetected: boolean;
    insets?: StageSafeInsets;
  }
) {
  const { state } = params;
  const ins = params.insets ?? DEFAULT_DESKTOP_INSETS;
  const playLeft = ins.left;
  const playRight = Math.max(playLeft + 220, w - ins.right);
  const playBottom = Math.max(ins.top + 170, h - ins.bottom);
  const playW = playRight - playLeft;
  const playH = playBottom - ins.top;

  const isDesktopLike = !params.insets && w === 640 && h === 480;
  const s = isDesktopLike ? 1 : clamp(Math.min(playW / 540, playH / 310), 0.62, 1);

  ctx.save();

  // Garden flagstone path along lower portion of AR viewport (upper camera view stays open!)
  const pathH = Math.round(114 * s);
  const pathPadX = isDesktopLike ? 22 : Math.max(10, playLeft - 2);
  const pathW = w - pathPadX * 2;
  const pathTop = isDesktopLike ? 310 : Math.round(playBottom - pathH - 4);
  const pathMidY = Math.round(pathTop + pathH * 0.52);

  ctx.fillStyle = 'rgba(54, 83, 66, 0.88)';
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(pathPadX, pathTop, pathW, pathH, 16);
  ctx.fill();
  ctx.stroke();

  const basketX = isDesktopLike ? 104 : Math.round(pathPadX + Math.max(44, 62 * s));
  const basketY = isDesktopLike ? 368 : pathMidY;

  const stoneStartX = isDesktopLike ? 186 : Math.round(basketX + 76 * s);
  const stoneEndX = isDesktopLike ? 546 : Math.round(pathPadX + pathW - 44 * s);
  const stoneSpan = Math.max(120, stoneEndX - stoneStartX);

  const stones = [0, 1, 2, 3].map((idx) => ({
    x: Math.round(stoneStartX + (stoneSpan * idx) / 3),
    y: pathMidY + (idx % 2 === 0 ? -2 : 4) * s,
    rx: Math.round(clamp(stoneSpan / 6.2, 24, 60)),
    ry: Math.round(clamp(pathH * 0.27, 18, 32)),
  }));

  stones.forEach((st, idx) => {
    const cleared = idx < state.pilesCleared;
    ctx.fillStyle = cleared ? '#A8B8B0' : '#7D8E88';
    ctx.strokeStyle = '#1E2420';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(st.x, st.y, st.rx, st.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (cleared) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.ellipse(st.x - 8 * s, st.y - 5 * s, st.rx * 0.45, st.ry * 0.28, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Warm wicker basket on the left (matching Level 1 fruit_collector basket!)
  ctx.save();
  ctx.translate(basketX, basketY);
  ctx.scale(s, s);
  const basketGrad = ctx.createLinearGradient(-46, -18, 46, 34);
  basketGrad.addColorStop(0, '#8B5E34');
  basketGrad.addColorStop(0.5, '#C98E4C');
  basketGrad.addColorStop(1, '#6E4724');
  ctx.fillStyle = basketGrad;
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-46, -18);
  ctx.lineTo(46, -18);
  ctx.lineTo(34, 34);
  ctx.lineTo(-34, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(66, 39, 17, 0.45)';
  ctx.lineWidth = 1.8;
  [-6, 10, 24].forEach((dy) => {
    ctx.beginPath();
    ctx.moveTo(-40, dy);
    ctx.lineTo(40, dy);
    ctx.stroke();
  });

  ctx.fillStyle = '#D49B59';
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, -18, 48, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const visibleBasketLeaves = Math.min(8, state.basketLeafCount * 2);
  for (let i = 0; i < visibleBasketLeaves; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#D97706' : '#EA580C';
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(
      -22 + (i % 4) * 14,
      -21 - Math.floor(i / 4) * 5,
      10,
      5.5,
      (i % 2 === 0 ? -1 : 1) * 0.25,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Active copper leaf pile gliding cleanly with rake gather progress
  const pileStartX = isDesktopLike ? 446 : Math.round(pathPadX + pathW - Math.max(58, 92 * s));
  const pileEndX = Math.round(basketX + Math.max(56, 86 * s));
  const pileStartY = pathMidY;
  let pileX = lerp(pileStartX, pileEndX, state.gatherProgress01);
  let pileY = pileStartY;

  if (state.phase === 'DEPOSITING') {
    const p = state.depositProgress01;
    pileX = lerp(pileEndX, basketX, p);
    pileY = lerp(pileStartY, basketY - 18 * s, p) - Math.sin(p * Math.PI) * 66 * s;
  }

  if (state.phase !== 'DEPOSITING' || state.depositProgress01 < 0.95) {
    const spreadScale = lerp(1.0, 0.72, state.gatherProgress01) * s;
    COPPER_LEAF_OFFSETS.forEach((lf) => {
      ctx.save();
      ctx.translate(pileX + lf.dx * spreadScale, pileY + lf.dy * spreadScale);
      ctx.rotate(lf.rot);
      ctx.fillStyle = lf.c;
      ctx.strokeStyle = '#1E2420';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14 * s, 7.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  // Comic-inked wooden & brass hand rake
  const rakeHeadX = lerp(pileEndX - 16 * s, pileStartX + 26 * s, state.rakeReach01);
  const rakeHeadY = lerp(pathMidY + 4 * s, pathMidY - 76 * s, state.rakeLift01);

  ctx.save();
  const handleTopX = rakeHeadX - 110 * s;
  const handleTopY = Math.max(ins.top + 10, rakeHeadY - 96 * s);
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 11 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(handleTopX, handleTopY);
  ctx.lineTo(rakeHeadX, rakeHeadY - 12 * s);
  ctx.stroke();

  ctx.strokeStyle = '#C88547';
  ctx.lineWidth = 6 * s;
  ctx.stroke();

  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 6 * s;
  ctx.beginPath();
  ctx.moveTo(rakeHeadX - 24 * s, rakeHeadY - 16 * s);
  ctx.lineTo(rakeHeadX + 24 * s, rakeHeadY - 8 * s);
  ctx.stroke();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3 * s;
  ctx.stroke();

  for (let i = -2; i <= 2; i++) {
    const tx = rakeHeadX + i * 10 * s;
    const ty = rakeHeadY - 12 * s + i * 1.8 * s;
    ctx.strokeStyle = '#1E2420';
    ctx.lineWidth = 4.2 * s;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - 6 * s, ty + 22 * s);
    ctx.stroke();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2.1 * s;
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}
