import React from 'react';
import { CheckCircle2, Compass, Gauge, Hand, ShieldCheck, Sliders } from 'lucide-react';
import {
  CalibrationProfile,
  FsrReading,
  HandFeatures,
  HandSide,
  ImuReading,
} from '../types/handquest';

interface CalibrationSetupProps {
  calibration: CalibrationProfile;
  setCalibration: React.Dispatch<React.SetStateAction<CalibrationProfile>>;
  handFeatures: HandFeatures;
  imu: ImuReading;
  fsr: FsrReading;
  onCalibrateImu: () => void;
  onCalibrateFsr: () => void;
  onCalibrateOpenHand: () => void;
  onStartGames: () => void;
}

export const CalibrationSetup: React.FC<CalibrationSetupProps> = ({
  calibration,
  setCalibration,
  handFeatures,
  imu,
  fsr,
  onCalibrateImu,
  onCalibrateFsr,
  onCalibrateOpenHand,
  onStartGames,
}) => {
  const setAffectedHand = (hand: HandSide) => {
    setCalibration((prev) => ({ ...prev, affectedHand: hand }));
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="text-xs font-medium text-teal-700">
            3.5 Physical Setup · 8.1 Session Calibration · 10.1 Accessibility
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Physical Setup & Sensor Calibration
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Configure affected hand orientation, lighting check, MediaPipe range-of-motion baseline, MPU6050 zero-drift reference, and FSR soft-ball resting baseline before starting therapy.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartGames}
          className="px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          Proceed to AR Garden Games
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Step 1 & 2: Affected Hand + Physical Placement Checklist */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Hand className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">
                1. Affected Hand Selection (Section 10.1)
              </h2>
            </div>
            <p className="text-xs text-slate-600">
              HandQuest mirrors landmark geometry and AR targets to support both left-hand and right-hand rehabilitation.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {(['left', 'right'] as HandSide[]).map((side) => {
                const active = calibration.affectedHand === side;
                return (
                  <button
                    key={side}
                    type="button"
                    onClick={() => setAffectedHand(side)}
                    className={`py-3 px-4 rounded-lg border text-sm font-semibold capitalize transition-colors cursor-pointer ${
                      active
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-teal-400'
                    }`}
                  >
                    {side} Hand
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">
                2. Section 3.5 Physical Setup Checklist
              </h2>
            </div>
            <ul className="space-y-2.5 text-xs text-slate-700">
              <li className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="font-semibold text-slate-900">Camera Stand:</span> Mounted stably at 35–50 cm facing the seated patient&apos;s affected hand with even overhead lighting.
              </li>
              <li className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="font-semibold text-slate-900">MPU6050 Wristband:</span> Secured comfortably on the dorsal wrist without restricting tendon movement.
              </li>
              <li className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="font-semibold text-slate-900">FSR Soft Ball:</span> Foam rehabilitation ball positioned on non-slip mat within easy seated reach.
              </li>
              <li className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="font-semibold text-slate-900">ESP32 Enclosure:</span> Resting on table beside wrist or clipped safely outside camera occlusion zone.
              </li>
            </ul>
          </div>
        </div>

        {/* Step 3: Live Sensor Calibration Controls */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">
                3. Live Baseline Calibration (Section 8.1)
              </h2>
            </div>
            <span className="text-xs font-mono text-slate-500">
              {calibration.calibratedAt
                ? `Last calibrated ${new Date(calibration.calibratedAt).toLocaleTimeString()}`
                : 'Default baseline active'}
            </span>
          </div>

          {/* Camera ROM Calibration */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Camera Hand Opening Target (MediaPipe Spread)
                </h3>
                <p className="text-xs text-slate-600">
                  Current spread: <span className="font-mono font-semibold">{Math.round(handFeatures.fingerSpread * 100)}%</span> · Confidence:{' '}
                  <span className="font-mono font-semibold">{Math.round(handFeatures.trackingConfidence * 100)}%</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onCalibrateOpenHand}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
              >
                Capture Comfortable Open Pose
              </button>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">Target Open Spread Threshold</span>
                <span className="font-mono font-semibold text-slate-900">
                  {Math.round(calibration.openHandTargetSpread * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.45}
                max={0.9}
                step={0.01}
                value={calibration.openHandTargetSpread}
                onChange={(e) =>
                  setCalibration((prev) => ({ ...prev, openHandTargetSpread: Number(e.target.value) }))
                }
                className="w-full accent-teal-700"
              />
            </div>
          </div>

          {/* IMU Zero Calibration */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <Compass className="w-4 h-4 text-sky-700 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    MPU6050 Wrist Orientation Zero-Reference
                  </h3>
                  <p className="text-xs text-slate-600">
                    Current pitch/roll: <span className="font-mono font-semibold">{imu.pitch}° / {imu.roll}°</span> · Drift:{' '}
                    <span className="font-mono font-semibold">{imu.driftDeg}°</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCalibrateImu}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
              >
                Zero Wrist Orientation
              </button>
            </div>
          </div>

          {/* FSR Baseline & Thresholds */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <Gauge className="w-4 h-4 text-amber-700 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    FSR Soft Ball Baseline & Squeeze Thresholds
                  </h3>
                  <p className="text-xs text-slate-600">
                    Raw ADC: <span className="font-mono font-semibold">{fsr.raw}</span> · Resting baseline:{' '}
                    <span className="font-mono font-semibold">{calibration.fsrRestingBaseline}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCalibrateFsr}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg cursor-pointer"
              >
                Capture Resting Baseline
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600">Squeeze Trigger (%)</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {calibration.fsrSqueezeThresholdPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={85}
                  step={1}
                  value={calibration.fsrSqueezeThresholdPct}
                  onChange={(e) =>
                    setCalibration((prev) => ({
                      ...prev,
                      fsrSqueezeThresholdPct: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-amber-600"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600">Release Trigger (%)</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {calibration.fsrReleaseThresholdPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={40}
                  step={1}
                  value={calibration.fsrReleaseThresholdPct}
                  onChange={(e) =>
                    setCalibration((prev) => ({
                      ...prev,
                      fsrReleaseThresholdPct: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-teal-700"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              Calibration values apply immediately to both the live sensor pipeline and all 6 AR rehabilitation mini-games.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
