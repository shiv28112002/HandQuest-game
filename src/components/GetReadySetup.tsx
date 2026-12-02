import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  Hand,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  CameraPermissionState,
  isEmbeddedInIframe,
} from '../hooks/useHandQuestSensors';
import { GAME_HOW_TO_GUIDE, getActivityById, LEVEL_CONFIGS } from '../data/activities';
import { ActivityIcon } from './ActivityIcon';
import {
  CalibrationProfile,
  GameLevel,
  HandFeatures,
  HandSide,
  ImuReading,
  MiniGameId,
  PatientProfile,
} from '../types/handquest';
import {
  findMatchingPatientByName,
} from '../utils/sessionStorage';

interface GetReadySetupProps {
  activityId: MiniGameId;
  selectedLevel: GameLevel;
  patient: PatientProfile | null;
  patients: PatientProfile[];
  onConfirmPlayer: (
    nameOrId: string,
    hand: HandSide
  ) => { ok: boolean; patient?: PatientProfile; error?: string };
  attachVideoElement: (el: HTMLVideoElement | null) => void;
  cameraStatus: 'idle' | 'loading' | 'active' | 'error';
  cameraError: string | null;
  cameraPermission?: CameraPermissionState;
  trackingEngineStatus?: 'idle' | 'loading' | 'ready' | 'error';
  videoDevices?: MediaDeviceInfo[];
  selectedCameraId?: string;
  onStartCamera: (
    deviceIdOverride?: string,
    options?: { forceRestart?: boolean }
  ) => Promise<boolean>;
  handFeatures: HandFeatures;
  imu: ImuReading;
  calibration: CalibrationProfile;
  onCalibrateOpenHand: () => void;
  onCalibrateClosedHand: () => void;
  onCalibrateWristSpot: () => void;
  onCalibrateImu: () => void;
  onBack: () => void;
  onReadyToPlay: () => void;
}

type SetupStepType = 'player_setup' | 'camera_check' | 'camera_calibrate';

const STEPS: SetupStepType[] = ['player_setup', 'camera_check', 'camera_calibrate'];

export const GetReadySetup: React.FC<GetReadySetupProps> = ({
  activityId,
  selectedLevel,
  patient,
  patients,
  onConfirmPlayer,
  attachVideoElement,
  cameraStatus,
  cameraError,
  cameraPermission = 'prompt',
  trackingEngineStatus = 'idle',
  videoDevices = [],
  selectedCameraId = '',
  onStartCamera,
  handFeatures,
  imu,
  calibration,
  onCalibrateOpenHand,
  onCalibrateClosedHand,
  onCalibrateWristSpot,
  onCalibrateImu,
  onBack,
  onReadyToPlay,
}) => {
  const activity = getActivityById(activityId);
  const levelCfg = LEVEL_CONFIGS[selectedLevel];
  const isWristActivity = activityId === 'water_garden' || activityId === 'turn_garden_tap';

  const [stepIndex, setStepIndex] = useState(0);
  const [calibratedDone, setCalibratedDone] = useState(false);
  const [openSaved, setOpenSaved] = useState(false);
  const [closedSaved, setClosedSaved] = useState(false);

  const [playerInput, setPlayerInput] = useState<string>(patient?.patientName || '');
  const [selectedHand, setSelectedHand] = useState<HandSide | ''>(patient?.affectedHand || '');
  const [playerError, setPlayerError] = useState<string | null>(null);

  const matchedPatient = useMemo(
    () => findMatchingPatientByName(patients, playerInput),
    [patients, playerInput]
  );

  // Pre-fill saved hand when user types or picks a returning player who has a saved hand
  useEffect(() => {
    if (matchedPatient?.affectedHand && !selectedHand) {
      setSelectedHand(matchedPatient.affectedHand);
    }
  }, [matchedPatient, selectedHand]);

  const currentStep = STEPS[Math.min(stepIndex, STEPS.length - 1)];
  const isLastStep = stepIndex >= STEPS.length - 1;

  const handleSelectExistingChip = (p: PatientProfile) => {
    setPlayerInput(p.patientName || '');
    setSelectedHand(p.affectedHand || '');
    setPlayerError(null);
  };

  const handleContinueStep = () => {
    if (currentStep === 'player_setup') {
      const cleanName = playerInput.trim();
      if (!cleanName) {
        setPlayerError('Please enter your name or choose a player.');
        return;
      }
      if (!selectedHand) {
        setPlayerError('Please choose Left Hand or Right Hand.');
        return;
      }
      const res = onConfirmPlayer(cleanName, selectedHand);
      if (!res.ok) {
        setPlayerError(res.error || 'Could not save player profile.');
        return;
      }
      setPlayerError(null);
      setStepIndex(1);
      // Trigger camera permission & stream directly inside the user click gesture
      if (cameraStatus !== 'active') {
        void onStartCamera();
      }
      return;
    }

    setCalibratedDone(false);
    if (isLastStep) {
      onReadyToPlay();
    } else {
      setStepIndex((i) => i + 1);
    }
  };

  const canContinue =
    currentStep === 'player_setup'
      ? Boolean(playerInput.trim()) && Boolean(selectedHand)
      : currentStep === 'camera_check'
      ? cameraStatus === 'active'
      : true;

  const activeSummaryLabel = matchedPatient
    ? matchedPatient.patientName || 'Returning player'
    : playerInput.trim() || null;

  return (
    <div className="min-h-screen game-world-bg text-[#3E220C] flex flex-col">
      {/* Carved Wood Game Setup Header */}
      <header className="sticky top-0 z-20 game-wood-bar">
        <div className="max-w-3xl mx-auto px-3 sm:px-6 h-[60px] sm:h-[70px] flex items-center justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              if (stepIndex > 0) {
                setStepIndex((i) => i - 1);
              } else {
                onBack();
              }
            }}
            className="game-btn-wood inline-flex items-center gap-1.5 sm:gap-2 min-h-[42px] sm:min-h-[44px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-2xl text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.75] shrink-0" aria-hidden="true" />
            Back
          </button>

          <div className="flex flex-col items-center gap-1 min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold font-display game-header-title max-w-full">
              <ActivityIcon activityId={activity.id} className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span className="truncate">
                {activity.title} · {levelCfg.label}
              </span>
            </span>
            <div className="flex items-center gap-1.5" aria-label="Setup progress">
              {STEPS.map((s, idx) => (
                <span
                  key={s}
                  className={`h-2 sm:h-2.5 rounded-full border border-[#442109] transition-all ${
                    idx === stepIndex
                      ? 'w-6 sm:w-7 bg-[#FFE347]'
                      : idx < stepIndex
                      ? 'w-2 sm:w-2.5 bg-[#6CE24B]'
                      : 'w-2 sm:w-2.5 bg-[#D4A76A]/65'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="hidden sm:block sm:w-16 shrink-0" aria-hidden="true" />
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-8 flex flex-col justify-between gap-5 sm:gap-6">
        <div className="space-y-4">
          {/* Active Summary Strip */}
          {stepIndex > 0 && patient && (
            <div className="game-panel rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm font-bold">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#1E8A24] shrink-0 stroke-[2.5]" aria-hidden="true" />
                <span>
                  Playing as{' '}
                  <strong className="text-[#3E220C]">
                    {patient.patientName || 'Player'}
                  </strong>
                  {patient.affectedHand ? (
                    <span className="text-[#6E4726] capitalize"> · {patient.affectedHand} hand</span>
                  ) : null}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setStepIndex(0)}
                className="text-xs font-extrabold text-[#1E7E24] hover:underline cursor-pointer"
              >
                Change Player / Hand
              </button>
            </div>
          )}

          {/* Detailed How-To Guide shown during setup before entering full-screen play */}
          <div className="game-panel rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm text-[#3E220C] flex items-start gap-2">
            <span className="font-extrabold text-[#1E7E24] shrink-0">How to play:</span>
            <span className="font-bold text-[#6E4726] leading-snug">
              {GAME_HOW_TO_GUIDE[activityId]}
            </span>
          </div>

          <div className="game-panel rounded-[24px] sm:rounded-[28px] p-4 sm:p-8 space-y-5 sm:space-y-6">
            {/* Step 1: Enter / Select Patient Name (Auto-ID) + Choose Hand */}
            {currentStep === 'player_setup' && (
              <div className="space-y-6">
                <div className="space-y-1.5 text-center">
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#3E220C] font-display">
                    Enter your name &amp; choose a hand
                  </h1>
                  <p className="text-sm sm:text-base font-bold text-[#6E4726]">
                    Enter your name and choose the hand you will practice with today.
                  </p>
                </div>

                {/* Patient Name Input */}
                <div className="space-y-2.5">
                  <label
                    htmlFor="setup-player-name"
                    className="block text-sm font-extrabold text-[#3E220C]"
                  >
                    Player Name
                  </label>
                  <input
                    id="setup-player-name"
                    type="text"
                    value={playerInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPlayerInput(val);
                      setPlayerError(null);
                      const match = findMatchingPatientByName(patients, val);
                      if (match?.affectedHand) {
                        setSelectedHand(match.affectedHand);
                      }
                    }}
                    placeholder="Type player name (e.g. Maya Sharma)"
                    className="w-full min-h-[52px] px-4 py-2.5 rounded-2xl bg-white border-[2.5px] border-[#B68449] focus:border-[#249B24] focus:outline-none text-base font-extrabold text-[#3E220C]"
                  />

                  {/* Returning / New Player Status (Name Only) */}
                  {playerInput.trim() ? (
                    <div
                      className={`px-3.5 py-2.5 rounded-2xl border-2 text-xs sm:text-sm font-bold flex items-center gap-2 ${
                        matchedPatient
                          ? 'bg-[#E3F9D8] border-[#6BC256] text-[#175B1B]'
                          : 'bg-[#E5F6FF] border-[#5BC0EB] text-[#0E4B68]'
                      }`}
                    >
                      {matchedPatient ? (
                        <>
                          <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            Returning player · Sessions will continue under{' '}
                            <strong>{matchedPatient.patientName || playerInput.trim()}</strong>
                          </span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            New player · Profile will be saved for{' '}
                            <strong>{playerInput.trim()}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  ) : null}

                  {/* Existing Named Players Quick Select */}
                  {patients.some((p) => Boolean(p.patientName)) && (
                    <div className="pt-1 space-y-1.5">
                      <span className="block text-xs font-extrabold text-[#6E4726]">
                        Previous players
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {patients
                          .filter((p) => Boolean(p.patientName))
                          .map((p) => {
                            const isSelected = matchedPatient?.patientId === p.patientId;
                            return (
                              <button
                                key={p.patientId}
                                type="button"
                                onClick={() => handleSelectExistingChip(p)}
                                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                                  isSelected ? 'game-btn-green' : 'game-btn-wood'
                                }`}
                              >
                                {p.patientName}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Hand Choice (Always shown after choosing a game) */}
                <div className="space-y-2.5 pt-3 border-t-2 border-[#E6C994]">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-[#3E220C] inline-flex items-center gap-1.5">
                      <Hand className="w-4 h-4 text-[#1E8A24]" aria-hidden="true" />
                      Which hand are you practicing with?
                    </span>
                    {activeSummaryLabel && selectedHand && (
                      <span className="text-xs font-extrabold text-[#1E7E24] capitalize">
                        {selectedHand} hand
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                    {(['left', 'right'] as HandSide[]).map((side) => {
                      const active = selectedHand === side;
                      return (
                        <button
                          key={side}
                          type="button"
                          onClick={() => {
                            setSelectedHand(side);
                            setPlayerError(null);
                          }}
                          className={`min-h-[56px] sm:min-h-[64px] p-3 sm:p-4 rounded-2xl text-sm sm:text-lg font-bold font-display capitalize flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap ${
                            active ? 'game-btn-green' : 'game-btn-wood'
                          }`}
                        >
                          {active && <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />}
                          <span>{side} Hand</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {playerError && (
                  <div className="p-3 rounded-2xl bg-[#FFE8E2] border-2 border-[#E08A78] text-xs sm:text-sm font-bold text-[#7A1D11] flex items-center gap-2">
                    <CircleAlert className="w-4 h-4 text-[#C93720] shrink-0" aria-hidden="true" />
                    <span>{playerError}</span>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Camera Preview & Hand + Wrist Guide */}
            {currentStep === 'camera_check' && (
              <div className="space-y-5">
                <div className="space-y-1.5 text-center">
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#3E220C] font-display">
                    Place your hand and wrist in view
                  </h1>
                  <p className="text-sm sm:text-base font-bold text-[#6E4726]">
                    Set your phone or tablet on a stand so the camera clearly sees your{' '}
                    {patient?.affectedHand || selectedHand || 'affected'} hand and wrist.
                  </p>
                </div>

                <div className="relative w-full aspect-[4/3] rounded-[24px] overflow-hidden bg-[#221A12] game-stage-frame">
                  <video
                    ref={attachVideoElement}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover -scale-x-100 ${
                      cameraStatus === 'active' ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  <div className="absolute inset-0 flex items-center justify-center pb-8 sm:pb-6 pointer-events-none">
                    <div
                      className={`w-36 h-40 sm:w-56 sm:h-64 rounded-3xl border-[3px] border-dashed flex flex-col items-center justify-center gap-1.5 sm:gap-2 transition-colors ${
                        cameraStatus === 'active' && handFeatures.handDetected
                          ? 'border-[#74E84C] bg-[#249B24]/22'
                          : 'border-[#FFF6D6]/90 bg-[#2E1A0B]/35'
                      }`}
                    >
                      <Hand
                        className={`w-10 h-10 sm:w-16 sm:h-16 ${
                          cameraStatus === 'active' && handFeatures.handDetected
                            ? 'text-[#A3F77B]'
                            : 'text-[#FFF6D6]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] sm:text-xs font-extrabold text-[#FFFDF4] px-2.5 text-center leading-tight">
                        {cameraStatus === 'active' && handFeatures.handDetected
                          ? 'Hand & wrist detected'
                          : 'Place your hand & wrist inside the outline'}
                      </span>
                    </div>
                  </div>

                  <div className="absolute bottom-2 left-2 right-2 sm:bottom-3 sm:left-3 sm:right-3 bg-[#3E220C]/92 text-[#FFFDF4] border-2 border-[#C89452] rounded-xl sm:rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-sm font-bold">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      {cameraStatus === 'active' && handFeatures.handDetected ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#74E84C] shrink-0" aria-hidden="true" />
                          <span className="truncate">Camera ready · Hand &amp; wrist tracked</span>
                        </>
                      ) : (
                        <>
                          <Camera className="w-4 h-4 text-[#FFE347] shrink-0" aria-hidden="true" />
                          <span className="leading-tight">
                            {cameraStatus === 'active'
                              ? trackingEngineStatus === 'loading'
                                ? 'Camera on — loading hand tracker...'
                                : 'Looking for your hand — adjust lighting and hold your hand in view.'
                              : cameraStatus === 'loading'
                              ? 'Connecting to camera...'
                              : 'Tap Turn On Camera below to begin.'}
                          </span>
                        </>
                      )}
                    </div>
                    {cameraStatus === 'active' && handFeatures.handDetected && (
                      <span className="font-mono text-[11px] sm:text-xs text-[#FFE566] tabular-nums shrink-0">
                        Wrist: {imu.roll > 0 ? `+${imu.roll}°` : `${imu.roll}°`}
                      </span>
                    )}
                  </div>
                </div>

                {(cameraError ||
                  cameraPermission === 'denied' ||
                  cameraPermission === 'blocked-by-policy') && (
                  <div className="p-3.5 rounded-2xl bg-[#FFE8E2] border-2 border-[#E08A78] text-xs sm:text-sm font-bold text-[#7A1D11] space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <CircleAlert className="w-4 h-4 text-[#C93720] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {cameraError ||
                          (cameraPermission === 'blocked-by-policy'
                            ? 'Camera permission is disabled inside this embedded preview window. Open HandQuest in a new tab to allow camera access.'
                            : 'Camera permission is currently blocked for this site. Click the camera or lock icon in your browser address bar, set Camera to Allow, then tap Turn On Camera.')}
                      </span>
                    </div>
                    {isEmbeddedInIframe() && typeof window !== 'undefined' && (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="game-btn-wood inline-flex items-center justify-center gap-2 w-full min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold"
                      >
                        <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                        Open in New Tab to Allow Camera
                      </a>
                    )}
                  </div>
                )}

                {videoDevices.length > 1 && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
                    <label
                      htmlFor="setup-camera-select"
                      className="text-xs sm:text-sm font-extrabold text-[#6E4726] shrink-0"
                    >
                      Camera:
                    </label>
                    <select
                      id="setup-camera-select"
                      value={selectedCameraId}
                      onChange={(e) => void onStartCamera(e.target.value, { forceRestart: true })}
                      className="w-full min-h-[42px] px-3 py-1.5 rounded-xl bg-white border-2 border-[#B68449] text-xs sm:text-sm font-bold text-[#3E220C] focus:border-[#249B24] focus:outline-none cursor-pointer"
                    >
                      <option value="">Automatic (Recommended)</option>
                      {videoDevices.map((dev, idx) => (
                        <option key={dev.deviceId || idx} value={dev.deviceId}>
                          {dev.label || `Camera ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    void onStartCamera(
                      undefined,
                      cameraStatus === 'active' ? { forceRestart: true } : undefined
                    )
                  }
                  disabled={cameraStatus === 'loading'}
                  className="game-btn-gold w-full min-h-[52px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-base font-bold font-display cursor-pointer disabled:opacity-60"
                >
                  <Camera className="w-5 h-5" aria-hidden="true" />
                  {cameraStatus === 'loading'
                    ? 'Starting Camera...'
                    : cameraStatus === 'active'
                    ? 'Restart Camera'
                    : 'Turn On Camera'}
                </button>
              </div>
            )}

            {/* Step 3: Activity-Specific Camera & Wrist Calibration */}
            {currentStep === 'camera_calibrate' && (
              <div className="space-y-6 text-center">
                {activityId === 'windmill_garden' ? (
                  <>
                    <div className="space-y-2">
                      <h1 className="text-2xl sm:text-3xl font-bold text-[#3E220C] font-display">
                        Keep your wrist in a comfortable spot
                      </h1>
                      <p className="text-base font-bold text-[#6E4726]">
                        Hold your wrist steady inside the preview so the windmill hub locks onto your wrist center.
                      </p>
                    </div>

                    <div className="relative w-full aspect-[4/3] rounded-[24px] overflow-hidden bg-[#221A12] game-stage-frame">
                      <video
                        ref={attachVideoElement}
                        autoPlay
                        playsInline
                        muted
                        className={`w-full h-full object-cover -scale-x-100 ${
                          cameraStatus === 'active' ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                        <div
                          className="absolute w-16 h-16 -ml-8 -mt-8 rounded-full border-4 border-[#FFE347] bg-[#249B24]/30 flex items-center justify-center transition-all duration-100"
                          style={{
                            left: `${Math.round((handFeatures.handDetected ? 1 - handFeatures.wristPos.x : calibration.calibratedWristSpot.x) * 100)}%`,
                            top: `${Math.round((handFeatures.handDetected ? handFeatures.wristPos.y : calibration.calibratedWristSpot.y) * 100)}%`,
                          }}
                        >
                          <div className="w-3.5 h-3.5 rounded-full bg-[#FFE347]" />
                        </div>
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 bg-[#3E220C]/92 text-[#FFFDF4] border-2 border-[#C89452] rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold flex items-center justify-between">
                        <span>{handFeatures.handDetected ? 'Wrist hub aligned' : 'Show your wrist'}</span>
                        <span className="font-mono text-[#FFE566]">
                          Hub: {Math.round(calibration.calibratedWristSpot.x * 100)}%, {Math.round(calibration.calibratedWristSpot.y * 100)}%
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onCalibrateWristSpot();
                        setCalibratedDone(true);
                      }}
                      className="game-btn-gold w-full min-h-[54px] px-6 py-3 rounded-2xl text-base font-bold font-display cursor-pointer"
                    >
                      {calibratedDone ? 'Wrist Hub Saved! Tap Start Activity Below' : 'Set Windmill Wrist Spot'}
                    </button>
                  </>
                ) : activityId === 'catch_fireflies' ? (
                  <>
                    <div className="space-y-2">
                      <h1 className="text-2xl sm:text-3xl font-bold text-[#3E220C] font-display">
                        Set your open and closed hand
                      </h1>
                      <p className="text-base font-bold text-[#6E4726]">
                        The catch area responds to your calibrated open and closed hand positions.
                      </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border-2 border-[#C89F65] space-y-3">
                      <div className="flex items-center justify-between text-sm font-bold text-[#6E4726]">
                        <span>Live hand opening</span>
                        <span className="font-mono font-bold text-[#3E220C] tabular-nums">
                          {handFeatures.handDetected
                            ? `${Math.round(handFeatures.fingerSpread * 100)}%`
                            : 'Show hand'}
                        </span>
                      </div>
                      <div className="h-4 bg-[#EAD3A3] border-2 border-[#8B5626] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-b from-[#74E84C] to-[#249B24] transition-all duration-100"
                          style={{ width: `${Math.round(handFeatures.fingerSpread * 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs font-mono font-bold text-[#6E4726]">
                        <span>Closed target: {Math.round(calibration.closedHandTargetSpread * 100)}%</span>
                        <span>Open target: {Math.round(calibration.openHandTargetSpread * 100)}%</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <button
                        type="button"
                        onClick={() => {
                          onCalibrateOpenHand();
                          setOpenSaved(true);
                        }}
                        className="game-btn-gold min-h-[54px] px-4 py-3 rounded-2xl text-sm sm:text-base font-bold font-display cursor-pointer"
                      >
                        {openSaved ? 'Open Hand Saved!' : '1. Save Open Hand'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onCalibrateClosedHand();
                          setClosedSaved(true);
                        }}
                        className="game-btn-wood min-h-[54px] px-4 py-3 rounded-2xl text-sm sm:text-base font-bold font-display cursor-pointer"
                      >
                        {closedSaved ? 'Closed Fist Saved!' : '2. Save Closed Fist'}
                      </button>
                    </div>
                  </>
                ) : activityId === 'dragon_egg_rescue' ? (
                  <>
                    <div className="space-y-2">
                      <h1 className="text-2xl sm:text-3xl font-bold text-[#3E220C] font-display">
                        Center your wrist &amp; open palm
                      </h1>
                      <p className="text-base font-bold text-[#6E4726]">
                        Hold your open palm upright in a comfortable centered spot to save your starting wrist position.
                      </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border-2 border-[#C89F65] space-y-4">
                      <div className="flex items-center justify-between text-sm font-bold text-[#6E4726]">
                        <span>Open palm</span>
                        <span className="font-mono font-bold text-[#3E220C] tabular-nums">
                          {handFeatures.handDetected
                            ? `${Math.round(handFeatures.fingerSpread * 100)}%`
                            : 'Show hand'}
                        </span>
                      </div>
                      <div className="h-4 bg-[#EAD3A3] border-2 border-[#8B5626] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-b from-[#74E84C] to-[#249B24] transition-all duration-100"
                          style={{ width: `${Math.round(handFeatures.fingerSpread * 100)}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-sm font-bold text-[#6E4726] pt-1">
                        <span>Wrist tilt (side / back)</span>
                        <span className="font-mono font-bold text-[#3E220C] tabular-nums">
                          {handFeatures.handDetected
                            ? `${imu.roll > 0 ? `+${imu.roll}°` : `${imu.roll}°`} / ${imu.pitch > 0 ? `+${imu.pitch}°` : `${imu.pitch}°`}`
                            : 'Show wrist'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onCalibrateWristSpot();
                        onCalibrateOpenHand();
                        onCalibrateImu();
                        setCalibratedDone(true);
                      }}
                      className="game-btn-gold w-full min-h-[54px] px-6 py-3 rounded-2xl text-base font-bold font-display cursor-pointer"
                    >
                      {calibratedDone ? 'Wrist & Open Palm Saved!' : 'Save Starting Wrist & Open Palm'}
                    </button>
                  </>
                ) : activityId === 'unlock_garden_door' ? (
                  <>
                    <div className="space-y-2">
                      <h1 className="text-2xl sm:text-3xl font-bold text-[#3E220C] font-display">
                        Check your finger pinch &amp; twist
                      </h1>
                      <p className="text-base font-bold text-[#6E4726]">
                        Hold your hand comfortably in view with thumb and index finger relaxed apart to save your pinch reach.
                      </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border-2 border-[#C89F65] space-y-4">
                      <div className="flex items-center justify-between text-sm font-bold text-[#6E4726]">
                        <span>Thumb–index distance</span>
                        <span className="font-mono font-bold text-[#3E220C] tabular-nums">
                          {handFeatures.handDetected
                            ? handFeatures.thumbIndexDistance.toFixed(2)
                            : 'Show hand'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm font-bold text-[#6E4726]">
                        <span>Live wrist tilt</span>
                        <span className="font-mono font-bold text-[#3E220C] tabular-nums">
                          {handFeatures.handDetected
                            ? `${imu.roll > 0 ? `+${imu.roll}°` : `${imu.roll}°`}`
                            : 'Show wrist'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onCalibrateWristSpot();
                        onCalibrateImu();
                        onCalibrateOpenHand();
                        setCalibratedDone(true);
                      }}
                      className="game-btn-gold w-full min-h-[54px] px-6 py-3 rounded-2xl text-base font-bold font-display cursor-pointer"
                    >
                      {calibratedDone ? 'Pinch & Wrist Saved!' : 'Save Pinch & Level Wrist'}
                    </button>
                  </>
                ) : activityId === 'rake_garden_path' ? (
                  <>
                    <div className="space-y-2">
                      <h1 className="text-2xl sm:text-3xl font-bold text-[#3E220C] font-display">
                        Calibrate straight &amp; curled fingers
                      </h1>
                      <p className="text-base font-bold text-[#6E4726]">
                        Hold your hand in view. Save your straight open hand, then a comfortable four-finger curl.
                      </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border-2 border-[#C89F65] space-y-3">
                      <div className="flex items-center justify-between text-sm font-bold text-[#6E4726]">
                        <span>Live hand opening</span>
                        <span className="font-mono font-bold text-[#3E220C] tabular-nums">
                          {handFeatures.handDetected
                            ? `${Math.round(handFeatures.fingerSpread * 100)}%`
                            : 'Show hand'}
                        </span>
                      </div>
                      <div className="h-4 bg-[#EAD3A3] border-2 border-[#8B5626] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-b from-[#74E84C] to-[#249B24] transition-all duration-100"
                          style={{ width: `${Math.round(handFeatures.fingerSpread * 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs font-mono font-bold text-[#6E4726]">
                        <span>Curled target: {Math.round(calibration.closedHandTargetSpread * 100)}%</span>
                        <span>Straight target: {Math.round(calibration.openHandTargetSpread * 100)}%</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <button
                        type="button"
                        onClick={() => {
                          onCalibrateWristSpot();
                          onCalibrateOpenHand();
                          setOpenSaved(true);
                        }}
                        className="game-btn-gold min-h-[54px] px-4 py-3 rounded-2xl text-sm sm:text-base font-bold font-display cursor-pointer"
                      >
                        {openSaved ? 'Straight Hand Saved!' : '1. Save Straight Hand'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onCalibrateWristSpot();
                          onCalibrateClosedHand();
                          setClosedSaved(true);
                        }}
                        className="game-btn-wood min-h-[54px] px-4 py-3 rounded-2xl text-sm sm:text-base font-bold font-display cursor-pointer"
                      >
                        {closedSaved ? 'Curled Fingers Saved!' : '2. Save Finger Curl'}
                      </button>
                    </div>
                  </>
                ) : isWristActivity ? (
                  <>
                    <div className="space-y-2">
                      <h1 className="text-2xl sm:text-3xl font-bold text-[#3E220C] font-display">
                        {activityId === 'turn_garden_tap'
                          ? 'Set your neutral wrist for the tap'
                          : 'Hold your wrist upright and level'}
                      </h1>
                      <p className="text-base font-bold text-[#6E4726]">
                        {activityId === 'turn_garden_tap'
                          ? 'Hold your hand comfortably in view to save your level wrist. During play, curl your fingers halfway to hold the tap, then twist your wrist.'
                          : 'Keep your hand and wrist comfortably centered in front of the camera to set your neutral position.'}
                      </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border-2 border-[#C89F65] space-y-3">
                      <div className="flex items-center justify-between text-sm font-bold text-[#6E4726]">
                        <span>Live wrist tilt</span>
                        <span className="font-mono font-bold text-[#3E220C] tabular-nums">
                          {handFeatures.handDetected
                            ? `${imu.roll > 0 ? `+${imu.roll}°` : `${imu.roll}°`}`
                            : 'Show hand'}
                        </span>
                      </div>
                      <div className="relative h-4 bg-[#EAD3A3] border-2 border-[#8B5626] rounded-full overflow-hidden">
                        <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-[#3E220C]/40" />
                        <div
                          className="absolute top-0 bottom-0 w-4 -ml-2 rounded-full bg-[#249B24] transition-all duration-100"
                          style={{
                            left: `${Math.max(6, Math.min(94, 50 + (imu.roll / 50) * 44))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onCalibrateWristSpot();
                        onCalibrateImu();
                        setCalibratedDone(true);
                      }}
                      className="game-btn-gold w-full min-h-[54px] px-6 py-3 rounded-2xl text-base font-bold font-display cursor-pointer"
                    >
                      {calibratedDone ? 'Neutral Wrist Saved!' : 'Set Level Wrist Position'}
                    </button>
                  </>
                ) : (
                  <>
                    <div className="space-y-2">
                      <h1 className="text-2xl sm:text-3xl font-bold text-[#3E220C] font-display">
                        Open your hand comfortably
                      </h1>
                      <p className="text-base font-bold text-[#6E4726]">
                        Stretch your fingers as wide as feels comfortable, then save your opening position.
                      </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border-2 border-[#C89F65] space-y-3">
                      <div className="flex items-center justify-between text-sm font-bold text-[#6E4726]">
                        <span>Hand opening</span>
                        <span className="font-mono font-bold text-[#3E220C]">
                          {handFeatures.handDetected
                            ? `${Math.round(handFeatures.fingerSpread * 100)}%`
                            : 'Show hand'}
                        </span>
                      </div>
                      <div className="h-4 bg-[#EAD3A3] border-2 border-[#8B5626] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-b from-[#74E84C] to-[#249B24] transition-all duration-150"
                          style={{ width: `${Math.round(handFeatures.fingerSpread * 100)}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onCalibrateOpenHand();
                        setCalibratedDone(true);
                      }}
                      className="game-btn-gold w-full min-h-[54px] px-6 py-3 rounded-2xl text-base font-bold font-display cursor-pointer"
                    >
                      {calibratedDone ? 'Saved! Tap Start Activity Below' : 'Save Hand Opening'}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={!canContinue}
          onClick={handleContinueStep}
          className={`w-full min-h-[60px] rounded-2xl text-xl font-bold font-display tracking-wide cursor-pointer ${
            canContinue
              ? 'game-btn-green'
              : 'bg-[#DFC9A1] border-2 border-[#A68454] text-[#7D613D] cursor-not-allowed'
          }`}
        >
          {isLastStep ? 'Start Activity' : 'Continue'}
        </button>
      </main>
    </div>
  );
};
