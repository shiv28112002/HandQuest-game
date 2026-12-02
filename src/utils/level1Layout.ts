import { StageSafeInsets } from './arViewport';

export const WATER_PLANT_POTS = [
  { x: 108, name: 'Basil', petalColor: '#F472B6', petalRim: '#BE185D' },
  { x: 214, name: 'Marigold', petalColor: '#FBBF24', petalRim: '#B45309' },
  { x: 320, name: 'Lavender', petalColor: '#C084FC', petalRim: '#6B21A8' },
  { x: 426, name: 'Daisy', petalColor: '#F8FAFC', petalRim: '#CBD5E1' },
  { x: 532, name: 'Rose', petalColor: '#FB7185', petalRim: '#BE123C' },
] as const;

export const WATER_L3_ORDER = [0, 2, 4, 1, 3] as const;

const DESKTOP_SOIL_SPOTS = [
  { x: 290, y: 266 },
  { x: 348, y: 260 },
  { x: 406, y: 265 },
  { x: 464, y: 259 },
  { x: 522, y: 264 },
  { x: 580, y: 268 },
  { x: 290, y: 346 },
  { x: 348, y: 352 },
  { x: 406, y: 347 },
  { x: 464, y: 353 },
  { x: 522, y: 348 },
  { x: 580, y: 344 },
];

export interface FlowerStageLayout {
  shelfX: number;
  shelfW: number;
  shelfY: number;
  shelfH: number;
  potX: number;
  potBottomY: number;
  potW: number;
  potH: number;
  soilTopY: number;
  minStemRise: number;
  maxStemRise: number;
  scale: number;
  grownScale: number;
}

export function getFlowerStageLayout(
  w: number,
  h: number,
  insets?: StageSafeInsets
): FlowerStageLayout {
  if (!insets) {
    const shelfY = h * 0.87;
    const potBottomY = h * 0.91;
    return {
      shelfX: 24,
      shelfW: w - 48,
      shelfY,
      shelfH: h - shelfY - 6,
      potX: w * 0.5,
      potBottomY,
      potW: 134,
      potH: 96,
      soilTopY: potBottomY - 94,
      minStemRise: 32,
      maxStemRise: 145,
      scale: 1,
      grownScale: 1,
    };
  }

  const playTop = insets.top;
  const playBottom = h - insets.bottom;
  const playH = Math.max(150, playBottom - playTop);
  const playW = Math.max(220, w - insets.left - insets.right);

  const scale = Math.max(0.62, Math.min(1, Math.min(playW / 380, playH / 320)));
  const potW = Math.round(134 * scale);
  const potH = Math.round(96 * scale);
  const potBottomY = playBottom - 6;
  const shelfH = Math.max(20, Math.round(28 * scale));
  const shelfY = potBottomY - Math.round(14 * scale);
  const soilTopY = potBottomY - potH + 2;
  const minHeadY = playTop + Math.round(58 * scale);
  const maxStemRise = Math.max(46, Math.min(145, soilTopY - minHeadY));
  const minStemRise = Math.min(Math.round(28 * scale), maxStemRise * 0.35);

  return {
    shelfX: Math.max(12, insets.left),
    shelfW: Math.max(200, w - Math.max(12, insets.left) - Math.max(12, insets.right)),
    shelfY,
    shelfH,
    potX: w * 0.5,
    potBottomY,
    potW,
    potH,
    soilTopY,
    minStemRise,
    maxStemRise,
    scale,
    grownScale: Math.max(0.62, Math.min(1, playW / 440)),
  };
}

export interface StarJarLayout {
  jarX: number;
  jarY: number;
  jarW: number;
  jarH: number;
  scale: number;
}

export function getStarJarLayout(
  w: number,
  h: number,
  insets?: StageSafeInsets
): StarJarLayout {
  if (!insets) {
    return {
      jarX: 534,
      jarY: 358,
      jarW: 92,
      jarH: 112,
      scale: 1,
    };
  }
  const playH = Math.max(150, h - insets.top - insets.bottom);
  const playW = Math.max(220, w - insets.left - insets.right);
  const scale = Math.max(0.68, Math.min(1, Math.min(playW / 400, playH / 320)));
  const jarW = Math.round(90 * scale);
  const jarH = Math.round(108 * scale);
  const jarX = w - insets.right - Math.round(jarW / 2) - 8;
  const jarY = h - insets.bottom - Math.round(jarH / 2) - 10;
  return { jarX, jarY, jarW, jarH, scale };
}

export interface FruitStageLayout {
  branchStartX: number;
  branchEndX: number;
  branchY: number;
  stemTopY: number;
  treeAppleX: number;
  treeAppleYBase: number;
  basketX: number;
  basketY: number;
  basketScale: number;
  clampMinX: number;
  clampMaxX: number;
  clampMinY: number;
  clampMaxY: number;
}

export function getFruitStageLayout(
  w: number,
  h: number,
  insets?: StageSafeInsets
): FruitStageLayout {
  if (!insets) {
    return {
      branchStartX: 40,
      branchEndX: w * 0.76,
      branchY: 74,
      stemTopY: 82,
      treeAppleX: w * 0.5,
      treeAppleYBase: h * 0.25,
      basketX: w * 0.5,
      basketY: h * 0.78,
      basketScale: 1,
      clampMinX: 68,
      clampMaxX: w - 68,
      clampMinY: 88,
      clampMaxY: h - 90,
    };
  }
  const playTop = insets.top;
  const playBottom = h - insets.bottom;
  const playH = Math.max(140, playBottom - playTop);
  const playW = Math.max(220, w - insets.left - insets.right);

  const basketScale = Math.max(0.58, Math.min(0.95, Math.min(playW / 290, playH / 310)));
  const branchY = playTop + Math.round(14 * basketScale);
  const stemTopY = branchY + Math.round(10 * basketScale);
  const basketY = playBottom - Math.round(44 * basketScale);
  const treeAppleYBase = Math.min(
    basketY - Math.round(78 * basketScale),
    Math.max(stemTopY + Math.round(32 * basketScale), playTop + playH * 0.25)
  );

  return {
    branchStartX: Math.max(16, insets.left + 8),
    branchEndX: w - Math.max(16, insets.right + 16),
    branchY,
    stemTopY,
    treeAppleX: w * 0.5,
    treeAppleYBase,
    basketX: w * 0.5,
    basketY,
    basketScale,
    clampMinX: Math.max(36, insets.left + 26),
    clampMaxX: Math.min(w - 36, w - insets.right - 26),
    clampMinY: playTop + 26,
    clampMaxY: playBottom - 30,
  };
}

export interface SeedGardenLayout {
  dishX: number;
  dishY: number;
  dishRx: number;
  dishRy: number;
  bedX: number;
  bedY: number;
  bedW: number;
  bedH: number;
  spots: Array<{ x: number; y: number }>;
  pickupRadius: number;
  pickupLeftZoneX: number;
  snapScale: number;
  spotRx: number;
  spotRy: number;
}

export function getSeedGardenLayout(
  targetReps: number,
  w: number,
  h: number,
  insets?: StageSafeInsets
): SeedGardenLayout {
  const count = Math.min(DESKTOP_SOIL_SPOTS.length, Math.max(8, targetReps));

  if (!insets) {
    return {
      dishX: 130,
      dishY: 278,
      dishRx: 56,
      dishRy: 22,
      bedX: 256,
      bedY: 222,
      bedW: 360,
      bedH: 174,
      spots: DESKTOP_SOIL_SPOTS.slice(0, count),
      pickupRadius: 155,
      pickupLeftZoneX: 265,
      snapScale: 1,
      spotRx: 28,
      spotRy: 12.5,
    };
  }

  const playLeft = insets.left;
  const playRight = w - insets.right;
  const playTop = insets.top;
  const playBottom = h - insets.bottom;
  const playW = Math.max(220, playRight - playLeft);
  const playH = Math.max(140, playBottom - playTop);
  const isPortrait = h > w;

  if (isPortrait) {
    const cols = 4;
    const rows = Math.ceil(count / cols);
    const dishRx = Math.max(42, Math.min(54, Math.round(playW * 0.15)));
    const dishRy = Math.round(dishRx * 0.4);
    const bedW = Math.min(playW - 8, 368);
    const maxBedH = Math.max(120, playH - dishRy * 2 - 48);
    const bedH = Math.min(maxBedH, rows === 2 ? 164 : 210);
    const totalGroupH = bedH + 28 + dishRy * 2;
    const groupTop = playTop + Math.max(8, (playH - totalGroupH) * 0.5);

    const bedX = playLeft + (playW - bedW) / 2;
    const bedY = groupTop;
    const dishX = w * 0.5;
    const dishY = Math.min(playBottom - dishRy - 10, bedY + bedH + dishRy + 24);

    const padX = Math.max(30, bedW * 0.13);
    const padY = Math.max(26, bedH * 0.24);
    const stepX = cols > 1 ? (bedW - padX * 2) / (cols - 1) : 0;
    const stepY = rows > 1 ? (bedH - padY * 2) / (rows - 1) : 0;

    const spots: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      spots.push({
        x: Math.round(bedX + padX + c * stepX),
        y: Math.round(bedY + padY + r * stepY + (c % 2 === 0 ? 0 : -3)),
      });
    }

    const spotRx = Math.max(20, Math.min(27, Math.round(stepX * 0.34)));
    const spotRy = Math.max(9.5, Math.round(spotRx * 0.46));

    return {
      dishX,
      dishY,
      dishRx,
      dishRy,
      bedX,
      bedY,
      bedW,
      bedH,
      spots,
      pickupRadius: Math.max(95, dishRx * 2.15),
      pickupLeftZoneX: -1,
      snapScale: Math.max(0.75, Math.min(1, stepX / 58)),
      spotRx,
      spotRy,
    };
  }

  // Mobile landscape: side-by-side inside safe bounds
  const dishRx = Math.max(34, Math.min(50, Math.round(playW * 0.08)));
  const dishRy = Math.round(dishRx * 0.4);
  const dishX = playLeft + dishRx + 14;
  const dishY = playTop + playH * 0.52;

  const bedX = dishX + dishRx + 18;
  const bedW = Math.max(190, playRight - bedX - 6);
  const bedH = Math.max(112, Math.min(168, playH - 18));
  const bedY = playTop + (playH - bedH) / 2;

  const rows = 2;
  const cols = Math.ceil(count / rows);
  const padX = Math.max(24, bedW * 0.09);
  const padY = Math.max(24, bedH * 0.27);
  const stepX = cols > 1 ? (bedW - padX * 2) / (cols - 1) : 0;
  const stepY = rows > 1 ? (bedH - padY * 2) / (rows - 1) : 0;

  const spots: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    spots.push({
      x: Math.round(bedX + padX + c * stepX),
      y: Math.round(bedY + padY + r * stepY + (c % 2 === 0 ? 0 : -3)),
    });
  }

  const spotRx = Math.max(18, Math.min(26, Math.round(stepX * 0.36)));
  const spotRy = Math.max(9, Math.round(spotRx * 0.45));

  return {
    dishX,
    dishY,
    dishRx,
    dishRy,
    bedX,
    bedY,
    bedW,
    bedH,
    spots,
    pickupRadius: Math.max(96, dishRx * 2.3),
    pickupLeftZoneX: bedX - 10,
    snapScale: Math.max(0.72, Math.min(1, stepX / 58)),
    spotRx,
    spotRy,
  };
}

export interface WaterGardenLayout {
  benchX: number;
  benchY: number;
  benchW: number;
  benchH: number;
  potBottomY: number;
  potW: number;
  potH: number;
  soilTopY: number;
  pots: Array<{ x: number; name: string; petalColor: string; petalRim: string }>;
  canMinX: number;
  canMaxX: number;
  canMinY: number;
  canMaxY: number;
  canScale: number;
  aimWindowScale: number;
}

export function getWaterGardenLayout(
  w: number,
  h: number,
  insets?: StageSafeInsets
): WaterGardenLayout {
  if (!insets) {
    return {
      benchX: 26,
      benchY: 392,
      benchW: w - 52,
      benchH: 46,
      potBottomY: 402,
      potW: 76,
      potH: 60,
      soilTopY: 342,
      pots: WATER_PLANT_POTS.map((p) => ({ ...p })),
      canMinX: 70,
      canMaxX: w - 70,
      canMinY: 96,
      canMaxY: 238,
      canScale: 1,
      aimWindowScale: 1,
    };
  }

  const playLeft = insets.left;
  const playRight = w - insets.right;
  const playTop = insets.top;
  const playBottom = h - insets.bottom;
  const playW = Math.max(240, playRight - playLeft);
  const playH = Math.max(140, playBottom - playTop);

  const benchX = playLeft + 4;
  const benchW = playW - 8;
  const benchH = Math.max(24, Math.min(40, Math.round(playH * 0.1)));
  const benchY = playBottom - benchH - 2;
  const potBottomY = benchY + 6;
  const spacing = (benchW - 16) / WATER_PLANT_POTS.length;
  const potW = Math.max(44, Math.min(72, Math.round(spacing * 0.78)));
  const potH = Math.max(36, Math.min(58, Math.round(potW * 0.78)));
  const soilTopY = potBottomY - potH;

  const pots = WATER_PLANT_POTS.map((p, idx) => ({
    ...p,
    x: Math.round(benchX + 8 + spacing * (idx + 0.5)),
  }));

  const canScale = Math.max(0.64, Math.min(0.95, Math.min(playW / 440, playH / 280)));
  const canMinY = playTop + Math.round(28 * canScale);
  const canMaxY = Math.max(canMinY + 20, soilTopY - Math.round(78 * canScale));

  return {
    benchX,
    benchY,
    benchW,
    benchH,
    potBottomY,
    potW,
    potH,
    soilTopY,
    pots,
    canMinX: playLeft + Math.round(42 * canScale),
    canMaxX: playRight - Math.round(42 * canScale),
    canMinY,
    canMaxY,
    canScale,
    aimWindowScale: Math.max(0.6, Math.min(1, spacing / 106)),
  };
}

export interface WindChimeLayout {
  beamX: number;
  beamY: number;
  beamW: number;
  beamH: number;
  chimeXs: number[];
  tubeW: number;
  tubeBaseH: number;
  tubeStepH: number;
  labelW: number;
  labelH: number;
  fontSize: number;
  melodyBarY: number;
  melodyBarH: number;
  rippleY: number;
}

export function getWindChimeLayout(
  w: number,
  h: number,
  insets?: StageSafeInsets
): WindChimeLayout {
  if (!insets) {
    return {
      beamX: 88,
      beamY: 92,
      beamW: w - 176,
      beamH: 26,
      chimeXs: [152, 236, 320, 404, 488],
      tubeW: 32,
      tubeBaseH: 148,
      tubeStepH: 13,
      labelW: 68,
      labelH: 28,
      fontSize: 13,
      melodyBarY: 366,
      melodyBarH: 42,
      rippleY: 218,
    };
  }

  const playLeft = insets.left;
  const playRight = w - insets.right;
  const playTop = insets.top;
  const playBottom = h - insets.bottom;
  const playW = Math.max(240, playRight - playLeft);
  const playH = Math.max(140, playBottom - playTop);

  const beamX = playLeft + 8;
  const beamW = playW - 16;
  const beamH = playH < 220 ? 16 : 22;
  const beamY = playTop + 6;
  const spacing = (beamW - 12) / 5;
  const chimeXs = [0, 1, 2, 3, 4].map((i) => Math.round(beamX + 6 + spacing * (i + 0.5)));

  const melodyBarH = playH < 220 ? 30 : 38;
  const melodyBarY = playBottom - melodyBarH - 6;
  const maxTubeSpace = Math.max(48, melodyBarY - (beamY + beamH) - 66);
  const tubeBaseH = Math.min(148, Math.round(maxTubeSpace));
  const tubeStepH = Math.max(4, Math.round(tubeBaseH * 0.085));
  const tubeW = Math.max(20, Math.min(32, Math.round(spacing * 0.42)));
  const labelW = Math.max(48, Math.min(68, Math.floor(spacing - 4)));
  const labelH = playH < 220 ? 22 : 26;
  const fontSize = labelW < 58 ? 11 : 12;
  const rippleY = beamY + beamH + 24 + Math.round(tubeBaseH * 0.48);

  return {
    beamX,
    beamY,
    beamW,
    beamH,
    chimeXs,
    tubeW,
    tubeBaseH,
    tubeStepH,
    labelW,
    labelH,
    fontSize,
    melodyBarY,
    melodyBarH,
    rippleY,
  };
}
