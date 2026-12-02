import { StageSafeInsets } from './arViewport';
import {
  DragonEggState,
  FIREFLY_TARGET_COUNT,
  FireflyState,
  getDragonViewportMetrics,
  getFireflyLanternPosition,
  getWindmillHubPx,
  WindmillState,
} from './level3Mechanics';

function drawRoundedShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  alpha = 0.28
) {
  ctx.save();
  ctx.fillStyle = `rgba(18, 22, 19, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFourPointSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// SCENE 7 (LEVEL 3): WINDMILL GARDEN
// ============================================================================

export function renderWindmillGarden(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  params: {
    state: WindmillState;
    visualBladeAngleRad: number;
    hubNorm: { x: number; y: number };
    wristPx: { x: number; y: number } | null;
    tipPx: { x: number; y: number } | null;
    handDetected: boolean;
    insets?: StageSafeInsets;
  }
) {
  const hub = getWindmillHubPx(params.hubNorm, w, h, params.insets);
  const hubX = hub.x;
  const hubY = hub.y;
  const guideR = hub.guideR;
  const bladeLen = Math.max(38, guideR - 14);
  const isPortrait = h > w;
  const bottomLimit = params.insets ? h - params.insets.bottom : h - 24;
  const groundY = Math.min(bottomLimit, hubY + guideR + (isPortrait ? 20 : 18));

  ctx.save();

  // 1. Live AR Soft Atmospheric Vignette + Translucent Garden Terrace (keeps live camera hand crystal clear)
  const edgeVig = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  edgeVig.addColorStop(0, 'rgba(10, 37, 41, 0)');
  edgeVig.addColorStop(0.75, 'rgba(10, 37, 41, 0.16)');
  edgeVig.addColorStop(1, 'rgba(10, 37, 41, 0.42)');
  ctx.fillStyle = edgeVig;
  ctx.fillRect(0, 0, w, h);

  // Foreground translucent terraced garden meadow strip along bottom edge
  const terraceGrad = ctx.createLinearGradient(0, groundY - 20, 0, h);
  terraceGrad.addColorStop(0, 'rgba(20, 68, 68, 0.55)');
  terraceGrad.addColorStop(1, 'rgba(10, 39, 41, 0.78)');
  ctx.fillStyle = terraceGrad;
  ctx.beginPath();
  ctx.moveTo(0, groundY - 6);
  ctx.quadraticCurveTo(w * 0.35, groundY - 22, w * 0.72, groundY - 12);
  ctx.quadraticCurveTo(w * 0.88, groundY - 6, w, groundY - 14);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, groundY - 6);
  ctx.quadraticCurveTo(w * 0.35, groundY - 22, w * 0.72, groundY - 12);
  ctx.quadraticCurveTo(w * 0.88, groundY - 6, w, groundY - 14);
  ctx.stroke();

  // 2. Distant Garden Stone Fountain (lower right on landscape/desktop, cleanly below wheel on portrait)
  const rightSafe = params.insets ? w - params.insets.right : w;
  const fScale = isPortrait ? 0.74 : w < 560 ? 0.78 : 1;
  const fx = isPortrait
    ? Math.min(rightSafe - 48, Math.max(hubX + 46, w * 0.74))
    : Math.min(rightSafe - 62 * fScale, Math.max(hubX + guideR + 54 * fScale, w * 0.82));
  const fy = isPortrait
    ? Math.min(bottomLimit - 12, Math.max(groundY + 26, hubY + guideR + 54))
    : Math.max(groundY - 12, bottomLimit - 24);
  const fillRatio = Math.max(0, Math.min(1, params.state.fountainFillPct / 100));
  const pulse = params.state.waterPulseAnim;

  // Soft aqueduct channel connecting windmill base to fountain
  ctx.strokeStyle = 'rgba(20, 68, 72, 0.9)';
  ctx.lineWidth = 8 * fScale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hubX + 24 * fScale, groundY - 4);
  ctx.quadraticCurveTo((hubX + fx) * 0.5, Math.max(groundY, fy) + 10, fx - 38 * fScale, fy - 10 * fScale);
  ctx.stroke();

  if (pulse > 0.02) {
    // Traveling water pulse flowing from windmill into the distant fountain
    const p = 1 - pulse;
    const streamGrad = ctx.createLinearGradient(hubX + 24 * fScale, groundY - 4, fx - 24 * fScale, fy - 18 * fScale);
    streamGrad.addColorStop(0, 'rgba(125, 211, 252, 0.25)');
    streamGrad.addColorStop(Math.min(1, Math.max(0, p)), 'rgba(186, 230, 253, 0.95)');
    streamGrad.addColorStop(1, 'rgba(56, 189, 248, 0.3)');
    ctx.strokeStyle = streamGrad;
    ctx.lineWidth = 4.5 * fScale;
    ctx.beginPath();
    ctx.moveTo(hubX + 24 * fScale, groundY - 4);
    ctx.quadraticCurveTo((hubX + fx) * 0.5, Math.max(groundY, fy) + 10, fx - 38 * fScale, fy - 10 * fScale);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(fx, fy);
  ctx.scale(fScale, fScale);
  ctx.translate(-fx, -fy);
  drawRoundedShadow(ctx, fx, fy + 8, 60, 11, 0.35);

  // Stone fountain basin
  const basinGrad = ctx.createLinearGradient(fx - 54, fy - 24, fx + 54, fy + 4);
  basinGrad.addColorStop(0, '#739192');
  basinGrad.addColorStop(0.45, '#A9C0BF');
  basinGrad.addColorStop(1, '#435C5E');
  ctx.fillStyle = basinGrad;
  ctx.strokeStyle = '#091A1C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fx - 54, fy - 20);
  ctx.lineTo(fx + 54, fy - 20);
  ctx.lineTo(fx + 42, fy + 4);
  ctx.lineTo(fx - 42, fy + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#9BB4B3';
  ctx.beginPath();
  ctx.ellipse(fx, fy - 20, 56, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1B3538';
  ctx.beginPath();
  ctx.ellipse(fx, fy - 20, 48, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (fillRatio > 0.02 || pulse > 0.05) {
    const wAmt = Math.max(fillRatio, pulse * 0.35);
    const wGrad = ctx.createRadialGradient(fx - 6, fy - 21, 2, fx, fy - 20, 48);
    wGrad.addColorStop(0, '#E0F2FE');
    wGrad.addColorStop(0.55, '#38BDF8');
    wGrad.addColorStop(1, '#0284C7');
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.ellipse(fx, fy - 19.5, 22 + wAmt * 25, 3.5 + wAmt * 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stone fountain pedestal
  const pillarGrad = ctx.createLinearGradient(fx - 9, fy - 56, fx + 9, fy - 18);
  pillarGrad.addColorStop(0, '#B8CECD');
  pillarGrad.addColorStop(1, '#587475');
  ctx.fillStyle = pillarGrad;
  ctx.beginPath();
  ctx.roundRect(fx - 8, fy - 56, 16, 38, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#A9C0BF';
  ctx.beginPath();
  ctx.ellipse(fx, fy - 56, 19, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (fillRatio > 0.03 || pulse > 0.04) {
    const sprayPower = Math.min(1.25, 0.35 + fillRatio * 0.55 + pulse * 0.65);
    const arcH = 12 + sprayPower * 22;
    ctx.strokeStyle = `rgba(186, 230, 253, ${0.55 + pulse * 0.4})`;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    [-1, 1].forEach((dir) => {
      ctx.beginPath();
      ctx.moveTo(fx, fy - 60);
      ctx.quadraticCurveTo(fx + dir * 16, fy - 60 - arcH, fx + dir * 31, fy - 21);
      ctx.stroke();
    });
  }
  ctx.restore();

  // 3. Sculpted Windmill Tower Peek Behind Hub
  drawRoundedShadow(ctx, hubX, groundY + 4, 46, 10, 0.36);

  const towerTopY = hubY - 18;
  const towerGrad = ctx.createLinearGradient(hubX - 42, towerTopY, hubX + 42, groundY);
  towerGrad.addColorStop(0, '#784826');
  towerGrad.addColorStop(0.4, '#9B6034');
  towerGrad.addColorStop(1, '#4C2B14');
  ctx.fillStyle = towerGrad;
  ctx.strokeStyle = '#0A1C1E';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(hubX - 28, towerTopY);
  ctx.lineTo(hubX + 28, towerTopY);
  ctx.lineTo(hubX + 46, groundY);
  ctx.lineTo(hubX - 46, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Arched recessed timber door
  ctx.fillStyle = '#2B170B';
  ctx.beginPath();
  ctx.roundRect(hubX - 13, groundY - 34, 26, 34, [13, 13, 2, 2]);
  ctx.fill();
  ctx.stroke();

  // Peaked timber & brass cap above hub
  const roofGrad = ctx.createLinearGradient(hubX - 36, towerTopY - 34, hubX + 36, towerTopY);
  roofGrad.addColorStop(0, '#4E6B68');
  roofGrad.addColorStop(1, '#263B3B');
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(hubX - 35, towerTopY + 3);
  ctx.lineTo(hubX, towerTopY - 32);
  ctx.lineTo(hubX + 35, towerTopY + 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle calibrated wrist area boundary ring around hub
  ctx.strokeStyle = 'rgba(245, 196, 107, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.arc(hubX, hubY, hub.calibratedAreaR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 4. Thin Circular Track Around Blade Tips
  ctx.strokeStyle = 'rgba(6, 20, 22, 0.82)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(hubX, hubY, guideR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(199, 154, 59, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(hubX, hubY, guideR - 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hubX, hubY, guideR + 6, 0, Math.PI * 2);
  ctx.stroke();

  // 5. Warm Amber Progress Trail (unwinds smoothly on reversal, clears when lap closes)
  const startAngle =
    params.state.lapStartAngleRad !== null ? params.state.lapStartAngleRad : -Math.PI / 2;
  const netAngle = params.state.netCircleAngleRad;
  const currentCursorAngle =
    params.state.lapStartAngleRad !== null
      ? startAngle + netAngle
      : params.state.lastTipAngleRad !== null
      ? params.state.lastTipAngleRad
      : startAngle;

  if (Math.abs(netAngle) > 0.015) {
    const anticlockwise = netAngle < 0;
    const endAngle = startAngle + netAngle;

    // Soft outer amber aura
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.34)';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(hubX, hubY, guideR, startAngle, endAngle, anticlockwise);
    ctx.stroke();

    // Luminous warm amber trail
    const trailGrad = ctx.createRadialGradient(hubX, hubY, guideR - 8, hubX, hubY, guideR + 8);
    trailGrad.addColorStop(0, '#F59E0B');
    trailGrad.addColorStop(0.5, '#FBBF24');
    trailGrad.addColorStop(1, '#FDE68A');
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(hubX, hubY, guideR, startAngle, endAngle, anticlockwise);
    ctx.stroke();
  }

  // Gear-snap ring flash when a full 360° circle completes
  if (params.state.gearSnapAnim > 0.03) {
    ctx.strokeStyle = `rgba(253, 230, 138, ${params.state.gearSnapAnim * 0.78})`;
    ctx.lineWidth = 3 + params.state.gearSnapAnim * 5;
    ctx.beginPath();
    ctx.arc(hubX, hubY, guideR + (1 - params.state.gearSnapAnim) * 14, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 6. Small Brass Starting Notch on the Circular Track
  const notchX = hubX + Math.cos(startAngle) * guideR;
  const notchY = hubY + Math.sin(startAngle) * guideR;
  ctx.save();
  ctx.translate(notchX, notchY);
  ctx.rotate(startAngle + Math.PI / 2);
  ctx.fillStyle = '#EAB308';
  ctx.strokeStyle = '#091A1C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-5, -10, 10, 20, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(4.5, -7);
  ctx.lineTo(-4.5, -7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 7. Four Bold Carved Wooden Blades with Brass Fittings (matching card tile design)
  ctx.save();
  ctx.translate(hubX, hubY);
  ctx.rotate(params.visualBladeAngleRad);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);

    // Subtle cast drop shadow behind each sculpted blade
    ctx.fillStyle = 'rgba(6, 20, 22, 0.32)';
    ctx.beginPath();
    ctx.moveTo(-4, -18);
    ctx.lineTo(14, -22);
    ctx.lineTo(18, -bladeLen + 6);
    ctx.lineTo(4, -bladeLen - 2);
    ctx.lineTo(-8, -bladeLen + 10);
    ctx.closePath();
    ctx.fill();

    // Left sunlit carved wooden facet
    const leftWood = ctx.createLinearGradient(-12, -20, 4, -bladeLen);
    leftWood.addColorStop(0, '#C98447');
    leftWood.addColorStop(0.55, '#A96630');
    leftWood.addColorStop(1, '#7D471F');
    ctx.fillStyle = leftWood;
    ctx.beginPath();
    ctx.moveTo(-6, -18);
    ctx.lineTo(1, -18);
    ctx.lineTo(1, -bladeLen - 2);
    ctx.lineTo(-10, -bladeLen + 10);
    ctx.closePath();
    ctx.fill();

    // Right shadowed sculpted bevel
    const rightWood = ctx.createLinearGradient(1, -20, 16, -bladeLen);
    rightWood.addColorStop(0, '#874D23');
    rightWood.addColorStop(1, '#552E12');
    ctx.fillStyle = rightWood;
    ctx.beginPath();
    ctx.moveTo(1, -18);
    ctx.lineTo(12, -22);
    ctx.lineTo(16, -bladeLen + 8);
    ctx.lineTo(1, -bladeLen - 2);
    ctx.closePath();
    ctx.fill();

    // Crisp outer silhouette stroke
    ctx.strokeStyle = '#091A1C';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, -18);
    ctx.lineTo(12, -22);
    ctx.lineTo(16, -bladeLen + 8);
    ctx.lineTo(1, -bladeLen - 2);
    ctx.lineTo(-10, -bladeLen + 10);
    ctx.closePath();
    ctx.stroke();

    // Carved center spine highlight
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(1, -24);
    ctx.lineTo(1, -bladeLen + 8);
    ctx.stroke();

    // Brass root collar & tip brass plate with rivets
    const collarGrad = ctx.createLinearGradient(-8, -32, 13, -32);
    collarGrad.addColorStop(0, '#9A6B1C');
    collarGrad.addColorStop(0.45, '#F4CC6A');
    collarGrad.addColorStop(1, '#7C5313');
    ctx.fillStyle = collarGrad;
    ctx.strokeStyle = '#091A1C';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-7, -36, 20, 10, 3);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(-8, -bladeLen + 14, 21, 7, 2.5);
    ctx.fill();
    ctx.stroke();

    // Brass collar rivets
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(-2, -31, 1.5, 0, Math.PI * 2);
    ctx.arc(8, -31, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
  ctx.restore();

  // 8. Central Stepped Brass Gear Hub (clicks into place on full turn completion)
  const gearScale = 1 + params.state.gearSnapAnim * 0.14;
  ctx.save();
  ctx.translate(hubX, hubY);
  ctx.scale(gearScale, gearScale);
  ctx.rotate(params.visualBladeAngleRad * 0.5 + (params.state.turnsCompleted * Math.PI) / 6);

  // Outer brass gear teeth
  const teeth = 12;
  ctx.fillStyle = params.state.gearSnapAnim > 0.2 ? '#FDE68A' : '#C89B3C';
  ctx.strokeStyle = '#091A1C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i * Math.PI * 2) / teeth;
    const a1 = a0 + (Math.PI * 0.45) / teeth;
    const a2 = a0 + (Math.PI * 1.1) / teeth;
    const a3 = a0 + (Math.PI * 1.55) / teeth;
    const rIn = 18;
    const rOut = 23.5;
    if (i === 0) ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    else ctx.lineTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
    ctx.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
    ctx.lineTo(Math.cos(a3) * rIn, Math.sin(a3) * rIn);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stepped brass medallion face
  const hubGrad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 17);
  hubGrad.addColorStop(0, '#FEF08A');
  hubGrad.addColorStop(0.55, '#D99B2B');
  hubGrad.addColorStop(1, '#784E10');
  ctx.fillStyle = hubGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner dark bronze axle recess
  ctx.fillStyle = '#2B1B0C';
  ctx.beginPath();
  ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 9. Live Wrist Center Marker + Bright Fingertip Cursor Leading the Amber Trail
  if (params.handDetected && params.wristPx && params.tipPx) {
    // Subtle wrist dot showing wrist alignment inside calibrated hub zone
    ctx.fillStyle = 'rgba(94, 234, 212, 0.85)';
    ctx.strokeStyle = '#091A1C';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(params.wristPx.x, params.wristPx.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Faint warm amber sightline from hub to live fingertip
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(hubX, hubY);
    ctx.lineTo(params.tipPx.x, params.tipPx.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Live fingertip indicator
    ctx.fillStyle = 'rgba(253, 230, 138, 0.85)';
    ctx.strokeStyle = '#091A1C';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(params.tipPx.x, params.tipPx.y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bright fingertip cursor riding directly on the circular track leading the amber trail
    const cursorX = hubX + Math.cos(currentCursorAngle) * guideR;
    const cursorY = hubY + Math.sin(currentCursorAngle) * guideR;

    const cursorGlow = ctx.createRadialGradient(cursorX, cursorY, 2, cursorX, cursorY, 20);
    cursorGlow.addColorStop(0, 'rgba(253, 230, 138, 0.95)');
    cursorGlow.addColorStop(0.55, 'rgba(245, 158, 11, 0.45)');
    cursorGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = cursorGlow;
    ctx.beginPath();
    ctx.arc(cursorX, cursorY, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cursorX, cursorY, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Resting cursor on track at start angle so visual goal stays unmistakable
    const restX = hubX + Math.cos(startAngle) * guideR;
    const restY = hubY + Math.sin(startAngle) * guideR;
    ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(restX, restY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// ============================================================================
// SCENE 8 (LEVEL 3): CATCH THE FIREFLIES (Twilight Garden + 6-Pane Brass Lantern)
// ============================================================================

export function renderCatchFireflies(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  params: {
    state: FireflyState;
    handDetected: boolean;
    insets?: StageSafeInsets;
  }
) {
  ctx.save();

  const { state, handDetected } = params;
  const litFraction = Math.min(1, state.litPanes / FIREFLY_TARGET_COUNT);
  const allLit = state.litPanes >= FIREFLY_TARGET_COUNT;
  const lanternPos = getFireflyLanternPosition(w, h, params.insets);
  const lanternScale = params.insets && Math.min(w, h) < 420 ? 0.84 : 1;

  // 1. Live AR Translucent Twilight Garden Wash (keeps live camera hand crisp while fireflies glow vividly)
  const arTwilight = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  arTwilight.addColorStop(0, 'rgba(11, 19, 44, 0.16)');
  arTwilight.addColorStop(0.7, 'rgba(11, 19, 44, 0.28)');
  arTwilight.addColorStop(1, 'rgba(8, 15, 36, 0.5)');
  ctx.fillStyle = arTwilight;
  ctx.fillRect(0, 0, w, h);

  // When panes light up, cast a warm translucent golden glow from the lantern
  if (litFraction > 0) {
    const gardenWash = ctx.createRadialGradient(
      lanternPos.x,
      lanternPos.y,
      18,
      w * 0.56,
      h * 0.45,
      allLit ? w * 0.85 : w * 0.5
    );
    gardenWash.addColorStop(0, `rgba(253, 230, 138, ${allLit ? 0.34 : 0.14 * litFraction})`);
    gardenWash.addColorStop(0.42, `rgba(245, 158, 11, ${allLit ? 0.16 : 0.06 * litFraction})`);
    gardenWash.addColorStop(1, 'rgba(18, 31, 66, 0)');
    ctx.fillStyle = gardenWash;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle lower meadow rim framing the bottom edge
  const bottomTrim = ctx.createLinearGradient(0, h - 54, 0, h);
  bottomTrim.addColorStop(0, 'rgba(10, 19, 43, 0)');
  bottomTrim.addColorStop(1, 'rgba(8, 15, 35, 0.58)');
  ctx.fillStyle = bottomTrim;
  ctx.fillRect(0, h - 54, w, 54);

  // Overhead twilight branch holding the 6-pane brass lantern
  const branchTopY = Math.max(0, lanternPos.y - 68 * lanternScale);
  ctx.fillStyle = '#091024';
  ctx.beginPath();
  ctx.moveTo(w * 0.56, branchTopY);
  ctx.quadraticCurveTo(w * 0.74, branchTopY + 26, w, branchTopY + 18);
  ctx.lineTo(w, branchTopY + 34);
  ctx.quadraticCurveTo(w * 0.74, branchTopY + 40, w * 0.58, branchTopY + 10);
  ctx.closePath();
  ctx.fill();

  // Hanging brass chain from branch to lantern bail
  ctx.strokeStyle = '#C79A3B';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(lanternPos.x, branchTopY + 22);
  ctx.lineTo(lanternPos.x, lanternPos.y - 44 * lanternScale);
  ctx.stroke();

  // 2. Six-Pane Brass Lantern (upper right, matching card tile)
  ctx.save();
  ctx.translate(lanternPos.x, lanternPos.y);
  ctx.scale(lanternScale, lanternScale);

  // Soft warm glow behind lantern based on illuminated panes
  if (state.litPanes > 0 || state.lanternGlowAnim > 0.02) {
    const glowR = 54 + litFraction * 52 + state.lanternGlowAnim * 24;
    const aura = ctx.createRadialGradient(0, 4, 8, 0, 4, glowR);
    aura.addColorStop(0, `rgba(253, 230, 138, ${0.42 + litFraction * 0.45})`);
    aura.addColorStop(0.5, `rgba(245, 158, 11, ${0.18 + litFraction * 0.25})`);
    aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 4, glowR, 0, Math.PI * 2);
    ctx.fill();
  }

  const brassGrad = ctx.createLinearGradient(-26, 0, 26, 0);
  brassGrad.addColorStop(0, '#855917');
  brassGrad.addColorStop(0.5, '#ECC15E');
  brassGrad.addColorStop(1, '#6E4810');

  // Brass hanging ring
  ctx.strokeStyle = brassGrad;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, -40, 5, 0, Math.PI * 2);
  ctx.stroke();

  // Sculpted brass roof
  ctx.fillStyle = brassGrad;
  ctx.strokeStyle = '#070B18';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-24, -24);
  ctx.lineTo(0, -38);
  ctx.lineTo(24, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-28, -26, 56, 7, 3);
  ctx.fill();
  ctx.stroke();

  // Lantern dark housing
  ctx.fillStyle = '#0E1730';
  ctx.strokeStyle = brassGrad;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-24, -19, 48, 52, 4);
  ctx.fill();
  ctx.stroke();

  // Six dark glass panes (3 cols x 2 rows) lighting up one by one per caught firefly
  for (let i = 0; i < FIREFLY_TARGET_COUNT; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const px = -20 + col * 14;
    const py = -14 + row * 22.5;
    const isPaneLit = i < state.litPanes;

    if (isPaneLit) {
      const pGrad = ctx.createRadialGradient(px + 6, py + 10, 1, px + 6, py + 10, 12);
      pGrad.addColorStop(0, '#FEF3C7');
      pGrad.addColorStop(0.55, '#FBBF24');
      pGrad.addColorStop(1, '#D97706');
      ctx.fillStyle = pGrad;
    } else {
      ctx.fillStyle = 'rgba(22, 34, 68, 0.9)';
    }
    ctx.strokeStyle = '#0A1024';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(px, py, 11.5, 19.5, 2);
    ctx.fill();
    ctx.stroke();

    if (isPaneLit) {
      // Gentle living ember shimmer inside illuminated pane
      const ex = px + 5.75 + Math.sin(t * 3.2 + i * 1.4) * 1.3;
      const ey = py + 9.5 + Math.cos(t * 2.8 + i * 1.1) * 1.6;
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(ex, ey, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Brass base pedestal
  ctx.fillStyle = brassGrad;
  ctx.strokeStyle = '#070B18';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-28, 33, 56, 7.5, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 3. Translucent AR Woven Catch Net Ring Over Player's Real Tracked Palm
  if (handDetected) {
    const px = state.palmX;
    const py = state.palmY;
    const r = state.catchRadiusPx;
    const open = state.openRatio; // 0 = closed, 1 = open
    const isOpenReady = state.handReadyOpen && open > 0.34;
    const hoopR = Math.max(18, r * (0.42 + open * 0.58));

    ctx.save();
    ctx.translate(px, py);

    // Subtle reach circle over real palm when open & ready
    if (isOpenReady) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.58)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Translucent golden-brass AR catch hoop that expands/closes dynamically with the real hand
    ctx.fillStyle = isOpenReady ? 'rgba(253, 230, 138, 0.12)' : 'rgba(148, 163, 184, 0.18)';
    ctx.beginPath();
    ctx.arc(0, 0, hoopR, 0, Math.PI * 2);
    ctx.fill();

    // Fine translucent net mesh arcs inside hoop
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, hoopR, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = isOpenReady ? 'rgba(254, 243, 199, 0.32)' : 'rgba(203, 213, 225, 0.25)';
    ctx.lineWidth = 1.2;
    for (let g = -hoopR; g <= hoopR; g += 14) {
      ctx.beginPath();
      ctx.moveTo(g, -hoopR);
      ctx.lineTo(g, hoopR);
      ctx.moveTo(-hoopR, g);
      ctx.lineTo(hoopR, g);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = isOpenReady ? '#FACC15' : '#94A3B8';
    ctx.lineWidth = isOpenReady ? 3.2 : 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, hoopR, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp center palm reticle dot
    ctx.fillStyle = isOpenReady ? '#FEF08A' : '#CBD5E1';
    ctx.strokeStyle = '#0B132C';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // 4. All Active & Lantern-Bound Warm Amber Fireflies with Short Fading Trails
  for (const ff of state.fireflies) {
    if (ff.status === 'caught') continue;

    // Short fading light trail along curved flight path
    if (ff.trail.length >= 2) {
      for (let i = 1; i < ff.trail.length; i++) {
        const p0 = ff.trail[i - 1];
        const p1 = ff.trail[i];
        const alpha = (i / ff.trail.length) * (ff.status === 'to_lantern' ? 0.72 : 0.42);
        ctx.strokeStyle = `rgba(245, 158, 11, ${alpha.toFixed(3)})`;
        ctx.lineWidth = (i / ff.trail.length) * (ff.status === 'to_lantern' ? 4.2 : 2.8);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }

    // Thin amber reach ring + subtle glow when open palm overlaps this firefly
    if (ff.status === 'flying' && ff.inReach) {
      const ringAlpha = ff.isClosestTarget ? 0.94 : 0.52;
      ctx.strokeStyle = `rgba(251, 191, 36, ${ringAlpha})`;
      ctx.lineWidth = ff.isClosestTarget ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.arc(ff.x, ff.y, 17, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Restrained warm amber glow
    const glowR = ff.inReach ? 26 : 20;
    const ffGlow = ctx.createRadialGradient(ff.x, ff.y, 2, ff.x, ff.y, glowR);
    ffGlow.addColorStop(0, 'rgba(254, 243, 199, 0.94)');
    ffGlow.addColorStop(0.45, ff.inReach ? 'rgba(251, 191, 36, 0.52)' : 'rgba(245, 158, 11, 0.36)');
    ffGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = ffGlow;
    ctx.beginPath();
    ctx.arc(ff.x, ff.y, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Delicate fluttering silhouette wings
    const wingFlap = Math.sin(t * 24 + ff.id * 1.7) * 0.24;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.74)';
    ctx.beginPath();
    ctx.ellipse(ff.x - 5.5, ff.y - 4.5, 6.2, 2.8, -0.48 + wingFlap, 0, Math.PI * 2);
    ctx.ellipse(ff.x + 5.5, ff.y - 4.5, 6.2, 2.8, 0.48 - wingFlap, 0, Math.PI * 2);
    ctx.fill();

    // Amber abdomen + crisp dark outline
    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(ff.x, ff.y, ff.status === 'to_lantern' ? 6.5 : 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// ============================================================================
// SCENE 9 (LEVEL 3): DRAGON EGG RESCUE
// ============================================================================

function traceDragonEggPath(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number
) {
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.bezierCurveTo(rx * 1.08, -ry * 0.45, rx * 1.15, ry * 0.62, 0, ry);
  ctx.bezierCurveTo(-rx * 1.15, ry * 0.62, -rx * 1.08, -ry * 0.45, 0, -ry);
  ctx.closePath();
}

function drawDragonEggShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  options?: {
    rollAngleRad?: number;
    narrowGlow?: boolean;
    crackProgress?: number;
  }
) {
  const rollAngle = options?.rollAngleRad ?? 0;
  const crackProgress = options?.crackProgress ?? 0;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rollAngle);

  // Narrow amber edge glow tightly hugging the egg
  if (options?.narrowGlow !== false) {
    const glowGrad = ctx.createRadialGradient(0, 0, Math.min(rx, ry) * 0.72, 0, 0, ry * 1.42);
    glowGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
    glowGrad.addColorStop(0.68, 'rgba(251, 191, 36, 0.48)');
    glowGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 1.48, ry * 1.38, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bronze-and-teal shell base
  const grad = ctx.createRadialGradient(-rx * 0.34, -ry * 0.34, 2, 0, 0, ry * 1.25);
  grad.addColorStop(0, '#F7D58B');
  grad.addColorStop(0.24, '#C98A32');
  grad.addColorStop(0.58, '#17696E');
  grad.addColorStop(0.88, '#0C3F44');
  grad.addColorStop(1, '#07272B');

  traceDragonEggPath(ctx, rx, ry);
  ctx.fillStyle = grad;
  ctx.fill();

  // Engraved geometric scale pattern clipped to the shell
  ctx.save();
  traceDragonEggPath(ctx, rx, ry);
  ctx.clip();

  ctx.strokeStyle = 'rgba(246, 209, 122, 0.44)';
  ctx.lineWidth = Math.max(0.9, rx * 0.048);

  const stepY = ry * 0.36;
  const stepX = rx * 0.48;
  for (let row = -2; row <= 2; row++) {
    const sy = row * stepY;
    const xOffset = Math.abs(row) % 2 === 1 ? stepX * 0.5 : 0;
    for (let col = -2; col <= 2; col++) {
      const sx = col * stepX + xOffset;
      ctx.beginPath();
      ctx.moveTo(sx - stepX * 0.46, sy);
      ctx.lineTo(sx, sy - stepY * 0.46);
      ctx.lineTo(sx + stepX * 0.46, sy);
      ctx.lineTo(sx, sy + stepY * 0.46);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Upper-left bronze specular curve
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.48)';
  ctx.lineWidth = Math.max(1.2, rx * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-rx * 0.14, -ry * 0.8);
  ctx.quadraticCurveTo(-rx * 0.72, -ry * 0.3, -rx * 0.64, ry * 0.35);
  ctx.stroke();

  // Progressive hairline crack spreading across the shell on final rescue
  if (crackProgress > 0.02) {
    const pts = [
      { x: -rx * 0.12, y: -ry * 0.62 },
      { x: -rx * 0.28, y: -ry * 0.28 },
      { x: rx * 0.08, y: -ry * 0.06 },
      { x: -rx * 0.16, y: ry * 0.24 },
      { x: rx * 0.24, y: ry * 0.46 },
      { x: rx * 0.56, y: ry * 0.22 },
    ];
    const maxSeg = crackProgress * (pts.length - 1);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.92)';
    ctx.lineWidth = Math.max(1.6, rx * 0.08);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      if (maxSeg >= i) {
        ctx.lineTo(pts[i].x, pts[i].y);
      } else if (maxSeg > i - 1) {
        const frac = maxSeg - (i - 1);
        ctx.lineTo(
          pts[i - 1].x + (pts[i].x - pts[i - 1].x) * frac,
          pts[i - 1].y + (pts[i].y - pts[i - 1].y) * frac
        );
      }
    }
    ctx.stroke();

    // Fine dark fissure core inside crack
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = Math.max(0.9, rx * 0.04);
    ctx.stroke();
  }
  ctx.restore();

  // Warm brass rim edge
  traceDragonEggPath(ctx, rx, ry);
  ctx.strokeStyle = 'rgba(243, 201, 105, 0.88)';
  ctx.lineWidth = Math.max(1.4, rx * 0.075);
  ctx.stroke();

  ctx.restore();
}

export function renderDragonEggRescue(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  params: {
    state: DragonEggState;
    normalizedOpen: number;
    rollDeg: number;
    pitchDeg: number;
    targetRescues: number;
    insets?: StageSafeInsets;
  }
) {
  const { state } = params;
  const metrics = getDragonViewportMetrics(w, h, params.insets);
  const netScale = Math.max(0.76, Math.min(1, metrics.netHalfW / 50));
  const netRimRx = Math.round(54 * netScale);
  const floorTopY = Math.min(h - 40, metrics.leafFloorY - 22);

  ctx.save();

  // 1. Live AR Soft Sanctuary Edge Vignette (keeps live camera hand crystal clear)
  const arVig = ctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.24, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  arVig.addColorStop(0, 'rgba(7, 28, 33, 0)');
  arVig.addColorStop(0.75, 'rgba(7, 28, 33, 0.18)');
  arVig.addColorStop(1, 'rgba(7, 28, 33, 0.46)');
  ctx.fillStyle = arVig;
  ctx.fillRect(0, 0, w, h);

  // 2. Semi-Translucent Mossy Leaf-Bed Cushion Along Sanctuary Floor (catches early drops safely)
  const floorGrad = ctx.createLinearGradient(0, floorTopY - 12, 0, h);
  floorGrad.addColorStop(0, 'rgba(16, 50, 52, 0.45)');
  floorGrad.addColorStop(1, 'rgba(7, 25, 27, 0.78)');
  ctx.fillStyle = floorGrad;
  ctx.beginPath();
  ctx.moveTo(0, floorTopY);
  ctx.quadraticCurveTo(w * 0.32, floorTopY - 10, w * 0.68, floorTopY - 2);
  ctx.quadraticCurveTo(w * 0.86, floorTopY + 4, w, floorTopY - 6);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  const leafY = metrics.leafFloorY + 6;
  const leafScale = Math.max(0.62, Math.min(1, w / 640));
  const leafClusters = [
    { x: w * 0.16, y: leafY, rx: 64 * leafScale, ry: 18 * leafScale, rot: -0.06 },
    { x: w * 0.36, y: leafY + 4, rx: 72 * leafScale, ry: 19 * leafScale, rot: 0.04 },
    { x: w * 0.54, y: leafY + 2, rx: 76 * leafScale, ry: 20 * leafScale, rot: -0.03 },
    { x: w * 0.76, y: leafY + 1, rx: 68 * leafScale, ry: 18 * leafScale, rot: 0.05 },
  ];
  leafClusters.forEach((lf, idx) => {
    ctx.save();
    ctx.translate(lf.x, lf.y);
    ctx.rotate(lf.rot);
    const lGrad = ctx.createLinearGradient(-lf.rx, 0, lf.rx, 0);
    lGrad.addColorStop(0, idx % 2 === 0 ? 'rgba(26, 83, 68, 0.82)' : 'rgba(32, 93, 73, 0.82)');
    lGrad.addColorStop(1, 'rgba(15, 54, 44, 0.85)');
    ctx.fillStyle = lGrad;
    ctx.strokeStyle = 'rgba(7, 28, 27, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, lf.rx, lf.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(134, 239, 172, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-lf.rx * 0.74, 1);
    ctx.lineTo(lf.rx * 0.74, -1);
    ctx.stroke();
    ctx.restore();
  });

  // 3. Final Rescue Hatch Finale: Hairline Crack + Small Dragon Unfolding Its Wings
  if (state.phase === 'HATCHING') {
    const cx = w * 0.5;
    const cy = h * 0.58;
    const crackP = Math.min(1, state.phaseTimerSec / 0.8);
    const wingUnfold = Math.max(0, Math.min(1, (state.phaseTimerSec - 0.52) / 0.85));

    // Warm sanctuary glow behind hatching egg
    const hatchGlow = ctx.createRadialGradient(cx, cy - 16, 14, cx, cy - 12, 165);
    hatchGlow.addColorStop(0, 'rgba(253, 230, 138, 0.42)');
    hatchGlow.addColorStop(0.5, 'rgba(245, 158, 11, 0.16)');
    hatchGlow.addColorStop(1, 'rgba(7, 28, 33, 0)');
    ctx.fillStyle = hatchGlow;
    ctx.beginPath();
    ctx.arc(cx, cy - 12, 165, 0, Math.PI * 2);
    ctx.fill();

    // Woven nest cushion beneath final egg
    drawRoundedShadow(ctx, cx, cy + 54, 86, 16, 0.45);
    ctx.fillStyle = '#3C2812';
    ctx.strokeStyle = '#C79A3B';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 44, 78, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Small sculpted bronze-and-teal dragon unfolding wings above cracked shell
    if (wingUnfold > 0.02) {
      const dragonRise = wingUnfold * 46;
      const dy = cy - 22 - dragonRise * 0.72;
      const flap = Math.sin(t * 4.2) * 0.08 * wingUnfold;
      const span = 22 + wingUnfold * 68;

      ctx.save();
      ctx.translate(cx, dy);

      // Left & Right unfolded dragon wings with bronze ribs & teal membrane
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.rotate(dir * (-0.36 * (1 - wingUnfold) + flap));

        const wingGrad = ctx.createLinearGradient(0, -10, dir * span, -24);
        wingGrad.addColorStop(0, 'rgba(217, 155, 43, 0.88)');
        wingGrad.addColorStop(0.55, 'rgba(20, 115, 118, 0.86)');
        wingGrad.addColorStop(1, 'rgba(11, 61, 66, 0.92)');

        ctx.fillStyle = wingGrad;
        ctx.strokeStyle = '#F3C969';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(dir * 10, 4);
        ctx.quadraticCurveTo(dir * span * 0.55, -36 * wingUnfold - 6, dir * span, -18 * wingUnfold);
        ctx.quadraticCurveTo(dir * span * 0.78, 16, dir * span * 0.52, 12);
        ctx.quadraticCurveTo(dir * span * 0.34, 22, dir * 12, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Wing struts
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.58)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(dir * 12, 4);
        ctx.lineTo(dir * span * 0.72, -16 * wingUnfold);
        ctx.moveTo(dir * 12, 7);
        ctx.lineTo(dir * span * 0.52, 11);
        ctx.stroke();

        ctx.restore();
      });

      // Slender bronze-and-teal dragon torso, neck & crested head
      const bodyGrad = ctx.createLinearGradient(-12, -26, 12, 26);
      bodyGrad.addColorStop(0, '#F3C969');
      bodyGrad.addColorStop(0.5, '#1D7B7F');
      bodyGrad.addColorStop(1, '#0D4347');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#07181B';
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.ellipse(0, 10, 13, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head + small swept-back bronze horns
      ctx.beginPath();
      ctx.moveTo(-6, -24);
      ctx.lineTo(-14, -38);
      ctx.lineTo(-2, -28);
      ctx.lineTo(2, -28);
      ctx.lineTo(14, -38);
      ctx.lineTo(6, -24);
      ctx.closePath();
      ctx.fillStyle = '#E5B24C';
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, -14, 12, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Warm amber eyes
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(-4.5, -16, 2.1, 0, Math.PI * 2);
      ctx.arc(4.5, -16, 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Center bronze-and-teal egg showing the spreading hairline crack
    drawDragonEggShape(ctx, cx, cy + 12, 34, 45, {
      narrowGlow: true,
      crackProgress: crackP,
    });

    // Subtle rising amber embers
    for (let i = 0; i < 4; i++) {
      const ax = cx + Math.cos(t * 2.2 + i * 1.57) * 58;
      const ay = cy - 42 + Math.sin(t * 2.8 + i * 1.3) * 14;
      drawFourPointSparkle(ctx, ax, ay, 5.5, 'rgba(253, 230, 138, 0.85)');
    }

    ctx.restore();
    return;
  }

  // 4. Hanging Woven Rescue Net (stationary horizontally during attempt, dips smoothly under egg weight)
  const nx = state.netX;
  const dipWave =
    state.netDipAnim > 0.01
      ? Math.sin((1 - state.netDipAnim) * Math.PI * 2.2) * state.netDipAnim * 18 * netScale
      : 0;
  const ny = state.netY + dipWave;
  const isGlowing = state.alignedOverNet && state.phase === 'CARRY_TO_NET';
  const pouchH = Math.round(64 * netScale);

  // Suspension ropes from upper canopy
  ctx.strokeStyle = '#A67C43';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(nx - netRimRx - 4, 0);
  ctx.lineTo(nx - netRimRx + 2, ny);
  ctx.moveTo(nx + netRimRx + 4, 0);
  ctx.lineTo(nx + netRimRx - 2, ny);
  ctx.stroke();

  if (isGlowing) {
    const rimAura = ctx.createRadialGradient(nx, ny, 20 * netScale, nx, ny, 84 * netScale);
    rimAura.addColorStop(0, 'rgba(251, 191, 36, 0.72)');
    rimAura.addColorStop(0.55, 'rgba(245, 158, 11, 0.28)');
    rimAura.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = rimAura;
    ctx.beginPath();
    ctx.arc(nx, ny, 84 * netScale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Woven net pouch body
  const pouchGrad = ctx.createLinearGradient(nx, ny, nx, ny + pouchH);
  pouchGrad.addColorStop(0, 'rgba(200, 155, 84, 0.34)');
  pouchGrad.addColorStop(1, 'rgba(92, 61, 24, 0.58)');
  ctx.fillStyle = pouchGrad;
  ctx.strokeStyle = '#B48242';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(nx - netRimRx + 2, ny);
  ctx.quadraticCurveTo(nx - netRimRx * 0.76, ny + pouchH * 0.94, nx, ny + pouchH);
  ctx.quadraticCurveTo(nx + netRimRx * 0.76, ny + pouchH * 0.94, nx + netRimRx - 2, ny);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Woven mesh crosshatch inside net
  ctx.save();
  ctx.strokeStyle = 'rgba(217, 177, 108, 0.44)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(nx - netRimRx * 0.78, ny + 10 * netScale);
  ctx.quadraticCurveTo(nx - netRimRx * 0.4, ny + pouchH * 0.72, nx + 8 * netScale, ny + pouchH * 0.94);
  ctx.moveTo(nx - netRimRx * 0.34, ny + 12 * netScale);
  ctx.quadraticCurveTo(nx + 6 * netScale, ny + pouchH * 0.75, nx + netRimRx * 0.62, ny + pouchH * 0.76);
  ctx.moveTo(nx + netRimRx * 0.78, ny + 10 * netScale);
  ctx.quadraticCurveTo(nx + netRimRx * 0.4, ny + pouchH * 0.72, nx - 8 * netScale, ny + pouchH * 0.94);
  ctx.moveTo(nx + netRimRx * 0.34, ny + 12 * netScale);
  ctx.quadraticCurveTo(nx - 6 * netScale, ny + pouchH * 0.75, nx - netRimRx * 0.62, ny + pouchH * 0.76);
  ctx.moveTo(nx - netRimRx * 0.8, ny + pouchH * 0.38);
  ctx.quadraticCurveTo(nx, ny + pouchH * 0.58, nx + netRimRx * 0.8, ny + pouchH * 0.38);
  ctx.moveTo(nx - netRimRx * 0.58, ny + pouchH * 0.66);
  ctx.quadraticCurveTo(nx, ny + pouchH * 0.82, nx + netRimRx * 0.58, ny + pouchH * 0.66);
  ctx.stroke();
  ctx.restore();

  // Highlighted brass rim around net opening
  ctx.strokeStyle = isGlowing ? '#FDE047' : '#C79A3B';
  ctx.lineWidth = isGlowing ? 6 : 4.2;
  ctx.beginPath();
  ctx.ellipse(nx, ny, netRimRx, 14 * netScale, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 5. Carved Stone Pedestal Holding Egg During Pick Up (within calibrated reach)
  const pedX = state.pedestalX;
  const pedY = state.pedestalY + 26;
  const pedH = Math.max(40, Math.min(68, metrics.leafFloorY - pedY));
  drawRoundedShadow(ctx, pedX, pedY + pedH + 4, 38 * netScale, 9, 0.42);

  const pedGrad = ctx.createLinearGradient(pedX - 32, pedY, pedX + 32, pedY + pedH);
  pedGrad.addColorStop(0, '#5B7C7E');
  pedGrad.addColorStop(0.5, '#3E5B5E');
  pedGrad.addColorStop(1, '#1E3336');
  ctx.fillStyle = pedGrad;
  ctx.strokeStyle = '#07171A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pedX - 26 * netScale, pedY + 4);
  ctx.lineTo(pedX + 26 * netScale, pedY + 4);
  ctx.lineTo(pedX + 32 * netScale, pedY + pedH);
  ctx.lineTo(pedX - 32 * netScale, pedY + pedH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Carved stone pedestal cap with brass inlay ring
  ctx.fillStyle = '#6E9192';
  ctx.beginPath();
  ctx.ellipse(pedX, pedY, 34 * netScale, 10 * netScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = state.phase === 'REACH_EGG' ? 'rgba(251, 191, 36, 0.72)' : 'rgba(199, 154, 59, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pedX, pedY, 26 * netScale, 7 * netScale, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 6. Soft Shadow Directly Beneath the Egg While Balancing/Falling (helps judge landing spot)
  if (state.phase === 'CARRY_TO_NET' || state.phase === 'FALLING') {
    const overNetWindow = Math.abs(state.eggX - nx) <= metrics.netHalfW;
    const shadowY = overNetWindow ? ny + 2 : metrics.leafFloorY;
    const heightRatio = Math.max(0.35, Math.min(1, 1 - (shadowY - state.eggY) / 300));
    const shadowRx = 26 * heightRatio;
    const shadowRy = 7 * heightRatio;

    ctx.save();
    ctx.strokeStyle = isGlowing ? 'rgba(251, 191, 36, 0.65)' : 'rgba(226, 212, 183, 0.28)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(state.eggX, state.eggY + 26);
    ctx.lineTo(state.eggX, shadowY - 6);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = overNetWindow ? 'rgba(6, 20, 23, 0.56)' : 'rgba(6, 20, 23, 0.44)';
    ctx.beginPath();
    ctx.ellipse(state.eggX, shadowY, shadowRx, shadowRy, 0, 0, Math.PI * 2);
    ctx.fill();

    if (overNetWindow) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 7. Translucent AR Balance Cradle Tracking Open Palm Tilt
  const palmTiltRad = Math.max(-0.46, Math.min(0.46, (params.rollDeg * Math.PI) / 180));
  const effectivePitch =
    state.phase === 'FALLING' ? state.palmReleasePitchDeg : params.pitchDeg;
  const palmBackSquash = Math.max(0.52, Math.min(1.06, 1 - Math.abs(effectivePitch) / 68));
  const isPalmOpen = params.normalizedOpen >= 0.56;

  ctx.save();
  if (!state.handVisible && state.phase === 'REACH_EGG') {
    ctx.globalAlpha = 0.25;
  }
  ctx.translate(state.handX, state.handY);
  ctx.rotate(palmTiltRad);
  ctx.scale(1, palmBackSquash);

  // Translucent brass-and-teal balance cradle platform aligned with player's open palm
  const cradleGrad = ctx.createLinearGradient(-34, -8, 34, 18);
  cradleGrad.addColorStop(0, isPalmOpen ? 'rgba(251, 191, 36, 0.34)' : 'rgba(148, 163, 184, 0.24)');
  cradleGrad.addColorStop(1, isPalmOpen ? 'rgba(20, 115, 118, 0.42)' : 'rgba(51, 65, 85, 0.32)');
  ctx.fillStyle = cradleGrad;
  ctx.strokeStyle = isPalmOpen ? '#FACC15' : 'rgba(203, 213, 225, 0.72)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 4, 34, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner golden alignment ring
  ctx.strokeStyle = isPalmOpen ? 'rgba(254, 240, 138, 0.7)' : 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 4, 20, 8.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Soft shadow beneath egg on palm while balancing
  if (state.phase === 'CARRY_TO_NET') {
    ctx.fillStyle = 'rgba(7, 24, 28, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, -3, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 8. Active Bronze-and-Teal Dragon Egg (with engraved scales & narrow amber glow)
  drawDragonEggShape(ctx, state.eggX, state.eggY, 22, 28.5, {
    rollAngleRad: state.eggRollAngleRad,
    narrowGlow: true,
    crackProgress: 0,
  });

  // Front lip arc of net drawn over egg once settled inside net
  if (
    state.phase === 'LANDED' ||
    (state.phase === 'FALLING' &&
      state.eggY > ny - 6 &&
      Math.abs(state.eggX - nx) <= metrics.netHalfW)
  ) {
    ctx.strokeStyle = '#C79A3B';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(nx, ny, netRimRx, 14 * netScale, 0, 0, Math.PI);
    ctx.stroke();
  }

  ctx.restore();
}
