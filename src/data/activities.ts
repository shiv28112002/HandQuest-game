import { GameLevel, MiniGameId } from '../types/handquest';
import gardenHomeLandscapeCleanImg from '../assets/images/garden_home_landscape_clean_1796126322177.jpg';
import gardenHomePortraitCleanImg from '../assets/images/garden_home_portrait_clean_1796126320213.jpg';

export type ActivitySensorRequirement = 'camera';

export interface LevelConfig {
  level: GameLevel;
  label: string;
  title: string;
  subtitle: string;
  targetAccuracyPct: number;
  holdMs: number;
  repBonus: number;
  extensionOffset: number;
  targetSizeMultiplier: number;
  wristRomOffsetDeg: number;
  waterFillPerTick: number;
  curlThreshold: number;
  seedSnapPx: number;
  accentHex: string;
}

export const LEVEL_CONFIGS: Record<GameLevel, LevelConfig> = {
  1: {
    level: 1,
    label: 'Level 1',
    title: 'Sprout Start',
    subtitle: 'Gentle pace, roomy targets, and instant capture.',
    targetAccuracyPct: 65,
    holdMs: 0,
    repBonus: 0,
    extensionOffset: 0,
    targetSizeMultiplier: 1.06,
    wristRomOffsetDeg: 0,
    waterFillPerTick: 6.5,
    curlThreshold: 0.46,
    seedSnapPx: 80,
    accentHex: '#2E6B47',
  },
  2: {
    level: 2,
    label: 'Level 2',
    title: 'Sunlit Challenge',
    subtitle: 'Garden tap turns, greenhouse key unlocking, and leaf-path raking.',
    targetAccuracyPct: 78,
    holdMs: 450,
    repBonus: 2,
    extensionOffset: 0.06,
    targetSizeMultiplier: 0.92,
    wristRomOffsetDeg: 5,
    waterFillPerTick: 4.3,
    curlThreshold: 0.56,
    seedSnapPx: 62,
    accentHex: '#D97706',
  },
  3: {
    level: 3,
    label: 'Level 3',
    title: 'Master Gardener',
    subtitle: 'Circular finger sweeps, net catch & release, and palm-tilt egg rescue.',
    targetAccuracyPct: 88,
    holdMs: 800,
    repBonus: 4,
    extensionOffset: 0.11,
    targetSizeMultiplier: 0.82,
    wristRomOffsetDeg: 10,
    waterFillPerTick: 3.1,
    curlThreshold: 0.64,
    seedSnapPx: 50,
    accentHex: '#B85D3E',
  },
};

export interface GardenActivityDefinition {
  id: MiniGameId;
  title: string;
  instruction: string;
  equipmentLabel: string;
  requirement: ActivitySensorRequirement;
  image: string;
  finishVerb: string;
  finishNounSingular: string;
  finishNounPlural: string;
  gardenKey:
    | 'flowersBloomed'
    | 'starsCollected'
    | 'fruitsHarvested'
    | 'seedsPlanted'
    | 'plantsWatered'
    | 'notesPlayed'
    | 'tapsCycled'
    | 'doorsUnlocked'
    | 'pathsRaked'
    | 'fountainFilled'
    | 'firefliesCaught'
    | 'eggsRescued';
}

export const GARDEN_HOME_IMAGE = gardenHomeLandscapeCleanImg;
export const GARDEN_HOME_PORTRAIT_IMAGE = gardenHomePortraitCleanImg;

export const GARDEN_ACTIVITIES: GardenActivityDefinition[] = [
  {
    id: 'magic_flower',
    title: 'Grow a Flower',
    instruction: 'Open and close your hand.',
    equipmentLabel: 'Camera',
    requirement: 'camera',
    image: '/src/assets/images/tile_flower_pot_game_1796023666556.jpg',
    finishVerb: 'grew',
    finishNounSingular: 'flower',
    finishNounPlural: 'flowers',
    gardenKey: 'flowersBloomed',
  },
  {
    id: 'collect_stars',
    title: 'Collect Stars',
    instruction: 'Touch your thumb to the glowing finger.',
    equipmentLabel: 'Camera',
    requirement: 'camera',
    image: '/src/assets/images/tile_collect_stars_game_1796030687781.jpg',
    finishVerb: 'collected',
    finishNounSingular: 'star',
    finishNounPlural: 'stars',
    gardenKey: 'starsCollected',
  },
  {
    id: 'fruit_collector',
    title: 'Pick a Fruit',
    instruction: 'Close your hand to pick, open to drop.',
    equipmentLabel: 'Camera',
    requirement: 'camera',
    image: '/src/assets/images/tile_pick_fruit_game_1796030688246.jpg',
    finishVerb: 'picked',
    finishNounSingular: 'fruit',
    finishNounPlural: 'fruits',
    gardenKey: 'fruitsHarvested',
  },
  {
    id: 'seed_plantation',
    title: 'Plant a Seed',
    instruction: 'Pinch, carry, and release.',
    equipmentLabel: 'Camera',
    requirement: 'camera',
    image: '/src/assets/images/tile_seed_garden_game_1796023669109.jpg',
    finishVerb: 'planted',
    finishNounSingular: 'seed',
    finishNounPlural: 'seeds',
    gardenKey: 'seedsPlanted',
  },
  {
    id: 'water_garden',
    title: 'Water Plants',
    instruction: 'Move and tilt your wrist as shown.',
    equipmentLabel: 'Camera · Wrist tracking',
    requirement: 'camera',
    image: '/src/assets/images/tile_water_plants_game_1796023669741.jpg',
    finishVerb: 'watered',
    finishNounSingular: 'plant',
    finishNounPlural: 'plants',
    gardenKey: 'plantsWatered',
  },
  {
    id: 'musical_fingers',
    title: 'Play a Note',
    instruction: 'Move the highlighted finger.',
    equipmentLabel: 'Camera',
    requirement: 'camera',
    image: '',
    finishVerb: 'played',
    finishNounSingular: 'note',
    finishNounPlural: 'notes',
    gardenKey: 'notesPlayed',
  },
];

export const LEVEL_2_ACTIVITIES: GardenActivityDefinition[] = [
  {
    id: 'turn_garden_tap',
    title: 'Turn the Garden Tap',
    instruction: 'Curl fingers halfway to hold, then twist wrist.',
    equipmentLabel: 'Camera · Wrist tracking',
    requirement: 'camera',
    image: '/src/assets/images/tile_garden_tap_game_1796030689084.jpg',
    finishVerb: 'completed',
    finishNounSingular: 'cycle',
    finishNounPlural: 'cycles',
    gardenKey: 'tapsCycled',
  },
  {
    id: 'unlock_garden_door',
    title: 'Unlock the Garden Door',
    instruction: 'Pinch the key, place in lock, twist fingers.',
    equipmentLabel: 'Camera · Wrist tracking',
    requirement: 'camera',
    image: '/src/assets/images/tile_garden_door_game_1796030694040.jpg',
    finishVerb: 'unlocked',
    finishNounSingular: 'door',
    finishNounPlural: 'doors',
    gardenKey: 'doorsUnlocked',
  },
  {
    id: 'rake_garden_path',
    title: 'Rake the Garden Path',
    instruction: 'Reach leaves, curl to gather, open to collect.',
    equipmentLabel: 'Camera',
    requirement: 'camera',
    image: '/src/assets/images/tile_rake_path_game_1796030694385.jpg',
    finishVerb: 'cleared',
    finishNounSingular: 'pile',
    finishNounPlural: 'piles',
    gardenKey: 'pathsRaked',
  },
];

export const LEVEL_3_ACTIVITIES: GardenActivityDefinition[] = [
  {
    id: 'windmill_garden',
    title: 'Windmill Garden',
    instruction: 'Trace a full circle to score.',
    equipmentLabel: 'Camera',
    requirement: 'camera',
    image: '/src/assets/images/tile_windmill_hill_game_1796023671576.jpg',
    finishVerb: 'completed',
    finishNounSingular: 'turn',
    finishNounPlural: 'turns',
    gardenKey: 'fountainFilled',
  },
  {
    id: 'catch_fireflies',
    title: 'Catch the Fireflies',
    instruction: 'Catch all six with your hand.',
    equipmentLabel: 'Camera',
    requirement: 'camera',
    image: '/src/assets/images/tile_fireflies_night_game_1796023671326.jpg',
    finishVerb: 'caught',
    finishNounSingular: 'firefly',
    finishNounPlural: 'fireflies',
    gardenKey: 'firefliesCaught',
  },
  {
    id: 'dragon_egg_rescue',
    title: 'Dragon Egg Rescue',
    instruction: 'Balance the egg. Tip to release.',
    equipmentLabel: 'Camera · Wrist tracking',
    requirement: 'camera',
    image: '/src/assets/images/tile_dragon_egg_game_1796030697367.jpg',
    finishVerb: 'rescued',
    finishNounSingular: 'egg',
    finishNounPlural: 'eggs',
    gardenKey: 'eggsRescued',
  },
];

export const ALL_ACTIVITIES: GardenActivityDefinition[] = [
  ...GARDEN_ACTIVITIES,
  ...LEVEL_2_ACTIVITIES,
  ...LEVEL_3_ACTIVITIES,
];

export function isLevel2Activity(activityId: MiniGameId): boolean {
  return (
    activityId === 'turn_garden_tap' ||
    activityId === 'unlock_garden_door' ||
    activityId === 'rake_garden_path'
  );
}

export function isLevel3Activity(activityId: MiniGameId): boolean {
  return (
    activityId === 'windmill_garden' ||
    activityId === 'catch_fireflies' ||
    activityId === 'dragon_egg_rescue'
  );
}

export function getActivitiesForLevel(level: GameLevel): GardenActivityDefinition[] {
  if (level === 2) return LEVEL_2_ACTIVITIES;
  if (level === 3) return LEVEL_3_ACTIVITIES;
  return GARDEN_ACTIVITIES;
}

export function getActivityById(activityId: MiniGameId): GardenActivityDefinition {
  return ALL_ACTIVITIES.find((a) => a.id === activityId) || GARDEN_ACTIVITIES[0];
}

export function getTargetRepsForLevel(
  activityId: MiniGameId,
  level: GameLevel,
  baseMaxReps = 5
): number {
  const cfg = LEVEL_CONFIGS[level];
  if (activityId === 'water_garden') {
    return 5;
  }
  if (
    activityId === 'turn_garden_tap' ||
    activityId === 'unlock_garden_door' ||
    activityId === 'rake_garden_path'
  ) {
    return Math.max(3, Math.min(8, baseMaxReps));
  }
  if (activityId === 'windmill_garden') {
    return Math.max(4, Math.min(12, baseMaxReps));
  }
  if (activityId === 'catch_fireflies') {
    return 6;
  }
  if (activityId === 'dragon_egg_rescue') {
    return Math.max(3, Math.min(8, baseMaxReps));
  }
  if (activityId === 'seed_plantation') {
    const base = Math.max(8, baseMaxReps);
    return Math.min(12, base + cfg.repBonus);
  }
  return Math.max(3, baseMaxReps + cfg.repBonus);
}

export function getActivityLevelChallenge(
  activityId: MiniGameId,
  level: GameLevel,
  baseMaxReps = 5
): string {
  const reps = getTargetRepsForLevel(activityId, level, baseMaxReps);
  if (activityId === 'turn_garden_tap') {
    return `${reps} cycles · Half-curl grip & wrist twist`;
  }
  if (activityId === 'unlock_garden_door') {
    return `${reps} doors · Finger pinch & twist`;
  }
  if (activityId === 'rake_garden_path') {
    return `${reps} piles · Reach, curl, collect`;
  }
  if (activityId === 'windmill_garden') {
    return `${reps} full turns · Fountain fill`;
  }
  if (activityId === 'catch_fireflies') {
    return '6 fireflies · Open & close to catch';
  }
  if (activityId === 'dragon_egg_rescue') {
    return `${reps} eggs · Steer & tip backward`;
  }
  if (activityId === 'water_garden') {
    if (level === 1) return '5 plants · Gentle wrist tilt';
    if (level === 2) return '5 plants · Deeper steady tilt';
    return '5 plants · Ordered star sequence';
  }
  if (activityId === 'seed_plantation') {
    if (level === 1) return `${reps} soil spots · Roomy drop zone`;
    if (level === 2) return `${reps} soil spots · Precision aim`;
    return `${reps} soil spots · Tight master aim`;
  }
  const act = ALL_ACTIVITIES.find((a) => a.id === activityId);
  const noun = reps === 1 ? act?.finishNounSingular || 'rep' : act?.finishNounPlural || 'reps';
  if (level === 1) return `${reps} ${noun} · Instant capture`;
  if (level === 2) return `${reps} ${noun} · 450 ms steady hold`;
  return `${reps} ${noun} · 800 ms precision hold`;
}

export const GAME_HOW_TO_GUIDE: Record<MiniGameId, string> = {
  magic_flower:
    'Open your hand wide so the stem rises and petals bloom, then close your hand gently to plant the flower in your bed.',
  collect_stars:
    'Touch your thumb to the glowing fingertip to send the star into the glass jar, then separate your fingers for the next star.',
  fruit_collector:
    'Close your hand gently to pick the ripe apple from the branch, then open your hand to drop it into the wicker basket.',
  seed_plantation:
    'Pinch your thumb and index finger over the wooden seed dish, carry the seed to a glowing soil spot, and release to plant it.',
  water_garden:
    'Move your hand sideways to aim the watering can over each thirsty plant, then tilt your wrist to pour water until it blooms.',
  musical_fingers:
    'Curl the highlighted finger downward to ring its glowing wind chime, then relax your hand flat before the next note.',
  turn_garden_tap:
    'Curl your fingers halfway to hold the brass tap, then twist your wrist to open. Watch the flowers bloom, then hold and twist back to close.',
  unlock_garden_door:
    'Pinch the brass key between your thumb and index finger, guide it into the keyhole, then twist your fingers to unlock the door.',
  rake_garden_path:
    'Straighten your fingers to reach the autumn leaves, curl all four fingers to gather them, and open your hand to drop them in the basket.',
  windmill_garden:
    'Keep your wrist centered at the wheel hub and sweep your index finger along a curved path.',
  catch_fireflies:
    'Move your open hand over a firefly, then close it to catch all six fireflies.',
  dragon_egg_rescue:
    'Touch the dragon egg with an open palm, steer sideways to the net, and tip your palm backward.',
};
