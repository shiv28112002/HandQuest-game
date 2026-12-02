import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Coffee,
  ExternalLink,
  Flower2,
  Home,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CameraPermissionState,
  isEmbeddedInIframe,
} from '../hooks/useHandQuestSensors';
import {
  GAME_HOW_TO_GUIDE,
  LEVEL_CONFIGS,
  getActivityById,
  getTargetRepsForLevel,
  isLevel2Activity,
  isLevel3Activity,
} from '../data/activities';
import {
  AdaptiveDifficultyState,
  CalibrationProfile,
  FatigueLog,
  FsrReading,
  GameLevel,
  GameState,
  GardenProgress,
  HandFeatures,
  ImuReading,
  MiniGameId,
  NormalizedLandmark,
  PatientProfile,
  SessionRecord,
  SessionStatus,
} from '../types/handquest';
import { HAND_CONNECTIONS } from '../utils/handKinematics';
import { FINGER_NOTE_FREQUENCIES, playChime, playGearClick, playSoftCue, playSuccessChord } from '../utils/audioFeedback';
import { SaveResult } from '../utils/sessionStorage';
import { SpeechCoach } from '../utils/speechCoach';
import {
  DESKTOP_STAGE_H,
  DESKTOP_STAGE_W,
  StageSafeInsets,
  computeVideoCoverTransform,
  getDefaultStageInsets,
  isMobileGameplayViewport,
  projectCameraNormToStagePx,
} from '../utils/arViewport';
import {
  WATER_L3_ORDER,
  WATER_PLANT_POTS,
  getFlowerStageLayout,
  getFruitStageLayout,
  getSeedGardenLayout,
  getStarJarLayout,
  getWaterGardenLayout,
  getWindChimeLayout,
} from '../utils/level1Layout';
import {
  checkLevel2ReadySatisfied,
  createInitialGardenDoorState,
  createInitialGardenTapState,
  createInitialRakePathState,
  DOOR_CUE_PICKUP,
  GardenDoorPhase,
  GardenTapPhase,
  getLevel2ReadyRecoveryCue,
  RAKE_CUE_REACH,
  RakePathPhase,
  repositionGardenDoorForViewport,
  resetGardenDoorRecoveryGate,
  resetGardenTapRecoveryGate,
  resetRakePathRecoveryGate,
  stepRakeGardenPath,
  stepTurnGardenTap,
  stepUnlockGardenDoor,
  TAP_CUE_GRIP,
} from '../utils/level2Mechanics';
import {
  renderRakeGardenPath,
  renderTurnGardenTap,
  renderUnlockGardenDoor,
} from '../utils/level2CanvasRenderer';
import {
  checkReadyPositionSatisfied,
  computeCalibratedOpenRatio,
  computeFireflyReachConfig,
  createInitialDragonEggState,
  createInitialFireflyState,
  createInitialWindmillState,
  discardUnfinishedWindmillCircle,
  DRAGON_CUE_PICKUP,
  FIREFLY_COMPLETE_CUE,
  FIREFLY_CUE_MOVE,
  getCatchFirefliesCue,
  getDragonEggCue,
  getFireflyLanternPosition,
  getReadyRecoveryCue,
  repositionDragonEggForViewport,
  repositionFirefliesForViewport,
  resetDragonEggPickupGate,
  stepCatchFireflies,
  stepDragonEggRescue,
  stepWindmillGarden,
  WINDMILL_CUE,
  WINDMILL_TURN_COMPLETE_CUE,
} from '../utils/level3Mechanics';
import {
  renderCatchFireflies,
  renderDragonEggRescue,
  renderWindmillGarden,
} from '../utils/level3CanvasRenderer';
import { ActivityIcon } from './ActivityIcon';

interface GardenPlayStageProps {
  activityId: MiniGameId;
  selectedLevel: GameLevel;
  attachVideoElement: (el: HTMLVideoElement | null) => void;
  cameraStatus: 'idle' | 'loading' | 'active' | 'error';
  cameraError?: string | null;
  cameraPermission?: CameraPermissionState;
  trackingEngineStatus?: 'idle' | 'loading' | 'ready' | 'error';
  onStartCamera: (
    deviceIdOverride?: string,
    options?: { forceRestart?: boolean }
  ) => Promise<boolean>;
  onStopCamera: () => void;
  calibration: CalibrationProfile;
  landmarksRef: React.MutableRefObject<NormalizedLandmark[]>;
  handFeaturesRef: React.MutableRefObject<HandFeatures>;
  imuRef: React.MutableRefObject<ImuReading>;
  fsrRef: React.MutableRefObject<FsrReading>;
  patient: PatientProfile;
  garden: GardenProgress;
  setGarden: React.Dispatch<React.SetStateAction<GardenProgress>>;
  adaptive: AdaptiveDifficultyState;
  setAdaptive: React.Dispatch<React.SetStateAction<AdaptiveDifficultyState>>;
  onSaveSession: (record: SessionRecord) => SaveResult;
  onLogFatigue: (log: FatigueLog) => void;
  onBackToGarden: () => void;
  onChooseAnother: () => void;
  onSelectNextLevel?: (nextLevel: GameLevel) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface FloatingPopup {
  x: number;
  y: number;
  vy: number;
  life: number;
  text: string;
  color: string;
}

interface FlyingStar {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  progress: number;
}

interface DroppingFruit {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface WaterDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface ChimeRipple {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

interface MelodyStep {
  finger: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
  note: string;
  freq: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawTerracottaPot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  potW: number,
  potH: number,
  soilWetness = 0
) {
  const topY = bottomY - potH;
  const rimH = 16;

  ctx.save();
  ctx.fillStyle = 'rgba(20, 24, 21, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, bottomY + 3, potW * 0.44, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient(cx - potW * 0.48, topY, cx + potW * 0.48, topY);
  bodyGrad.addColorStop(0, '#A54E2F');
  bodyGrad.addColorStop(0.32, '#E07A55');
  bodyGrad.addColorStop(0.68, '#C86442');
  bodyGrad.addColorStop(1, '#8D3D22');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(cx - potW * 0.46, topY + rimH);
  ctx.lineTo(cx + potW * 0.46, topY + rimH);
  ctx.lineTo(cx + potW * 0.34, bottomY);
  ctx.lineTo(cx - potW * 0.34, bottomY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = 'rgba(42, 18, 9, 0.25)';
  ctx.fillRect(cx - potW * 0.44, topY + rimH, potW * 0.88, 6);

  const rimGrad = ctx.createLinearGradient(cx - potW * 0.52, topY, cx + potW * 0.52, topY);
  rimGrad.addColorStop(0, '#B55735');
  rimGrad.addColorStop(0.3, '#EE8A64');
  rimGrad.addColorStop(0.7, '#D46E4B');
  rimGrad.addColorStop(1, '#944125');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.roundRect(cx - potW * 0.52, topY, potW * 1.04, rimH + 2, 7);
  ctx.fill();
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const r = Math.round(lerp(96, 46, soilWetness));
  const g = Math.round(lerp(72, 33, soilWetness));
  const b = Math.round(lerp(50, 22, soilWetness));
  ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  ctx.beginPath();
  ctx.ellipse(cx, topY + 2, potW * 0.44, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const GardenPlayStage: React.FC<GardenPlayStageProps> = ({
  activityId,
  selectedLevel,
  attachVideoElement,
  cameraStatus,
  cameraError = null,
  cameraPermission = 'prompt',
  trackingEngineStatus = 'idle',
  onStartCamera,
  onStopCamera,
  calibration,
  landmarksRef,
  handFeaturesRef,
  imuRef,
  fsrRef,
  patient,
  setGarden,
  adaptive,
  setAdaptive,
  onSaveSession,
  onLogFatigue,
  onBackToGarden,
  onChooseAnother,
  onSelectNextLevel,
}) => {
  const activity = getActivityById(activityId);
  const isL2 = isLevel2Activity(activityId);
  const isL3 = isLevel3Activity(activityId);
  const levelCfg = LEVEL_CONFIGS[selectedLevel];
  const targetReps = getTargetRepsForLevel(
    activityId,
    selectedLevel,
    patient.prescription.maxRepsPerActivity
  );

  const [gameState, setGameState] = useState<GameState>('PLAYING');
  const [pauseReason, setPauseReason] = useState<'manual' | 'tracking_lost' | 'wrist_out_of_zone' | null>(null);
  const [needsReadyRecovery, setNeedsReadyRecovery] = useState<boolean>(false);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(patient.prescription.audioEnabled);
  const [repsDone, setRepsDone] = useState(0);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const [showStopModal, setShowStopModal] = useState(false);
  const [fatigueScore, setFatigueScore] = useState(2);
  const [discomfortFlag, setDiscomfortFlag] = useState(false);

  const [flowerStage, setFlowerStage] = useState<'WAITING_OPEN' | 'BLOOMED_WAIT_CLOSE'>('WAITING_OPEN');
  const [starTargetFinger, setStarTargetFinger] = useState<'index' | 'middle' | 'ring' | 'pinky'>('middle');
  const [starStep, setStarStep] = useState<'TOUCH_TARGET' | 'SEPARATE_FINGERS'>('TOUCH_TARGET');
  const [fruitState, setFruitState] = useState<'ON_TREE' | 'HOLDING'>('ON_TREE');
  const [seedState, setSeedState] = useState<'AT_TRAY' | 'CARRYING'>('AT_TRAY');
  const [seedOverSpot, setSeedOverSpot] = useState<boolean>(false);
  const [plantedSpots, setPlantedSpots] = useState<Array<{ spotIndex: number; plantedAt: number }>>([]);
  const [seedFeedback, setSeedFeedback] = useState<string | null>(null);
  const [wateredPlants, setWateredPlants] = useState<number[]>([]);
  const [waterStep, setWaterStep] = useState<'WATER_PLANT' | 'RETURN_NEUTRAL'>('WATER_PLANT');
  const [aimedPlantIdx, setAimedPlantIdx] = useState<number>(0);
  const [activeNoteFinger, setActiveNoteFinger] = useState<'thumb' | 'index' | 'middle' | 'ring' | 'pinky'>('index');
  const [noteStep, setNoteStep] = useState<'MOVE_FINGER' | 'RELAX_FINGER'>('MOVE_FINGER');
  const [melodyNotes, setMelodyNotes] = useState<MelodyStep[]>([]);
  const [fireflyCue, setFireflyCue] = useState<string>(FIREFLY_CUE_MOVE);
  const [windmillBriefCue, setWindmillBriefCue] = useState<{ text: string; seq: number } | null>(null);
  const [windmillActive, setWindmillActive] = useState<boolean>(false);
  const [fireflyInReach, setFireflyInReach] = useState<boolean>(false);
  const [dragonCue, setDragonCue] = useState<string>(DRAGON_CUE_PICKUP);
  const [dragonPhase, setDragonPhase] = useState<'REACH_EGG' | 'CARRY_TO_NET' | 'FALLING' | 'LANDED' | 'MISSED' | 'HATCHING'>('REACH_EGG');
  const [dragonAligned, setDragonAligned] = useState<boolean>(false);
  const [tapPhase, setTapPhase] = useState<GardenTapPhase>('GRIP_TO_OPEN');
  const [doorPhase, setDoorPhase] = useState<GardenDoorPhase>('PICK_UP');
  const [rakePhase, setRakePhase] = useState<RakePathPhase>('WAIT_REACH');
  const [level2Cue, setLevel2Cue] = useState<string>(
    activityId === 'unlock_garden_door'
      ? DOOR_CUE_PICKUP
      : activityId === 'rake_garden_path'
      ? RAKE_CUE_REACH
      : TAP_CUE_GRIP
  );

  const [endStatus, setEndStatus] = useState<SessionStatus>('Completed');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1024,
    h: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));
  const isMobilePlay = isMobileGameplayViewport(viewportSize.w, viewportSize.h);
  const isLandscapePlay = viewportSize.w > viewportSize.h;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const topHudRef = useRef<HTMLDivElement | null>(null);
  const bottomHudRef = useRef<HTMLDivElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const handleVideoRef = useCallback(
    (el: HTMLVideoElement | null) => {
      videoElRef.current = el;
      attachVideoElement(el);
    },
    [attachVideoElement]
  );
  const initialStageW = isMobilePlay ? Math.max(280, viewportSize.w) : DESKTOP_STAGE_W;
  const initialStageH = isMobilePlay ? Math.max(240, viewportSize.h) : DESKTOP_STAGE_H;
  const initialStageInsets: StageSafeInsets | undefined = isMobilePlay
    ? getDefaultStageInsets(initialStageW, initialStageH, true)
    : undefined;
  const stageMetricsRef = useRef<{
    width: number;
    height: number;
    dpr: number;
    insets?: StageSafeInsets;
    isMobilePlay: boolean;
  }>({
    width: initialStageW,
    height: initialStageH,
    dpr: typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1,
    insets: initialStageInsets,
    isMobilePlay,
  });
  // Direct DOM refs updated at 60fps without triggering React re-renders
  const wristDegTextRef = useRef<HTMLSpanElement | null>(null);
  const wristNeedleRef = useRef<HTMLDivElement | null>(null);
  const flowerOpenBarRef = useRef<HTMLDivElement | null>(null);
  const flowerOpenPctRef = useRef<HTMLSpanElement | null>(null);
  const waterMeterBarRef = useRef<HTMLDivElement | null>(null);
  const level2MeterBarRef = useRef<HTMLDivElement | null>(null);
  const level2MeterPctRef = useRef<HTMLSpanElement | null>(null);
  const level3MeterBarRef = useRef<HTMLDivElement | null>(null);
  const level3MeterPctRef = useRef<HTMLSpanElement | null>(null);
  const accuracyTextRef = useRef<HTMLSpanElement | null>(null);
  const smoothnessTextRef = useRef<HTMLSpanElement | null>(null);

  const lastRepTimeRef = useRef<number>(Date.now());
  const makeSessionId = () =>
    `SES-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const sessionIdRef = useRef<string>(makeSessionId());
  const sessionPatientIdRef = useRef<string>(patient.patientId);
  const sessionPatientNameRef = useRef<string | undefined>(patient.patientName);
  const sessionAffectedHandRef = useRef(patient.affectedHand || calibration.affectedHand);
  const sessionStartedAtRef = useRef<string>(new Date().toISOString());
  const sessionTargetRepsRef = useRef<number>(targetReps);
  const sessionLevelRef = useRef<GameLevel>(selectedLevel);
  const pendingSaveRecordRef = useRef<SessionRecord | null>(null);
  const sessionFinalizedRef = useRef<boolean>(false);

  // Metric accumulators & accuracy tracking
  const confidenceSampleSumRef = useRef(0);
  const confidenceSampleCountRef = useRef(0);
  const extensionSumRef = useRef(0);
  const extensionCountRef = useRef(0);
  const pinchSumRef = useRef(0);
  const pinchCountRef = useRef(0);
  const fingerCurlSumRef = useRef(0);
  const fingerCurlCountRef = useRef(0);
  const oppositionAttemptsRef = useRef(0);
  const maxFsrPeakRef = useRef(0);
  const hasFsrSampleRef = useRef(false);
  const wristSmoothSumRef = useRef(0);
  const wristSmoothCountRef = useRef(0);
  const peakWristRomRef = useRef(0);
  const hasWristSampleRef = useRef(false);
  const accuracyHitsRef = useRef(0);
  const accuracyTotalRef = useRef(0);
  const wrongActionDebounceRef = useRef(0);

  // Level 2 & Level 3 hold-steady tracking
  const holdKeyRef = useRef<string | null>(null);
  const holdStartMsRef = useRef<number | null>(null);
  const holdProgressRef = useRef(0);

  const waterFillRef = useRef(0);
  const plantHydrationRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const plantBloomAnimRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const waterRipplesRef = useRef<Array<{ x: number; y: number; r: number; alpha: number }>>([]);
  const aimedPlantIdxRef = useRef(0);
  const repsDoneRef = useRef(0);
  const sessionSecondsRef = useRef(0);
  const repLockRef = useRef(false);
  const trackingLostSinceRef = useRef<number | null>(null);
  const trackingGraceUntilRef = useRef<number>(Date.now() + 2500);
  const handReturnedSinceRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const particlesRef = useRef<Particle[]>([]);
  const floatingPopupsRef = useRef<FloatingPopup[]>([]);
  const flyingStarsRef = useRef<FlyingStar[]>([]);
  const droppingFruitsRef = useRef<DroppingFruit[]>([]);
  const waterDropsRef = useRef<WaterDrop[]>([]);
  const grownFlowerProgressRef = useRef<number[]>([]);
  const chimeRipplesRef = useRef<ChimeRipple[]>([]);
  const chimeSwingRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const chimeGlowRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const melodyRef = useRef<MelodyStep[]>([]);
  const needsReadyRecoveryRef = useRef<boolean>(false);

  // Level 2 dedicated refs
  const gardenTapRef = useRef(createInitialGardenTapState());
  const gardenDoorRef = useRef(
    createInitialGardenDoorState(calibration, initialStageW, initialStageH, initialStageInsets)
  );
  const rakePathRef = useRef(createInitialRakePathState());

  // Level 3 dedicated refs
  const windmillRef = useRef(createInitialWindmillState());
  const windmillVisualAngleRef = useRef<number>(0);
  const windmillWristOutSinceRef = useRef<number | null>(null);
  const windmillWristPxRef = useRef<{ x: number; y: number } | null>(null);
  const windmillTipPxRef = useRef<{ x: number; y: number } | null>(null);
  const fireflyRef = useRef(
    createInitialFireflyState({
      ...computeFireflyReachConfig({
        calibration,
        targetExtensionPct: patient.prescription.targetExtensionPct,
        adaptiveSizeMultiplier: adaptive.targetSizeMultiplier,
        stageMinDim: Math.min(initialStageW, initialStageH),
      }),
      canvasW: initialStageW,
      canvasH: initialStageH,
      insets: initialStageInsets,
    })
  );
  const dragonRef = useRef(
    createInitialDragonEggState(calibration, initialStageW, initialStageH, initialStageInsets)
  );
  const lastL3TickMsRef = useRef<number>(Date.now());
  const speechCoachRef = useRef<SpeechCoach | null>(null);
  if (!speechCoachRef.current) {
    speechCoachRef.current = new SpeechCoach();
  }
  const windmillBriefTimerRef = useRef<number | null>(null);
  const windmillTurnSeqRef = useRef<number>(0);
  const wasWindmillBriefRef = useRef<boolean>(false);
  const prevSpeechActiveRef = useRef<boolean>(false);
  const hasStartedSpeechRef = useRef<boolean>(false);
  const initialCanFacing = (patient.affectedHand || calibration.affectedHand) === 'left' ? 1 : -1;
  const animStateRef = useRef({
    bloom: 0.14,
    fruitX: 320,
    fruitY: 120,
    canX: 320,
    canY: 164,
    canAngle: 0,
    canFacing: initialCanFacing,
    canFlip: initialCanFacing,
    spoutX: 320,
    spoutY: 150,
    soilWetness: 0.08,
    seedX: 130,
    seedY: 268,
  });

  // Mutable state mirror for 60fps canvas + 20Hz rule loop (prevents recreating effects!)
  const stateMirrorRef = useRef({
    gameState,
    pauseReason,
    showStopModal,
    cameraStatus,
    activityId,
    selectedLevel,
    levelCfg,
    calibration,
    adaptive,
    audioEnabled,
    targetReps,
    targetExtensionPct: patient.prescription.targetExtensionPct,
    targetWristRomDeg: patient.prescription.targetWristRomDeg,
    flowerStage,
    starTargetFinger,
    starStep,
    fruitState,
    seedState,
    seedOverSpot,
    plantedSpots,
    wateredPlants,
    waterStep,
    aimedPlantIdx,
    activeNoteFinger,
    noteStep,
    melodyNotes,
    repsDone,
  });
  stateMirrorRef.current = {
    gameState,
    pauseReason,
    showStopModal,
    cameraStatus,
    activityId,
    selectedLevel,
    levelCfg,
    calibration,
    adaptive,
    audioEnabled,
    targetReps,
    targetExtensionPct: patient.prescription.targetExtensionPct,
    targetWristRomDeg: patient.prescription.targetWristRomDeg,
    flowerStage,
    starTargetFinger,
    starStep,
    fruitState,
    seedState,
    seedOverSpot,
    plantedSpots,
    wateredPlants,
    waterStep,
    aimedPlantIdx,
    activeNoteFinger,
    noteStep,
    melodyNotes,
    repsDone,
  };

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 14) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const speed = 1.2 + Math.random() * 2.4;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.9,
        life: 1,
        color,
        size: 3 + Math.random() * 3.5,
      });
    }
  }, []);

  const spawnPopup = useCallback((x: number, y: number, text = '+1', color = '#FDE047') => {
    floatingPopupsRef.current.push({
      x,
      y: y - 10,
      vy: -1.4,
      life: 1,
      text,
      color,
    });
  }, []);

  const resetForNewSession = useCallback(
    (overrideLevel?: GameLevel) => {
      const activeLevel = overrideLevel ?? selectedLevel;
      const computedTarget = getTargetRepsForLevel(
        activityId,
        activeLevel,
        patient.prescription.maxRepsPerActivity
      );

      sessionIdRef.current = makeSessionId();
      sessionPatientIdRef.current = patient.patientId;
      sessionPatientNameRef.current = patient.patientName;
      sessionAffectedHandRef.current = patient.affectedHand || calibration.affectedHand;
      sessionStartedAtRef.current = new Date().toISOString();
      sessionTargetRepsRef.current = computedTarget;
      sessionLevelRef.current = activeLevel;
      pendingSaveRecordRef.current = null;
      sessionFinalizedRef.current = false;
      setSaveError(null);
      setEndStatus('Completed');

      repsDoneRef.current = 0;
      setRepsDone(0);
      sessionSecondsRef.current = 0;
      setSessionSeconds(0);
      setGameState('PLAYING');
      setPauseReason(null);
      needsReadyRecoveryRef.current = false;
      setNeedsReadyRecovery(false);
      const stageM = stageMetricsRef.current;
      const resetW = stageM.width;
      const resetH = stageM.height;
      const resetInsets = stageM.insets;
      const resetFruitLayout = getFruitStageLayout(resetW, resetH, resetInsets);
      const resetSeedLayout = getSeedGardenLayout(computedTarget, resetW, resetH, resetInsets);
      const resetWaterLayout = getWaterGardenLayout(resetW, resetH, resetInsets);

      gardenTapRef.current = createInitialGardenTapState();
      gardenDoorRef.current = createInitialGardenDoorState(calibration, resetW, resetH, resetInsets);
      rakePathRef.current = createInitialRakePathState();
      setTapPhase('GRIP_TO_OPEN');
      setDoorPhase('PICK_UP');
      setRakePhase('WAIT_REACH');
      setLevel2Cue(
        activityId === 'unlock_garden_door'
          ? DOOR_CUE_PICKUP
          : activityId === 'rake_garden_path'
          ? RAKE_CUE_REACH
          : TAP_CUE_GRIP
      );
      windmillRef.current = createInitialWindmillState();
      windmillVisualAngleRef.current = 0;
      windmillWristOutSinceRef.current = null;
      if (windmillBriefTimerRef.current !== null) {
        window.clearTimeout(windmillBriefTimerRef.current);
        windmillBriefTimerRef.current = null;
      }
      setWindmillBriefCue(null);
      setWindmillActive(false);
      wasWindmillBriefRef.current = false;
      fireflyRef.current = createInitialFireflyState({
        ...computeFireflyReachConfig({
          calibration,
          targetExtensionPct: patient.prescription.targetExtensionPct,
          adaptiveSizeMultiplier: adaptive.targetSizeMultiplier,
          stageMinDim: Math.min(resetW, resetH),
        }),
        canvasW: resetW,
        canvasH: resetH,
        insets: resetInsets,
      });
      setFireflyCue(FIREFLY_CUE_MOVE);
      setFireflyInReach(false);
      dragonRef.current = createInitialDragonEggState(calibration, resetW, resetH, resetInsets);
      setDragonCue(DRAGON_CUE_PICKUP);
      setDragonPhase('REACH_EGG');
      setDragonAligned(false);
      lastL3TickMsRef.current = Date.now();
      setFlowerStage('WAITING_OPEN');
      setStarTargetFinger('middle');
      setStarStep('TOUCH_TARGET');
      setFruitState('ON_TREE');
      setSeedState('AT_TRAY');
      setSeedOverSpot(false);
      setPlantedSpots([]);
      setSeedFeedback(null);
      waterFillRef.current = 0;
      plantHydrationRef.current = [0, 0, 0, 0, 0];
      plantBloomAnimRef.current = [0, 0, 0, 0, 0];
      waterRipplesRef.current = [];
      aimedPlantIdxRef.current = 0;
      setWateredPlants([]);
      setWaterStep('WATER_PLANT');
      setAimedPlantIdx(0);
      setActiveNoteFinger('index');
      setNoteStep('MOVE_FINGER');
      setMelodyNotes([]);
      melodyRef.current = [];
      speechCoachRef.current?.cancel();
      speechCoachRef.current?.resetHistory();
      prevSpeechActiveRef.current = false;
      hasStartedSpeechRef.current = false;
      const resetFacing = (patient.affectedHand || calibration.affectedHand) === 'left' ? 1 : -1;
      animStateRef.current.bloom = 0.14;
      animStateRef.current.fruitX = resetFruitLayout.treeAppleX;
      animStateRef.current.fruitY = resetFruitLayout.treeAppleYBase;
      animStateRef.current.canX = resetW * 0.5;
      animStateRef.current.canY = (resetWaterLayout.canMinY + resetWaterLayout.canMaxY) * 0.5;
      animStateRef.current.canAngle = 0;
      animStateRef.current.canFacing = resetFacing;
      animStateRef.current.canFlip = resetFacing;
      animStateRef.current.spoutX = resetW * 0.5;
      animStateRef.current.spoutY = (resetWaterLayout.canMinY + resetWaterLayout.canMaxY) * 0.5;
      animStateRef.current.soilWetness = 0.08;
      animStateRef.current.seedX = resetSeedLayout.dishX;
      animStateRef.current.seedY = resetSeedLayout.dishY - 10;
      flyingStarsRef.current = [];
      droppingFruitsRef.current = [];
      waterDropsRef.current = [];
      grownFlowerProgressRef.current = [];
      chimeRipplesRef.current = [];
      floatingPopupsRef.current = [];
      chimeGlowRef.current = [0, 0, 0, 0, 0];
      trackingLostSinceRef.current = null;
      trackingGraceUntilRef.current = Date.now() + 2500;
      handReturnedSinceRef.current = null;
      lastRepTimeRef.current = Date.now();

      holdKeyRef.current = null;
      holdStartMsRef.current = null;
      holdProgressRef.current = 0;
      accuracyHitsRef.current = 0;
      accuracyTotalRef.current = 0;
      wrongActionDebounceRef.current = 0;

      confidenceSampleSumRef.current = 0;
      confidenceSampleCountRef.current = 0;
      extensionSumRef.current = 0;
      extensionCountRef.current = 0;
      pinchSumRef.current = 0;
      pinchCountRef.current = 0;
      fingerCurlSumRef.current = 0;
      fingerCurlCountRef.current = 0;
      oppositionAttemptsRef.current = 0;
      maxFsrPeakRef.current = 0;
      hasFsrSampleRef.current = false;
      wristSmoothSumRef.current = 0;
      wristSmoothCountRef.current = 0;
      peakWristRomRef.current = 0;
      hasWristSampleRef.current = false;
    },
    [
      activityId,
      selectedLevel,
      patient.patientId,
      patient.patientName,
      patient.affectedHand,
      patient.prescription.maxRepsPerActivity,
      patient.prescription.targetExtensionPct,
      calibration,
      adaptive.targetSizeMultiplier,
    ]
  );

  // Sync session target & level if user switches level while stage is mounted
  const prevLevelRef = useRef<GameLevel>(selectedLevel);
  useEffect(() => {
    if (prevLevelRef.current !== selectedLevel) {
      prevLevelRef.current = selectedLevel;
      resetForNewSession(selectedLevel);
      void onStartCamera();
    }
  }, [selectedLevel, resetForNewSession, onStartCamera]);

  // Track viewport size & orientation smoothly for mobile full-screen play vs desktop layout
  useEffect(() => {
    const syncViewport = () => {
      const nextW = Math.round(window.visualViewport?.width || window.innerWidth);
      const nextH = Math.round(window.visualViewport?.height || window.innerHeight);
      setViewportSize((prev) => (prev.w === nextW && prev.h === nextH ? prev : { w: nextW, h: nextH }));
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    window.visualViewport?.addEventListener('resize', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      window.visualViewport?.removeEventListener('resize', syncViewport);
    };
  }, []);

  // Lock page scrolling during active mobile gameplay and cleanly restore it on exit or completion
  useEffect(() => {
    if (!isMobilePlay || gameState === 'COMPLETED') return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyOverscroll = body.style.overscrollBehavior;
    const prevBodyTouchAction = body.style.touchAction;

    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';
    body.style.touchAction = 'none';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overflow = prevBodyOverflow;
      body.style.overscrollBehavior = prevBodyOverscroll;
      body.style.touchAction = prevBodyTouchAction;
    };
  }, [isMobilePlay, gameState]);

  // Keep canvas backing store, HUD safe insets, and active game object coordinates synced on resize/rotation
  useEffect(() => {
    if (gameState === 'COMPLETED') return;

    const syncStageGeometry = () => {
      const container = stageContainerRef.current;
      const canvas = canvasRef.current;
      const prev = stageMetricsRef.current;
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      let nextW = DESKTOP_STAGE_W;
      let nextH = DESKTOP_STAGE_H;
      let nextInsets: StageSafeInsets | undefined = undefined;

      if (isMobilePlay) {
        const rect = container?.getBoundingClientRect();
        nextW = Math.max(240, Math.round(rect?.width || window.innerWidth));
        nextH = Math.max(200, Math.round(rect?.height || window.innerHeight));
        const defaults = getDefaultStageInsets(nextW, nextH, true);

        let topInset = defaults.top;
        let bottomInset = defaults.bottom;
        if (rect && topHudRef.current) {
          const topRect = topHudRef.current.getBoundingClientRect();
          if (topRect.height > 0) {
            topInset = Math.max(54, Math.min(Math.round(nextH * 0.36), Math.round(topRect.bottom - rect.top + 8)));
          }
        }
        if (rect && bottomHudRef.current) {
          const botRect = bottomHudRef.current.getBoundingClientRect();
          if (botRect.height > 0) {
            bottomInset = Math.max(54, Math.min(Math.round(nextH * 0.32), Math.round(rect.bottom - botRect.top + 8)));
          }
        }
        nextInsets = {
          top: topInset,
          bottom: bottomInset,
          left: defaults.left,
          right: defaults.right,
        };
      }

      if (canvas) {
        const targetBackingW = Math.round(nextW * dpr);
        const targetBackingH = Math.round(nextH * dpr);
        if (canvas.width !== targetBackingW || canvas.height !== targetBackingH) {
          canvas.width = targetBackingW;
          canvas.height = targetBackingH;
        }
      }

      const insetsChanged =
        Boolean(prev.insets) !== Boolean(nextInsets) ||
        (prev.insets &&
          nextInsets &&
          (Math.abs(prev.insets.top - nextInsets.top) > 2 ||
            Math.abs(prev.insets.bottom - nextInsets.bottom) > 2 ||
            Math.abs(prev.insets.left - nextInsets.left) > 2 ||
            Math.abs(prev.insets.right - nextInsets.right) > 2));

      const sizeChanged =
        prev.width !== nextW ||
        prev.height !== nextH ||
        prev.isMobilePlay !== isMobilePlay ||
        insetsChanged;

      stageMetricsRef.current = {
        width: nextW,
        height: nextH,
        dpr,
        insets: nextInsets,
        isMobilePlay,
      };

      if (sizeChanged) {
        repositionGardenDoorForViewport(gardenDoorRef.current, nextW, nextH, nextInsets);
        repositionFirefliesForViewport(fireflyRef.current, prev.width, prev.height, nextW, nextH, nextInsets);
        repositionDragonEggForViewport(
          dragonRef.current,
          stateMirrorRef.current.calibration.calibratedWristSpot,
          nextW,
          nextH,
          nextInsets
        );

        const fruitL = getFruitStageLayout(nextW, nextH, nextInsets);
        const seedL = getSeedGardenLayout(stateMirrorRef.current.targetReps, nextW, nextH, nextInsets);
        const waterL = getWaterGardenLayout(nextW, nextH, nextInsets);
        const anim = animStateRef.current;
        anim.fruitX = Math.max(fruitL.clampMinX, Math.min(fruitL.clampMaxX, anim.fruitX));
        anim.fruitY = Math.max(fruitL.clampMinY, Math.min(fruitL.clampMaxY, anim.fruitY));
        anim.canX = Math.max(waterL.canMinX, Math.min(waterL.canMaxX, anim.canX));
        anim.canY = Math.max(waterL.canMinY, Math.min(waterL.canMaxY, anim.canY));
        if (stateMirrorRef.current.seedState === 'AT_TRAY') {
          anim.seedX = seedL.dishX;
          anim.seedY = seedL.dishY - 10;
        } else {
          anim.seedX = Math.max(20, Math.min(nextW - 20, anim.seedX));
          anim.seedY = Math.max(20, Math.min(nextH - 20, anim.seedY));
        }
      }
    };

    syncStageGeometry();
    const rafSync = window.requestAnimationFrame(syncStageGeometry);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        syncStageGeometry();
      });
      if (stageContainerRef.current) observer.observe(stageContainerRef.current);
      if (topHudRef.current) observer.observe(topHudRef.current);
      if (bottomHudRef.current) observer.observe(bottomHudRef.current);
    }

    return () => {
      window.cancelAnimationFrame(rafSync);
      observer?.disconnect();
    };
  }, [isMobilePlay, isLandscapePlay, viewportSize.w, viewportSize.h, gameState]);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const id = window.setInterval(() => {
      sessionSecondsRef.current += 1;
      setSessionSeconds(sessionSecondsRef.current);
    }, 1000);
    return () => window.clearInterval(id);
  }, [gameState]);

  useEffect(() => {
    if (gameState !== 'REST_BREAK') return;
    if (restSecondsLeft <= 0) {
      setGameState('PLAYING');
      setPauseReason(null);
      return;
    }
    const id = window.setTimeout(() => setRestSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [gameState, restSecondsLeft]);

  // Only close camera when completed, resting, stop modal is open, or player manually paused.
  // NEVER shut off the camera on transient tracking_lost or wrist_out_of_zone pauses so the user can see and re-center their hand!
  useEffect(() => {
    const shouldStopCamera =
      showStopModal ||
      gameState === 'COMPLETED' ||
      gameState === 'REST_BREAK' ||
      (gameState === 'PAUSED' && pauseReason === 'manual');
    if (shouldStopCamera) {
      onStopCamera();
    }
  }, [gameState, pauseReason, showStopModal, onStopCamera]);

  const buildCurrentSessionRecord = useCallback(
    (status: SessionStatus, fatigue: number | null = null, discomfort: boolean | null = null): SessionRecord => {
      const endedIso = new Date().toISOString();
      const target = Math.max(1, sessionTargetRepsRef.current);
      const reps = repsDoneRef.current;
      const completionPct = Math.min(100, Math.round((reps / target) * 100));

      const avgConf =
        confidenceSampleCountRef.current > 0
          ? Number((confidenceSampleSumRef.current / confidenceSampleCountRef.current).toFixed(2))
          : null;

      const avgExtension =
        extensionCountRef.current > 0
          ? Math.round(extensionSumRef.current / extensionCountRef.current)
          : null;

      const avgPinch =
        (activityId === 'seed_plantation' || activityId === 'unlock_garden_door') &&
        pinchCountRef.current > 0
          ? Number((pinchSumRef.current / pinchCountRef.current).toFixed(2))
          : null;

      const avgOpposition =
        activityId === 'collect_stars' && (reps > 0 || oppositionAttemptsRef.current > 0)
          ? Math.min(100, Math.round((reps / Math.max(1, reps, oppositionAttemptsRef.current)) * 100))
          : null;

      const avgFingerCurl =
        (activityId === 'musical_fingers' || activityId === 'rake_garden_path') &&
        fingerCurlCountRef.current > 0
          ? Math.round(fingerCurlSumRef.current / fingerCurlCountRef.current)
          : null;

      const peakFsr =
        activityId === 'fruit_collector' && hasFsrSampleRef.current
          ? maxFsrPeakRef.current
          : null;

      const avgWristSmoothness =
        wristSmoothCountRef.current > 0
          ? Math.round(wristSmoothSumRef.current / wristSmoothCountRef.current)
          : null;

      const peakWristRom =
        hasWristSampleRef.current ? Math.round(peakWristRomRef.current) : null;

      const accuracyPct =
        accuracyTotalRef.current > 0
          ? Math.min(100, Math.max(0, Math.round((accuracyHitsRef.current / accuracyTotalRef.current) * 100)))
          : reps > 0
          ? 100
          : null;

      return {
        id: sessionIdRef.current,
        patientId: sessionPatientIdRef.current,
        patientName: sessionPatientNameRef.current,
        startedAt: sessionStartedAtRef.current,
        endedAt: endedIso,
        date: sessionStartedAtRef.current.slice(0, 10),
        durationSec: sessionSecondsRef.current,
        affectedHand: sessionAffectedHandRef.current,
        activity: activityId,
        activityTitle: activity.title,
        level: sessionLevelRef.current,
        status,
        isDemo: false,
        successfulReps: reps,
        targetReps: target,
        completionPct,
        accuracyPct,
        avgTrackingConfidence: avgConf,
        blePacketStabilityPct: null,
        avgExtensionEstimate: avgExtension,
        avgPinchDistance: avgPinch,
        avgOppositionAccuracy: avgOpposition,
        avgFingerCurlPct: avgFingerCurl,
        peakFsrRelativePct: peakFsr,
        avgWristSmoothness,
        peakWristRomDeg: peakWristRom,
        fatigueScore: fatigue,
        discomfortReported: discomfort,
      };
    },
    [activityId, activity.title]
  );

  const attemptSaveRecord = useCallback(
    (record: SessionRecord): SaveResult => {
      pendingSaveRecordRef.current = record;
      const result = onSaveSession(record);
      if (result.ok) {
        setSaveError(null);
      } else {
        setSaveError(result.error || "Session couldn't be saved");
      }
      return result;
    },
    [onSaveSession]
  );

  useEffect(() => {
    const startSaveTimer = window.setTimeout(() => {
      if (!sessionFinalizedRef.current) {
        attemptSaveRecord(buildCurrentSessionRecord('Stopped early'));
      }
    }, 150);
    return () => window.clearTimeout(startSaveTimer);
  }, [attemptSaveRecord, buildCurrentSessionRecord]);

  const autoSaveOnExitRef = useRef<() => void>(() => {});
  autoSaveOnExitRef.current = () => {
    if (sessionFinalizedRef.current) return;
    const status: SessionStatus =
      repsDoneRef.current >= sessionTargetRepsRef.current ? 'Completed' : 'Stopped early';
    const record = buildCurrentSessionRecord(status, null, null);
    attemptSaveRecord(record);
  };

  useEffect(() => {
    const handlePageHide = () => {
      autoSaveOnExitRef.current();
      onStopCamera();
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
      autoSaveOnExitRef.current();
      onStopCamera();
    };
  }, [onStopCamera]);

  const completeRepetition = useCallback(
    (burstX = 320, burstY = 190, completionDelayMs = 550) => {
      if (
        activityId !== 'windmill_garden' &&
        activityId !== 'catch_fireflies' &&
        activityId !== 'dragon_egg_rescue' &&
        activityId !== 'turn_garden_tap' &&
        activityId !== 'unlock_garden_door' &&
        activityId !== 'rake_garden_path'
      ) {
        if (repLockRef.current) return;
        repLockRef.current = true;
        window.setTimeout(() => {
          repLockRef.current = false;
        }, 280);
      }

      const now = Date.now();
      const cycleMs = now - lastRepTimeRef.current;
      lastRepTimeRef.current = now;

      if (activityId === 'windmill_garden') {
        if (audioEnabled) {
          playGearClick();
        }
      } else if (
        activityId === 'catch_fireflies' ||
        activityId === 'dragon_egg_rescue'
      ) {
        if (audioEnabled) {
          const upcomingCount =
            activityId === 'dragon_egg_rescue'
              ? dragonRef.current.rescuesCompleted
              : repsDoneRef.current + 1;
          if (upcomingCount >= sessionTargetRepsRef.current) {
            playSuccessChord();
          } else {
            playChime(523.25 + Math.max(0, upcomingCount - 1) * 55, 0.28, 0.09);
          }
        }
      } else {
        if (audioEnabled) {
          playSuccessChord();
        }
        spawnBurst(burstX, burstY, '#FACC15', 18);
        spawnPopup(burstX, burstY, '+1', '#FDE047');
      }

      setGarden((prev) => {
        const nextCount = (prev[activity.gardenKey] as number) + 1;
        const nextPoints = prev.points + 15;
        const nextStars = prev.stars + (nextCount % 2 === 0 ? 1 : 0);
        const badges = [...prev.unlockedBadges];
        if (nextPoints >= 60 && !badges.includes('Garden Sprout')) badges.push('Garden Sprout');
        if (nextStars >= 5 && !badges.includes('Steady Hand')) badges.push('Steady Hand');
        return {
          ...prev,
          [activity.gardenKey]: nextCount,
          points: nextPoints,
          stars: nextStars,
          unlockedBadges: badges,
        };
      });

      const nextReps =
        activityId === 'dragon_egg_rescue'
          ? dragonRef.current.rescuesCompleted
          : repsDoneRef.current + 1;
      repsDoneRef.current = nextReps;
      setRepsDone(nextReps);

      if (nextReps >= 3 && cycleMs < 4200 && adaptive.level < 3) {
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const response = 'Increased target precision within therapist limits.';
        setAdaptive((a) => ({
          ...a,
          level: Math.min(3, a.level + 1) as 1 | 2 | 3,
          requiredExtensionOffset: Math.min(0.08, a.requiredExtensionOffset + 0.03),
          targetSizeMultiplier: 1.0,
          lastRuleTriggered: response,
          history: [{ time, observation: 'Consistent repetitions', response }, ...a.history].slice(0, 6),
        }));
      }

      const isComplete = nextReps >= sessionTargetRepsRef.current;
      const record = buildCurrentSessionRecord(isComplete ? 'Completed' : 'Stopped early');

      if (isComplete) {
        attemptSaveRecord(record);
        sessionFinalizedRef.current = true;
        setEndStatus('Completed');
        window.setTimeout(() => {
          setGameState('COMPLETED');
        }, completionDelayMs);
      } else {
        // Defer mid-session storage write off the celebration animation frame so canvas stays locked at 60fps
        if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(() => {
          attemptSaveRecord(record);
        }, 60);
      }
    },
    [
      activityId,
      audioEnabled,
      spawnBurst,
      spawnPopup,
      setGarden,
      activity.gardenKey,
      adaptive.level,
      setAdaptive,
      buildCurrentSessionRecord,
      attemptSaveRecord,
    ]
  );

  // Lightweight 20Hz Game Rule Evaluator reading live sensor refs (zero React re-renders per sensor frame!)
  useEffect(() => {
    const id = window.setInterval(() => {
      const snap = stateMirrorRef.current;
      const curLandmarks = landmarksRef.current;
      const curFeatures = handFeaturesRef.current;
      const curImu = imuRef.current;
      const curFsr = fsrRef.current;
      const nowMs = Date.now();

      // Auto-resume seamlessly if paused only because hand left view and hand is now steadily visible again
      if (
        !snap.showStopModal &&
        snap.gameState === 'PAUSED' &&
        snap.pauseReason === 'tracking_lost' &&
        snap.cameraStatus === 'active'
      ) {
        const returnedOk = curFeatures.handDetected && curFeatures.trackingConfidence >= 0.35;
        if (returnedOk) {
          if (handReturnedSinceRef.current === null) {
            handReturnedSinceRef.current = nowMs;
          } else if (nowMs - handReturnedSinceRef.current >= 320) {
            handReturnedSinceRef.current = null;
            trackingLostSinceRef.current = null;
            trackingGraceUntilRef.current = nowMs + 1200;
            setGameState('PLAYING');
            setPauseReason(null);
          }
        } else {
          handReturnedSinceRef.current = null;
        }
        return;
      }

      if (snap.gameState !== 'PLAYING' || snap.showStopModal) return;

      const dtSec = Math.max(0.016, Math.min(0.12, (nowMs - lastL3TickMsRef.current) / 1000));
      lastL3TickMsRef.current = nowMs;

      const stageM = stageMetricsRef.current;
      const stageW = stageM.width;
      const stageH = stageM.height;
      const activeInsets = stageM.insets;
      const vidW = videoElRef.current?.videoWidth || DESKTOP_STAGE_W;
      const vidH = videoElRef.current?.videoHeight || DESKTOP_STAGE_H;
      const coverTransform = computeVideoCoverTransform(vidW, vidH, stageW, stageH);

      // Advance end-of-round animations cleanly while completion transition settles
      if (repsDoneRef.current >= sessionTargetRepsRef.current) {
        if (snap.activityId === 'catch_fireflies') {
          stepCatchFireflies(fireflyRef.current, {
            normalizedOpen: 0.5,
            palmPx: { x: fireflyRef.current.palmX, y: fireflyRef.current.palmY },
            handDetected: false,
            dtSec,
            canvasW: stageW,
            canvasH: stageH,
            insets: activeInsets,
          });
        } else if (snap.activityId === 'dragon_egg_rescue' && dragonRef.current.phase === 'HATCHING') {
          dragonRef.current.phaseTimerSec += dtSec;
        } else if (snap.activityId === 'unlock_garden_door' && gardenDoorRef.current.phase === 'DOOR_OPENING') {
          gardenDoorRef.current.doorOpenProgress = Math.min(1, gardenDoorRef.current.doorOpenProgress + dtSec / 0.65);
        } else if (snap.activityId === 'rake_garden_path' && rakePathRef.current.phase === 'DEPOSITING') {
          rakePathRef.current.depositProgress01 = Math.min(1, rakePathRef.current.depositProgress01 + dtSec / 0.52);
        }
        return;
      }

      const drInIndependentPhase =
        snap.activityId === 'dragon_egg_rescue' &&
        (dragonRef.current.phase === 'FALLING' ||
          dragonRef.current.phase === 'LANDED' ||
          dragonRef.current.phase === 'MISSED');

      // Pause scoring immediately when hand leaves view; show Hand Not Visible overlay only after 2.5s (after startup grace)
      // while keeping the physical camera live so the player can immediately re-enter view.
      if (snap.cameraStatus === 'active') {
        const trackingOk = curFeatures.handDetected && curFeatures.trackingConfidence >= 0.35;
        if (!trackingOk) {
          if (!drInIndependentPhase) {
            if (nowMs < trackingGraceUntilRef.current) {
              trackingLostSinceRef.current = null;
              return;
            }
            if (trackingLostSinceRef.current === null) {
              trackingLostSinceRef.current = nowMs;
            } else if (nowMs - trackingLostSinceRef.current > 2500) {
              if (snap.activityId === 'windmill_garden') {
                discardUnfinishedWindmillCircle(windmillRef.current);
                windmillWristOutSinceRef.current = null;
                accuracyTotalRef.current += 1;
              } else if (snap.activityId === 'dragon_egg_rescue') {
                resetDragonEggPickupGate(dragonRef.current);
              } else if (snap.activityId === 'turn_garden_tap') {
                resetGardenTapRecoveryGate(gardenTapRef.current);
              } else if (snap.activityId === 'unlock_garden_door') {
                resetGardenDoorRecoveryGate(gardenDoorRef.current);
              } else if (snap.activityId === 'rake_garden_path') {
                resetRakePathRecoveryGate(rakePathRef.current);
              }
              needsReadyRecoveryRef.current = true;
              setNeedsReadyRecovery(true);
              setGameState('PAUSED');
              setPauseReason('tracking_lost');
            }
            return;
          }
          trackingLostSinceRef.current = null;
        } else {
          trackingLostSinceRef.current = null;
        }
      } else {
        return;
      }

      // On tracking recovery, guide player back to the ready position before accepting actions
      const calibratedOpenRatio = computeCalibratedOpenRatio(
        curFeatures.fingerSpread,
        snap.calibration,
        snap.targetExtensionPct
      );
      if (needsReadyRecoveryRef.current) {
        const isLvl2Game =
          snap.activityId === 'turn_garden_tap' ||
          snap.activityId === 'unlock_garden_door' ||
          snap.activityId === 'rake_garden_path';
        const projectedWristPx =
          curLandmarks.length >= 1
            ? projectCameraNormToStagePx(curLandmarks[0], coverTransform)
            : projectCameraNormToStagePx(curFeatures.wristPos, coverTransform);
        const readyOk = isLvl2Game
          ? checkLevel2ReadySatisfied({
              handDetected: curFeatures.handDetected,
              trackingConfidence: curFeatures.trackingConfidence,
            })
          : checkReadyPositionSatisfied({
              activityId: snap.activityId,
              handDetected: curFeatures.handDetected,
              trackingConfidence: curFeatures.trackingConfidence,
              normalizedOpen: calibratedOpenRatio,
              wristMirroredPos: { x: 1 - curFeatures.wristPos.x, y: curFeatures.wristPos.y },
              calibratedWristSpot: snap.calibration.calibratedWristSpot,
              imuPitch: curImu.pitch,
              canvasW: stageW,
              canvasH: stageH,
              insets: activeInsets,
              wristPx: projectedWristPx,
            });
        if (!readyOk) {
          return;
        }
        if (snap.activityId === 'windmill_garden') {
          discardUnfinishedWindmillCircle(windmillRef.current);
        } else if (snap.activityId === 'dragon_egg_rescue') {
          resetDragonEggPickupGate(dragonRef.current);
        } else if (snap.activityId === 'turn_garden_tap') {
          resetGardenTapRecoveryGate(gardenTapRef.current);
        } else if (snap.activityId === 'unlock_garden_door') {
          resetGardenDoorRecoveryGate(gardenDoorRef.current);
        } else if (snap.activityId === 'rake_garden_path') {
          resetRakePathRecoveryGate(rakePathRef.current);
        }
        needsReadyRecoveryRef.current = false;
        setNeedsReadyRecovery(false);
      }

      // Accumulate camera & wrist metrics on every valid hand frame
      confidenceSampleSumRef.current += curFeatures.trackingConfidence;
      confidenceSampleCountRef.current += 1;
      extensionSumRef.current += curFeatures.fingerSpread * 100;
      extensionCountRef.current += 1;

      hasWristSampleRef.current = true;
      wristSmoothSumRef.current += curImu.smoothnessScore;
      wristSmoothCountRef.current += 1;
      peakWristRomRef.current = Math.max(
        peakWristRomRef.current,
        Math.abs(curImu.roll),
        Math.abs(curImu.pitch)
      );

      if (snap.activityId === 'seed_plantation' || snap.activityId === 'unlock_garden_door') {
        pinchSumRef.current += curFeatures.thumbIndexDistance;
        pinchCountRef.current += 1;
      }
      if (snap.activityId === 'musical_fingers') {
        const curlVal = {
          thumb: curFeatures.thumbCurl,
          index: curFeatures.indexCurl,
          middle: curFeatures.middleCurl,
          ring: curFeatures.ringCurl,
          pinky: curFeatures.pinkyCurl,
        }[snap.activeNoteFinger];
        fingerCurlSumRef.current += curlVal * 100;
        fingerCurlCountRef.current += 1;
      }
      if (snap.activityId === 'rake_garden_path') {
        const fourCurlPct =
          ((curFeatures.indexCurl + curFeatures.middleCurl + curFeatures.ringCurl + curFeatures.pinkyCurl) / 4) *
          100;
        fingerCurlSumRef.current += fourCurlPct;
        fingerCurlCountRef.current += 1;
      }
      if (snap.activityId === 'fruit_collector') {
        hasFsrSampleRef.current = true;
        maxFsrPeakRef.current = Math.max(maxFsrPeakRef.current, curFsr.normalizedPct);
      }

      const lvl = snap.levelCfg;
      const effectiveOpenTarget = Math.max(
        0.42,
        snap.calibration.openHandTargetSpread + snap.adaptive.requiredExtensionOffset + lvl.extensionOffset
      );
      const effectivePinchThresh =
        snap.calibration.pinchThreshold * snap.adaptive.targetSizeMultiplier * lvl.targetSizeMultiplier;
      const effectiveOppThresh =
        snap.calibration.oppositionThreshold * snap.adaptive.targetSizeMultiplier * lvl.targetSizeMultiplier;

      const checkHold = (holdKey: string, isConditionMet: boolean): boolean => {
        if (lvl.holdMs <= 0) {
          holdKeyRef.current = null;
          holdStartMsRef.current = null;
          holdProgressRef.current = 0;
          return isConditionMet;
        }
        if (isConditionMet) {
          if (holdKeyRef.current !== holdKey || holdStartMsRef.current === null) {
            holdKeyRef.current = holdKey;
            holdStartMsRef.current = Date.now();
            holdProgressRef.current = 0.04;
            return false;
          }
          const elapsed = Date.now() - holdStartMsRef.current;
          holdProgressRef.current = Math.min(1, elapsed / lvl.holdMs);
          if (elapsed >= lvl.holdMs) {
            holdKeyRef.current = null;
            holdStartMsRef.current = null;
            holdProgressRef.current = 0;
            return true;
          }
          return false;
        } else {
          if (
            holdKeyRef.current === holdKey &&
            holdStartMsRef.current !== null &&
            Date.now() - holdStartMsRef.current > 120
          ) {
            accuracyTotalRef.current += 1;
          }
          if (holdKeyRef.current === holdKey) {
            holdKeyRef.current = null;
            holdStartMsRef.current = null;
            holdProgressRef.current = 0;
          }
          return false;
        }
      };

      if (snap.activityId === 'magic_flower') {
        const flowerL = getFlowerStageLayout(stageW, stageH, activeInsets);
        const burstY = flowerL.soilTopY - flowerL.maxStemRise * 0.72;
        if (snap.flowerStage === 'WAITING_OPEN') {
          const isOpenReady = curFeatures.fingerSpread >= effectiveOpenTarget;
          if (curFeatures.fingerSpread >= effectiveOpenTarget * 0.84 && !isOpenReady) {
            accuracyTotalRef.current += 0.2;
          }
          if (checkHold('flower_open', isOpenReady)) {
            accuracyHitsRef.current += 1;
            accuracyTotalRef.current += 1;
            setFlowerStage('BLOOMED_WAIT_CLOSE');
            if (snap.audioEnabled) playSoftCue();
            spawnBurst(flowerL.potX, burstY, '#FB7185', 14);
          }
        } else if (snap.flowerStage === 'BLOOMED_WAIT_CLOSE') {
          const isClosedReady = curFeatures.fingerSpread <= snap.calibration.closedHandTargetSpread + 0.12;
          if (checkHold('flower_close', isClosedReady)) {
            accuracyHitsRef.current += 1;
            accuracyTotalRef.current += 1;
            setFlowerStage('WAITING_OPEN');
            animStateRef.current.bloom = 0.12;
            const slotOrder = [0.28, 0.72, 0.19, 0.81, 0.11, 0.89, 0.35, 0.65, 0.235, 0.765, 0.15, 0.85];
            const newIdx = repsDoneRef.current;
            const slotX = slotOrder[newIdx % slotOrder.length] * stageW;
            spawnBurst(slotX, flowerL.shelfY - 40 * flowerL.grownScale, '#4ADE80', 14);
            completeRepetition(flowerL.potX, burstY);
          }
        }
      } else if (snap.activityId === 'collect_stars') {
        const distMap: Record<'index' | 'middle' | 'ring' | 'pinky', number> = {
          index: curFeatures.thumbIndexDistance,
          middle: curFeatures.thumbMiddleDistance,
          ring: curFeatures.thumbRingDistance,
          pinky: curFeatures.thumbPinkyDistance,
        };
        const curDist = distMap[snap.starTargetFinger];
        if (snap.starStep === 'TOUCH_TARGET') {
          const touchedTarget = curDist <= effectiveOppThresh;
          if (!touchedTarget) {
            const wrongTouched = (['index', 'middle', 'ring', 'pinky'] as const).some(
              (f) => f !== snap.starTargetFinger && distMap[f] <= effectiveOppThresh * 0.92
            );
            if (wrongTouched && nowMs - wrongActionDebounceRef.current > 550) {
              wrongActionDebounceRef.current = nowMs;
              oppositionAttemptsRef.current += 1;
              accuracyTotalRef.current += 1;
            }
          }
          if (checkHold(`star_${snap.starTargetFinger}`, touchedTarget)) {
            oppositionAttemptsRef.current += 1;
            accuracyHitsRef.current += 1;
            accuracyTotalRef.current += 1;
            const tipIndexMap = { index: 8, middle: 12, ring: 16, pinky: 20 };
            const lm = curLandmarks[tipIndexMap[snap.starTargetFinger]];
            const starStart = lm
              ? projectCameraNormToStagePx(lm, coverTransform)
              : { x: stageW * 0.5, y: stageH * 0.45 };
            const jarL = getStarJarLayout(stageW, stageH, activeInsets);
            flyingStarsRef.current.push({
              startX: starStart.x,
              startY: starStart.y - 24,
              endX: jarL.jarX,
              endY: jarL.jarY,
              progress: 0,
            });
            setStarStep('SEPARATE_FINGERS');
            completeRepetition(jarL.jarX, jarL.jarY);
          }
        } else if (snap.starStep === 'SEPARATE_FINGERS' && curDist >= effectiveOppThresh + 0.1) {
          const order: Array<'index' | 'middle' | 'ring' | 'pinky'> =
            snap.selectedLevel === 3
              ? ['index', 'ring', 'middle', 'pinky']
              : ['index', 'middle', 'ring', 'pinky'];
          const nextFinger = order[(order.indexOf(snap.starTargetFinger) + 1) % order.length];
          setStarTargetFinger(nextFinger);
          setStarStep('TOUCH_TARGET');
        }
      } else if (snap.activityId === 'fruit_collector') {
        const fruitL = getFruitStageLayout(stageW, stageH, activeInsets);
        const avgFingerCurl =
          (curFeatures.indexCurl +
            curFeatures.middleCurl +
            curFeatures.ringCurl +
            curFeatures.pinkyCurl) /
          4;
        maxFsrPeakRef.current = Math.max(
          maxFsrPeakRef.current,
          curFsr.normalizedPct,
          Math.round(avgFingerCurl * 100)
        );

        const closeCurlThreshold = Math.min(0.66, 0.5 + lvl.extensionOffset * 0.65);
        const closeSpreadThreshold = Math.max(0.32, 0.44 - lvl.extensionOffset * 0.35);
        const openSpreadThreshold = Math.max(0.46, Math.min(0.64, effectiveOpenTarget - 0.16));

        const handSqueezed =
          avgFingerCurl >= closeCurlThreshold || curFeatures.fingerSpread <= closeSpreadThreshold;
        const handOpened =
          curFeatures.fingerSpread >= openSpreadThreshold && avgFingerCurl <= 0.44;

        if (snap.fruitState === 'ON_TREE') {
          if (checkHold('fruit_pick', handSqueezed)) {
            accuracyHitsRef.current += 1;
            accuracyTotalRef.current += 1;
            setFruitState('HOLDING');
            if (snap.audioEnabled) playSoftCue();
            spawnBurst(animStateRef.current.fruitX, animStateRef.current.fruitY, '#FDE047', 10);
          }
        } else if (snap.fruitState === 'HOLDING') {
          if (checkHold('fruit_drop', handOpened)) {
            accuracyHitsRef.current += 1;
            accuracyTotalRef.current += 1;
            setFruitState('ON_TREE');
            const dropX = animStateRef.current.fruitX;
            const dropY = animStateRef.current.fruitY;
            droppingFruitsRef.current.push({
              x: dropX,
              y: dropY,
              vx: (fruitL.basketX - dropX) * 0.085,
              vy: 2.4,
            });
            completeRepetition(fruitL.basketX, fruitL.basketY - 12);
          }
        }
      } else if (snap.activityId === 'seed_plantation') {
        const isPinching = curFeatures.thumbIndexDistance <= effectivePinchThresh;
        const seedL = getSeedGardenLayout(snap.targetReps, stageW, stageH, activeInsets);
        const rawPointer =
          curLandmarks.length >= 9
            ? {
                x: (curLandmarks[4].x + curLandmarks[8].x) / 2,
                y: (curLandmarks[4].y + curLandmarks[8].y) / 2,
              }
            : curFeatures.palmCenter;
        const pointerStage = projectCameraNormToStagePx(rawPointer, coverTransform);
        const pointerCanvasX = pointerStage.x;
        const pointerCanvasY = pointerStage.y;

        const distToDish = Math.hypot(pointerCanvasX - seedL.dishX, pointerCanvasY - seedL.dishY);
        const spots = seedL.spots;
        const usedSet = new Set(snap.plantedSpots.map((s) => s.spotIndex));
        const effectiveSnapPx = lvl.seedSnapPx * seedL.snapScale;

        if (
          snap.seedState === 'AT_TRAY' &&
          isPinching &&
          (distToDish < seedL.pickupRadius ||
            (seedL.pickupLeftZoneX > 0 && pointerCanvasX < seedL.pickupLeftZoneX))
        ) {
          accuracyHitsRef.current += 1;
          accuracyTotalRef.current += 1;
          setSeedState('CARRYING');
          setSeedOverSpot(false);
          setSeedFeedback(null);
          if (snap.audioEnabled) playSoftCue();
        } else if (snap.seedState === 'CARRYING') {
          let bestIdx = -1;
          let bestDist = Infinity;
          spots.forEach((sp, idx) => {
            if (usedSet.has(idx)) return;
            const d = Math.hypot(pointerCanvasX - sp.x, pointerCanvasY - sp.y);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = idx;
            }
          });

          if (!isPinching && curFeatures.thumbIndexDistance > effectivePinchThresh + 0.08) {
            setSeedState('AT_TRAY');
            setSeedOverSpot(false);
            if (bestIdx >= 0 && bestDist <= effectiveSnapPx) {
              accuracyHitsRef.current += 1;
              accuracyTotalRef.current += 1;
              const hit = spots[bestIdx];
              setPlantedSpots((prev) => [...prev, { spotIndex: bestIdx, plantedAt: Date.now() }]);
              setSeedFeedback(null);
              completeRepetition(hit.x, hit.y);
            } else {
              accuracyTotalRef.current += 1;
              setSeedFeedback('Release closer inside a highlighted soil spot to plant');
            }
          } else {
            const enterSpot = bestIdx >= 0 && bestDist <= effectiveSnapPx;
            const leaveSpot = bestIdx < 0 || bestDist > effectiveSnapPx + 16;
            if (!snap.seedOverSpot && enterSpot) {
              setSeedOverSpot(true);
            } else if (snap.seedOverSpot && leaveSpot) {
              setSeedOverSpot(false);
            }
          }
        }
      } else if (snap.activityId === 'water_garden') {
        const waterL = getWaterGardenLayout(stageW, stageH, activeInsets);
        const targetRom = Math.max(10, (snap.targetWristRomDeg || 24) + lvl.wristRomOffsetDeg);
        const neutralRom = Math.max(10, targetRom * 0.45);
        const inPourZone = Math.abs(curImu.roll) >= targetRom;

        const anim = animStateRef.current;
        if (curImu.roll > 6) anim.canFacing = 1;
        else if (curImu.roll < -6) anim.canFacing = -1;

        const projectedPalm = projectCameraNormToStagePx(curFeatures.palmCenter, coverTransform);
        const fallbackSpoutX = Math.max(waterL.canMinX, Math.min(waterL.canMaxX, projectedPalm.x));
        const spoutDropX = Number.isFinite(anim.spoutX) ? anim.spoutX : fallbackSpoutX;

        let closestIdx = 0;
        let closestDist = Infinity;
        waterL.pots.forEach((pot, idx) => {
          const d = Math.abs(spoutDropX - pot.x);
          if (d < closestDist) {
            closestDist = d;
            closestIdx = idx;
          }
        });

        if (aimedPlantIdxRef.current !== closestIdx) {
          aimedPlantIdxRef.current = closestIdx;
          setAimedPlantIdx(closestIdx);
        }

        const alreadyWatered = snap.wateredPlants.includes(closestIdx);
        const l3TargetIdx = WATER_L3_ORDER[snap.wateredPlants.length] ?? -1;
        const matchesOrder = snap.selectedLevel !== 3 || closestIdx === l3TargetIdx;
        const baseAimWindow = snap.selectedLevel === 3 ? 64 : snap.selectedLevel === 2 ? 70 : 78;
        const aimWindow = Math.max(40, baseAimWindow * waterL.aimWindowScale);

        if (snap.waterStep === 'RETURN_NEUTRAL') {
          waterFillRef.current = plantHydrationRef.current[closestIdx] || 0;
          if (Math.abs(curImu.roll) <= neutralRom) {
            setWaterStep('WATER_PLANT');
          }
        } else if (inPourZone) {
          accuracyTotalRef.current += 1;
          if (!alreadyWatered && matchesOrder && closestDist <= aimWindow) {
            accuracyHitsRef.current += 1;
            const nextHydration = Math.min(100, plantHydrationRef.current[closestIdx] + lvl.waterFillPerTick);
            plantHydrationRef.current[closestIdx] = nextHydration;
            waterFillRef.current = nextHydration;

            if (nextHydration >= 100) {
              const pot = waterL.pots[closestIdx];
              const bloomY = waterL.soilTopY - 38;
              setWateredPlants((prev) => (prev.includes(closestIdx) ? prev : [...prev, closestIdx]));
              spawnBurst(pot.x, bloomY, pot.petalColor, 18);
              if (repsDoneRef.current + 1 < sessionTargetRepsRef.current) {
                setWaterStep('RETURN_NEUTRAL');
              }
              completeRepetition(pot.x, bloomY);
            }
          } else {
            waterFillRef.current = plantHydrationRef.current[closestIdx] || 0;
          }
        } else {
          waterFillRef.current = plantHydrationRef.current[closestIdx] || 0;
        }
      } else if (snap.activityId === 'musical_fingers') {
        const chimeL = getWindChimeLayout(stageW, stageH, activeInsets);
        const curlMap: Record<'thumb' | 'index' | 'middle' | 'ring' | 'pinky', number> = {
          thumb: curFeatures.thumbCurl,
          index: curFeatures.indexCurl,
          middle: curFeatures.middleCurl,
          ring: curFeatures.ringCurl,
          pinky: curFeatures.pinkyCurl,
        };
        const order: Array<'thumb' | 'index' | 'middle' | 'ring' | 'pinky'> =
          snap.selectedLevel === 3
            ? ['index', 'ring', 'thumb', 'pinky', 'middle']
            : ['thumb', 'index', 'middle', 'ring', 'pinky'];
        const activeCurl = curlMap[snap.activeNoteFinger];

        if (snap.noteStep === 'MOVE_FINGER') {
          const hitCurl = activeCurl >= lvl.curlThreshold;
          if (!hitCurl) {
            const wrongCurled = order.some(
              (f) => f !== snap.activeNoteFinger && curlMap[f] >= lvl.curlThreshold
            );
            if (wrongCurled && nowMs - wrongActionDebounceRef.current > 550) {
              wrongActionDebounceRef.current = nowMs;
              accuracyTotalRef.current += 1;
            }
          }
          if (checkHold(`note_${snap.activeNoteFinger}`, hitCurl)) {
            accuracyHitsRef.current += 1;
            accuracyTotalRef.current += 1;
            const noteInfo = FINGER_NOTE_FREQUENCIES[snap.activeNoteFinger];
            if (snap.audioEnabled) playChime(noteInfo.freq, 0.38, 0.14);

            const idx = (['thumb', 'index', 'middle', 'ring', 'pinky'] as const).indexOf(snap.activeNoteFinger);
            const chimeX = chimeL.chimeXs[idx];
            chimeSwingRef.current[idx] = 0.3;
            chimeGlowRef.current[idx] = 1;
            chimeRipplesRef.current.push({
              x: chimeX,
              y: chimeL.rippleY,
              radius: 16,
              alpha: 0.95,
            });

            const nextStep: MelodyStep = {
              finger: snap.activeNoteFinger,
              note: noteInfo.note,
              freq: noteInfo.freq,
            };
            const updatedMelody = [...melodyRef.current, nextStep];
            melodyRef.current = updatedMelody;
            setMelodyNotes(updatedMelody);

            if (repsDoneRef.current + 1 >= sessionTargetRepsRef.current && snap.audioEnabled) {
              updatedMelody.forEach((m, i) => {
                window.setTimeout(() => playChime(m.freq, 0.24, 0.1), 260 + i * 165);
              });
            }

            setNoteStep('RELAX_FINGER');
            completeRepetition(chimeX, chimeL.rippleY);
          }
        } else if (snap.noteStep === 'RELAX_FINGER' && activeCurl <= 0.28) {
          const next = order[(order.indexOf(snap.activeNoteFinger) + 1) % order.length];
          setActiveNoteFinger(next);
          setNoteStep('MOVE_FINGER');
        }
      } else if (snap.activityId === 'windmill_garden') {
        const wm = windmillRef.current;
        const projWristPx =
          curLandmarks.length >= 21
            ? projectCameraNormToStagePx(curLandmarks[0], coverTransform)
            : undefined;
        const projTipPx =
          curLandmarks.length >= 21
            ? projectCameraNormToStagePx(curLandmarks[8], coverTransform)
            : undefined;
        const step = stepWindmillGarden(
          wm,
          curLandmarks,
          dtSec,
          stageW,
          stageH,
          snap.targetReps,
          snap.calibration.calibratedWristSpot,
          {
            insets: activeInsets,
            projectedWristPx: projWristPx,
            projectedTipPx: projTipPx,
          }
        );
        windmillWristPxRef.current = step.wristPx;
        windmillTipPxRef.current = step.tipPx;
        const nextWmActive = Math.abs(wm.netCircleAngleRad) > 0.12;
        setWindmillActive((prev) => (prev === nextWmActive ? prev : nextWmActive));

        if (step.wristOutOfBounds) {
          if (windmillWristOutSinceRef.current === null) {
            windmillWristOutSinceRef.current = nowMs;
          } else if (nowMs - windmillWristOutSinceRef.current >= 250) {
            windmillWristOutSinceRef.current = null;
            accuracyTotalRef.current += 1;
            needsReadyRecoveryRef.current = true;
            setNeedsReadyRecovery(true);
            setGameState('PAUSED');
            setPauseReason('wrist_out_of_zone');
          }
        } else {
          windmillWristOutSinceRef.current = null;
        }

        if (step.turnCompleted) {
          windmillTurnSeqRef.current += 1;
          setWindmillBriefCue({ text: WINDMILL_TURN_COMPLETE_CUE, seq: windmillTurnSeqRef.current });
          if (windmillBriefTimerRef.current !== null) {
            window.clearTimeout(windmillBriefTimerRef.current);
          }
          windmillBriefTimerRef.current = window.setTimeout(() => {
            setWindmillBriefCue(null);
            windmillBriefTimerRef.current = null;
          }, 1800);
          for (let i = 0; i < step.turnsDelta; i++) {
            accuracyHitsRef.current += 1;
            accuracyTotalRef.current += 1;
            completeRepetition(step.hubPx.x, step.hubPx.y, 1600);
          }
        }
      } else if (snap.activityId === 'catch_fireflies') {
        const ff = fireflyRef.current;
        const reachCfg = computeFireflyReachConfig({
          calibration: snap.calibration,
          targetExtensionPct: snap.targetExtensionPct,
          palmScale: curFeatures.palmScale,
          adaptiveSizeMultiplier: snap.adaptive.targetSizeMultiplier,
          stageMinDim: Math.min(stageW, stageH),
        });
        const palmPx = projectCameraNormToStagePx(curFeatures.palmCenter, coverTransform);
        const step = stepCatchFireflies(ff, {
          normalizedOpen: calibratedOpenRatio,
          palmPx,
          handDetected: curFeatures.handDetected,
          dtSec,
          canvasW: stageW,
          canvasH: stageH,
          catchRadiusPx: reachCfg.catchRadiusPx,
          flightSpeedScale: reachCfg.flightSpeedScale,
          insets: activeInsets,
        });

        const nextFfCue = getCatchFirefliesCue(ff);
        setFireflyCue((prev) => (prev === nextFfCue ? prev : nextFfCue));
        const anyInReach = ff.fireflies.some((f) => f.status === 'flying' && f.inReach);
        setFireflyInReach((prev) => (prev === anyInReach ? prev : anyInReach));

        if (step.enteredReach && snap.audioEnabled) {
          playSoftCue();
        }
        if (step.closedOnEmpty) {
          accuracyTotalRef.current += 1;
        }
        if (step.catchCompleted) {
          accuracyHitsRef.current += 1;
          accuracyTotalRef.current += 1;
          const lanternPos = getFireflyLanternPosition(stageW, stageH, activeInsets);
          completeRepetition(lanternPos.x, lanternPos.y, step.allCaught ? 2200 : 550);
        }
      } else if (snap.activityId === 'dragon_egg_rescue') {
        const dr = dragonRef.current;
        const palmPx = projectCameraNormToStagePx(curFeatures.palmCenter, coverTransform);
        const step = stepDragonEggRescue(dr, {
          handDetected: curFeatures.handDetected,
          trackingConfidence: curFeatures.trackingConfidence,
          normalizedOpen: calibratedOpenRatio,
          palmCenterMirroredX: palmPx.x,
          palmCenterY: palmPx.y,
          palmScale: curFeatures.palmScale,
          imu: curImu,
          calibratedWristSpot: snap.calibration.calibratedWristSpot,
          targetWristRomDeg: snap.targetWristRomDeg || 24,
          targetRescues: snap.targetReps,
          dtSec,
          canvasW: stageW,
          canvasH: stageH,
          insets: activeInsets,
        });

        const nextCue = getDragonEggCue(dr);
        setDragonCue((prev) => (prev === nextCue ? prev : nextCue));
        setDragonPhase((prev) => (prev === dr.phase ? prev : dr.phase));
        setDragonAligned((prev) => (prev === dr.alignedOverNet ? prev : dr.alignedOverNet));

        if ((step.eggSettledOnPalm || step.releasedFromPalm) && snap.audioEnabled) {
          playSoftCue();
        }
        if (step.droppedEarly) {
          accuracyTotalRef.current += 1;
        }
        if (step.rescueLanded) {
          accuracyHitsRef.current += 1;
          accuracyTotalRef.current += 1;
          completeRepetition(dr.netX, dr.netY, step.startedHatching ? 2300 : 550);
        }
      } else if (snap.activityId === 'turn_garden_tap') {
        const step = stepTurnGardenTap(gardenTapRef.current, {
          handDetected: curFeatures.handDetected,
          trackingConfidence: curFeatures.trackingConfidence,
          indexCurl: curFeatures.indexCurl,
          middleCurl: curFeatures.middleCurl,
          ringCurl: curFeatures.ringCurl,
          pinkyCurl: curFeatures.pinkyCurl,
          fingerSpread: curFeatures.fingerSpread,
          imuRollDeg: curImu.roll,
          targetWristRomDeg: snap.targetWristRomDeg || 24,
          dtSec,
        });
        setLevel2Cue((prev) => (prev === step.cue ? prev : step.cue));
        const nextTapPhase = gardenTapRef.current.phase;
        setTapPhase((prev) => (prev === nextTapPhase ? prev : nextTapPhase));

        if ((step.grippedTap || step.tapLatchedOpen || step.finalFlowerBloomed) && snap.audioEnabled) {
          playSoftCue();
        }
        if (step.releasedEarly) {
          accuracyTotalRef.current += 1;
        }
        if (step.cycleCompleted) {
          accuracyHitsRef.current += 1;
          accuracyTotalRef.current += 1;
          const tapBurstX = activeInsets ? Math.round(stageW * 0.22) : 128;
          const tapBurstY = activeInsets ? Math.round(activeInsets.top + 88) : 174;
          completeRepetition(tapBurstX, tapBurstY, 550);
        }
      } else if (snap.activityId === 'unlock_garden_door') {
        const rawPinch =
          curLandmarks.length >= 9
            ? {
                x: (curLandmarks[4].x + curLandmarks[8].x) / 2,
                y: (curLandmarks[4].y + curLandmarks[8].y) / 2,
              }
            : curFeatures.palmCenter;
        const pinchMidPx = projectCameraNormToStagePx(rawPinch, coverTransform);
        const step = stepUnlockGardenDoor(gardenDoorRef.current, {
          handDetected: curFeatures.handDetected,
          trackingConfidence: curFeatures.trackingConfidence,
          pinchMidMirroredPx: pinchMidPx,
          thumbIndexDistance: curFeatures.thumbIndexDistance,
          pinchThreshold: effectivePinchThresh,
          landmarks: curLandmarks,
          palmScale: curFeatures.palmScale,
          imu: curImu,
          targetWristRomDeg: snap.targetWristRomDeg || 24,
          dtSec,
          canvasW: stageW,
          canvasH: stageH,
          insets: activeInsets,
        });
        setLevel2Cue((prev) => (prev === step.cue ? prev : step.cue));
        const nextDoorPhase = gardenDoorRef.current.phase;
        setDoorPhase((prev) => (prev === nextDoorPhase ? prev : nextDoorPhase));

        if ((step.keyPickedUp || step.keySeatedInLock) && snap.audioEnabled) {
          playSoftCue();
        }
        if (step.returnedToHook) {
          accuracyTotalRef.current += 1;
        }
        if (step.doorUnlocked) {
          accuracyHitsRef.current += 1;
          accuracyTotalRef.current += 1;
          completeRepetition(gardenDoorRef.current.lockX, gardenDoorRef.current.lockY, 700);
        }
      } else if (snap.activityId === 'rake_garden_path') {
        const step = stepRakeGardenPath(rakePathRef.current, {
          handDetected: curFeatures.handDetected,
          trackingConfidence: curFeatures.trackingConfidence,
          indexCurl: curFeatures.indexCurl,
          middleCurl: curFeatures.middleCurl,
          ringCurl: curFeatures.ringCurl,
          pinkyCurl: curFeatures.pinkyCurl,
          fingerSpread: curFeatures.fingerSpread,
          calibration: snap.calibration,
          targetExtensionPct: snap.targetExtensionPct,
          dtSec,
        });
        setLevel2Cue((prev) => (prev === step.cue ? prev : step.cue));
        const nextRakePhase = rakePathRef.current.phase;
        setRakePhase((prev) => (prev === nextRakePhase ? prev : nextRakePhase));

        if ((step.reachedLeaves || step.gatheredLeaves) && snap.audioEnabled) {
          playSoftCue();
        }
        if (step.emptySweep) {
          accuracyTotalRef.current += 1;
        }
        if (step.pileCollected) {
          accuracyHitsRef.current += 1;
          accuracyTotalRef.current += 1;
          const rakeBurstX = activeInsets ? Math.round(activeInsets.left + 86) : 118;
          const rakeBurstY = activeInsets ? Math.round(stageH - activeInsets.bottom - 64) : 342;
          completeRepetition(rakeBurstX, rakeBurstY, 600);
        }
      }
    }, 50);

    return () => window.clearInterval(id);
  }, [landmarksRef, handFeaturesRef, imuRef, fsrRef, spawnBurst, completeRepetition]);

  // 60fps Canvas Renderer + Live DOM Meter Updates (zero React re-renders per frame!)
  useEffect(() => {
    let rafId = 0;
    let prevRenderMs = performance.now();

    const renderFrame = (timeMs: number) => {
      const dt60 = Math.max(0.008, Math.min(0.05, (timeMs - prevRenderMs) / 1000));
      prevRenderMs = timeMs;
      const snap = stateMirrorRef.current;
      const curLandmarks = landmarksRef.current;
      const curFeatures = handFeaturesRef.current;
      const curImu = imuRef.current;

      // Smooth 60fps windmill sail spin using computed bladeVel (zero spin when stationary)
      if (snap.activityId === 'windmill_garden' && snap.gameState === 'PLAYING') {
        windmillVisualAngleRef.current += windmillRef.current.bladeVelRadPerSec * dt60;
      }

      // Update live Wrist Movement DOM HUD cleanly at 60fps
      if (wristDegTextRef.current) {
        if (!curFeatures.handDetected) {
          wristDegTextRef.current.textContent = 'Show wrist';
        } else {
          const sign = curImu.roll > 0 ? '+' : '';
          wristDegTextRef.current.textContent = `${sign}${curImu.roll.toFixed(0)}°`;
        }
      }
      if (wristNeedleRef.current) {
        const posPct = Math.max(6, Math.min(94, 50 + (curImu.roll / 50) * 44));
        wristNeedleRef.current.style.left = `${posPct}%`;
      }

      // Update Grow a Flower live open-hand meter at 60fps
      if (snap.activityId === 'magic_flower') {
        const effTarget = Math.max(
          0.42,
          snap.calibration.openHandTargetSpread + snap.adaptive.requiredExtensionOffset + snap.levelCfg.extensionOffset
        );
        const pct = Math.min(100, Math.max(0, Math.round((curFeatures.fingerSpread / effTarget) * 100)));
        if (flowerOpenBarRef.current) {
          flowerOpenBarRef.current.style.width = `${pct}%`;
        }
        if (flowerOpenPctRef.current) {
          flowerOpenPctRef.current.textContent = `${pct}%`;
        }
      }

      // Update Water Plants live fill meter at 60fps
      if (snap.activityId === 'water_garden' && waterMeterBarRef.current) {
        waterMeterBarRef.current.style.width = `${Math.round(waterFillRef.current)}%`;
      }

      // Update Level 2 live Phase Status Bar meter at 60fps
      if (isLevel2Activity(snap.activityId)) {
        let pct = 0;
        if (snap.activityId === 'turn_garden_tap') {
          const tp = gardenTapRef.current;
          if (tp.phase === 'GRIP_TO_OPEN' || tp.phase === 'GRIP_TO_CLOSE') {
            pct = Math.min(100, Math.max(0, Math.round((tp.gripRatio / 0.5) * 100)));
          } else if (tp.phase === 'TWIST_TO_OPEN') {
            pct = Math.round(tp.tapOpenRatio * 100);
          } else if (tp.phase === 'BLOOMING') {
            pct = Math.round(tp.bloomProgress * 100);
          } else if (tp.phase === 'TWIST_TO_CLOSE') {
            pct = Math.round((1 - tp.tapOpenRatio) * 100);
          } else {
            pct = 100;
          }
        } else if (snap.activityId === 'unlock_garden_door') {
          const dr = gardenDoorRef.current;
          if (dr.phase === 'TURN_TO_UNLOCK' || dr.phase === 'DOOR_OPENING') {
            pct = Math.round(dr.keyTurnProgress * 100);
          } else if (dr.phase === 'CARRY_TO_LOCK') {
            const dist = Math.hypot(dr.keyX + 30 - dr.lockX, dr.keyY - dr.lockY);
            pct = Math.min(100, Math.max(0, Math.round((1 - dist / 340) * 100)));
          } else {
            pct = dr.isPinchingVisual ? 40 : 0;
          }
        } else if (snap.activityId === 'rake_garden_path') {
          const rk = rakePathRef.current;
          if (rk.phase === 'CURL_GATHER') {
            pct = Math.round(rk.gatherProgress01 * 100);
          } else if (rk.phase === 'OPEN_COLLECT' || rk.phase === 'DEPOSITING') {
            pct = 100;
          } else {
            pct = Math.round(rk.rakeReach01 * 100);
          }
        }
        if (level2MeterBarRef.current) {
          level2MeterBarRef.current.style.width = `${pct}%`;
        }
        if (level2MeterPctRef.current) {
          level2MeterPctRef.current.textContent = `${pct}%`;
        }
      }

      // Update Level 3 live Phase Status Bar meter at 60fps
      if (isLevel3Activity(snap.activityId)) {
        let pct = 0;
        if (snap.activityId === 'windmill_garden') {
          pct = Math.min(100, Math.max(0, Math.round((Math.abs(windmillRef.current.netCircleAngleRad) / (Math.PI * 2)) * 100)));
        } else if (snap.activityId === 'catch_fireflies') {
          pct = Math.min(100, Math.max(0, Math.round(fireflyRef.current.openRatio * 100)));
        } else if (snap.activityId === 'dragon_egg_rescue') {
          const dr = dragonRef.current;
          if (dr.phase === 'REACH_EGG') {
            pct = 0;
          } else if (dr.alignedOverNet || dr.phase === 'LANDED' || dr.phase === 'HATCHING') {
            pct = 100;
          } else {
            pct = Math.min(100, Math.max(0, Math.round((1 - Math.abs(dr.eggX - dr.netX) / 260) * 100)));
          }
        }
        if (level3MeterBarRef.current) {
          level3MeterBarRef.current.style.width = `${pct}%`;
        }
        if (level3MeterPctRef.current) {
          level3MeterPctRef.current.textContent = `${pct}%`;
        }
      }

      // Update live Accuracy % & Smoothness % HUD at 60fps across all levels
      if (accuracyTextRef.current) {
        const liveAcc =
          accuracyTotalRef.current > 0
            ? Math.min(100, Math.max(0, Math.round((accuracyHitsRef.current / accuracyTotalRef.current) * 100)))
            : 100;
        accuracyTextRef.current.textContent = `Accuracy ${liveAcc}%`;
      }
      if (smoothnessTextRef.current) {
        smoothnessTextRef.current.textContent = `Smoothness ${curImu.smoothnessScore}%`;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const stageM = stageMetricsRef.current;
          const w = stageM.width;
          const h = stageM.height;
          const dpr = stageM.dpr;
          const activeInsets = stageM.insets;
          const vidW = videoElRef.current?.videoWidth || DESKTOP_STAGE_W;
          const vidH = videoElRef.current?.videoHeight || DESKTOP_STAGE_H;
          const coverTransform = computeVideoCoverTransform(vidW, vidH, w, h);
          const t = timeMs / 1000;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);

          const toPx = (lm: NormalizedLandmark) => projectCameraNormToStagePx(lm, coverTransform);

          // Draw unified AR 21-landmark hand skeleton + fingertip & wrist markers across Levels 1, 2, and 3
          if (curLandmarks.length >= 21) {
            const highlightedTipIdx =
              snap.activityId === 'collect_stars'
                ? { index: 8, middle: 12, ring: 16, pinky: 20 }[snap.starTargetFinger]
                : snap.activityId === 'musical_fingers'
                ? { thumb: 4, index: 8, middle: 12, ring: 16, pinky: 20 }[snap.activeNoteFinger]
                : snap.activityId === 'windmill_garden'
                ? 8
                : -1;

            ctx.save();
            ctx.strokeStyle = 'rgba(250, 247, 240, 0.82)';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            for (const [a, b] of HAND_CONNECTIONS) {
              const pa = toPx(curLandmarks[a]);
              const pb = toPx(curLandmarks[b]);
              ctx.beginPath();
              ctx.moveTo(pa.x, pa.y);
              ctx.lineTo(pb.x, pb.y);
              ctx.stroke();
            }

            // Wrist movement pivot indicator + tilt axis line for wrist-oriented games
            if (
              snap.activityId === 'water_garden' ||
              snap.activityId === 'turn_garden_tap' ||
              snap.activityId === 'windmill_garden' ||
              snap.activityId === 'dragon_egg_rescue'
            ) {
              const wristPx = toPx(curLandmarks[0]);
              const middleMcpPx = toPx(curLandmarks[9]);
              const tapGripped =
                (snap.activityId === 'turn_garden_tap' && gardenTapRef.current.isGrippingTap) ||
                (snap.activityId === 'dragon_egg_rescue' && dragonRef.current.alignedOverNet);
              ctx.strokeStyle = tapGripped ? '#FACC15' : '#5EEAD4';
              ctx.lineWidth = 2.5;
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              ctx.moveTo(wristPx.x, wristPx.y);
              ctx.lineTo(middleMcpPx.x, middleMcpPx.y);
              ctx.stroke();
              ctx.setLineDash([]);

              ctx.beginPath();
              ctx.arc(wristPx.x, wristPx.y, 12, 0, Math.PI * 2);
              ctx.fillStyle = tapGripped ? 'rgba(250, 204, 21, 0.28)' : 'rgba(45, 212, 191, 0.25)';
              ctx.fill();
              ctx.strokeStyle = tapGripped ? '#FACC15' : '#5EEAD4';
              ctx.lineWidth = 2.5;
              ctx.stroke();
            }

            // Thumb-index pinch connector for Unlock the Garden Door
            if (snap.activityId === 'unlock_garden_door') {
              const thumbPt = toPx(curLandmarks[4]);
              const indexPt = toPx(curLandmarks[8]);
              ctx.setLineDash([4, 4]);
              ctx.strokeStyle = gardenDoorRef.current.isPinchingVisual ? '#4ADE80' : '#FACC15';
              ctx.lineWidth = 2.8;
              ctx.beginPath();
              ctx.moveTo(thumbPt.x, thumbPt.y);
              ctx.lineTo(indexPt.x, indexPt.y);
              ctx.stroke();
              ctx.setLineDash([]);
            }

            // Fingertip markers
            for (const idx of [4, 8, 12, 16, 20]) {
              const p = toPx(curLandmarks[idx]);
              const isHighlighted =
                idx === highlightedTipIdx ||
                (snap.activityId === 'unlock_garden_door' && (idx === 4 || idx === 8)) ||
                (snap.activityId === 'turn_garden_tap' &&
                  idx !== 4 &&
                  gardenTapRef.current.isGrippingTap) ||
                (snap.activityId === 'rake_garden_path' && idx !== 4) ||
                (snap.activityId === 'catch_fireflies' &&
                  fireflyRef.current.handReadyOpen &&
                  fireflyRef.current.openRatio > 0.34);
              if (isHighlighted) {
                const pulse = 12 + Math.sin(t * 5) * 2.5;
                ctx.beginPath();
                ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(250, 204, 21, 0.26)';
                ctx.fill();
                ctx.strokeStyle = '#FACC15';
                ctx.lineWidth = 2.2;
                ctx.stroke();
              }
              ctx.beginPath();
              ctx.arc(p.x, p.y, isHighlighted ? 7 : 4.5, 0, Math.PI * 2);
              ctx.fillStyle = isHighlighted ? '#FACC15' : idx === 4 ? '#EAB308' : '#FAF7F0';
              ctx.fill();
              ctx.strokeStyle = isHighlighted ? '#92400E' : '#2E6B47';
              ctx.lineWidth = isHighlighted ? 2 : 1.5;
              ctx.stroke();
            }
            ctx.restore();
          }

          const scaleFactor = snap.adaptive.targetSizeMultiplier * snap.levelCfg.targetSizeMultiplier;
          const anim = animStateRef.current;

          // --- SCENE 1: GROW A FLOWER (Gamified 2D Casual Blossom + Smiling Center) ---
          if (snap.activityId === 'magic_flower') {
            const flowerL = getFlowerStageLayout(w, h, activeInsets);
            const effOpenTarget = Math.max(
              0.42,
              snap.calibration.openHandTargetSpread + snap.adaptive.requiredExtensionOffset + snap.levelCfg.extensionOffset
            );
            const targetBloom =
              snap.flowerStage === 'BLOOMED_WAIT_CLOSE'
                ? 1.0
                : Math.min(1.0, Math.max(0.12, curFeatures.fingerSpread / effOpenTarget));
            anim.bloom = lerp(anim.bloom, targetBloom, 0.16);

            // Stylized game grass & garden terrace ledge
            const shelfY = flowerL.shelfY;
            ctx.fillStyle = '#3B6E47';
            ctx.beginPath();
            ctx.roundRect(flowerL.shelfX, shelfY - 8, flowerL.shelfW, 18, 9);
            ctx.fill();
            const shelfGrad = ctx.createLinearGradient(0, shelfY, 0, shelfY + flowerL.shelfH);
            shelfGrad.addColorStop(0, '#8D5B39');
            shelfGrad.addColorStop(1, '#583721');
            ctx.fillStyle = shelfGrad;
            ctx.beginPath();
            ctx.roundRect(flowerL.shelfX, shelfY, flowerL.shelfW, flowerL.shelfH, 14);
            ctx.fill();
            ctx.strokeStyle = '#1E2420';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Grow one persistent blooming flower on the terrace for every point counted
            const grownCount = Math.max(0, snap.repsDone);
            while (grownFlowerProgressRef.current.length < grownCount) {
              grownFlowerProgressRef.current.push(0.02);
            }
            if (grownFlowerProgressRef.current.length > grownCount) {
              grownFlowerProgressRef.current.length = grownCount;
            }

            const flowerSlots: Array<{ xRatio: number; stemH: number; lean: number }> = [
              { xRatio: 0.28, stemH: 78, lean: -5 },
              { xRatio: 0.72, stemH: 82, lean: 5 },
              { xRatio: 0.19, stemH: 68, lean: -7 },
              { xRatio: 0.81, stemH: 72, lean: 7 },
              { xRatio: 0.11, stemH: 60, lean: -4 },
              { xRatio: 0.89, stemH: 62, lean: 4 },
              { xRatio: 0.35, stemH: 92, lean: -3 },
              { xRatio: 0.65, stemH: 90, lean: 3 },
              { xRatio: 0.235, stemH: 84, lean: -6 },
              { xRatio: 0.765, stemH: 86, lean: 6 },
              { xRatio: 0.15, stemH: 74, lean: -5 },
              { xRatio: 0.85, stemH: 76, lean: 5 },
            ];
            const flowerPalettes: Array<{ outer: string; inner: string; center: string }> = [
              { outer: '#FB7185', inner: '#FFE4E6', center: '#FACC15' },
              { outer: '#F59E0B', inner: '#FEF3C7', center: '#92400E' },
              { outer: '#A78BFA', inner: '#EDE9FE', center: '#FDE047' },
              { outer: '#F97316', inner: '#FFEDD5', center: '#FEF08A' },
              { outer: '#38BDF8', inner: '#E0F2FE', center: '#FACC15' },
              { outer: '#EC4899', inner: '#FCE7F3', center: '#FDE047' },
            ];

            for (let fi = 0; fi < grownCount; fi++) {
              const prevProg = grownFlowerProgressRef.current[fi] ?? 0.02;
              const nextProg = Math.min(1, prevProg + 0.045);
              grownFlowerProgressRef.current[fi] = nextProg;

              // Smooth elastic ease-out for each newly sprouted flower
              const eased =
                nextProg >= 1
                  ? 1
                  : 1 - Math.pow(1 - nextProg, 3) + Math.sin(nextProg * Math.PI) * 0.08;

              const slot = flowerSlots[fi % flowerSlots.length];
              const pal = flowerPalettes[fi % flowerPalettes.length];
              const gScale = flowerL.grownScale;
              const baseX = flowerL.shelfX + flowerL.shelfW * slot.xRatio;
              const baseY = shelfY - 3;
              const gentleSway = Math.sin(t * 2.1 + fi * 1.3) * 2.6 * eased * gScale;
              const curStemH = slot.stemH * gScale * Math.min(1.06, eased);
              const tipX = baseX + slot.lean * eased * gScale + gentleSway;
              const tipY = baseY - curStemH;

              // Small soil mound at the base of each grown flower
              ctx.fillStyle = '#4B2E1B';
              ctx.beginPath();
              ctx.ellipse(baseX, baseY + 1, 13 * gScale, 5 * gScale, 0, 0, Math.PI * 2);
              ctx.fill();

              // Stem
              ctx.strokeStyle = '#1E2420';
              ctx.lineWidth = 6.5 * gScale;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(baseX, baseY);
              ctx.quadraticCurveTo(baseX + slot.lean * 0.4 * gScale, baseY - curStemH * 0.5, tipX, tipY);
              ctx.stroke();

              ctx.strokeStyle = '#47A863';
              ctx.lineWidth = 3.8 * gScale;
              ctx.stroke();

              // Paired botanical leaves along stem
              if (eased > 0.25) {
                const leafScale = Math.min(1, (eased - 0.25) / 0.55) * gScale;
                const drawSmallLeaf = (lx: number, ly: number, dir: number) => {
                  ctx.save();
                  ctx.translate(lx, ly);
                  ctx.rotate(dir * 0.55);
                  ctx.fillStyle = '#5FD17A';
                  ctx.strokeStyle = '#1E2420';
                  ctx.lineWidth = 1.6;
                  ctx.beginPath();
                  ctx.moveTo(0, 0);
                  ctx.quadraticCurveTo(dir * 9 * leafScale, -6 * leafScale, dir * 18 * leafScale, 0);
                  ctx.quadraticCurveTo(dir * 9 * leafScale, 6 * leafScale, 0, 0);
                  ctx.fill();
                  ctx.stroke();
                  ctx.restore();
                };
                drawSmallLeaf(baseX + slot.lean * 0.2 * gScale, baseY - curStemH * 0.36, -1);
                drawSmallLeaf(baseX + slot.lean * 0.35 * gScale, baseY - curStemH * 0.56, 1);
              }

              // Blooming flower head
              const headScale = Math.max(0.01, Math.min(1.08, (eased - 0.18) / 0.82)) * gScale;
              if (headScale > 0.05) {
                ctx.save();
                ctx.translate(tipX, tipY);
                ctx.scale(headScale, headScale);

                // Soft sunlit glow behind blossom
                const gRad = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
                gRad.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
                gRad.addColorStop(1, 'rgba(254, 240, 138, 0)');
                ctx.fillStyle = gRad;
                ctx.beginPath();
                ctx.arc(0, 0, 24, 0, Math.PI * 2);
                ctx.fill();

                for (let p = 0; p < 7; p++) {
                  const pa = (p * Math.PI * 2) / 7 + fi * 0.4;
                  ctx.save();
                  ctx.rotate(pa);
                  const pg = ctx.createLinearGradient(0, 0, 18, 0);
                  pg.addColorStop(0, pal.outer);
                  pg.addColorStop(1, pal.inner);
                  ctx.fillStyle = pg;
                  ctx.strokeStyle = '#1E2420';
                  ctx.lineWidth = 1.6;
                  ctx.beginPath();
                  ctx.ellipse(10.5, 0, 8.2, 5.1, 0, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.stroke();
                  ctx.restore();
                }

                ctx.fillStyle = pal.center;
                ctx.strokeStyle = '#1E2420';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
              }
            }

            const fScale = flowerL.scale;
            const potX = flowerL.potX;
            const potBottomY = flowerL.potBottomY;
            const soilTopY = flowerL.soilTopY;
            const sway = Math.sin(t * 1.6) * 3 * fScale;
            const stemRise = flowerL.minStemRise + anim.bloom * (flowerL.maxStemRise - flowerL.minStemRise);
            const headX = potX + sway;
            const headY = soilTopY - stemRise;

            const auraRadius = (56 + anim.bloom * 48) * fScale;
            const auraGrad = ctx.createRadialGradient(headX, headY, 8 * fScale, headX, headY, auraRadius);
            auraGrad.addColorStop(0, 'rgba(253, 224, 71, 0.44)');
            auraGrad.addColorStop(0.55, 'rgba(244, 114, 182, 0.2)');
            auraGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
            ctx.fillStyle = auraGrad;
            ctx.beginPath();
            ctx.arc(headX, headY, auraRadius, 0, Math.PI * 2);
            ctx.fill();

            // Target bloom progress ring
            ctx.save();
            ctx.strokeStyle = 'rgba(250, 247, 240, 0.36)';
            ctx.lineWidth = 5 * fScale;
            ctx.beginPath();
            ctx.arc(headX, headY, 58 * fScale, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = snap.flowerStage === 'BLOOMED_WAIT_CLOSE' ? '#FACC15' : '#4ADE80';
            ctx.lineWidth = 6 * fScale;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(headX, headY, 58 * fScale, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * anim.bloom);
            ctx.stroke();
            ctx.restore();

            // Crisp comic-inked stem
            ctx.strokeStyle = '#1E2420';
            ctx.lineWidth = 12 * fScale;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(potX, soilTopY + 4);
            ctx.quadraticCurveTo(potX - 9 * fScale + sway * 0.4, soilTopY - stemRise * 0.5, headX, headY);
            ctx.stroke();

            const stemGrad = ctx.createLinearGradient(potX - 5, soilTopY, potX + 5, headY);
            stemGrad.addColorStop(0, '#2E7D49');
            stemGrad.addColorStop(1, '#68D37E');
            ctx.strokeStyle = stemGrad;
            ctx.lineWidth = 7.5 * fScale;
            ctx.stroke();

            // Side bud
            const budBaseY = soilTopY - stemRise * 0.38;
            const budTipX = potX + 36 * fScale + sway * 0.35;
            const budTipY = budBaseY - 28 * fScale;
            ctx.strokeStyle = '#1E2420';
            ctx.lineWidth = 7 * fScale;
            ctx.beginPath();
            ctx.moveTo(potX + 2, budBaseY);
            ctx.quadraticCurveTo(potX + 20 * fScale, budBaseY - 12 * fScale, budTipX, budTipY);
            ctx.stroke();
            ctx.strokeStyle = '#47A863';
            ctx.lineWidth = 4 * fScale;
            ctx.stroke();

            ctx.save();
            ctx.translate(budTipX, budTipY);
            ctx.rotate(0.42);
            ctx.fillStyle = '#FB7185';
            ctx.strokeStyle = '#1E2420';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(0, -4 * fScale, 8 * fScale, 11.5 * fScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            const drawLeaf = (lx: number, ly: number, dir: number, size: number) => {
              ctx.save();
              ctx.translate(lx, ly);
              ctx.rotate(dir * 0.5);
              const lg = ctx.createLinearGradient(0, -size * 0.4, size, size * 0.4);
              lg.addColorStop(0, '#7CE28E');
              lg.addColorStop(1, '#338C52');
              ctx.fillStyle = lg;
              ctx.strokeStyle = '#1E2420';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.quadraticCurveTo(dir * size * 0.5, -size * 0.46, dir * size, 0);
              ctx.quadraticCurveTo(dir * size * 0.5, size * 0.42, 0, 0);
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            };

            if (anim.bloom > 0.18) {
              drawLeaf(potX - 2, soilTopY - stemRise * 0.34, -1, (26 + anim.bloom * 20) * fScale);
              drawLeaf(potX + 2, soilTopY - stemRise * 0.58, 1, (24 + anim.bloom * 18) * fScale);
            }

            drawTerracottaPot(ctx, potX, potBottomY, flowerL.potW, flowerL.potH, 0.35);

            // Vibrant cel-shaded cartoon petals with crisp dark ink outline
            const petalOpen = Math.max(0, (anim.bloom - 0.16) / 0.84);
            const petalSpread = (6 + petalOpen * 31) * fScale;
            const petalLen = (14 + petalOpen * 35) * scaleFactor * fScale;
            const petalW = (8 + petalOpen * 19) * scaleFactor * fScale;

            for (let i = 0; i < 8; i++) {
              const a = (i * Math.PI * 2) / 8 + t * 0.14;
              ctx.save();
              ctx.translate(headX, headY);
              ctx.rotate(a);
              const pg = ctx.createLinearGradient(0, 0, petalSpread + petalLen, 0);
              pg.addColorStop(0, '#E11D48');
              pg.addColorStop(0.55, '#FB7185');
              pg.addColorStop(1, '#FFE4E6');
              ctx.fillStyle = pg;
              ctx.beginPath();
              ctx.ellipse(petalSpread, 0, petalLen * 0.58, petalW * 0.58, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#1E2420';
              ctx.lineWidth = 2.2;
              ctx.stroke();
              ctx.restore();
            }

            if (petalOpen > 0.18) {
              for (let i = 0; i < 6; i++) {
                const a = (i * Math.PI * 2) / 6 + 0.35 - t * 0.1;
                ctx.save();
                ctx.translate(headX, headY);
                ctx.rotate(a);
                ctx.fillStyle = '#FDA4AF';
                ctx.beginPath();
                ctx.ellipse(petalSpread * 0.54, 0, petalLen * 0.38, petalW * 0.42, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#1E2420';
                ctx.lineWidth = 1.6;
                ctx.stroke();
                ctx.restore();
              }
            }

            // Cute cheerful smiling blossom center matching game card art
            const centerR = (11 + petalOpen * 12) * fScale;
            const centerGrad = ctx.createRadialGradient(headX - 4 * fScale, headY - 4 * fScale, 2, headX, headY, centerR);
            centerGrad.addColorStop(0, '#FEF08A');
            centerGrad.addColorStop(0.7, '#FACC15');
            centerGrad.addColorStop(1, '#CA8A04');
            ctx.fillStyle = centerGrad;
            ctx.beginPath();
            ctx.arc(headX, headY, centerR, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#1E2420';
            ctx.lineWidth = 2.4;
            ctx.stroke();

            if (petalOpen > 0.35) {
              ctx.save();
              ctx.fillStyle = '#1E2420';
              ctx.beginPath();
              ctx.arc(headX - centerR * 0.3, headY - centerR * 0.15, 2.2 * fScale, 0, Math.PI * 2);
              ctx.arc(headX + centerR * 0.3, headY - centerR * 0.15, 2.2 * fScale, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#1E2420';
              ctx.lineWidth = 1.8;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.arc(headX, headY + centerR * 0.05, centerR * 0.32, 0.15 * Math.PI, 0.85 * Math.PI);
              ctx.stroke();
              ctx.restore();
            }
          }

          // --- SCENE 2: COLLECT STARS ---
          else if (snap.activityId === 'collect_stars') {
            const jarL = getStarJarLayout(w, h, activeInsets);
            const jarX = jarL.jarX;
            const jarY = jarL.jarY;
            const jarW = jarL.jarW;
            const jarH = jarL.jarH;
            const jScale = jarL.scale;
            ctx.save();

            ctx.fillStyle = 'rgba(20, 22, 20, 0.3)';
            ctx.beginPath();
            ctx.ellipse(jarX, jarY + jarH / 2 + 6 * jScale, 48 * jScale, 10 * jScale, 0, 0, Math.PI * 2);
            ctx.fill();

            if (snap.repsDone > 0) {
              const jarGlow = ctx.createRadialGradient(jarX, jarY + 18 * jScale, 6, jarX, jarY + 12 * jScale, 56 * jScale);
              jarGlow.addColorStop(0, 'rgba(253, 224, 71, 0.45)');
              jarGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
              ctx.fillStyle = jarGlow;
              ctx.beginPath();
              ctx.arc(jarX, jarY + 12 * jScale, 56 * jScale, 0, Math.PI * 2);
              ctx.fill();
            }

            const glassGrad = ctx.createLinearGradient(jarX - jarW / 2, jarY, jarX + jarW / 2, jarY);
            glassGrad.addColorStop(0, 'rgba(250, 250, 245, 0.34)');
            glassGrad.addColorStop(0.25, 'rgba(255, 255, 255, 0.14)');
            glassGrad.addColorStop(0.85, 'rgba(220, 235, 230, 0.16)');
            glassGrad.addColorStop(1, 'rgba(255, 255, 255, 0.4)');
            ctx.fillStyle = glassGrad;
            ctx.beginPath();
            ctx.roundRect(jarX - jarW / 2, jarY - jarH / 2 + 12 * jScale, jarW, jarH - 12 * jScale, 18 * jScale);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.lineWidth = 2.2;
            ctx.stroke();

            const jarStarSpots = [
              { dx: -18, dy: 30 },
              { dx: 14, dy: 33 },
              { dx: -2, dy: 16 },
              { dx: -20, dy: 4 },
              { dx: 18, dy: 6 },
              { dx: 0, dy: -12 },
              { dx: -16, dy: -22 },
              { dx: 16, dy: -20 },
            ];
            const starsInJar = Math.min(jarStarSpots.length, snap.repsDone);
            for (let i = 0; i < starsInJar; i++) {
              const sp = jarStarSpots[i];
              ctx.fillStyle = '#FACC15';
              ctx.strokeStyle = '#B45309';
              ctx.lineWidth = 1.2;
              drawFivePointStar(ctx, jarX + sp.dx * jScale, jarY + sp.dy * jScale, 10 * jScale, 4.8 * jScale);
              ctx.fill();
              ctx.stroke();
            }

            ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.beginPath();
            ctx.roundRect(jarX - jarW / 2 + 10 * jScale, jarY - jarH / 2 + 24 * jScale, 9 * jScale, jarH - 42 * jScale, 5);
            ctx.fill();

            ctx.fillStyle = 'rgba(232, 238, 236, 0.38)';
            ctx.beginPath();
            ctx.ellipse(jarX, jarY - jarH / 2 + 10 * jScale, 34 * jScale, 8 * jScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();

            if (curLandmarks.length >= 21 && snap.starStep === 'TOUCH_TARGET') {
              const tipIndexMap = { index: 8, middle: 12, ring: 16, pinky: 20 };
              const targetPt = toPx(curLandmarks[tipIndexMap[snap.starTargetFinger]]);
              const thumbPt = toPx(curLandmarks[4]);

              ctx.save();
              ctx.setLineDash([5, 6]);
              ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(thumbPt.x, thumbPt.y);
              ctx.lineTo(targetPt.x, targetPt.y);
              ctx.stroke();
              ctx.restore();

              const bob = Math.sin(t * 2.8) * 4;
              const sx = targetPt.x;
              const sy = targetPt.y - 26 + bob;
              const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 38 * scaleFactor);
              glow.addColorStop(0, 'rgba(253, 224, 71, 0.88)');
              glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
              ctx.fillStyle = glow;
              ctx.beginPath();
              ctx.arc(sx, sy, 38 * scaleFactor, 0, Math.PI * 2);
              ctx.fill();

              for (let p = 0; p < 5; p++) {
                const py = sy + 14 + p * 6 + ((t * 18 + p * 3) % 6);
                const px = sx + Math.sin(t * 3 + p * 1.7) * (4 + p);
                ctx.fillStyle = `rgba(253, 224, 71, ${0.85 - p * 0.14})`;
                ctx.beginPath();
                ctx.arc(px, py, 2.3 - p * 0.25, 0, Math.PI * 2);
                ctx.fill();
              }

              const starGrad = ctx.createRadialGradient(sx - 3, sy - 3, 2, sx, sy, 18 * scaleFactor);
              starGrad.addColorStop(0, '#FEF08A');
              starGrad.addColorStop(0.55, '#F59E0B');
              starGrad.addColorStop(1, '#B45309');
              ctx.fillStyle = starGrad;
              ctx.strokeStyle = '#92400E';
              ctx.lineWidth = 2;
              drawFivePointStar(ctx, sx, sy, 19 * scaleFactor, 9 * scaleFactor);
              ctx.fill();
              ctx.stroke();
            }

            flyingStarsRef.current = flyingStarsRef.current.filter((fs) => {
              fs.progress += 0.055;
              if (fs.progress >= 1) return false;
              const p = fs.progress;
              const x = lerp(fs.startX, fs.endX, p);
              const y = lerp(fs.startY, fs.endY, p) - Math.sin(p * Math.PI) * 85;
              for (let tr = 1; tr <= 4; tr++) {
                const tp = Math.max(0, p - tr * 0.04);
                const tx = lerp(fs.startX, fs.endX, tp);
                const ty = lerp(fs.startY, fs.endY, tp) - Math.sin(tp * Math.PI) * 85;
                ctx.fillStyle = `rgba(253, 224, 71, ${0.7 - tr * 0.15})`;
                ctx.beginPath();
                ctx.arc(tx, ty, 3.5 - tr * 0.5, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.save();
              ctx.fillStyle = '#FDE047';
              drawFivePointStar(ctx, x, y, 14 * (1 - p * 0.35), 6.5 * (1 - p * 0.35));
              ctx.fill();
              ctx.restore();
              return true;
            });
          }

          // --- SCENE 3: PICK A FRUIT (Camera Fist Pick + Open Drop) ---
          else if (snap.activityId === 'fruit_collector') {
            const fruitL = getFruitStageLayout(w, h, activeInsets);
            const bs = fruitL.basketScale;
            ctx.save();
            ctx.strokeStyle = '#5B3B24';
            ctx.lineWidth = Math.max(9, 14 * bs);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(fruitL.branchStartX, fruitL.branchY);
            ctx.quadraticCurveTo(w * 0.45, fruitL.branchY + 20 * bs, fruitL.branchEndX, fruitL.branchY - 6 * bs);
            ctx.stroke();

            const branchLeaves = [
              { x: lerp(fruitL.branchStartX, fruitL.branchEndX, 0.28), y: fruitL.branchY + 5 * bs, a: -0.5 },
              { x: lerp(fruitL.branchStartX, fruitL.branchEndX, 0.47), y: fruitL.branchY + 10 * bs, a: 0.45 },
              { x: lerp(fruitL.branchStartX, fruitL.branchEndX, 0.72), y: fruitL.branchY + 6 * bs, a: -0.4 },
            ];
            branchLeaves.forEach((bl) => {
              ctx.save();
              ctx.translate(bl.x, bl.y);
              ctx.rotate(bl.a);
              ctx.fillStyle = '#2E6B47';
              ctx.beginPath();
              ctx.ellipse(18 * bs, 0, 22 * bs, 10 * bs, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            });
            ctx.restore();

            const bx = fruitL.basketX;
            const by = fruitL.basketY;
            ctx.save();
            ctx.fillStyle = 'rgba(20, 22, 20, 0.32)';
            ctx.beginPath();
            ctx.ellipse(bx, by + 44 * bs, 114 * bs, 14 * bs, 0, 0, Math.PI * 2);
            ctx.fill();

            const basketSlots = [
              { dx: -56, dy: -26 },
              { dx: -18, dy: -27 },
              { dx: 20, dy: -25 },
              { dx: 56, dy: -27 },
              { dx: -36, dy: -43 },
              { dx: 2, dy: -44 },
              { dx: 38, dy: -42 },
              { dx: -12, dy: -56 },
            ];
            const inBasket = Math.min(basketSlots.length, snap.repsDone);
            for (let i = 0; i < inBasket; i++) {
              const slot = basketSlots[i];
              const ax = bx + slot.dx * bs;
              const ay = by + slot.dy * bs;
              const fg = ctx.createRadialGradient(ax - 5 * bs, ay - 6 * bs, 2, ax, ay, 18 * bs);
              fg.addColorStop(0, '#FBBF24');
              fg.addColorStop(0.4, '#DC2626');
              fg.addColorStop(1, '#7F1D1D');
              ctx.fillStyle = fg;
              ctx.beginPath();
              ctx.arc(ax, ay, 16 * bs, 0, Math.PI * 2);
              ctx.fill();
            }

            const basketGrad = ctx.createLinearGradient(bx - 104 * bs, by - 25 * bs, bx + 104 * bs, by + 40 * bs);
            basketGrad.addColorStop(0, '#8B5E34');
            basketGrad.addColorStop(0.5, '#A97748');
            basketGrad.addColorStop(1, '#6E4724');
            ctx.fillStyle = basketGrad;
            ctx.beginPath();
            ctx.moveTo(bx - 108 * bs, by - 24 * bs);
            ctx.lineTo(bx + 108 * bs, by - 24 * bs);
            ctx.lineTo(bx + 84 * bs, by + 42 * bs);
            ctx.lineTo(bx - 84 * bs, by + 42 * bs);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = 'rgba(66, 39, 17, 0.38)';
            ctx.lineWidth = 2;
            for (let row = -12; row <= 32; row += 14) {
              ctx.beginPath();
              ctx.moveTo(bx - 98 * bs, by + row * bs);
              ctx.lineTo(bx + 98 * bs, by + row * bs);
              ctx.stroke();
            }
            ctx.fillStyle = '#B88755';
            ctx.beginPath();
            ctx.roundRect(bx - 114 * bs, by - 32 * bs, 228 * bs, 14 * bs, 7 * bs);
            ctx.fill();
            ctx.restore();

            droppingFruitsRef.current = droppingFruitsRef.current.filter((df) => {
              df.vy += 1.3;
              df.y += df.vy;
              df.x = lerp(df.x, bx, 0.14);
              if (df.y >= by - 24 * bs) return false;
              const fg = ctx.createRadialGradient(df.x - 8 * bs, df.y - 8 * bs, 4, df.x, df.y, 28 * bs);
              fg.addColorStop(0, '#F59E0B');
              fg.addColorStop(0.45, '#DC2626');
              fg.addColorStop(1, '#7F1D1D');
              ctx.fillStyle = fg;
              ctx.beginPath();
              ctx.arc(df.x, df.y, 26 * scaleFactor * bs, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#1E2420';
              ctx.lineWidth = 2;
              ctx.stroke();
              return true;
            });

            // Sync fruit position smoothly to live mirrored palm center while HOLDING,
            // and gently nudge/react toward palm grip even while ON_TREE
            const projPalm = curFeatures.handDetected
              ? projectCameraNormToStagePx(curFeatures.palmCenter, coverTransform)
              : null;
            const handPalmX = projPalm
              ? Math.max(fruitL.clampMinX, Math.min(fruitL.clampMaxX, projPalm.x))
              : bx;
            const handPalmY = projPalm
              ? Math.max(fruitL.clampMinY, Math.min(fruitL.clampMaxY, projPalm.y))
              : (fruitL.treeAppleYBase + by) * 0.5;
            const avgCurl =
              (curFeatures.indexCurl +
                curFeatures.middleCurl +
                curFeatures.ringCurl +
                curFeatures.pinkyCurl) /
              4;
            const gripProgress = curFeatures.handDetected
              ? Math.min(1, Math.max(0, Math.max(avgCurl * 1.4, (0.72 - curFeatures.fingerSpread) * 2.2)))
              : 0;

            const treeAppleX = fruitL.treeAppleX;
            const treeAppleY = fruitL.treeAppleYBase + Math.sin(t * 2) * 3;
            const targetFruitX =
              snap.fruitState === 'HOLDING'
                ? handPalmX
                : lerp(treeAppleX, handPalmX, Math.max(0, (gripProgress - 0.35) * 0.32));
            const targetFruitY =
              snap.fruitState === 'HOLDING'
                ? handPalmY
                : lerp(treeAppleY, handPalmY, Math.max(0, (gripProgress - 0.35) * 0.32));

            anim.fruitX = lerp(anim.fruitX, targetFruitX, snap.fruitState === 'HOLDING' ? 0.36 : 0.22);
            anim.fruitY = lerp(anim.fruitY, targetFruitY, snap.fruitState === 'HOLDING' ? 0.36 : 0.22);

            // Live palm grip ring + dashed guide between palm and apple/basket
            if (curFeatures.handDetected) {
              ctx.save();
              ctx.setLineDash([5, 6]);
              ctx.strokeStyle =
                snap.fruitState === 'HOLDING'
                  ? 'rgba(74, 222, 128, 0.72)'
                  : 'rgba(250, 204, 21, 0.55)';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(handPalmX, handPalmY);
              ctx.lineTo(
                snap.fruitState === 'HOLDING' ? bx : anim.fruitX,
                snap.fruitState === 'HOLDING' ? by - 24 * bs : anim.fruitY
              );
              ctx.stroke();
              ctx.setLineDash([]);

              ctx.strokeStyle = 'rgba(255,255,255,0.28)';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.arc(handPalmX, handPalmY, 34 * bs, 0, Math.PI * 2);
              ctx.stroke();

              ctx.strokeStyle = snap.fruitState === 'HOLDING' ? '#4ADE80' : '#FACC15';
              ctx.lineWidth = 4.5;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.arc(
                handPalmX,
                handPalmY,
                34 * bs,
                -Math.PI / 2,
                -Math.PI / 2 + Math.PI * 2 * (snap.fruitState === 'HOLDING' ? 1 - gripProgress * 0.35 : gripProgress)
              );
              ctx.stroke();
              ctx.restore();
            }

            if (snap.fruitState === 'ON_TREE') {
              ctx.strokeStyle = '#4A311D';
              ctx.lineWidth = 3.5;
              ctx.beginPath();
              ctx.moveTo(bx, fruitL.stemTopY);
              ctx.lineTo(anim.fruitX, anim.fruitY - 22 * bs);
              ctx.stroke();
            }

            const haloGrad = ctx.createRadialGradient(
              anim.fruitX,
              anim.fruitY,
              22 * scaleFactor * bs,
              anim.fruitX,
              anim.fruitY,
              (snap.fruitState === 'HOLDING' ? 44 : 36) * scaleFactor * bs
            );
            haloGrad.addColorStop(
              0,
              snap.fruitState === 'HOLDING' ? 'rgba(74, 222, 128, 0.72)' : 'rgba(253, 224, 71, 0.65)'
            );
            haloGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
            ctx.fillStyle = haloGrad;
            ctx.beginPath();
            ctx.arc(
              anim.fruitX,
              anim.fruitY,
              (snap.fruitState === 'HOLDING' ? 44 : 36) * scaleFactor * bs,
              0,
              Math.PI * 2
            );
            ctx.fill();

            const appleScale =
              scaleFactor * bs * (snap.fruitState === 'HOLDING' ? 0.94 : 1 - gripProgress * 0.06);
            const appleGrad = ctx.createRadialGradient(
              anim.fruitX - 9 * bs,
              anim.fruitY - 10 * bs,
              3,
              anim.fruitX,
              anim.fruitY,
              29 * appleScale
            );
            appleGrad.addColorStop(0, '#FCA5A5');
            appleGrad.addColorStop(0.28, '#DC2626');
            appleGrad.addColorStop(1, '#7F1D1D');
            ctx.fillStyle = appleGrad;
            ctx.beginPath();
            ctx.arc(anim.fruitX, anim.fruitY, 27 * appleScale, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#1E2420';
            ctx.lineWidth = 2.4;
            ctx.stroke();

            ctx.fillStyle = '#22C55E';
            ctx.strokeStyle = '#1E2420';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(anim.fruitX + 11 * bs, anim.fruitY - 26 * appleScale, 12 * bs, 6 * bs, -0.45, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Cartoon glossy highlight on apple
            ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
            ctx.beginPath();
            ctx.ellipse(
              anim.fruitX - 10 * appleScale,
              anim.fruitY - 11 * appleScale,
              6 * appleScale,
              3.5 * appleScale,
              -0.5,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }

          // --- SCENE 4: PLANT A SEED (Wooden Dish + Responsive Soil Bed) ---
          else if (snap.activityId === 'seed_plantation') {
            const seedL = getSeedGardenLayout(snap.targetReps, w, h, activeInsets);
            const dishX = seedL.dishX;
            const dishY = seedL.dishY;
            const spots = seedL.spots;
            const plantedMap = new Map(snap.plantedSpots.map((s) => [s.spotIndex, s.plantedAt]));

            let targetX = dishX;
            let targetY = dishY - 10;
            if (snap.seedState === 'CARRYING' && curLandmarks.length >= 9) {
              const pThumb = toPx(curLandmarks[4]);
              const pIndex = toPx(curLandmarks[8]);
              targetX = (pThumb.x + pIndex.x) / 2;
              targetY = (pThumb.y + pIndex.y) / 2;
            }
            anim.seedX = lerp(anim.seedX, targetX, 0.28);
            anim.seedY = lerp(anim.seedY, targetY, 0.28);

            let nearestSpotIdx = -1;
            let nearestDist = Infinity;
            spots.forEach((sp, idx) => {
              if (plantedMap.has(idx)) return;
              const d = Math.hypot(anim.seedX - sp.x, anim.seedY - sp.y);
              if (d < nearestDist) {
                nearestDist = d;
                nearestSpotIdx = idx;
              }
            });

            ctx.save();
            // Raised garden soil planter bed containing all soil spots
            const soilBedGrad = ctx.createLinearGradient(seedL.bedX, seedL.bedY, seedL.bedX, seedL.bedY + seedL.bedH);
            soilBedGrad.addColorStop(0, 'rgba(72, 46, 26, 0.88)');
            soilBedGrad.addColorStop(1, 'rgba(42, 26, 14, 0.94)');
            ctx.fillStyle = soilBedGrad;
            ctx.beginPath();
            ctx.roundRect(seedL.bedX, seedL.bedY, seedL.bedW, seedL.bedH, 22);
            ctx.fill();
            ctx.strokeStyle = 'rgba(154, 105, 66, 0.85)';
            ctx.lineWidth = 4;
            ctx.stroke();

            // Wooden seed dish
            ctx.fillStyle = 'rgba(20, 22, 20, 0.32)';
            ctx.beginPath();
            ctx.ellipse(dishX, dishY + 10, seedL.dishRx + 2, seedL.dishRy, 0, 0, Math.PI * 2);
            ctx.fill();

            const dishGrad = ctx.createLinearGradient(
              dishX - seedL.dishRx,
              dishY - seedL.dishRy,
              dishX + seedL.dishRx,
              dishY + seedL.dishRy
            );
            dishGrad.addColorStop(0, '#9E6E46');
            dishGrad.addColorStop(1, '#613E22');
            ctx.fillStyle = dishGrad;
            ctx.beginPath();
            ctx.ellipse(dishX, dishY, seedL.dishRx, seedL.dishRy, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#4B2F18';
            ctx.beginPath();
            ctx.ellipse(dishX, dishY - 2, seedL.dishRx * 0.78, seedL.dishRy * 0.68, 0, 0, Math.PI * 2);
            ctx.fill();

            const nowMs = Date.now();
            const spotScale = seedL.snapScale;
            spots.forEach((sp, idx) => {
              const plantedAt = plantedMap.get(idx);
              const isHighlighted = snap.seedState === 'CARRYING' && idx === nearestSpotIdx;

              if (plantedAt !== undefined) {
                const ageSec = Math.min(1.5, (nowMs - plantedAt) / 700);
                ctx.fillStyle = '#563922';
                ctx.beginPath();
                ctx.ellipse(sp.x, sp.y + 2, seedL.spotRx * 1.07, seedL.spotRy * Math.min(1, 0.4 + ageSec), 0, 0, Math.PI * 2);
                ctx.fill();

                const sproutGrow = Math.max(0.15, Math.min(1, ageSec));
                const sproutH = 30 * sproutGrow * spotScale;
                ctx.strokeStyle = '#47945C';
                ctx.lineWidth = Math.max(2.8, 4 * spotScale);
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(sp.x, sp.y);
                ctx.quadraticCurveTo(sp.x - 3 * spotScale, sp.y - sproutH * 0.55, sp.x, sp.y - sproutH);
                ctx.stroke();
                ctx.fillStyle = '#5CB371';
                ctx.beginPath();
                ctx.ellipse(sp.x - 9 * sproutGrow * spotScale, sp.y - sproutH + 2, 10 * sproutGrow * spotScale, 5 * sproutGrow * spotScale, -0.45, 0, Math.PI * 2);
                ctx.ellipse(sp.x + 9 * sproutGrow * spotScale, sp.y - sproutH + 2, 10 * sproutGrow * spotScale, 5 * sproutGrow * spotScale, 0.45, 0, Math.PI * 2);
                ctx.fill();
              } else {
                ctx.fillStyle = 'rgba(22, 14, 8, 0.9)';
                ctx.beginPath();
                ctx.ellipse(sp.x, sp.y, seedL.spotRx * scaleFactor, seedL.spotRy * scaleFactor, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = isHighlighted ? '#FDE047' : 'rgba(251, 211, 141, 0.85)';
                ctx.lineWidth = isHighlighted ? 3.5 : 2;
                ctx.stroke();
              }
            });

            // Golden-brown teardrop seed
            const sw = 14 * scaleFactor * Math.max(0.84, spotScale);
            const sh = 18 * scaleFactor * Math.max(0.84, spotScale);
            const seedGrad = ctx.createRadialGradient(anim.seedX - 4, anim.seedY - 4, 2, anim.seedX, anim.seedY + 3, sh);
            seedGrad.addColorStop(0, '#F6D38D');
            seedGrad.addColorStop(0.55, '#C07C31');
            seedGrad.addColorStop(1, '#6E3F13');
            ctx.fillStyle = seedGrad;
            ctx.beginPath();
            ctx.moveTo(anim.seedX, anim.seedY - sh);
            ctx.bezierCurveTo(anim.seedX + sw * 1.15, anim.seedY - sh * 0.1, anim.seedX + sw, anim.seedY + sh * 0.85, anim.seedX, anim.seedY + sh * 0.85);
            ctx.bezierCurveTo(anim.seedX - sw, anim.seedY + sh * 0.85, anim.seedX - sw * 1.15, anim.seedY - sh * 0.1, anim.seedX, anim.seedY - sh);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = snap.seedState === 'CARRYING' ? '#FDE047' : '#FAF7F0';
            ctx.lineWidth = snap.seedState === 'CARRYING' ? 2.5 : 1.5;
            ctx.stroke();
            ctx.restore();
          }

          // --- SCENE 5: WATER PLANTS (5 Interactive Potted Plants on Sunlit Wooden Bench) ---
          else if (snap.activityId === 'water_garden') {
            const waterL = getWaterGardenLayout(w, h, activeInsets);
            const cs = waterL.canScale;
            const targetRom = Math.max(10, snap.targetWristRomDeg || 24);
            const isTilting = Math.abs(curImu.roll) >= targetRom;

            const projPalm = curFeatures.handDetected
              ? projectCameraNormToStagePx(curFeatures.palmCenter, coverTransform)
              : null;
            const mirrorHandX = projPalm ? projPalm.x : w * 0.5;
            const mirrorHandY = projPalm ? projPalm.y : (waterL.canMinY + waterL.canMaxY) * 0.5;

            if (curFeatures.handDetected) {
              if (curImu.roll > 6) anim.canFacing = 1;
              else if (curImu.roll < -6) anim.canFacing = -1;
            }
            anim.canFlip = lerp(anim.canFlip, anim.canFacing, 0.24);

            const targetCanX = Math.max(
              waterL.canMinX,
              Math.min(waterL.canMaxX, mirrorHandX - anim.canFacing * 46 * cs)
            );
            const targetCanY = Math.max(
              waterL.canMinY,
              Math.min(waterL.canMaxY, mirrorHandY - 38 * cs)
            );
            anim.canX = lerp(anim.canX, targetCanX, 0.24);
            anim.canY = lerp(anim.canY, targetCanY, 0.24);

            const clampedRoll = Math.max(-55, Math.min(55, curImu.roll));
            const targetCanAngle = curFeatures.handDetected ? (clampedRoll * Math.PI) / 180 : 0;
            anim.canAngle = lerp(anim.canAngle, targetCanAngle, 0.25);

            const canX = anim.canX;
            const canY = anim.canY;
            const cosA = Math.cos(anim.canAngle);
            const sinA = Math.sin(anim.canAngle);
            const sxLocal = anim.canFlip * 64 * cs;
            const syLocal = -16 * cs;
            const spoutX = canX + sxLocal * cosA - syLocal * sinA;
            const spoutY = canY + sxLocal * sinA + syLocal * cosA;
            anim.spoutX = spoutX;
            anim.spoutY = spoutY;
            const spoutDropX = spoutX;

            let closestIdx = 0;
            let closestDist = Infinity;
            waterL.pots.forEach((pot, idx) => {
              const d = Math.abs(spoutDropX - pot.x);
              if (d < closestDist) {
                closestDist = d;
                closestIdx = idx;
              }
            });
            const aimVisualWindow = Math.max(40, 78 * waterL.aimWindowScale);
            const aimedDry =
              !snap.wateredPlants.includes(closestIdx) && closestDist <= aimVisualWindow;
            const isPouring = isTilting && curFeatures.handDetected;

            // Sunlit wooden garden bench across bottom
            ctx.save();
            ctx.fillStyle = 'rgba(20, 22, 18, 0.34)';
            ctx.beginPath();
            ctx.roundRect(waterL.benchX, waterL.benchY + 10, waterL.benchW, waterL.benchH, 12);
            ctx.fill();

            const benchGrad = ctx.createLinearGradient(0, waterL.benchY, 0, waterL.benchY + waterL.benchH);
            benchGrad.addColorStop(0, '#A57249');
            benchGrad.addColorStop(0.55, '#8A5B36');
            benchGrad.addColorStop(1, '#5D3C22');
            ctx.fillStyle = benchGrad;
            ctx.beginPath();
            ctx.roundRect(waterL.benchX, waterL.benchY, waterL.benchW, waterL.benchH, 10);
            ctx.fill();
            ctx.strokeStyle = 'rgba(245, 222, 194, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(waterL.benchX + 8, waterL.benchY + waterL.benchH * 0.33);
            ctx.lineTo(waterL.benchX + waterL.benchW - 8, waterL.benchY + waterL.benchH * 0.33);
            ctx.moveTo(waterL.benchX + 8, waterL.benchY + waterL.benchH * 0.66);
            ctx.lineTo(waterL.benchX + waterL.benchW - 8, waterL.benchY + waterL.benchH * 0.66);
            ctx.stroke();
            ctx.restore();

            // Render all 5 interactive potted plants
            const potBottomY = waterL.potBottomY;
            const soilTopY = waterL.soilTopY;
            const potScale = waterL.potW / 76;

            waterL.pots.forEach((pot, idx) => {
              const isWatered = snap.wateredPlants.includes(idx);
              const hydration = isWatered ? 100 : plantHydrationRef.current[idx] || 0;
              const wetness = Math.max(0.05, hydration / 100);
              const isAimed = idx === closestIdx && closestDist <= aimVisualWindow;

              const targetBloom = isWatered ? 1 : 0;
              plantBloomAnimRef.current[idx] = lerp(
                plantBloomAnimRef.current[idx],
                targetBloom,
                0.14
              );
              const bloomAmt = plantBloomAnimRef.current[idx];
              const perk = 0.62 + wetness * 0.42;
              const sway = Math.sin(t * 1.9 + idx * 1.1) * (1.8 + wetness * 1.6) * potScale;

              // Subtle target beacon ring around aimed, next-required (L3), or thirsty pot
              const l3NextIdx = WATER_L3_ORDER[snap.wateredPlants.length] ?? -1;
              const isL3Next = snap.selectedLevel === 3 && idx === l3NextIdx;
              if (!isWatered) {
                ctx.save();
                ctx.strokeStyle = isL3Next
                  ? '#FACC15'
                  : isAimed
                  ? isPouring
                    ? '#38BDF8'
                    : '#FACC15'
                  : 'rgba(250, 247, 240, 0.32)';
                ctx.lineWidth = isL3Next || isAimed ? 3.5 : 1.5;
                ctx.beginPath();
                ctx.ellipse(pot.x, potBottomY + 2, 44 * potScale, 11 * potScale, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }

              // Stem & leaves
              const stemTopX = pot.x + sway;
              const stemTopY = soilTopY - 66 * perk * potScale;
              ctx.save();
              ctx.strokeStyle = '#1E2420';
              ctx.lineWidth = 7 * potScale;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(pot.x, soilTopY + 2);
              ctx.quadraticCurveTo(pot.x - 4 * potScale + sway * 0.4, soilTopY - 34 * perk * potScale, stemTopX, stemTopY);
              ctx.stroke();
              ctx.strokeStyle = isWatered ? '#34A853' : '#58A46D';
              ctx.lineWidth = 4.2 * potScale;
              ctx.stroke();

              const leafDefs = [
                { lx: pot.x - 1, ly: soilTopY - 22 * perk * potScale, dir: -1, len: 22 * potScale, tilt: -0.5 + (1 - perk) * 0.4 },
                { lx: pot.x + 1, ly: soilTopY - 34 * perk * potScale, dir: 1, len: 22 * potScale, tilt: 0.5 - (1 - perk) * 0.4 },
                { lx: pot.x, ly: soilTopY - 48 * perk * potScale, dir: -1, len: 18 * potScale, tilt: -0.62 + (1 - perk) * 0.3 },
                { lx: pot.x, ly: soilTopY - 50 * perk * potScale, dir: 1, len: 18 * potScale, tilt: 0.62 - (1 - perk) * 0.3 },
              ];
              leafDefs.forEach((lf) => {
                ctx.save();
                ctx.translate(lf.lx, lf.ly);
                ctx.rotate(lf.tilt);
                ctx.fillStyle = isWatered ? '#4ADE80' : wetness > 0.35 ? '#68D37E' : '#85AD82';
                ctx.strokeStyle = '#1E2420';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.ellipse(lf.dir * lf.len * 0.5, 0, lf.len * 0.56, 7.5 * potScale, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
              });
              ctx.restore();

              // Terracotta pot
              drawTerracottaPot(ctx, pot.x, potBottomY, waterL.potW, waterL.potH, wetness);

              // Flower blossom when watered (or growing bud while hydrating)
              const budScale = 0.25 + wetness * 0.45 + bloomAmt * 0.5;
              ctx.save();
              ctx.translate(stemTopX, stemTopY);
              if (bloomAmt > 0.08) {
                for (let p = 0; p < 6; p++) {
                  const pa = (p * Math.PI * 2) / 6 + t * 0.2;
                  ctx.save();
                  ctx.rotate(pa);
                  ctx.fillStyle = pot.petalColor;
                  ctx.strokeStyle = '#1E2420';
                  ctx.lineWidth = 1.5;
                  ctx.beginPath();
                  ctx.ellipse(10 * bloomAmt * potScale, 0, 9.5 * bloomAmt * potScale, 5.5 * bloomAmt * potScale, 0, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.stroke();
                  ctx.restore();
                }
                ctx.fillStyle = '#FACC15';
                ctx.strokeStyle = '#1E2420';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(0, 0, 5.5 * bloomAmt * potScale, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
              } else {
                ctx.fillStyle = pot.petalColor;
                ctx.strokeStyle = '#1E2420';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.arc(0, 0, 5.5 * budScale * potScale, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
              }
              ctx.restore();

              // Bouncing golden target star badge above the required Level 3 plant
              if (isL3Next && !isWatered) {
                const badgeY = stemTopY - 22 * potScale + Math.sin(t * 5) * 4;
                ctx.save();
                ctx.fillStyle = '#FACC15';
                ctx.strokeStyle = '#1E2420';
                ctx.lineWidth = 1.8;
                drawFivePointStar(ctx, stemTopX, badgeY, 10 * potScale, 4.6 * potScale);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
              }

              // Mini hydration bar above pot if partially watered
              if (!isWatered && hydration > 0) {
                const barW = Math.round(44 * potScale);
                const barH = Math.max(11, Math.round(15 * potScale));
                ctx.save();
                ctx.fillStyle = 'rgba(35, 39, 37, 0.8)';
                ctx.beginPath();
                ctx.roundRect(pot.x - barW / 2, potBottomY - barH - 7, barW, barH, 6);
                ctx.fill();
                ctx.fillStyle = '#38BDF8';
                ctx.beginPath();
                ctx.roundRect(pot.x - barW / 2 + 2, potBottomY - barH - 5, (barW - 4) * (hydration / 100), barH - 4, 4);
                ctx.fill();
                ctx.restore();
              }
            });

            // Water stream from spout down to soil level
            if (isPouring) {
              for (let k = 0; k < 2; k++) {
                waterDropsRef.current.push({
                  x: spoutX + (Math.random() - 0.5) * 8,
                  y: spoutY + 4 + Math.random() * 6,
                  vx: anim.canFacing * 0.45 + (Math.random() - 0.5) * 0.8,
                  vy: 4.5 + Math.random() * 2.2,
                });
              }
              if (aimedDry && Math.random() < 0.35) {
                waterRipplesRef.current.push({
                  x: waterL.pots[closestIdx].x + (Math.random() - 0.5) * 14,
                  y: soilTopY + 2,
                  r: 4,
                  alpha: 0.85,
                });
              }
            }

            ctx.fillStyle = 'rgba(186, 230, 253, 0.94)';
            waterDropsRef.current = waterDropsRef.current.filter((d) => {
              d.x += d.vx;
              d.y += d.vy;
              d.vy += 0.28;
              ctx.beginPath();
              ctx.ellipse(d.x, d.y, 2.8, 5.5, -0.15 * anim.canFacing, 0, Math.PI * 2);
              ctx.fill();
              return d.y < soilTopY + 6;
            });

            waterRipplesRef.current = waterRipplesRef.current.filter((rp) => {
              rp.r += 0.9;
              rp.alpha -= 0.045;
              if (rp.alpha <= 0) return false;
              ctx.save();
              ctx.strokeStyle = `rgba(125, 211, 252, ${rp.alpha})`;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.4, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
              return true;
            });

            // Subtle aiming guide line from spout down to target pot
            ctx.save();
            ctx.setLineDash([4, 5]);
            ctx.strokeStyle = isPouring ? 'rgba(56, 189, 248, 0.55)' : 'rgba(250, 247, 240, 0.35)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(spoutDropX, Math.min(soilTopY - 14, spoutY + 12));
            ctx.lineTo(spoutDropX, soilTopY - 10);
            ctx.stroke();
            ctx.restore();

            // Gamified Cheerful Teal-Blue Watering Can mirroring both hand position and signed wrist tilt
            const safeFlip = Math.abs(anim.canFlip) < 0.08 ? (anim.canFlip >= 0 ? 0.08 : -0.08) : anim.canFlip;
            ctx.save();
            ctx.translate(canX, canY);
            ctx.rotate(anim.canAngle);
            ctx.scale(safeFlip * cs, cs);

            ctx.strokeStyle = '#1E2420';
            ctx.lineWidth = 10.5;
            ctx.beginPath();
            ctx.arc(-26, -4, 24, Math.PI * 0.55, Math.PI * 1.65);
            ctx.stroke();
            ctx.strokeStyle = '#0D9488';
            ctx.lineWidth = 5.5;
            ctx.stroke();

            ctx.strokeStyle = '#1E2420';
            ctx.lineWidth = 13;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(28, 8);
            ctx.lineTo(68, -18);
            ctx.stroke();
            const spoutGrad = ctx.createLinearGradient(26, -12, 68, -22);
            spoutGrad.addColorStop(0, '#14B8A6');
            spoutGrad.addColorStop(1, '#5EEAD4');
            ctx.strokeStyle = spoutGrad;
            ctx.lineWidth = 8.5;
            ctx.stroke();

            ctx.fillStyle = '#FACC15';
            ctx.strokeStyle = '#1E2420';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(70, -20, 6.5, 11, 0.65, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            const canGrad = ctx.createLinearGradient(-36, -24, 36, 24);
            canGrad.addColorStop(0, '#0F766E');
            canGrad.addColorStop(0.38, '#5EEAD4');
            canGrad.addColorStop(0.75, '#14B8A6');
            canGrad.addColorStop(1, '#115E59');
            ctx.fillStyle = canGrad;
            ctx.beginPath();
            ctx.roundRect(-36, -24, 70, 50, 12);
            ctx.fill();
            ctx.strokeStyle = '#1E2420';
            ctx.lineWidth = 2.6;
            ctx.stroke();

            // Cute smiling face + highlight on watering can
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.beginPath();
            ctx.roundRect(-28, -18, 44, 7, 4);
            ctx.fill();
            ctx.fillStyle = '#1E2420';
            ctx.beginPath();
            ctx.arc(-8, 2, 2.5, 0, Math.PI * 2);
            ctx.arc(8, 2, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#1E2420';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(0, 5, 5, 0.1 * Math.PI, 0.9 * Math.PI);
            ctx.stroke();
            ctx.restore();
          }

          // --- SCENE 6: PLAY A NOTE ---
          else if (snap.activityId === 'musical_fingers') {
            const chimeL = getWindChimeLayout(w, h, activeInsets);
            const fingers: Array<{ id: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky'; label: string }> = [
              { id: 'thumb', label: 'Thumb' },
              { id: 'index', label: 'Index' },
              { id: 'middle', label: 'Middle' },
              { id: 'ring', label: 'Ring' },
              { id: 'pinky', label: 'Pinky' },
            ];

            ctx.save();
            const beamGrad = ctx.createLinearGradient(chimeL.beamX, chimeL.beamY, chimeL.beamX, chimeL.beamY + chimeL.beamH);
            beamGrad.addColorStop(0, '#9A6942');
            beamGrad.addColorStop(1, '#5D3C22');
            ctx.fillStyle = beamGrad;
            ctx.beginPath();
            ctx.roundRect(chimeL.beamX, chimeL.beamY, chimeL.beamW, chimeL.beamH, 8);
            ctx.fill();

            const hangY = chimeL.beamY + chimeL.beamH;
            const cordLen = chimeL.tubeBaseH < 90 ? 14 : 24;
            const halfTubeW = chimeL.tubeW / 2;

            fingers.forEach((f, idx) => {
              const cx = chimeL.chimeXs[idx];
              const isTarget = f.id === snap.activeNoteFinger && snap.noteStep === 'MOVE_FINGER';
              const tubeH = Math.max(36, chimeL.tubeBaseH - idx * chimeL.tubeStepH);
              chimeSwingRef.current[idx] *= 0.92;
              chimeGlowRef.current[idx] *= 0.93;
              const swing = chimeSwingRef.current[idx] * Math.sin(t * 14);
              const hitGlow = chimeGlowRef.current[idx];

              ctx.save();
              ctx.translate(cx, hangY);
              ctx.rotate(swing);

              ctx.strokeStyle = '#D6C7B2';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(0, cordLen);
              ctx.stroke();

              if (hitGlow > 0.05) {
                ctx.fillStyle = `rgba(250, 204, 21, ${hitGlow * 0.42})`;
                ctx.beginPath();
                ctx.roundRect(-halfTubeW - 8, cordLen - 6, chimeL.tubeW + 16, tubeH + 16, 14);
                ctx.fill();
              }

              const tubeGrad = ctx.createLinearGradient(-halfTubeW, cordLen, halfTubeW, cordLen);
              if (isTarget) {
                tubeGrad.addColorStop(0, '#9A6C26');
                tubeGrad.addColorStop(0.45, '#F6DA86');
                tubeGrad.addColorStop(1, '#82581C');
              } else {
                tubeGrad.addColorStop(0, '#6B4829');
                tubeGrad.addColorStop(0.45, '#C89E6E');
                tubeGrad.addColorStop(1, '#52341B');
              }
              ctx.fillStyle = tubeGrad;
              ctx.beginPath();
              ctx.roundRect(-halfTubeW, cordLen, chimeL.tubeW, tubeH, 8);
              ctx.fill();

              if (isTarget) {
                ctx.strokeStyle = '#FDE047';
                ctx.lineWidth = 3;
                ctx.stroke();
              }

              ctx.strokeStyle = '#D6C7B2';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(0, tubeH + cordLen);
              ctx.lineTo(0, tubeH + cordLen + 10);
              ctx.stroke();

              ctx.fillStyle = isTarget ? '#2E6B47' : 'rgba(35, 39, 37, 0.86)';
              ctx.beginPath();
              ctx.roundRect(-chimeL.labelW / 2, tubeH + cordLen + 10, chimeL.labelW, chimeL.labelH, 9);
              ctx.fill();
              ctx.fillStyle = '#FAF7F0';
              ctx.font = `600 ${chimeL.fontSize}px "DM Sans", sans-serif`;
              ctx.textAlign = 'center';
              ctx.fillText(f.label, 0, tubeH + cordLen + 10 + chimeL.labelH * 0.68);

              ctx.restore();
            });

            if (snap.melodyNotes.length > 0) {
              const visibleNotes = snap.melodyNotes.slice(w < 420 ? -6 : -9);
              const chipStep = w < 420 ? 38 : 44;
              const chipW = w < 420 ? 30 : 34;
              const barW = Math.min(w - 28, Math.max(140, visibleNotes.length * chipStep + 20));
              const barX = (w - barW) / 2;
              const barY = chimeL.melodyBarY;
              const barH = chimeL.melodyBarH;
              ctx.fillStyle = 'rgba(35, 39, 37, 0.78)';
              ctx.beginPath();
              ctx.roundRect(barX, barY, barW, barH, 12);
              ctx.fill();

              visibleNotes.forEach((m, idx, arr) => {
                const startX = w / 2 - ((arr.length - 1) * chipStep) / 2;
                const nx = startX + idx * chipStep;
                ctx.fillStyle = '#E08767';
                ctx.beginPath();
                ctx.roundRect(nx - chipW / 2, barY + 6, chipW, barH - 12, 7);
                ctx.fill();
                ctx.fillStyle = '#FAF7F0';
                ctx.font = '700 12px "DM Sans", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(m.note, nx, barY + barH * 0.62);
              });
            }
            ctx.restore();

            chimeRipplesRef.current = chimeRipplesRef.current.filter((rp) => {
              rp.radius += 2.2;
              rp.alpha -= 0.025;
              if (rp.alpha <= 0) return false;
              ctx.save();
              ctx.strokeStyle = `rgba(250, 204, 21, ${rp.alpha})`;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
              return true;
            });
          }

          // --- SCENE 7 (LEVEL 3): WINDMILL GARDEN ---
          else if (snap.activityId === 'windmill_garden') {
            renderWindmillGarden(ctx, w, h, t, {
              state: windmillRef.current,
              visualBladeAngleRad: windmillVisualAngleRef.current,
              hubNorm: snap.calibration.calibratedWristSpot,
              wristPx: windmillWristPxRef.current,
              tipPx: windmillTipPxRef.current,
              handDetected: curFeatures.handDetected,
              insets: activeInsets,
            });
          }

          // --- SCENE 8 (LEVEL 3): CATCH THE FIREFLIES ---
          else if (snap.activityId === 'catch_fireflies') {
            renderCatchFireflies(ctx, w, h, t, {
              state: fireflyRef.current,
              handDetected: curFeatures.handDetected,
              insets: activeInsets,
            });
          }

          // --- SCENE 9 (LEVEL 3): DRAGON EGG RESCUE ---
          else if (snap.activityId === 'dragon_egg_rescue') {
            const normOpen = computeCalibratedOpenRatio(
              curFeatures.fingerSpread,
              snap.calibration,
              snap.targetExtensionPct
            );
            renderDragonEggRescue(ctx, w, h, t, {
              state: dragonRef.current,
              normalizedOpen: normOpen,
              rollDeg: curImu.roll,
              pitchDeg: curImu.pitch,
              targetRescues: snap.targetReps,
              insets: activeInsets,
            });
          }

          // --- SCENE 10 (LEVEL 2): TURN THE GARDEN TAP ---
          else if (snap.activityId === 'turn_garden_tap') {
            renderTurnGardenTap(ctx, w, h, t, {
              state: gardenTapRef.current,
              imuRollDeg: curImu.roll,
              handDetected: curFeatures.handDetected,
              insets: activeInsets,
            });
          }

          // --- SCENE 11 (LEVEL 2): UNLOCK THE GARDEN DOOR ---
          else if (snap.activityId === 'unlock_garden_door') {
            renderUnlockGardenDoor(ctx, w, h, t, {
              state: gardenDoorRef.current,
              handDetected: curFeatures.handDetected,
              insets: activeInsets,
            });
          }

          // --- SCENE 12 (LEVEL 2): RAKE THE GARDEN PATH ---
          else if (snap.activityId === 'rake_garden_path') {
            renderRakeGardenPath(ctx, w, h, t, {
              state: rakePathRef.current,
              handDetected: curFeatures.handDetected,
              insets: activeInsets,
            });
          }

          // Level 2 / Level 3 Steady Hold Progress Ring
          if (holdProgressRef.current > 0 && snap.levelCfg.holdMs > 0) {
            ctx.save();
            const ringX = w * 0.5;
            const ringY = activeInsets ? activeInsets.top + 22 : 82;
            ctx.fillStyle = 'rgba(30, 36, 32, 0.85)';
            ctx.beginPath();
            ctx.roundRect(ringX - 66, ringY - 18, 132, 36, 12);
            ctx.fill();
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(ringX - 42, ringY, 10, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(ringX - 42, ringY, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * holdProgressRef.current);
            ctx.stroke();

            ctx.fillStyle = '#FAF7F0';
            ctx.font = '700 12px "DM Sans", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('Hold steady', ringX - 24, ringY + 4);
            ctx.restore();
          }

          // Smooth particle bursts
          particlesRef.current = particlesRef.current.filter((p) => {
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.028;
            if (p.life <= 0) return false;
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            return true;
          });

          // Arcade floating +1 popups
          floatingPopupsRef.current = floatingPopupsRef.current.filter((fp) => {
            fp.y += fp.vy;
            fp.life -= 0.025;
            if (fp.life <= 0) return false;
            ctx.save();
            ctx.globalAlpha = Math.max(0, fp.life);
            ctx.font = '800 22px "Fraunces", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#1E2420';
            ctx.lineWidth = 4;
            ctx.strokeText(fp.text, fp.x, fp.y);
            ctx.fillStyle = fp.color;
            ctx.fillText(fp.text, fp.x, fp.y);
            ctx.restore();
            return true;
          });
        }
      }
      rafId = window.requestAnimationFrame(renderFrame);
    };
    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [landmarksRef, handFeaturesRef, imuRef]);

  // Single clear movement cue — spoken words and on-screen caption stay identical
  let currentInstruction = activity.instruction;
  if (needsReadyRecovery) {
    currentInstruction = isL2
      ? getLevel2ReadyRecoveryCue(activityId)
      : getReadyRecoveryCue(activityId);
  } else if (isL2) {
    currentInstruction = level2Cue;
  } else if (activityId === 'windmill_garden') {
    currentInstruction = windmillBriefCue ? windmillBriefCue.text : WINDMILL_CUE;
  } else if (activityId === 'catch_fireflies') {
    currentInstruction = repsDone >= targetReps ? FIREFLY_COMPLETE_CUE : fireflyCue;
  } else if (activityId === 'dragon_egg_rescue') {
    currentInstruction = dragonCue;
  } else if (activityId === 'magic_flower') {
    currentInstruction =
      flowerStage === 'WAITING_OPEN'
        ? 'Open your hand to grow the flower.'
        : 'Touch all fingers together.';
  } else if (activityId === 'collect_stars') {
    currentInstruction =
      starStep === 'SEPARATE_FINGERS'
        ? 'Separate your fingers.'
        : 'Touch your thumb to the highlighted fingertip.';
  } else if (activityId === 'fruit_collector') {
    currentInstruction =
      fruitState === 'ON_TREE'
        ? 'Squeeze the ball to pick the fruit.'
        : 'Relax your grip to drop it into the basket.';
  } else if (activityId === 'seed_plantation') {
    currentInstruction =
      seedState === 'AT_TRAY'
        ? 'Pinch to pick up the seed.'
        : seedOverSpot
        ? 'Open your fingers to plant it.'
        : 'Move it over the planting spot.';
  } else if (activityId === 'water_garden') {
    currentInstruction =
      waterStep === 'RETURN_NEUTRAL'
        ? 'Return to your starting position.'
        : 'Tilt your wrist in sideways to water the plant.';
  } else if (activityId === 'musical_fingers') {
    currentInstruction =
      noteStep === 'RELAX_FINGER'
        ? 'Relax your finger.'
        : 'Move the highlighted finger to play the note.';
  }

  const speechCueKey =
    activityId === 'windmill_garden'
      ? windmillBriefCue
        ? `windmill_turn_${windmillBriefCue.seq}`
        : needsReadyRecovery
        ? `windmill_recovery`
        : 'windmill_idle'
      : activityId === 'dragon_egg_rescue'
      ? `dragon_${dragonCue}_${repsDone}`
      : `${activityId}::${currentInstruction}`;

  const isSpeechActive = gameState === 'PLAYING' && !showStopModal;

  // Spoken instruction coach: speak on start, event transitions, and resume; cancel on pause/stop/mute/exit
  useEffect(() => {
    const coach = speechCoachRef.current;
    if (!coach) return;

    const wasActive = prevSpeechActiveRef.current;
    prevSpeechActiveRef.current = isSpeechActive;

    if (!isSpeechActive) {
      // Cancel pending speech on pause, rest break, or stop modal; allow final celebration to finish on COMPLETED
      if (gameState !== 'COMPLETED' || showStopModal) {
        coach.cancel();
      }
      wasWindmillBriefRef.current = Boolean(windmillBriefCue);
      return;
    }

    if (!wasActive) {
      const reason: 'event' | 'resume' = hasStartedSpeechRef.current ? 'resume' : 'event';
      hasStartedSpeechRef.current = true;
      wasWindmillBriefRef.current = Boolean(windmillBriefCue);
      coach.speak(currentInstruction, {
        key: speechCueKey,
        muted: !audioEnabled,
        force: true,
        reason,
      });
      return;
    }

    // Returning from Windmill's brief "One full turn." back to idle caption updates silently
    const returningFromWindmillBrief =
      activityId === 'windmill_garden' && wasWindmillBriefRef.current && !windmillBriefCue && !needsReadyRecovery;
    wasWindmillBriefRef.current = Boolean(windmillBriefCue);
    if (returningFromWindmillBrief) {
      return;
    }

    coach.speak(currentInstruction, {
      key: speechCueKey,
      muted: !audioEnabled,
      reason: 'event',
    });
  }, [
    activityId,
    audioEnabled,
    currentInstruction,
    gameState,
    isSpeechActive,
    needsReadyRecovery,
    showStopModal,
    speechCueKey,
    windmillBriefCue,
  ]);

  useEffect(() => {
    if (!audioEnabled) {
      speechCoachRef.current?.cancel();
    }
  }, [audioEnabled]);

  useEffect(() => {
    const coach = speechCoachRef.current;
    return () => {
      coach?.cancel();
      if (windmillBriefTimerRef.current !== null) {
        window.clearTimeout(windmillBriefTimerRef.current);
        windmillBriefTimerRef.current = null;
      }
    };
  }, []);

  const handleRepeatInstruction = useCallback(() => {
    speechCoachRef.current?.speak(currentInstruction, {
      key: speechCueKey,
      muted: !audioEnabled,
      force: true,
      reason: 'repeat',
    });
  }, [audioEnabled, currentInstruction, speechCueKey]);

  const handleRetrySave = () => {
    if (!pendingSaveRecordRef.current) return;
    attemptSaveRecord(pendingSaveRecordRef.current);
  };

  const handleStopConfirm = (action: 'rest' | 'stop') => {
    onLogFatigue({
      id: `FAT-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toLocaleTimeString(),
      fatigueScore,
      discomfortReported: discomfortFlag,
      note: discomfortFlag ? 'Stopped during activity due to discomfort' : 'Player paused or stopped session',
      actionTaken: action === 'rest' ? 'rest_break' : 'paused_for_therapist',
    });

    if (action === 'rest') {
      attemptSaveRecord(buildCurrentSessionRecord('Stopped early', fatigueScore, discomfortFlag));
      setShowStopModal(false);
      setRestSecondsLeft(patient.prescription.restIntervalSeconds);
      setGameState('REST_BREAK');
      return;
    }

    const record = buildCurrentSessionRecord('Stopped early', fatigueScore, discomfortFlag);
    const result = attemptSaveRecord(record);
    if (!result.ok) return;
    sessionFinalizedRef.current = true;
    setShowStopModal(false);
    setEndStatus('Stopped early');
    setGameState('COMPLETED');
  };

  const handleChooseAnotherEarly = () => {
    const record = buildCurrentSessionRecord('Stopped early', null, null);
    const result = attemptSaveRecord(record);
    if (result.ok) {
      sessionFinalizedRef.current = true;
      onChooseAnother();
    } else {
      setEndStatus('Stopped early');
      setGameState('COMPLETED');
    }
  };

  const handleResumeGameplay = async () => {
    trackingLostSinceRef.current = null;
    handReturnedSinceRef.current = null;
    trackingGraceUntilRef.current = Date.now() + 2500;
    windmillWristOutSinceRef.current = null;
    if (activityId === 'dragon_egg_rescue') {
      resetDragonEggPickupGate(dragonRef.current);
    } else if (activityId === 'turn_garden_tap') {
      resetGardenTapRecoveryGate(gardenTapRef.current);
      needsReadyRecoveryRef.current = true;
      setNeedsReadyRecovery(true);
    } else if (activityId === 'unlock_garden_door') {
      resetGardenDoorRecoveryGate(gardenDoorRef.current);
      needsReadyRecoveryRef.current = true;
      setNeedsReadyRecovery(true);
    } else if (activityId === 'rake_garden_path') {
      resetRakePathRecoveryGate(rakePathRef.current);
      needsReadyRecoveryRef.current = true;
      setNeedsReadyRecovery(true);
    }
    setGameState('PLAYING');
    setPauseReason(null);
    if (cameraStatus !== 'active') {
      await onStartCamera();
    }
  };

  // Finish / Early-Stop Confirmation Screen
  if (gameState === 'COMPLETED') {
    const savedReps = pendingSaveRecordRef.current?.successfulReps ?? repsDone;
    const savedTarget = pendingSaveRecordRef.current?.targetReps ?? targetReps;
    const savedAccuracy = pendingSaveRecordRef.current?.accuracyPct ?? 100;
    const savedSmoothness = pendingSaveRecordRef.current?.avgWristSmoothness ?? 95;
    const savedSeconds = pendingSaveRecordRef.current?.durationSec ?? sessionSeconds;
    const noun = savedReps === 1 ? activity.finishNounSingular : activity.finishNounPlural;

    return (
      <div className="min-h-[100dvh] game-world-bg flex items-center justify-center p-3 sm:p-8">
        <div className="game-panel rounded-[26px] sm:rounded-[32px] max-w-md w-full p-5 sm:p-8 text-center space-y-5 sm:space-y-6">
          <div
            className={`w-22 h-22 mx-auto rounded-full border-[3px] flex items-center justify-center shadow-md ${
              saveError
                ? 'bg-[#FFE8E2] border-[#C93720]'
                : 'bg-gradient-to-b from-[#FFF59D] to-[#FBBF24] border-[#8B5626]'
            }`}
          >
            {saveError ? (
              <AlertCircle className="w-11 h-11 text-[#C93720]" aria-hidden="true" />
            ) : (
              <ActivityIcon activityId={activity.id} className="w-11 h-11" />
            )}
          </div>

          <div className="space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#1E7E24]">
              Level {selectedLevel} · {levelCfg.title}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#3E220C] font-display">
              {endStatus === 'Completed'
                ? activityId === 'catch_fireflies'
                  ? FIREFLY_COMPLETE_CUE
                  : `You ${activity.finishVerb} ${savedTarget} ${
                      savedTarget === 1 ? activity.finishNounSingular : activity.finishNounPlural
                    }!`
                : 'Activity Stopped Early'}
            </h1>

            {/* Session Results Summary Cards (Progress, Accuracy, Smoothness, Time) */}
            <div className="grid grid-cols-2 gap-2.5 pt-1 text-left">
              <div className="rounded-2xl bg-[#FFFDF4] border-2 border-[#D8B47C] px-3 py-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#7A522C]">
                  Progress
                </p>
                <p className="text-base sm:text-lg font-bold font-display text-[#186E1D] tabular-nums">
                  {savedReps} / {savedTarget}{' '}
                  <span className="text-xs font-extrabold text-[#5A3416]">{noun}</span>
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFFDF4] border-2 border-[#D8B47C] px-3 py-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#7A522C]">
                  Duration
                </p>
                <p className="text-base sm:text-lg font-bold font-display text-[#3E220C] tabular-nums">
                  {savedSeconds}s
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFFDF4] border-2 border-[#D8B47C] px-3 py-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#7A522C]">
                  Accuracy
                </p>
                <p className="text-base sm:text-lg font-bold font-display text-[#8A4A04] tabular-nums">
                  {savedAccuracy}%
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFFDF4] border-2 border-[#D8B47C] px-3 py-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#7A522C]">
                  Smoothness
                </p>
                <p className="text-base sm:text-lg font-bold font-display text-[#035C87] tabular-nums">
                  {savedSmoothness}%
                </p>
              </div>
            </div>

            {saveError ? (
              <div className="p-3.5 rounded-2xl bg-[#FFE8E2] border-2 border-[#E08A78] text-sm font-bold text-[#7A1D11] space-y-2">
                <p className="font-extrabold">Session couldn’t be saved</p>
                <p className="text-xs">{saveError}</p>
              </div>
            ) : (
              <p className="text-sm sm:text-base font-bold text-[#6E4726]">
                Saved for{' '}
                <span className="font-extrabold text-[#3E220C]">
                  {sessionPatientNameRef.current || 'Player'}
                </span>
                . Take a gentle rest before your next activity.
              </p>
            )}
          </div>

          <div className="space-y-3 pt-1">
            {saveError ? (
              <button
                type="button"
                onClick={handleRetrySave}
                className="game-btn-coral w-full min-h-[56px] inline-flex items-center justify-center gap-2 rounded-2xl text-lg font-bold font-display cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" aria-hidden="true" />
                Retry
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                onStopCamera();
                onChooseAnother();
              }}
              className="game-btn-green w-full min-h-[58px] inline-flex items-center justify-center gap-2 rounded-2xl text-lg font-bold font-display cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              Back to Game Zone
            </button>
            <button
              type="button"
              onClick={async () => {
                resetForNewSession();
                attemptSaveRecord(buildCurrentSessionRecord('Stopped early'));
                await onStartCamera();
              }}
              className="game-btn-wood w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl text-sm font-extrabold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Play Again
            </button>
            <button
              type="button"
              onClick={() => {
                onStopCamera();
                onBackToGarden();
              }}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl text-[#6E4726] hover:text-[#3E220C] hover:bg-[#F5E3BC] text-xs font-extrabold cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              Garden Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleTogglePause = () => {
    if (gameState === 'PLAYING') {
      autoSaveOnExitRef.current();
      onStopCamera();
      setGameState('PAUSED');
      setPauseReason('manual');
    } else {
      void handleResumeGameplay();
    }
  };

  return (
    <div
      data-testid="gameplay-root"
      data-layout-mode={isMobilePlay ? 'mobile-fullscreen' : 'desktop'}
      className={
        isMobilePlay
          ? 'fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#12100E] text-[#3E220C] flex flex-col select-none touch-none'
          : 'min-h-[100dvh] game-world-bg text-[#3E220C] flex flex-col'
      }
    >
      {/* Desktop Carved Wood Game Play HUD Header (Hidden during mobile full-screen play) */}
      {!isMobilePlay && (
        <header className="sticky top-0 z-20 game-wood-bar">
          <div className="max-w-5xl mx-auto px-2.5 sm:px-6 py-2 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <h1 className="text-sm sm:text-xl font-bold font-display game-header-title truncate inline-flex items-center gap-1.5 sm:gap-2 min-w-0">
                <ActivityIcon activityId={activity.id} className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                <span className="truncate">
                  {activity.title} · <span className="sm:hidden">L{selectedLevel}</span>
                  <span className="hidden sm:inline">Level {selectedLevel}</span>
                </span>
              </h1>

              <div className="md:hidden flex items-center gap-1.5 text-[11px] font-extrabold text-[#FDEAC2] tabular-nums whitespace-nowrap shrink-0">
                <span className="text-[#9DF77B]">
                  {repsDone}/{targetReps}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-white">{sessionSeconds}s</span>
              </div>
            </div>

            <div className="grid grid-cols-4 md:flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAudioEnabled((a) => !a)}
                aria-label={audioEnabled ? 'Mute spoken instructions' : 'Unmute spoken instructions'}
                aria-pressed={!audioEnabled}
                title={audioEnabled ? 'Mute voice & sound' : 'Unmute voice & sound'}
                className={`min-h-[40px] sm:min-h-[44px] px-2 sm:px-3 rounded-xl sm:rounded-2xl inline-flex items-center justify-center gap-1 text-[11px] sm:text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                  audioEnabled ? 'game-btn-wood' : 'game-btn-coral'
                }`}
              >
                {audioEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#1E8A24] shrink-0" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{audioEnabled ? 'Voice' : 'Muted'}</span>
              </button>

              <button
                type="button"
                onClick={handleRepeatInstruction}
                aria-label="Repeat instruction"
                title="Repeat current instruction"
                className="game-btn-wood min-h-[40px] sm:min-h-[44px] px-2 sm:px-3 rounded-xl sm:rounded-2xl inline-flex items-center justify-center gap-1 text-[11px] sm:text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                <span className="hidden lg:inline">Repeat instruction</span>
                <span className="lg:hidden">Repeat</span>
              </button>

              <button
                type="button"
                onClick={handleTogglePause}
                className="game-btn-gold min-h-[40px] sm:min-h-[44px] px-2 sm:px-3.5 text-[11px] sm:text-sm rounded-xl sm:rounded-2xl inline-flex items-center justify-center gap-1 font-extrabold cursor-pointer whitespace-nowrap"
              >
                {gameState === 'PLAYING' ? (
                  <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{gameState === 'PLAYING' ? 'Pause' : 'Resume'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowStopModal(true)}
                className="game-btn-coral min-h-[40px] sm:min-h-[44px] px-2 sm:px-3.5 text-[11px] sm:text-sm rounded-xl sm:rounded-2xl inline-flex items-center justify-center gap-1 font-extrabold cursor-pointer whitespace-nowrap"
              >
                <Square className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>Stop</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Focused Game Scene (Edge-to-edge on mobile, framed on desktop) */}
      <main
        className={
          isMobilePlay
            ? 'flex-1 relative w-full h-full overflow-hidden flex flex-col'
            : 'flex-1 max-w-4xl w-full mx-auto px-2.5 sm:px-6 py-3 sm:py-5 flex flex-col gap-2.5 sm:gap-3.5'
        }
      >
        {/* Desktop-only top telemetry, how-to card, and phase meters */}
        {!isMobilePlay && (
          <>
            {/* Clean Unboxed Live Session Telemetry Strip */}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 text-[11px] sm:text-xs font-extrabold text-[#4E2C12]">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <span className="text-[#2C1606]">{sessionPatientNameRef.current || 'Player'}</span>
                <span aria-hidden="true" className="text-[#8B5626]">·</span>
                <span className="capitalize">{sessionAffectedHandRef.current} hand</span>
                <span aria-hidden="true" className="text-[#8B5626]">·</span>
                <span className="text-[#186E1D] tabular-nums">
                  {repsDone} of {targetReps} {activity.finishNounPlural}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
                <span ref={accuracyTextRef} className="text-[#8A4A04]">
                  Accuracy 100%
                </span>
                <span aria-hidden="true" className="text-[#8B5626]">·</span>
                <span ref={smoothnessTextRef} className="text-[#035C87]">
                  Smoothness 95%
                </span>
                <span aria-hidden="true" className="hidden md:inline text-[#8B5626]">·</span>
                <span className="hidden md:inline font-mono text-[#3E220C]">{sessionSeconds}s</span>
              </div>
            </div>

            {/* Parchment How-To Instruction Strip Across All Levels */}
            <div className="game-panel rounded-2xl px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm text-[#3E220C] flex items-start gap-2">
              <span className="font-extrabold text-[#1E7E24] shrink-0">How to play:</span>
              <span className="font-bold text-[#6E4726] leading-snug">{GAME_HOW_TO_GUIDE[activityId]}</span>
            </div>

            {/* Grow a Flower Phase Bar */}
            {activityId === 'magic_flower' && (
              <div className="game-panel rounded-2xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                      flowerStage === 'WAITING_OPEN'
                        ? 'bg-gradient-to-b from-[#6CE24B] to-[#249B24] border-[#165E19] text-white shadow-sm'
                        : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                    }`}
                  >
                    Open Hand
                  </div>
                  <span className="text-[#8B5626] font-extrabold" aria-hidden="true">
                    →
                  </span>
                  <div
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                      flowerStage === 'BLOOMED_WAIT_CLOSE'
                        ? 'bg-gradient-to-b from-[#FF8D72] to-[#C93720] border-[#791B0E] text-white shadow-sm'
                        : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                    }`}
                  >
                    Close Hand
                  </div>
                </div>

                <div className="flex-1 sm:max-w-xs space-y-1">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#6E4726]">
                    <span>Bloom Opening</span>
                    <span ref={flowerOpenPctRef} className="font-mono text-[#3E220C] tabular-nums">
                      0%
                    </span>
                  </div>
                  <div className="h-3.5 bg-[#E6CBA0] border-2 border-[#8B5626] rounded-full overflow-hidden">
                    <div
                      ref={flowerOpenBarRef}
                      className="h-full bg-gradient-to-b from-[#74E84C] to-[#249B24]"
                      style={{ width: '0%' }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Level 2 Phase Bar */}
            {isL2 && (
              <div className="game-panel rounded-2xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
                  {activityId === 'turn_garden_tap' && (
                    <>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          tapPhase === 'GRIP_TO_OPEN' || tapPhase === 'GRIP_TO_CLOSE'
                            ? 'bg-gradient-to-b from-[#6CE24B] to-[#249B24] border-[#165E19] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Half-Curl Hold
                      </div>
                      <span className="text-[#8B5626] font-extrabold" aria-hidden="true">→</span>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          tapPhase === 'TWIST_TO_OPEN'
                            ? 'bg-gradient-to-b from-[#6CE24B] to-[#249B24] border-[#165E19] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Twist Open
                      </div>
                      <span className="text-[#8B5626] font-extrabold" aria-hidden="true">→</span>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          tapPhase === 'BLOOMING'
                            ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] border-[#075985] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Bloom
                      </div>
                      <span className="text-[#8B5626] font-extrabold" aria-hidden="true">→</span>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          tapPhase === 'TWIST_TO_CLOSE'
                            ? 'bg-gradient-to-b from-[#FF8D72] to-[#C93720] border-[#791B0E] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Twist Close
                      </div>
                    </>
                  )}

                  {activityId === 'unlock_garden_door' && (
                    <>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          doorPhase === 'PICK_UP'
                            ? 'bg-gradient-to-b from-[#6CE24B] to-[#249B24] border-[#165E19] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Pinch Key
                      </div>
                      <span className="text-[#8B5626] font-extrabold" aria-hidden="true">→</span>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          doorPhase === 'CARRY_TO_LOCK'
                            ? 'bg-gradient-to-b from-[#6CE24B] to-[#249B24] border-[#165E19] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Place in Lock
                      </div>
                      <span className="text-[#8B5626] font-extrabold" aria-hidden="true">→</span>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          doorPhase === 'TURN_TO_UNLOCK' || doorPhase === 'DOOR_OPENING'
                            ? 'bg-gradient-to-b from-[#FF8D72] to-[#C93720] border-[#791B0E] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Twist Fingers
                      </div>
                    </>
                  )}

                  {activityId === 'rake_garden_path' && (
                    <>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          rakePhase === 'WAIT_REACH'
                            ? 'bg-gradient-to-b from-[#6CE24B] to-[#249B24] border-[#165E19] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Reach Leaves
                      </div>
                      <span className="text-[#8B5626] font-extrabold" aria-hidden="true">→</span>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          rakePhase === 'CURL_GATHER'
                            ? 'bg-gradient-to-b from-[#6CE24B] to-[#249B24] border-[#165E19] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Curl Gather
                      </div>
                      <span className="text-[#8B5626] font-extrabold" aria-hidden="true">→</span>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          rakePhase === 'OPEN_COLLECT' || rakePhase === 'DEPOSITING'
                            ? 'bg-gradient-to-b from-[#FF8D72] to-[#C93720] border-[#791B0E] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Open Collect
                      </div>
                    </>
                  )}
                </div>

                <div className="flex-1 sm:max-w-[210px] space-y-1">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#6E4726]">
                    <span>
                      {activityId === 'turn_garden_tap'
                        ? tapPhase === 'GRIP_TO_OPEN' || tapPhase === 'GRIP_TO_CLOSE'
                          ? 'Finger Grip'
                          : tapPhase === 'BLOOMING'
                          ? 'Flower Bloom'
                          : 'Wrist Twist'
                        : activityId === 'unlock_garden_door'
                        ? doorPhase === 'TURN_TO_UNLOCK' || doorPhase === 'DOOR_OPENING'
                          ? 'Key Twist'
                          : 'Key Alignment'
                        : rakePhase === 'CURL_GATHER'
                        ? 'Leaf Gather'
                        : 'Finger Reach'}
                    </span>
                    <span ref={level2MeterPctRef} className="font-mono text-[#3E220C] tabular-nums">
                      0%
                    </span>
                  </div>
                  <div className="h-3.5 bg-[#E6CBA0] border-2 border-[#8B5626] rounded-full overflow-hidden">
                    <div
                      ref={level2MeterBarRef}
                      className="h-full bg-gradient-to-b from-[#74E84C] to-[#249B24]"
                      style={{ width: '0%' }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Level 3 Phase Bar */}
            {isL3 && (
              <div className="game-panel rounded-2xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
                  {activityId === 'windmill_garden' && (
                    <>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          !windmillActive
                            ? 'bg-gradient-to-b from-[#6CE24B] to-[#249B24] border-[#165E19] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Center Wrist
                      </div>
                      <span className="text-[#8B5626] font-extrabold" aria-hidden="true">→</span>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          windmillActive
                            ? 'bg-gradient-to-b from-[#FF8D72] to-[#C93720] border-[#791B0E] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Sweep Full Circle
                      </div>
                    </>
                  )}

                  {activityId === 'catch_fireflies' && (
                    <>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          !fireflyInReach
                            ? 'bg-gradient-to-b from-[#6CE24B] to-[#249B24] border-[#165E19] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Open Over Firefly
                      </div>
                      <span className="text-[#8B5626] font-extrabold" aria-hidden="true">→</span>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          fireflyInReach
                            ? 'bg-gradient-to-b from-[#FF8D72] to-[#C93720] border-[#791B0E] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Close to Catch
                      </div>
                    </>
                  )}

                  {activityId === 'dragon_egg_rescue' && (
                    <>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          dragonPhase === 'REACH_EGG'
                            ? 'bg-gradient-to-b from-[#6CE24B] to-[#249B24] border-[#165E19] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Touch Egg
                      </div>
                      <span className="text-[#8B5626] font-extrabold" aria-hidden="true">→</span>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          dragonPhase === 'CARRY_TO_NET' && !dragonAligned
                            ? 'bg-gradient-to-b from-[#6CE24B] to-[#249B24] border-[#165E19] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Steer Over Net
                      </div>
                      <span className="text-[#8B5626] font-extrabold" aria-hidden="true">→</span>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-colors ${
                          (dragonPhase === 'CARRY_TO_NET' && dragonAligned) ||
                          dragonPhase === 'FALLING' ||
                          dragonPhase === 'LANDED'
                            ? 'bg-gradient-to-b from-[#FF8D72] to-[#C93720] border-[#791B0E] text-white'
                            : 'bg-[#F5E4BE] border-[#C89F65] text-[#6E4726]'
                        }`}
                      >
                        Tip to Release
                      </div>
                    </>
                  )}
                </div>

                <div className="flex-1 sm:max-w-[210px] space-y-1">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#6E4726]">
                    <span>
                      {activityId === 'windmill_garden'
                        ? 'Circle Progress'
                        : activityId === 'catch_fireflies'
                        ? 'Hand Opening'
                        : 'Net Alignment'}
                    </span>
                    <span ref={level3MeterPctRef} className="font-mono text-[#3E220C] tabular-nums">
                      0%
                    </span>
                  </div>
                  <div className="h-3.5 bg-[#E6CBA0] border-2 border-[#8B5626] rounded-full overflow-hidden">
                    <div
                      ref={level3MeterBarRef}
                      className="h-full bg-gradient-to-b from-[#74E84C] to-[#249B24]"
                      style={{ width: '0%' }}
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Single Persistent AR Game Stage (Never unmounts video stream across layout or rotation changes) */}
        <div
          ref={stageContainerRef}
          data-testid="ar-game-stage"
          className={
            isMobilePlay
              ? 'relative flex-1 w-full h-full overflow-hidden select-none bg-[#12100E]'
              : 'relative w-full aspect-[4/3] rounded-[22px] sm:rounded-[28px] overflow-hidden select-none bg-[#221A12] game-stage-frame'
          }
        >
          <video
            ref={handleVideoRef}
            autoPlay
            playsInline
            muted
            className={`absolute inset-0 w-full h-full object-cover -scale-x-100 ${
              cameraStatus === 'active'
                ? 'opacity-100'
                : 'opacity-0 pointer-events-none'
            }`}
          />

          <canvas
            ref={canvasRef}
            className="relative z-10 block w-full h-full"
          />

          {cameraStatus !== 'active' && gameState === 'PLAYING' && (
            <div className="absolute inset-0 z-25 bg-[#2A1B0E]/82 flex items-center justify-center p-3 sm:p-5 overflow-y-auto touch-auto">
              <div className="game-panel rounded-[22px] sm:rounded-[28px] p-4 sm:p-6 max-w-sm w-full text-center space-y-2.5 sm:space-y-4 my-auto max-h-[90dvh] overflow-y-auto">
                <Camera className="w-8 h-8 sm:w-10 sm:h-10 text-[#1F8B24] mx-auto" aria-hidden="true" />
                <h2 className="text-lg sm:text-xl font-bold font-display text-[#3E220C]">Camera Not Active</h2>
                <p className="text-xs sm:text-sm font-bold text-[#6E4726]">
                  {cameraError ||
                    'Turn on your camera so HandQuest can track your hand and wrist movements.'}
                </p>
                <button
                  type="button"
                  onClick={() => void onStartCamera()}
                  disabled={cameraStatus === 'loading'}
                  className="game-btn-green w-full min-h-[44px] sm:min-h-[50px] rounded-2xl text-sm sm:text-base font-bold font-display cursor-pointer disabled:opacity-60"
                >
                  {cameraStatus === 'loading' ? 'Starting Camera...' : 'Turn On Camera'}
                </button>
                {(cameraPermission === 'denied' ||
                  cameraPermission === 'blocked-by-policy' ||
                  Boolean(cameraError && /permission|blocked|preview window/i.test(cameraError))) &&
                  isEmbeddedInIframe() &&
                  typeof window !== 'undefined' && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="game-btn-wood w-full min-h-[40px] sm:min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl text-xs sm:text-sm font-extrabold"
                    >
                      <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Open in New Tab to Allow Camera
                    </a>
                  )}
              </div>
            </div>
          )}

          {cameraStatus === 'active' &&
            trackingEngineStatus === 'loading' &&
            gameState === 'PLAYING' && (
              <div
                className={`absolute left-1/2 -translate-x-1/2 z-20 bg-[#3E220C]/92 text-[#FFF7D6] px-3 sm:px-4 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold pointer-events-none border-2 border-[#C89452] whitespace-nowrap ${
                  isMobilePlay ? (isLandscapePlay ? 'bottom-16' : 'bottom-20') : 'bottom-12 sm:bottom-16'
                }`}
              >
                Loading hand tracker...
              </div>
            )}

          {/* Shared Mobile Full-Screen Safe-Area HUD (Top Title + Progress + Compact Cue) */}
          {isMobilePlay ? (
            <>
              <div
                ref={topHudRef}
                data-testid="mobile-top-hud"
                className="absolute top-0 left-0 right-0 z-20 pointer-events-none"
                style={{
                  paddingTop: 'max(0.45rem, env(safe-area-inset-top))',
                  paddingLeft: 'max(0.6rem, env(safe-area-inset-left))',
                  paddingRight: 'max(0.6rem, env(safe-area-inset-right))',
                }}
              >
                <div
                  className={`mobile-play-hud-bar mx-auto max-w-xl rounded-2xl px-3 flex items-center justify-between gap-2 ${
                    isLandscapePlay ? 'py-1' : 'py-1.5'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ActivityIcon activityId={activity.id} className="w-4 h-4 shrink-0" />
                    <h1 className="text-xs sm:text-sm font-bold font-display text-[#FFFDF4] truncate">
                      {activity.title} · L{selectedLevel}
                    </h1>
                  </div>
                  <span
                    data-testid="mobile-progress-counter"
                    className="text-xs sm:text-sm font-extrabold font-display tabular-nums text-[#FFE566] whitespace-nowrap shrink-0"
                  >
                    {repsDone}/{targetReps}
                  </span>
                </div>

                {/* Compact Readable Movement Cue Overlay (Keeps center viewport clear) */}
                <div className={`flex justify-center ${isLandscapePlay ? 'mt-1' : 'mt-1.5'}`}>
                  <div
                    role="status"
                    aria-live="polite"
                    data-testid="live-instruction-caption"
                    className={`mobile-play-cue-pill rounded-xl font-bold font-display text-[#3E220C] text-center leading-tight max-w-[94%] ${
                      isLandscapePlay ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
                    }`}
                  >
                    {currentInstruction}
                  </div>
                </div>
              </div>

              {/* Shared Mobile Safe-Area Bottom Action Bar (Voice, Repeat, Pause, Stop) */}
              <div
                ref={bottomHudRef}
                data-testid="mobile-bottom-controls"
                className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-[#160D06]/82 via-[#160D06]/42 to-transparent pt-3"
                style={{
                  paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
                  paddingLeft: 'max(0.6rem, env(safe-area-inset-left))',
                  paddingRight: 'max(0.6rem, env(safe-area-inset-right))',
                }}
              >
                <div className="mx-auto max-w-md grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAudioEnabled((a) => !a)}
                    aria-label={audioEnabled ? 'Mute spoken instructions' : 'Unmute spoken instructions'}
                    aria-pressed={!audioEnabled}
                    className={`${isLandscapePlay ? 'min-h-[44px]' : 'min-h-[48px]'} px-1.5 rounded-xl inline-flex items-center justify-center gap-1 text-[11px] font-extrabold cursor-pointer whitespace-nowrap ${
                      audioEnabled ? 'game-btn-wood' : 'game-btn-coral'
                    }`}
                  >
                    {audioEnabled ? (
                      <Volume2 className="w-4 h-4 text-[#1E8A24] shrink-0" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{audioEnabled ? 'Voice' : 'Muted'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRepeatInstruction}
                    aria-label="Repeat instruction"
                    className={`game-btn-wood ${isLandscapePlay ? 'min-h-[44px]' : 'min-h-[48px]'} px-1.5 rounded-xl inline-flex items-center justify-center gap-1 text-[11px] font-extrabold cursor-pointer whitespace-nowrap`}
                  >
                    <RotateCw className="w-3.5 h-3.5 shrink-0 text-[#B45309]" aria-hidden="true" />
                    <span>Repeat</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTogglePause}
                    aria-label={gameState === 'PLAYING' ? 'Pause activity' : 'Resume activity'}
                    className={`game-btn-gold ${isLandscapePlay ? 'min-h-[44px]' : 'min-h-[48px]'} px-1.5 rounded-xl inline-flex items-center justify-center gap-1 text-[11px] font-extrabold cursor-pointer whitespace-nowrap`}
                  >
                    {gameState === 'PLAYING' ? (
                      <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{gameState === 'PLAYING' ? 'Pause' : 'Resume'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowStopModal(true)}
                    aria-label="Stop activity"
                    className={`game-btn-coral ${isLandscapePlay ? 'min-h-[44px]' : 'min-h-[48px]'} px-1.5 rounded-xl inline-flex items-center justify-center gap-1 text-[11px] font-extrabold cursor-pointer whitespace-nowrap`}
                  >
                    <Square className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Stop</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Desktop Chunky Parchment Ribbon Instruction Caption Across All Levels */}
              <div className="absolute top-2 left-2 right-2 sm:top-3 sm:left-3 sm:right-3 z-20 flex justify-center pointer-events-none">
                <div
                  role="status"
                  aria-live="polite"
                  data-testid="live-instruction-caption"
                  className="bg-[#FFFDF2]/95 text-[#3E220C] px-3 py-1.5 sm:px-5 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs sm:text-lg font-bold font-display text-center leading-snug max-w-[96%] border-2 sm:border-[2.5px] border-[#8B5626] shadow-[0_3px_0_#5C3514,0_6px_14px_rgba(34,18,5,0.3)]"
                >
                  {currentInstruction}
                </div>
              </div>

              {/* Desktop Chunky Bottom Wood & Emerald Game Score Meter Across All Levels */}
              <div className="absolute bottom-2 left-2 right-2 sm:bottom-3 sm:left-3 sm:right-3 z-20 flex items-center justify-between gap-2.5 sm:gap-3 bg-[#4A280F]/92 text-[#FFFDF4] px-3 py-1.5 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl pointer-events-none border-2 border-[#C89452] shadow-md">
                <span className="text-xs sm:text-base font-bold font-display tabular-nums text-[#FFE566] whitespace-nowrap shrink-0">
                  {activityId === 'catch_fireflies'
                    ? `Caught ${repsDone} of ${targetReps}`
                    : activityId === 'dragon_egg_rescue'
                    ? `Rescued ${repsDone} of ${targetReps}`
                    : `${repsDone} of ${targetReps} ${activity.finishNounPlural}`}
                </span>
                <div className="flex-1 max-w-xs h-3 sm:h-3.5 bg-[#2A1506] border-2 border-[#C89452] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-b from-[#7DF056] via-[#34C132] to-[#1F9321] transition-all duration-200"
                    style={{ width: `${Math.round((repsDone / Math.max(1, targetReps)) * 100)}%` }}
                  />
                </div>
              </div>
            </>
          )}

          {/* Pause / Tracking Recovery / Rest Overlay */}
          {gameState !== 'PLAYING' && (
            <div className="absolute inset-0 z-30 bg-[#2A1B0E]/82 flex items-center justify-center p-3 sm:p-5 overflow-y-auto touch-auto">
              <div className="game-panel rounded-[22px] sm:rounded-[28px] p-4 sm:p-8 max-w-sm w-full text-center space-y-2.5 sm:space-y-4 my-auto max-h-[90dvh] overflow-y-auto">
                {gameState === 'REST_BREAK' ? (
                  <>
                    <Coffee className="w-8 h-8 sm:w-10 sm:h-10 text-[#1E8A24] mx-auto" aria-hidden="true" />
                    <h2 className="text-lg sm:text-2xl font-bold font-display text-[#3E220C]">Take a Rest</h2>
                    <p className="text-xs sm:text-sm font-bold text-[#6E4726]">
                      Let your hand and wrist relax. Resume whenever you feel ready.
                    </p>
                    <div className="text-2xl sm:text-3xl font-mono font-bold text-[#1E7E24]">{restSecondsLeft}s</div>
                    <button
                      type="button"
                      onClick={() => void handleResumeGameplay()}
                      className="game-btn-green w-full min-h-[44px] sm:min-h-[50px] rounded-2xl text-sm sm:text-base font-bold font-display cursor-pointer"
                    >
                      Resume Now
                    </button>
                  </>
                ) : pauseReason === 'tracking_lost' ? (
                  <>
                    <AlertCircle className="w-8 h-8 sm:w-10 sm:h-10 text-[#C93720] mx-auto" aria-hidden="true" />
                    <h2 className="text-lg sm:text-2xl font-bold font-display text-[#3E220C]">Hand Not Visible</h2>
                    <p className="text-xs sm:text-sm font-bold text-[#6E4726]">
                      Move your hand and wrist back inside the camera view with steady light to continue.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleResumeGameplay()}
                      className="game-btn-green w-full min-h-[44px] sm:min-h-[50px] rounded-2xl text-sm sm:text-base font-bold font-display cursor-pointer"
                    >
                      Try Again
                    </button>
                  </>
                ) : pauseReason === 'wrist_out_of_zone' ? (
                  <>
                    <AlertCircle className="w-8 h-8 sm:w-10 sm:h-10 text-[#D97706] mx-auto" aria-hidden="true" />
                    <h2 className="text-lg sm:text-2xl font-bold font-display text-[#3E220C]">Wrist Left Center</h2>
                    <p className="text-xs sm:text-sm font-bold text-[#6E4726]">
                      Center your wrist over the brass wheel hub to keep turning the blades.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleResumeGameplay()}
                      className="game-btn-green w-full min-h-[44px] sm:min-h-[50px] rounded-2xl text-sm sm:text-base font-bold font-display cursor-pointer"
                    >
                      Recenter &amp; Resume
                    </button>
                  </>
                ) : (
                  <>
                    <h2 className="text-lg sm:text-2xl font-bold font-display text-[#3E220C]">Activity Paused</h2>
                    <p className="text-xs sm:text-sm font-bold text-[#6E4726]">
                      Take your time. Stop immediately if you notice any discomfort.
                    </p>
                    <div className="space-y-2 sm:space-y-2.5">
                      <button
                        type="button"
                        onClick={() => void handleResumeGameplay()}
                        className="game-btn-green w-full min-h-[44px] sm:min-h-[50px] rounded-2xl text-sm sm:text-base font-bold font-display cursor-pointer"
                      >
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={handleChooseAnotherEarly}
                        className="game-btn-wood w-full min-h-[42px] sm:min-h-[48px] rounded-2xl text-xs sm:text-sm font-extrabold cursor-pointer"
                      >
                        Choose Another Activity
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Desktop-only supplementary strips below stage */}
        {!isMobilePlay && (
          <>
            {/* Live Wrist Movement Strip (Only shown in Water Plants) */}
            {activityId === 'water_garden' && (
              <div className="game-panel rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center justify-between sm:justify-start gap-3">
                  <span className="text-xs sm:text-sm font-extrabold text-[#3E220C]">
                    Wrist Movement
                  </span>
                  <span
                    ref={wristDegTextRef}
                    className="font-mono text-xs sm:text-sm font-bold text-[#0369A1] tabular-nums"
                  >
                    Show wrist
                  </span>
                </div>

                <div className="flex-1 flex items-center gap-3">
                  <div className="relative flex-1 h-3.5 bg-[#E6CBA0] border-2 border-[#8B5626] rounded-full overflow-hidden">
                    <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-[#3E220C]/40" />
                    <div
                      ref={wristNeedleRef}
                      className="absolute top-0 bottom-0 w-3.5 -ml-[7px] rounded-full bg-[#0284C7]"
                      style={{ left: '50%' }}
                    />
                  </div>

                  <div className="w-28 space-y-0.5">
                    <div className="text-[11px] font-extrabold text-[#6E4726] text-right">
                      Pour Progress
                    </div>
                    <div className="h-3 bg-[#E6CBA0] border-2 border-[#8B5626] rounded-full overflow-hidden">
                      <div
                        ref={waterMeterBarRef}
                        className="h-full bg-gradient-to-b from-[#38BDF8] to-[#0284C7]"
                        style={{ width: '0%' }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 5-Plant Garden Bench Status Strip (Water Plants) */}
            {activityId === 'water_garden' && (
              <div className="game-panel rounded-2xl p-3.5 sm:p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-extrabold text-[#6E4726]">
                    Garden Bench Plants
                  </span>
                  <span className="text-xs font-extrabold text-[#1E7E24] tabular-nums">
                    {wateredPlants.length} / {WATER_PLANT_POTS.length} watered
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                  {WATER_PLANT_POTS.map((pot, idx) => {
                    const done = wateredPlants.includes(idx);
                    const l3NextIdx = WATER_L3_ORDER[wateredPlants.length] ?? -1;
                    const isNextRequired = selectedLevel === 3 && idx === l3NextIdx && !done;
                    const aimed = idx === aimedPlantIdx && !done;
                    return (
                      <div
                        key={pot.name}
                        className={`h-12 sm:h-14 rounded-xl border-2 flex flex-col items-center justify-center transition-colors ${
                          done
                            ? 'bg-[#DCFCE7] border-[#22A82E] text-[#14532D]'
                            : isNextRequired || aimed
                            ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                            : 'bg-[#F5E6C4] border-[#C89F65] text-[#7A522C]'
                        }`}
                      >
                        <Flower2
                          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${done ? 'scale-110' : 'opacity-65'}`}
                          aria-hidden="true"
                        />
                        <span className="text-[10px] sm:text-[11px] font-extrabold mt-0.5 truncate max-w-full px-1">
                          {isNextRequired ? `${pot.name} ★` : pot.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Grow a Flower Planter Collection Bed */}
            {activityId === 'magic_flower' && (
              <div className="game-panel rounded-2xl p-3 sm:p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-extrabold text-[#6E4726]">
                    Your Flower Bed
                  </span>
                  <span className="text-xs font-extrabold text-[#1E7E24] tabular-nums">
                    {repsDone} / {targetReps} bloomed
                  </span>
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5 sm:gap-2">
                  {Array.from({ length: targetReps }).map((_, i) => {
                    const bloomed = i < repsDone;
                    return (
                      <div
                        key={i}
                        className={`h-12 sm:h-14 rounded-xl border-2 flex flex-col items-center justify-center transition-colors ${
                          bloomed
                            ? 'bg-[#FFE4EC] border-[#EC4899] text-[#BE185D]'
                            : 'bg-[#F5E6C4] border-[#C89F65] text-[#8B6239]'
                        }`}
                      >
                        <Flower2
                          className={`w-4 h-4 sm:w-5 sm:h-5 ${bloomed ? 'scale-110' : 'opacity-45'}`}
                          aria-hidden="true"
                        />
                        <span className="text-[9px] sm:text-[10px] font-extrabold mt-0.5">
                          {bloomed ? 'Bloomed' : 'Bud'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Stop / Rest Modal */}
      {showStopModal && (
        <div className="fixed inset-0 z-50 bg-[#2A1B0E]/72 flex items-center justify-center p-3 sm:p-4 overflow-y-auto touch-auto">
          <div className="game-panel rounded-[24px] sm:rounded-[28px] max-w-md w-full p-5 sm:p-6 space-y-4 my-auto max-h-[92dvh] overflow-y-auto">
            <h2 className="text-xl sm:text-2xl font-bold font-display text-[#3E220C]">Stop or Take a Rest?</h2>
            <p className="text-xs sm:text-sm font-bold text-[#6E4726]">
              Never push through pain. Let us know how your hand feels.
            </p>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-extrabold text-[#6E4726] mb-1">
                  <span>How tired does your hand feel?</span>
                  <span className="font-mono text-[#3E220C]">{fatigueScore} of 5</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={fatigueScore}
                  onChange={(e) => setFatigueScore(Number(e.target.value))}
                  className="w-full accent-[#249B24]"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm font-bold text-[#3E220C] cursor-pointer py-1">
                <input
                  type="checkbox"
                  checked={discomfortFlag}
                  onChange={(e) => setDiscomfortFlag(e.target.checked)}
                  className="w-5 h-5 rounded border-[#8B5626] text-[#C93720]"
                />
                I feel pain or unusual discomfort
              </label>
            </div>

            {saveError && (
              <div className="p-3.5 rounded-2xl bg-[#FFE8E2] border-2 border-[#E08A78] text-sm font-bold text-[#7A1D11] flex items-center justify-between gap-3">
                <div>
                  <p className="font-extrabold">Session couldn’t be saved</p>
                  <p className="text-xs">{saveError}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!pendingSaveRecordRef.current) return;
                    const res = attemptSaveRecord(pendingSaveRecordRef.current);
                    if (res.ok) {
                      setShowStopModal(false);
                      setEndStatus('Stopped early');
                      setGameState('COMPLETED');
                    }
                  }}
                  className="game-btn-coral min-h-[40px] px-4 rounded-xl text-xs font-extrabold shrink-0 cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => handleStopConfirm('rest')}
                className="game-btn-green flex-1 min-h-[46px] sm:min-h-[48px] rounded-2xl text-sm font-bold font-display cursor-pointer"
              >
                Take a Rest Break
              </button>
              <button
                type="button"
                onClick={() => handleStopConfirm('stop')}
                className="game-btn-coral flex-1 min-h-[46px] sm:min-h-[48px] rounded-2xl text-sm font-bold font-display cursor-pointer"
              >
                End Activity
              </button>
              <button
                type="button"
                onClick={() => {
                  setSaveError(null);
                  setShowStopModal(false);
                }}
                className="game-btn-wood min-h-[46px] sm:min-h-[48px] px-4 rounded-2xl text-sm font-extrabold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
