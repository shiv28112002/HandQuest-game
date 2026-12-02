import React from 'react';
import { ArrowLeft, Camera, CheckCircle2, ExternalLink, Hand, VideoOff } from 'lucide-react';
import { HandFeatures, HandSide, ImuReading, PatientProfile } from '../types/handquest';
import {
  CameraPermissionState,
  isCameraApiAvailable,
  isEmbeddedInIframe,
} from '../hooks/useHandQuestSensors';

interface SettingsViewProps {
  onBack: () => void;
  activePatient: PatientProfile | null;
  selectedHand: HandSide;
  onSaveAffectedHand: (hand: HandSide) => void;
  attachVideoElement: (el: HTMLVideoElement | null) => void;
  videoDevices: MediaDeviceInfo[];
  selectedCameraId: string;
  cameraStatus: 'idle' | 'loading' | 'active' | 'error';
  cameraError: string | null;
  cameraPermission?: CameraPermissionState;
  onStartCamera: (
    deviceIdOverride?: string,
    options?: { forceRestart?: boolean }
  ) => Promise<boolean>;
  onStopCamera: () => void;
  handFeatures: HandFeatures;
  imu: ImuReading;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  onBack,
  activePatient,
  selectedHand,
  onSaveAffectedHand,
  attachVideoElement,
  videoDevices,
  selectedCameraId,
  cameraStatus,
  cameraError,
  cameraPermission = 'prompt',
  onStartCamera,
  onStopCamera,
  handFeatures,
  imu,
}) => {
  const cameraSupported = isCameraApiAvailable();
  const isPreviewActive = cameraStatus === 'active';
  const selectableDevices = videoDevices.filter((dev) => Boolean(dev.deviceId));

  return (
    <div className="min-h-screen game-world-bg text-[#3E220C] flex flex-col">
      <header className="sticky top-0 z-20 game-wood-bar">
        <div className="max-w-3xl mx-auto px-3 sm:px-6 h-[60px] sm:h-[70px] flex items-center justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onBack}
            className="game-btn-wood inline-flex items-center gap-1.5 sm:gap-2 min-h-[42px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-2xl text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.75] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Back to Garden</span>
            <span className="sm:hidden">Back</span>
          </button>

          <h1 className="text-lg sm:text-2xl font-bold font-display game-header-title truncate">Settings</h1>

          <div className="hidden sm:block sm:w-24 shrink-0" aria-hidden="true" />
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-6">
        {/* 1. Camera & Wrist Tracking Settings */}
        <section className="game-panel rounded-[24px] sm:rounded-[28px] p-4 sm:p-7 space-y-4 sm:space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-[#1F8B24]" aria-hidden="true" />
                <h2 className="text-xl font-bold text-[#3E220C] font-display">Camera Settings</h2>
              </div>
              <p className="text-sm font-bold text-[#6E4726]">
                Choose your camera and check hand and wrist tracking before playing.
              </p>
            </div>

            <div>
              {isPreviewActive ? (
                <button
                  type="button"
                  onClick={onStopCamera}
                  className="game-btn-wood inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-2xl text-sm font-extrabold cursor-pointer whitespace-nowrap"
                >
                  <VideoOff className="w-4 h-4 text-[#C93720]" aria-hidden="true" />
                  Stop Preview
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void onStartCamera()}
                  disabled={cameraStatus === 'loading'}
                  className="game-btn-green inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-2xl text-sm font-extrabold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  {cameraStatus === 'loading' ? 'Starting Camera...' : 'Start Live Preview'}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="camera-device-select"
              className="block text-sm font-extrabold text-[#3E220C]"
            >
              Select Camera
            </label>
            <select
              id="camera-device-select"
              value={selectedCameraId}
              onChange={(e) => {
                const nextId = e.target.value;
                void onStartCamera(nextId);
              }}
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-2xl bg-white border-2 border-[#B68449] text-sm font-bold text-[#3E220C] focus:outline-none focus:border-[#249B24]"
            >
              <option value="">Default Device Camera</option>
              {selectableDevices.map((dev, idx) => (
                <option key={dev.deviceId} value={dev.deviceId}>
                  {dev.label || `Camera ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full aspect-[4/3] rounded-[24px] overflow-hidden bg-[#221A12] game-stage-frame">
            <video
              ref={attachVideoElement}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover -scale-x-100 ${
                isPreviewActive ? 'opacity-100' : 'opacity-0'
              }`}
            />
            {isPreviewActive ? (
              <div className="absolute bottom-2 left-2 right-2 sm:bottom-3 sm:left-3 sm:right-3 bg-[#3E220C]/92 text-[#FFFDF4] border-2 border-[#C89452] rounded-xl sm:rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-sm font-bold">
                <span>
                  {handFeatures.handDetected
                    ? 'Hand & wrist detected'
                    : 'Place your hand in front of the camera'}
                </span>
                <span className="font-mono tabular-nums text-[#FFE566]">
                  Wrist: {imu.roll > 0 ? `+${imu.roll}°` : `${imu.roll}°`} · Open:{' '}
                  {Math.round(handFeatures.fingerSpread * 100)}% · Smoothness: {imu.smoothnessScore}%
                </span>
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-[#FFF7DF] space-y-2">
                <Camera className="w-10 h-10 text-[#FFD95A]" aria-hidden="true" />
                <p className="text-sm font-bold">
                  {cameraStatus === 'loading'
                    ? 'Opening camera preview...'
                    : !cameraSupported
                    ? 'Open HandQuest over HTTPS (or localhost) and tap Start Live Preview to allow camera access.'
                    : 'Tap Start Live Preview to test your camera and wrist tracking.'}
                </p>
              </div>
            )}
          </div>

          {(cameraError ||
            cameraPermission === 'denied' ||
            cameraPermission === 'blocked-by-policy') && (
            <div className="text-xs sm:text-sm font-bold text-[#7A1D11] bg-[#FFE8E2] border-2 border-[#E08A78] rounded-2xl p-3.5 space-y-2.5">
              <p>
                {cameraError ||
                  (cameraPermission === 'blocked-by-policy'
                    ? 'Camera permission is disabled inside this embedded preview window. Open HandQuest in a new tab to allow camera access.'
                    : 'Camera permission is currently blocked for this site. Click the camera or lock icon in your browser address bar, set Camera to Allow, and tap Start Live Preview.')}
              </p>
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
        </section>

        {/* 2. Hand Selection */}
        <section className="game-panel rounded-[24px] sm:rounded-[28px] p-4 sm:p-7 space-y-4 sm:space-y-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Hand className="w-5 h-5 text-[#1F8B24]" aria-hidden="true" />
              <h2 className="text-xl font-bold text-[#3E220C] font-display">Hand Selection</h2>
            </div>
            <p className="text-sm font-bold text-[#6E4726]">
              {activePatient?.patientName ? (
                <>
                  Saved for{' '}
                  <span className="font-extrabold text-[#3E220C]">{activePatient.patientName}</span>{' '}
                  and used in your next activity.
                </>
              ) : (
                'Choose your preferred hand for your next activity.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {(['left', 'right'] as HandSide[]).map((side) => {
              const isSelected = selectedHand === side;
              return (
                <button
                  key={side}
                  type="button"
                  onClick={() => onSaveAffectedHand(side)}
                  className={`min-h-[60px] px-5 py-3.5 rounded-2xl text-base font-bold font-display capitalize flex items-center justify-center gap-2.5 cursor-pointer ${
                    isSelected ? 'game-btn-green' : 'game-btn-wood'
                  }`}
                >
                  {isSelected && <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />}
                  <span>{side} Hand</span>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
