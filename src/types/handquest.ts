export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
}

export type HandSide = 'left' | 'right';
export type CameraSourceMode = 'camera' | 'virtual';
export type IotSourceMode = 'ble' | 'virtual';
export type BleConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

export type AppScreen =
  | 'home'
  | 'activities'
  | 'setup'
  | 'play'
  | 'finish'
  | 'settings'
  | 'therapist';

export type NavigationTab = 'architecture' | 'games' | 'calibration' | 'dashboard';

export type MiniGameId =
  | 'magic_flower'
  | 'collect_stars'
  | 'fruit_collector'
  | 'seed_plantation'
  | 'water_garden'
  | 'musical_fingers'
  | 'turn_garden_tap'
  | 'unlock_garden_door'
  | 'rake_garden_path'
  | 'windmill_garden'
  | 'catch_fireflies'
  | 'dragon_egg_rescue';

export type GameState = 'READY' | 'PLAYING' | 'PAUSED' | 'REST_BREAK' | 'COMPLETED';

export type GameEventCode =
  | 'IDLE'
  | 'HAND_OPEN_DETECTED'
  | 'HAND_CLOSED_CYCLE'
  | 'OPPOSITION_REACHED'
  | 'SQUEEZE_DETECTED'
  | 'RELEASE_DETECTED'
  | 'PINCH_DETECTED'
  | 'SEED_PLANTED'
  | 'WRIST_POUR_ACTIVE'
  | 'FINGER_NOTE_TRIGGERED'
  | 'TRACKING_LOW_CONFIDENCE';

export interface HandFeatures {
  handDetected: boolean;
  trackingConfidence: number; // 0 to 1
  lightingQuality: 'good' | 'dim' | 'unreliable';
  fingerSpread: number; // 0 (closed) to 1 (fully open)
  indexCurl: number; // 0 (extended) to 1 (curled)
  middleCurl: number;
  ringCurl: number;
  pinkyCurl: number;
  thumbCurl: number;
  thumbIndexDistance: number; // normalized by palm scale
  thumbMiddleDistance: number;
  thumbRingDistance: number;
  thumbPinkyDistance: number;
  wristPos: { x: number; y: number };
  palmCenter: { x: number; y: number };
  palmScale: number;
  wristTiltDeg: number; // -65 to 65 deg lateral/pronation-supination wrist angle
  wristPitchDeg: number; // -55 to 55 deg wrist flexion/extension angle
}

export interface ImuReading {
  ax: number; // m/s^2
  ay: number;
  az: number;
  gx: number; // deg/s
  gy: number;
  gz: number;
  pitch: number; // deg (-90 to 90)
  roll: number; // deg (-90 to 90)
  yaw: number; // deg (-180 to 180)
  angularVelocity: number; // magnitude deg/s
  smoothnessScore: number; // 0 to 100
  driftDeg: number; // estimated accumulated drift
  calibrated: boolean;
}

export interface FsrReading {
  raw: number; // 0 - 4095 (12-bit ESP32 ADC)
  baseline: number; // calibrated resting raw value
  normalizedPct: number; // 0 - 100 relative squeeze %
  isSqueezed: boolean;
  squeezeThresholdPct: number;
  releaseThresholdPct: number;
  peakDelta: number;
}

export interface TelemetryPacket {
  timestamp: string; // HH:MM:SS.mmm
  epochMs: number;
  thumb_index_distance: number;
  index_curl_estimate: number;
  finger_spread_estimate: number;
  wrist_angular_velocity: number;
  wrist_pitch_deg: number;
  fsr_raw: number;
  fsr_relative_pct: number;
  tracking_confidence: number;
  ble_packet_ok: boolean;
  game_event: GameEventCode;
}

export interface CalibrationProfile {
  affectedHand: HandSide;
  openHandTargetSpread: number;
  closedHandTargetSpread: number;
  pinchThreshold: number;
  oppositionThreshold: number;
  wristTargetPitchMin: number;
  wristTargetPitchMax: number;
  fsrRestingBaseline: number;
  fsrSqueezeThresholdPct: number;
  fsrReleaseThresholdPct: number;
  imuZeroPitch: number;
  imuZeroRoll: number;
  calibratedWristSpot: { x: number; y: number };
  calibratedAt: string | null;
}

export interface TherapistPrescription {
  maxRepsPerActivity: number;
  restIntervalSeconds: number;
  targetExtensionPct: number;
  targetSqueezePct: number;
  targetWristRomDeg: number;
  audioEnabled: boolean;
}

export interface AdaptiveDifficultyState {
  level: 1 | 2 | 3;
  targetSizeMultiplier: number; // 1.0 standard, 1.35 enlarged
  holdDurationMs: number;
  requiredExtensionOffset: number;
  lastRuleTriggered: string;
  history: { time: string; observation: string; response: string }[];
}

export interface GardenProgress {
  points: number;
  stars: number;
  flowersBloomed: number;
  starsCollected: number;
  fruitsHarvested: number;
  seedsPlanted: number;
  plantsWatered: number;
  notesPlayed: number;
  tapsCycled: number;
  doorsUnlocked: number;
  pathsRaked: number;
  fountainFilled: number;
  firefliesCaught: number;
  eggsRescued: number;
  unlockedBadges: string[];
}

export interface FatigueLog {
  id: string;
  timestamp: string;
  fatigueScore: number; // 1 - 5
  discomfortReported: boolean;
  note: string;
  actionTaken: 'continued' | 'rest_break' | 'paused_for_therapist';
}

export type GameLevel = 1 | 2 | 3;

export type SessionStatus = 'Completed' | 'Stopped early';

export interface SessionRecord {
  id: string;
  patientId: string;
  patientName?: string;
  startedAt: string;
  endedAt: string;
  date: string;
  durationSec: number;
  affectedHand: HandSide;
  activity: MiniGameId;
  activityTitle: string;
  level?: GameLevel;
  accuracyPct?: number | null;
  status: SessionStatus;
  isDemo: boolean;
  successfulReps: number;
  targetReps: number;
  completionPct: number;
  avgTrackingConfidence: number | null;
  blePacketStabilityPct: number | null;
  avgExtensionEstimate: number | null;
  avgPinchDistance: number | null;
  avgOppositionAccuracy: number | null;
  avgFingerCurlPct: number | null;
  peakFsrRelativePct: number | null;
  avgWristSmoothness: number | null;
  peakWristRomDeg: number | null;
  fatigueScore: number | null;
  discomfortReported: boolean | null;
}

export interface PatientProfile {
  patientId: string; // Auto-generated de-identified ID e.g. HQ-PT-110
  patientName?: string;
  cohortLabel: string;
  affectedHand?: HandSide;
  baselineExtensionPct: number;
  baselineOppositionSuccessPct: number;
  baselineCompletionPct: number;
  prescription: TherapistPrescription;
  notes: string;
}

export interface VirtualRigControls {
  handOpen: number; // 0 (closed fist) to 1 (wide open)
  thumbCurl: number; // 0 (extended) to 1 (flexed across palm)
  indexCurl: number; // 0..1 override or derived
  middleCurl: number;
  ringCurl: number;
  pinkyCurl: number;
  thumbOppositionTarget: 'none' | 'index' | 'middle' | 'ring' | 'pinky';
  thumbOppositionProgress: number; // 0..1
  pinchAmount: number; // 0..1
  palmX: number; // 0.15..0.85
  palmY: number; // 0.25..0.85
  wristPitch: number; // -45..45 deg
  wristRoll: number; // -45..45 deg
  fsrSqueezePct: number; // 0..100
  simulateLowLight: boolean;
  simulateImuDrift: boolean;
}
