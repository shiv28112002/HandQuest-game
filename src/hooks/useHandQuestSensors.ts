import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CalibrationProfile,
  FsrReading,
  HandFeatures,
  ImuReading,
  NormalizedLandmark,
} from '../types/handquest';
import { extractHandFeatures } from '../utils/handKinematics';

export const DEFAULT_CALIBRATION: CalibrationProfile = {
  affectedHand: 'right',
  openHandTargetSpread: 0.68,
  closedHandTargetSpread: 0.25,
  pinchThreshold: 0.34,
  oppositionThreshold: 0.36,
  wristTargetPitchMin: -22,
  wristTargetPitchMax: 24,
  fsrRestingBaseline: 340,
  fsrSqueezeThresholdPct: 48,
  fsrReleaseThresholdPct: 20,
  imuZeroPitch: 0,
  imuZeroRoll: 0,
  calibratedWristSpot: { x: 0.5, y: 0.65 },
  calibratedAt: null,
};

const EMPTY_FEATURES: HandFeatures = {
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

const EMPTY_IMU: ImuReading = {
  ax: 0,
  ay: 0,
  az: 9.81,
  gx: 0,
  gy: 0,
  gz: 0,
  pitch: 0,
  roll: 0,
  yaw: 0,
  angularVelocity: 0,
  smoothnessScore: 95,
  driftDeg: 0,
  calibrated: true,
};

const EMPTY_FSR: FsrReading = {
  raw: 340,
  baseline: 340,
  normalizedPct: 0,
  isSqueezed: false,
  squeezeThresholdPct: 48,
  releaseThresholdPct: 20,
  peakDelta: 0,
};

type LegacyNavigator = Navigator & {
  getUserMedia?: (
    constraints: MediaStreamConstraints,
    success: (stream: MediaStream) => void,
    error: (err: unknown) => void
  ) => void;
  webkitGetUserMedia?: (
    constraints: MediaStreamConstraints,
    success: (stream: MediaStream) => void,
    error: (err: unknown) => void
  ) => void;
  mozGetUserMedia?: (
    constraints: MediaStreamConstraints,
    success: (stream: MediaStream) => void,
    error: (err: unknown) => void
  ) => void;
};

export type CameraPermissionState =
  | 'prompt'
  | 'granted'
  | 'denied'
  | 'blocked-by-policy'
  | 'unsupported';

export function isEmbeddedInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isCameraPolicyAllowed(): boolean {
  if (typeof document === 'undefined') return true;
  const doc = document as Document & {
    permissionsPolicy?: { allowsFeature?: (feature: string) => boolean };
    featurePolicy?: { allowsFeature?: (feature: string) => boolean };
  };
  try {
    if (doc.permissionsPolicy && typeof doc.permissionsPolicy.allowsFeature === 'function') {
      return doc.permissionsPolicy.allowsFeature('camera');
    }
    if (doc.featurePolicy && typeof doc.featurePolicy.allowsFeature === 'function') {
      return doc.featurePolicy.allowsFeature('camera');
    }
  } catch {
    // Ignore unsupported policy query errors
  }
  return true;
}

export function isCameraApiAvailable(): boolean {
  if (typeof navigator === 'undefined') return false;
  const legacyNav = navigator as LegacyNavigator;
  return Boolean(
    (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') ||
      legacyNav.getUserMedia ||
      legacyNav.webkitGetUserMedia ||
      legacyNav.mozGetUserMedia
  );
}

export async function queryCameraPermissionState(): Promise<CameraPermissionState> {
  if (!isCameraPolicyAllowed()) return 'blocked-by-policy';
  if (!isCameraApiAvailable()) return 'unsupported';
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
    return 'prompt';
  }
  try {
    const status = await navigator.permissions.query({
      name: 'camera' as PermissionName,
    });
    if (status.state === 'granted' || status.state === 'denied' || status.state === 'prompt') {
      return status.state;
    }
  } catch {
    // Firefox/Safari may reject 'camera' permission queries; fall back to prompt
  }
  return 'prompt';
}

function getUserMediaCompat(constraints: MediaStreamConstraints): Promise<MediaStream> {
  if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
    return navigator.mediaDevices.getUserMedia(constraints);
  }
  const legacyNav = navigator as LegacyNavigator;
  const legacyFn =
    legacyNav.getUserMedia || legacyNav.webkitGetUserMedia || legacyNav.mozGetUserMedia;
  if (legacyFn) {
    return new Promise<MediaStream>((resolve, reject) => {
      legacyFn.call(navigator, constraints, resolve, reject);
    });
  }
  return Promise.reject(new Error('CAMERA_API_UNAVAILABLE'));
}

function isStreamLive(stream: MediaStream | null): boolean {
  if (!stream) return false;
  const tracks = stream.getVideoTracks();
  return tracks.length > 0 && tracks.some((t) => t.readyState === 'live');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function getErrorNameAndMessage(err: unknown): { name: string; msg: string } {
  const name = err instanceof DOMException || err instanceof Error ? err.name : '';
  const msg = err instanceof Error ? err.message : String(err || '');
  return { name, msg };
}

function isNotReadableCameraError(err: unknown): boolean {
  const { name, msg } = getErrorNameAndMessage(err);
  return (
    name === 'NotReadableError' ||
    name === 'TrackStartError' ||
    name === 'AbortError' ||
    /in use|could not start video|failed to allocate videosource|starting videoinput failed/i.test(msg)
  );
}

function isPermissionCameraError(err: unknown): boolean {
  const { name, msg } = getErrorNameAndMessage(err);
  return (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    name === 'SecurityError' ||
    /permission|policy|not allowed|denied/i.test(msg)
  );
}

function isLikelySecondaryOrVirtualCamera(label: string): boolean {
  return /\b(ir|infrared|depth|windows hello|virtual|obs|snap|manycam|droidcam|epoccam|ndi|continuity)\b/i.test(
    label
  );
}

function formatFriendlyCameraError(
  err: unknown,
  permissionState: CameraPermissionState = 'prompt'
): string {
  if (
    typeof window !== 'undefined' &&
    !window.isSecureContext &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return 'Camera requires a secure HTTPS link. Open HandQuest over HTTPS or localhost and try again.';
  }

  const { name, msg } = getErrorNameAndMessage(err);

  if (
    !isCameraPolicyAllowed() ||
    permissionState === 'blocked-by-policy' ||
    /permissions policy|feature policy/i.test(msg)
  ) {
    return 'Camera permission is disabled inside this embedded preview window. Tap "Open in New Tab" below to allow camera access directly in your browser.';
  }

  if (msg === 'CAMERA_API_UNAVAILABLE') {
    return isEmbeddedInIframe()
      ? 'Camera access is unavailable inside this embedded frame. Tap "Open in New Tab" below to open HandQuest directly in Chrome, Safari, or Edge.'
      : 'Camera access is blocked or unavailable in this browser window. Open HandQuest in Chrome, Safari, or Edge over HTTPS.';
  }

  if (isPermissionCameraError(err)) {
    if (/by system/i.test(msg) || permissionState === 'granted') {
      return 'Your device operating system is blocking browser camera access. Enable camera permission for your browser in Windows, macOS, or mobile Privacy Settings, then tap Turn On Camera again.';
    }
    if (/dismissed/i.test(msg)) {
      return 'The camera permission popup was closed. Tap Turn On Camera again and choose Allow when your browser prompts you.';
    }
    if (isEmbeddedInIframe()) {
      return 'Camera permission was blocked in this preview window. Click the camera or lock icon in your browser address bar to Allow camera, or tap "Open in New Tab" below.';
    }
    return 'Camera permission is blocked for this site. Click the camera or lock icon in your browser address bar, set Camera to Allow, and tap Turn On Camera again.';
  }

  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || /requested device not found/i.test(msg)) {
    return 'No camera was detected by your browser. Make sure your webcam is connected (and any physical camera switch or privacy shutter is open), then tap Turn On Camera.';
  }
  if (isNotReadableCameraError(err)) {
    return 'Could not open the selected camera. Close any other app using your camera, or choose another camera in Settings, then tap Turn On Camera again.';
  }
  if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
    return 'The selected camera could not match the requested format. Tap Turn On Camera again to use default settings.';
  }
  return msg || 'Unable to start camera. Check camera permissions and try again.';
}

async function requestCameraStreamProgressive(
  targetDeviceId?: string,
  excludeDeviceIds?: Set<string>,
  cachedDevices?: MediaDeviceInfo[]
): Promise<MediaStream> {
  const attempts: MediaStreamConstraints[] = [];
  const cleanDeviceId = targetDeviceId?.trim() || '';
  const excluded = excludeDeviceIds ?? new Set<string>();
  const isMobileLike =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');

  // Use synchronously cached device list before the first getUserMedia call so user-gesture activation stays intact
  const enumeratedCams = (cachedDevices ?? []).filter(
    (d) => d.kind === 'videoinput' && Boolean(d.deviceId)
  );

  if (cleanDeviceId) {
    attempts.push(
      {
        video: {
          deviceId: { exact: cleanDeviceId },
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      },
      {
        video: {
          deviceId: { exact: cleanDeviceId },
        },
        audio: false,
      },
      {
        video: {
          deviceId: { ideal: cleanDeviceId },
        },
        audio: false,
      }
    );
  } else if (enumeratedCams.length > 0) {
    const hasLabels = enumeratedCams.some((c) => Boolean(c.label));
    const firstIsSecondary = hasLabels && isLikelySecondaryOrVirtualCamera(enumeratedCams[0].label || '');
    const needsSmartPick = excluded.size > 0 || firstIsSecondary;

    if (needsSmartPick) {
      const preferredCams = enumeratedCams
        .filter((c) => !excluded.has(c.deviceId))
        .sort((a, b) => {
          const aSecondary = isLikelySecondaryOrVirtualCamera(a.label || '') ? 1 : 0;
          const bSecondary = isLikelySecondaryOrVirtualCamera(b.label || '') ? 1 : 0;
          return aSecondary - bSecondary;
        });

      for (const cam of preferredCams) {
        attempts.push({
          video: { deviceId: { exact: cam.deviceId } },
          audio: false,
        });
      }
    }
  }

  if (isMobileLike) {
    // Keep mobile & responsive-mode constraints flexible so portrait/landscape camera sensors never fight forced dimensions
    attempts.push(
      { video: { facingMode: { ideal: 'user' } }, audio: false },
      { video: true, audio: false },
      {
        video: {
          facingMode: { ideal: 'user' },
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      }
    );
  } else {
    attempts.push(
      {
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      },
      { video: true, audio: false },
      { video: { facingMode: { ideal: 'user' } }, audio: false }
    );
  }

  let lastError: unknown = null;
  let sawNotFound = false;
  for (let i = 0; i < attempts.length; i += 1) {
    const constraints = attempts[i];
    try {
      const stream = await getUserMediaCompat(constraints);
      if (isStreamLive(stream)) {
        return stream;
      }
      stream.getTracks().forEach((t) => t.stop());
    } catch (err) {
      lastError = err;
      const { name, msg } = getErrorNameAndMessage(err);
      // Only stop immediately on explicit permission denial, security/policy block, or missing browser API.
      // NEVER stop early on NotFoundError — a stale deviceId or facingMode constraint can throw NotFoundError
      // while unconstrained `{ video: true }` or another camera succeeds cleanly!
      if (isPermissionCameraError(err) || msg === 'CAMERA_API_UNAVAILABLE') {
        throw err;
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        sawNotFound = true;
      }
      // On transient driver busy / NotReadableError, give OS media stack time to release before fallback
      if (isNotReadableCameraError(err)) {
        await sleep(350);
      }
    }
  }

  // If the webcam driver was momentarily resetting (common right after a track drop or USB wake),
  // wait briefly and retry unconstrained `{ video: true }` once before enumerating devices.
  if (sawNotFound) {
    await sleep(650);
    try {
      const stream = await getUserMediaCompat({ video: true, audio: false });
      if (isStreamLive(stream)) {
        return stream;
      }
      stream.getTracks().forEach((t) => t.stop());
    } catch (err) {
      lastError = err;
      if (isPermissionCameraError(err)) {
        throw err;
      }
    }
  }

  // Last-resort failover: try every remaining enumerated videoinput device prioritizing standard RGB webcams first
  if (navigator.mediaDevices?.enumerateDevices) {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const candidates = devices
        .filter((d) => d.kind === 'videoinput' && Boolean(d.deviceId) && d.deviceId !== cleanDeviceId)
        .sort((a, b) => {
          const aExcluded = excluded.has(a.deviceId) ? 1 : 0;
          const bExcluded = excluded.has(b.deviceId) ? 1 : 0;
          if (aExcluded !== bExcluded) return aExcluded - bExcluded;
          const aSecondary = isLikelySecondaryOrVirtualCamera(a.label || '') ? 1 : 0;
          const bSecondary = isLikelySecondaryOrVirtualCamera(b.label || '') ? 1 : 0;
          return aSecondary - bSecondary;
        });

      for (const cam of candidates) {
        try {
          await sleep(280);
          const stream = await getUserMediaCompat({
            video: { deviceId: { exact: cam.deviceId } },
            audio: false,
          });
          if (isStreamLive(stream)) {
            return stream;
          }
          stream.getTracks().forEach((t) => t.stop());
        } catch (err) {
          lastError = err;
          if (isPermissionCameraError(err)) {
            throw err;
          }
        }
      }
    } catch (enumErr) {
      if (isPermissionCameraError(enumErr)) {
        throw enumErr;
      }
    }
  }

  throw lastError ?? new Error('Unable to open camera.');
}

async function attachAndPlayVideo(el: HTMLVideoElement | null, stream: MediaStream): Promise<void> {
  if (!el) return;
  el.muted = true;
  el.defaultMuted = true;
  el.autoplay = true;
  el.playsInline = true;
  el.setAttribute('autoplay', '');
  el.setAttribute('muted', '');
  el.setAttribute('playsinline', 'true');
  el.setAttribute('webkit-playsinline', 'true');

  if (el.srcObject !== stream) {
    el.srcObject = stream;
  }

  if (el.readyState < 1) {
    await new Promise<void>((resolve) => {
      const done = () => {
        el.removeEventListener('loadedmetadata', done);
        el.removeEventListener('canplay', done);
        window.clearTimeout(timer);
        resolve();
      };
      const timer = window.setTimeout(done, 1200);
      el.addEventListener('loadedmetadata', done, { once: true });
      el.addEventListener('canplay', done, { once: true });
    });
  }

  try {
    await Promise.race([el.play(), sleep(1200)]);
  } catch (err) {
    // Ignore benign AbortError caused by fast React view transitions
    if (err instanceof DOMException && err.name === 'AbortError') {
      return;
    }
    // Retry once after next frame in case the element was still attaching
    try {
      await sleep(120);
      if (el.srcObject === stream) {
        await Promise.race([el.play(), sleep(800)]);
      }
    } catch {
      // Ignore secondary play errors
    }
  }
}

const WASM_CANDIDATES = [
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm',
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm',
];

const HAND_MODEL_CANDIDATES = [
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
];

async function createResilientHandLandmarker(preferredDelegate?: 'GPU' | 'CPU') {
  const vision = await import('@mediapipe/tasks-vision');
  const delegates: Array<'GPU' | 'CPU'> =
    preferredDelegate === 'CPU' ? ['CPU'] : ['GPU', 'CPU'];
  let lastErr: unknown = null;

  for (const wasmBase of WASM_CANDIDATES) {
    let fileset;
    try {
      fileset = await vision.FilesetResolver.forVisionTasks(wasmBase);
    } catch (err) {
      lastErr = err;
      continue;
    }

    for (const modelUrl of HAND_MODEL_CANDIDATES) {
      for (const delegate of delegates) {
        try {
          const landmarker = await vision.HandLandmarker.createFromOptions(fileset, {
            baseOptions: {
              modelAssetPath: modelUrl,
              delegate,
            },
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.4,
            minHandPresenceConfidence: 0.4,
            minTrackingConfidence: 0.4,
          });
          return { landmarker, delegate };
        } catch (err) {
          lastErr = err;
        }
      }
    }
  }

  throw lastErr ?? new Error('Hand tracking engine could not initialize.');
}

/**
 * Velocity-adaptive exponential smoothing filter for 21 MediaPipe hand landmarks.
 * Eliminates high-frequency camera micro-jitter when holding steady while keeping
 * fast intentional movements instant and lag-free.
 */
function smoothLandmarksAdaptive(
  prev: NormalizedLandmark[],
  raw: NormalizedLandmark[]
): NormalizedLandmark[] {
  if (raw.length !== 21) return [];
  if (prev.length !== 21) {
    return raw.map((pt) => ({ x: pt.x, y: pt.y, z: pt.z }));
  }
  return raw.map((pt, idx) => {
    const p = prev[idx];
    const dist = Math.hypot(pt.x - p.x, pt.y - p.y);
    // Low alpha (0.38) for tiny micro-jitter, ramps up rapidly to 0.88 for intentional sweeps
    const alpha = Math.max(0.38, Math.min(0.88, 0.36 + dist * 9.5));
    return {
      x: p.x + (pt.x - p.x) * alpha,
      y: p.y + (pt.y - p.y) * alpha,
      z: p.z + (pt.z - p.z) * alpha,
    };
  });
}

export function useHandQuestSensors() {
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'loading' | 'active' | 'error'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraPermission, setCameraPermission] = useState<CameraPermissionState>(() =>
    !isCameraPolicyAllowed()
      ? 'blocked-by-policy'
      : !isCameraApiAvailable()
      ? 'unsupported'
      : 'prompt'
  );
  const [trackingEngineStatus, setTrackingEngineStatus] = useState<
    'idle' | 'loading' | 'ready' | 'error'
  >('idle');
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [calibration, setCalibration] = useState<CalibrationProfile>(DEFAULT_CALIBRATION);

  const [landmarks, setLandmarks] = useState<NormalizedLandmark[]>([]);
  const [handFeatures, setHandFeatures] = useState<HandFeatures>(EMPTY_FEATURES);
  const [imu, setImu] = useState<ImuReading>(EMPTY_IMU);
  const [fsr, setFsr] = useState<FsrReading>(EMPTY_FSR);

  // High-frequency mutable refs for zero-jank 60fps canvas rendering & game loops
  const landmarksRef = useRef<NormalizedLandmark[]>([]);
  const smoothedLandmarksRef = useRef<NormalizedLandmark[]>([]);
  const handFeaturesRef = useRef<HandFeatures>(EMPTY_FEATURES);
  const imuRef = useRef<ImuReading>(EMPTY_IMU);
  const fsrRef = useRef<FsrReading>(EMPTY_FSR);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const trackingVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const activeDeviceIdRef = useRef<string>('');
  const videoDevicesRef = useRef<MediaDeviceInfo[]>(videoDevices);
  videoDevicesRef.current = videoDevices;
  const selectedCameraIdRef = useRef<string>(selectedCameraId);
  selectedCameraIdRef.current = selectedCameraId;
  const lastCameraStopMsRef = useRef<number>(0);
  const streamStartedAtMsRef = useRef<number>(0);
  const intentionalStopRef = useRef<boolean>(false);
  const consecutiveUnexpectedEndsRef = useRef<number>(0);
  const unstableDeviceIdsRef = useRef<Set<string>>(new Set());
  const pendingAutoResumeRef = useRef<boolean>(false);
  const autoReconnectTimerRef = useRef<number | null>(null);
  const startCameraRef = useRef<
    ((deviceIdOverride?: string, options?: { forceRestart?: boolean; isAutoRecovery?: boolean }) => Promise<boolean>) | null
  >(null);
  const handLandmarkerRef = useRef<{
    detectForVideo: (
      v: HTMLVideoElement,
      t: number
    ) => { landmarks?: NormalizedLandmark[][]; handedness?: Array<Array<{ score?: number }>> };
    close?: () => void;
  } | null>(null);
  const landmarkerDelegateRef = useRef<'GPU' | 'CPU'>('GPU');
  const landmarkerInitPromiseRef = useRef<Promise<void> | null>(null);
  const detectErrorStreakRef = useRef<number>(0);
  const lastLandmarkerTimestampMsRef = useRef<number>(0);
  const startPromiseRef = useRef<Promise<boolean> | null>(null);

  const cameraStatusRef = useRef(cameraStatus);
  cameraStatusRef.current = cameraStatus;
  const calibrationRef = useRef(calibration);
  calibrationRef.current = calibration;

  const smoothTiltRef = useRef<number>(0);
  const smoothPitchRef = useRef<number>(0);
  const prevTiltRef = useRef<number>(0);
  const prevPitchRef = useRef<number>(0);
  const prevPalmRef = useRef<{ x: number; y: number } | null>(null);
  const prevPalmSpeedRef = useRef<number>(0);
  const smoothScoreEmaRef = useRef<number>(95);
  const prevSqueezedRef = useRef<boolean>(false);
  const peakSqueezeDeltaRef = useRef<number>(0);

  // Keep only ONE <video> element decoding the hardware MediaStream at a time
  // (prefer visible preview video; fall back to hidden tracking video only when preview is unmounted).
  const syncVideoElements = useCallback((stream: MediaStream | null) => {
    const previewEl = videoRef.current;
    const trackingEl = trackingVideoRef.current;

    if (!stream || !isStreamLive(stream)) {
      if (previewEl && previewEl.srcObject) previewEl.srcObject = null;
      if (trackingEl && trackingEl.srcObject) trackingEl.srcObject = null;
      return;
    }

    if (previewEl) {
      if (trackingEl && trackingEl.srcObject) {
        trackingEl.srcObject = null;
      }
      void attachAndPlayVideo(previewEl, stream);
    } else if (trackingEl) {
      void attachAndPlayVideo(trackingEl, stream);
    }
  }, []);

  const attachVideoElement = useCallback(
    (el: HTMLVideoElement | null) => {
      videoRef.current = el;
      syncVideoElements(streamRef.current);
    },
    [syncVideoElements]
  );

  const attachTrackingVideo = useCallback(
    (el: HTMLVideoElement | null) => {
      trackingVideoRef.current = el;
      syncVideoElements(streamRef.current);
    },
    [syncVideoElements]
  );

  const ensureLandmarkerReady = useCallback(async (forceCpu = false) => {
    if (handLandmarkerRef.current && !forceCpu) {
      setTrackingEngineStatus('ready');
      return;
    }
    if (forceCpu && handLandmarkerRef.current) {
      try {
        handLandmarkerRef.current.close?.();
      } catch {
        // Ignore close errors
      }
      handLandmarkerRef.current = null;
    }
    if (!landmarkerInitPromiseRef.current) {
      setTrackingEngineStatus('loading');
      landmarkerInitPromiseRef.current = createResilientHandLandmarker(forceCpu ? 'CPU' : undefined)
        .then(({ landmarker, delegate }) => {
          handLandmarkerRef.current = landmarker as unknown as typeof handLandmarkerRef.current;
          landmarkerDelegateRef.current = delegate;
          detectErrorStreakRef.current = 0;
          setTrackingEngineStatus('ready');
        })
        .catch((err) => {
          setTrackingEngineStatus('error');
          throw err;
        })
        .finally(() => {
          landmarkerInitPromiseRef.current = null;
        });
    }
    await landmarkerInitPromiseRef.current;
  }, []);

  const refreshVideoDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter((d) => d.kind === 'videoinput');
      setVideoDevices(cams);
      // Never auto-lock to cams[0] (which can be an IR / virtual camera on laptops).
      // Only reset selectedCameraId if a previously user-chosen device disappeared.
      setSelectedCameraId((prev) => {
        if (!prev) return '';
        return cams.some((c) => c.deviceId === prev) ? prev : '';
      });
    } catch {
      // Device enumeration blocked or unsupported
    }
  }, []);

  useEffect(() => {
    void refreshVideoDevices();
  }, [refreshVideoDevices]);

  // Monitor browser camera permission state & auto-refresh when user changes site/OS permissions
  useEffect(() => {
    let active = true;
    let permStatus: PermissionStatus | null = null;
    let permHandler: (() => void) | null = null;

    const syncPermission = async () => {
      const state = await queryCameraPermissionState();
      if (!active) return;
      setCameraPermission(state);
      if (state === 'granted') {
        setCameraError((prev) =>
          prev && /permission|blocked|dismissed|preview window/i.test(prev) ? null : prev
        );
        void refreshVideoDevices();
      }
    };

    void syncPermission();

    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'camera' as PermissionName })
        .then((status) => {
          if (!active) return;
          permStatus = status;
          permHandler = () => {
            if (!active) return;
            const nextState: CameraPermissionState = !isCameraPolicyAllowed()
              ? 'blocked-by-policy'
              : status.state === 'granted' || status.state === 'denied' || status.state === 'prompt'
              ? status.state
              : 'prompt';
            setCameraPermission(nextState);
            if (nextState === 'granted') {
              setCameraError((prev) =>
                prev && /permission|blocked|dismissed|preview window/i.test(prev) ? null : prev
              );
              void refreshVideoDevices();
            }
          };
          status.addEventListener?.('change', permHandler);
        })
        .catch(() => {
          // Permissions API camera query not supported on this browser
        });
    }

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void syncPermission();
        if (pendingAutoResumeRef.current && !isStreamLive(streamRef.current)) {
          pendingAutoResumeRef.current = false;
          void startCameraRef.current?.(undefined, { isAutoRecovery: true });
        }
      }
    };
    const handleDeviceChange = () => {
      void refreshVideoDevices();
      if (
        document.visibilityState === 'visible' &&
        (pendingAutoResumeRef.current || cameraStatusRef.current === 'error') &&
        !isStreamLive(streamRef.current)
      ) {
        pendingAutoResumeRef.current = false;
        void startCameraRef.current?.(undefined, { isAutoRecovery: true });
      }
    };

    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);
    navigator.mediaDevices?.addEventListener?.('devicechange', handleDeviceChange);

    return () => {
      active = false;
      if (permStatus && permHandler) {
        permStatus.removeEventListener?.('change', permHandler);
      }
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
      navigator.mediaDevices?.removeEventListener?.('devicechange', handleDeviceChange);
    };
  }, [refreshVideoDevices]);

  const clearPendingReconnect = useCallback(() => {
    if (autoReconnectTimerRef.current !== null) {
      window.clearTimeout(autoReconnectTimerRef.current);
      autoReconnectTimerRef.current = null;
    }
    pendingAutoResumeRef.current = false;
  }, []);

  const releaseCurrentStream = useCallback(() => {
    clearPendingReconnect();
    if (streamRef.current) {
      intentionalStopRef.current = true;
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
      activeDeviceIdRef.current = '';
      lastCameraStopMsRef.current = Date.now();
    }
    syncVideoElements(null);
  }, [clearPendingReconnect, syncVideoElements]);

  const stopCamera = useCallback(() => {
    consecutiveUnexpectedEndsRef.current = 0;
    releaseCurrentStream();
    landmarksRef.current = [];
    smoothedLandmarksRef.current = [];
    prevPalmRef.current = null;
    prevPalmSpeedRef.current = 0;
    handFeaturesRef.current = EMPTY_FEATURES;
    imuRef.current = EMPTY_IMU;
    fsrRef.current = EMPTY_FSR;
    setLandmarks([]);
    setHandFeatures(EMPTY_FEATURES);
    setImu(EMPTY_IMU);
    setFsr(EMPTY_FSR);
    setCameraStatus('idle');
  }, [releaseCurrentStream]);

  const handleUnexpectedTrackLoss = useCallback(
    (lostStream: MediaStream) => {
      if (intentionalStopRef.current || streamRef.current !== lostStream) return;

      const endedDeviceId = activeDeviceIdRef.current;
      const aliveMs = Date.now() - streamStartedAtMsRef.current;
      if (endedDeviceId && aliveMs < 8000) {
        unstableDeviceIdsRef.current.add(endedDeviceId);
      }

      streamRef.current = null;
      activeDeviceIdRef.current = '';
      lastCameraStopMsRef.current = Date.now();
      syncVideoElements(null);

      // On mobile/desktop backgrounding, pause silently and auto-resume when user returns
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        pendingAutoResumeRef.current = true;
        setCameraStatus('loading');
        setCameraError(null);
        return;
      }

      // Silently self-heal transient OS driver resets, viewport/orientation switches, or IR-cam drops
      if (consecutiveUnexpectedEndsRef.current < 3) {
        consecutiveUnexpectedEndsRef.current += 1;
        const backoffMs = consecutiveUnexpectedEndsRef.current === 1 ? 750 : 1200;
        setCameraStatus('loading');
        setCameraError(null);
        if (autoReconnectTimerRef.current !== null) {
          window.clearTimeout(autoReconnectTimerRef.current);
        }
        autoReconnectTimerRef.current = window.setTimeout(() => {
          autoReconnectTimerRef.current = null;
          if (!intentionalStopRef.current && !isStreamLive(streamRef.current)) {
            void startCameraRef.current?.(undefined, { isAutoRecovery: true });
          }
        }, backoffMs);
        return;
      }

      setCameraStatus('error');
      setCameraError(
        'Camera disconnected. Close any other app using your camera or choose another camera, then tap Turn On Camera.'
      );
    },
    [syncVideoElements]
  );

  const startCamera = useCallback(
    async (
      deviceIdOverride?: string,
      options?: { forceRestart?: boolean; isAutoRecovery?: boolean }
    ): Promise<boolean> => {
      const forceRestart = Boolean(options?.forceRestart);
      const isAutoRecovery = Boolean(options?.isAutoRecovery);
      const switchingDevice =
        deviceIdOverride !== undefined && deviceIdOverride !== activeDeviceIdRef.current;
      const needsFreshStream = switchingDevice || forceRestart;

      // On manual user retry / explicit camera switch, grant fresh recovery budget
      if (!isAutoRecovery) {
        consecutiveUnexpectedEndsRef.current = 0;
        if (deviceIdOverride) {
          unstableDeviceIdsRef.current.delete(deviceIdOverride);
        } else if (
          forceRestart ||
          videoDevicesRef.current.length <= 1 ||
          unstableDeviceIdsRef.current.size >= videoDevicesRef.current.length
        ) {
          unstableDeviceIdsRef.current.clear();
        }
      }

      // Deduplicate concurrent start calls so two overlapping getUserMedia requests never collide
      if (startPromiseRef.current && !needsFreshStream) {
        return startPromiseRef.current;
      }

      if (startPromiseRef.current && needsFreshStream) {
        try {
          await startPromiseRef.current;
        } catch {
          // Proceed with fresh stream request
        }
      }

      const run = (async (): Promise<boolean> => {
        clearPendingReconnect();
        setCameraError(null);
        const requestedId =
          deviceIdOverride !== undefined
            ? deviceIdOverride
            : isAutoRecovery && unstableDeviceIdsRef.current.has(selectedCameraIdRef.current)
            ? ''
            : selectedCameraIdRef.current;

        if (deviceIdOverride !== undefined) {
          selectedCameraIdRef.current = deviceIdOverride;
          setSelectedCameraId(deviceIdOverride);
        }

        // Reuse already-live camera stream when not switching devices or forcing restart
        const alreadyLive = isStreamLive(streamRef.current) && !needsFreshStream;
        if (!alreadyLive) {
          setCameraStatus('loading');
        }

        try {
          if (!isCameraPolicyAllowed()) {
            setCameraPermission('blocked-by-policy');
            throw new DOMException(
              'Permissions policy violation: camera is not allowed in this document.',
              'NotAllowedError'
            );
          }

          if (!isCameraApiAvailable()) {
            setCameraPermission('unsupported');
            throw new Error('CAMERA_API_UNAVAILABLE');
          }

          if (!alreadyLive) {
            // Only wait briefly for hardware driver release if we literally just tore down an active stream now.
            // Never await sleep() before a normal first click / retry so browser user-gesture activation stays intact!
            const hadLiveStream = isStreamLive(streamRef.current);
            if (streamRef.current) {
              releaseCurrentStream();
            }
            if (hadLiveStream) {
              await sleep(300);
            }

            const stream = await requestCameraStreamProgressive(
              requestedId || undefined,
              unstableDeviceIdsRef.current,
              videoDevicesRef.current
            );
            intentionalStopRef.current = false;
            streamStartedAtMsRef.current = Date.now();
            streamRef.current = stream;
            setCameraPermission('granted');

            const activeTrack = stream.getVideoTracks()[0];
            const trackSettings = activeTrack?.getSettings?.();
            activeDeviceIdRef.current = trackSettings?.deviceId || requestedId || '';

            if (activeTrack) {
              activeTrack.addEventListener(
                'ended',
                () => {
                  handleUnexpectedTrackLoss(stream);
                },
                { once: true }
              );
            }
          }

          // Camera stream is live — mark active immediately and bind to a single active video decoder
          smoothedLandmarksRef.current = [];
          setCameraStatus('active');

          if (streamRef.current) {
            syncVideoElements(streamRef.current);
          }

          // Refresh device labels in background after permission is granted
          void refreshVideoDevices();

          // Initialize hand tracking engine in the background so startCamera resolves immediately
          // once the live stream is active and never blocks camera switches or restarts.
          void ensureLandmarkerReady(false).catch(() => {
            if (isStreamLive(streamRef.current)) {
              setCameraError(
                'Camera is on, but hand tracking could not start. Tap Restart Camera to retry.'
              );
            }
          });

          return true;
        } catch (err) {
          const latestPermission = await queryCameraPermissionState();
          setCameraPermission(latestPermission);
          releaseCurrentStream();
          setCameraStatus('error');
          setCameraError(formatFriendlyCameraError(err, latestPermission));
          return false;
        } finally {
          startPromiseRef.current = null;
        }
      })();

      startPromiseRef.current = run;
      return run;
    },
    [
      clearPendingReconnect,
      releaseCurrentStream,
      handleUnexpectedTrackLoss,
      syncVideoElements,
      refreshVideoDevices,
      ensureLandmarkerReady,
    ]
  );

  startCameraRef.current = startCamera;

  const calibrateImuZero = useCallback(() => {
    const feat = handFeaturesRef.current;
    const mirrorX = feat.handDetected ? Math.max(0.24, Math.min(0.76, 1 - feat.wristPos.x)) : 0.5;
    const wristY = feat.handDetected ? Math.max(0.35, Math.min(0.82, feat.wristPos.y)) : 0.65;
    setCalibration((prev) => ({
      ...prev,
      imuZeroPitch: feat.handDetected ? feat.wristPitchDeg : 0,
      imuZeroRoll: feat.handDetected ? feat.wristTiltDeg : 0,
      calibratedWristSpot: feat.handDetected
        ? { x: Number(mirrorX.toFixed(3)), y: Number(wristY.toFixed(3)) }
        : prev.calibratedWristSpot,
      calibratedAt: new Date().toISOString(),
    }));
  }, []);

  const calibrateWristSpot = useCallback(() => {
    const feat = handFeaturesRef.current;
    const mirrorX = feat.handDetected ? Math.max(0.24, Math.min(0.76, 1 - feat.wristPos.x)) : 0.5;
    const wristY = feat.handDetected ? Math.max(0.35, Math.min(0.82, feat.wristPos.y)) : 0.65;
    setCalibration((prev) => ({
      ...prev,
      calibratedWristSpot: {
        x: Number(mirrorX.toFixed(3)),
        y: Number(wristY.toFixed(3)),
      },
      imuZeroPitch: feat.handDetected ? feat.wristPitchDeg : prev.imuZeroPitch,
      imuZeroRoll: feat.handDetected ? feat.wristTiltDeg : prev.imuZeroRoll,
      calibratedAt: new Date().toISOString(),
    }));
  }, []);

  const calibrateOpenHand = useCallback(() => {
    const spread = handFeaturesRef.current.fingerSpread;
    setCalibration((prev) => ({
      ...prev,
      openHandTargetSpread: Math.max(0.45, Math.min(0.9, Number(spread.toFixed(2)))),
      calibratedAt: new Date().toISOString(),
    }));
  }, []);

  const calibrateClosedHand = useCallback(() => {
    const spread = handFeaturesRef.current.fingerSpread;
    setCalibration((prev) => {
      const clampedClosed = Math.max(
        0.1,
        Math.min(prev.openHandTargetSpread - 0.14, Number(spread.toFixed(2)))
      );
      return {
        ...prev,
        closedHandTargetSpread: clampedClosed,
        calibratedAt: new Date().toISOString(),
      };
    });
  }, []);

  // Non-overlapping, frame-synchronized MediaPipe camera + wrist tracking loop
  useEffect(() => {
    if (cameraStatus !== 'active') return;

    let cancelled = false;
    let rafId = 0;
    let lastDetectMs = 0;
    let lastUiSyncMs = 0;

    const processFrame = (now: number) => {
      if (cancelled) return;

      // Detect silent track termination if a browser dropped the track without firing 'ended'
      if (streamRef.current && !isStreamLive(streamRef.current)) {
        handleUnexpectedTrackLoss(streamRef.current);
        return;
      }

      const previewVideo = videoRef.current;
      const fallbackVideo = trackingVideoRef.current;
      // Prefer the visible mounted video element so browsers never throttle frame decoding
      const video =
        previewVideo && previewVideo.readyState >= 2 && previewVideo.videoWidth > 0 && !previewVideo.paused
          ? previewVideo
          : fallbackVideo && fallbackVideo.readyState >= 2 && fallbackVideo.videoWidth > 0 && !fallbackVideo.paused
          ? fallbackVideo
          : previewVideo && previewVideo.readyState >= 2 && previewVideo.videoWidth > 0
          ? previewVideo
          : fallbackVideo && fallbackVideo.readyState >= 2 && fallbackVideo.videoWidth > 0
          ? fallbackVideo
          : null;
      const landmarker = handLandmarkerRef.current;

      // Once a stream has stayed live & delivered frames for 6s, clear any transient reconnect counter
      if (
        video &&
        video.videoWidth > 0 &&
        consecutiveUnexpectedEndsRef.current > 0 &&
        Date.now() - streamStartedAtMsRef.current >= 6000
      ) {
        consecutiveUnexpectedEndsRef.current = 0;
      }

      // Throttle inference to ~28fps with strictly monotonic integer timestamps
      if (
        video &&
        landmarker &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        now - lastDetectMs >= 34
      ) {
        const dt = Math.max(0.02, (now - (lastDetectMs || now - 36)) / 1000);
        lastDetectMs = now;

        const tsMs = Math.max(
          lastLandmarkerTimestampMsRef.current + 1,
          Math.floor(performance.now())
        );
        lastLandmarkerTimestampMsRef.current = tsMs;

        let rawLandmarks: NormalizedLandmark[] = [];
        let confidence = 0;
        try {
          const result = landmarker.detectForVideo(video, tsMs);
          detectErrorStreakRef.current = 0;
          if (result.landmarks && result.landmarks.length > 0) {
            rawLandmarks = result.landmarks[0];
            confidence = result.handedness?.[0]?.[0]?.score ?? 0.92;
          }
        } catch {
          confidence = 0;
          detectErrorStreakRef.current += 1;
          // Automatic GPU -> CPU fallback if browser WebGL context rejects GPU inference
          if (
            detectErrorStreakRef.current >= 3 &&
            landmarkerDelegateRef.current === 'GPU' &&
            !landmarkerInitPromiseRef.current
          ) {
            detectErrorStreakRef.current = 0;
            void ensureLandmarkerReady(true).catch(() => {});
          }
        }

        const nextLandmarks =
          rawLandmarks.length === 21
            ? smoothLandmarksAdaptive(smoothedLandmarksRef.current, rawLandmarks)
            : [];
        smoothedLandmarksRef.current = nextLandmarks;

        const features = extractHandFeatures(nextLandmarks, confidence, false, true);
        landmarksRef.current = nextLandmarks;
        handFeaturesRef.current = features;

        const cal = calibrationRef.current;
        let palmJerkPenalty = 0;
        if (features.handDetected) {
          const targetRoll = features.wristTiltDeg - cal.imuZeroRoll;
          const targetPitch = features.wristPitchDeg - cal.imuZeroPitch;
          smoothTiltRef.current = smoothTiltRef.current * 0.58 + targetRoll * 0.42;
          smoothPitchRef.current = smoothPitchRef.current * 0.58 + targetPitch * 0.42;

          if (prevPalmRef.current) {
            const speed =
              Math.hypot(
                features.palmCenter.x - prevPalmRef.current.x,
                features.palmCenter.y - prevPalmRef.current.y
              ) / dt;
            const accel = Math.abs(speed - prevPalmSpeedRef.current) / dt;
            palmJerkPenalty = Math.min(22, accel * 0.65);
            prevPalmSpeedRef.current = prevPalmSpeedRef.current * 0.6 + speed * 0.4;
          }
          prevPalmRef.current = { x: features.palmCenter.x, y: features.palmCenter.y };
        } else {
          smoothTiltRef.current *= 0.85;
          smoothPitchRef.current *= 0.85;
          prevPalmRef.current = null;
          prevPalmSpeedRef.current = 0;
        }

        const roll = Number(smoothTiltRef.current.toFixed(1));
        const pitch = Number(smoothPitchRef.current.toFixed(1));
        const gx = (pitch - prevPitchRef.current) / dt;
        const gy = (roll - prevTiltRef.current) / dt;
        prevPitchRef.current = pitch;
        prevTiltRef.current = roll;

        const angularVelocity = Math.sqrt(gx * gx + gy * gy);
        const instantSmoothness = Math.max(
          48,
          Math.min(99, 98 - Math.min(22, angularVelocity * 0.065) - palmJerkPenalty)
        );
        smoothScoreEmaRef.current = smoothScoreEmaRef.current * 0.82 + instantSmoothness * 0.18;
        const smoothnessScore = Math.round(smoothScoreEmaRef.current);

        const nextImu: ImuReading = {
          ax: Number((Math.sin((roll * Math.PI) / 180) * 9.81).toFixed(2)),
          ay: Number((Math.sin((pitch * Math.PI) / 180) * 9.81).toFixed(2)),
          az: Number(
            (Math.cos((pitch * Math.PI) / 180) * Math.cos((roll * Math.PI) / 180) * 9.81).toFixed(2)
          ),
          gx: Number(gx.toFixed(1)),
          gy: Number(gy.toFixed(1)),
          gz: 0,
          pitch,
          roll,
          yaw: 0,
          angularVelocity: Number(angularVelocity.toFixed(1)),
          smoothnessScore,
          driftDeg: 0,
          calibrated: true,
        };
        imuRef.current = nextImu;

        // Camera-based fist closure squeeze % (used for Pick a Fruit)
        const squeezePct = features.handDetected
          ? Math.max(0, Math.min(100, Math.round((1 - features.fingerSpread) * 100)))
          : 0;
        let isSqueezed = prevSqueezedRef.current;
        if (!isSqueezed && squeezePct >= 58) isSqueezed = true;
        else if (isSqueezed && squeezePct <= 35) isSqueezed = false;
        prevSqueezedRef.current = isSqueezed;
        const delta = Math.round((squeezePct / 100) * 2600);
        peakSqueezeDeltaRef.current = Math.max(peakSqueezeDeltaRef.current, delta);

        const nextFsr: FsrReading = {
          raw: cal.fsrRestingBaseline + delta,
          baseline: cal.fsrRestingBaseline,
          normalizedPct: squeezePct,
          isSqueezed,
          squeezeThresholdPct: 58,
          releaseThresholdPct: 35,
          peakDelta: peakSqueezeDeltaRef.current,
        };
        fsrRef.current = nextFsr;

        // Sync React UI state at a calm ~10fps so HUD text stays responsive without React lag
        if (now - lastUiSyncMs >= 95) {
          lastUiSyncMs = now;
          setLandmarks(nextLandmarks);
          setHandFeatures(features);
          setImu(nextImu);
          setFsr(nextFsr);
        }
      }

      rafId = window.requestAnimationFrame(processFrame);
    };

    rafId = window.requestAnimationFrame(processFrame);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [cameraStatus, ensureLandmarkerReady, handleUnexpectedTrackLoss]);

  useEffect(() => {
    return () => {
      stopCamera();
      handLandmarkerRef.current?.close?.();
    };
  }, [stopCamera]);

  return {
    videoRef,
    attachVideoElement,
    attachTrackingVideo,
    videoDevices,
    selectedCameraId,
    setSelectedCameraId,
    refreshVideoDevices,
    cameraStatus,
    cameraError,
    cameraPermission,
    trackingEngineStatus,
    startCamera,
    stopCamera,
    calibration,
    setCalibration,
    calibrateImuZero,
    calibrateWristSpot,
    calibrateOpenHand,
    calibrateClosedHand,
    landmarks,
    handFeatures,
    imu,
    fsr,
    landmarksRef,
    handFeaturesRef,
    imuRef,
    fsrRef,
  };
}
