import React, { useState } from 'react';
import { ArrowLeft, Play, Settings, Star, Stethoscope, User } from 'lucide-react';
import {
  getActivitiesForLevel,
  getActivityLevelChallenge,
  LEVEL_CONFIGS,
} from '../data/activities';
import { GameLevel, MiniGameId, PatientProfile, SessionRecord } from '../types/handquest';
import {
  formatPatientLabel,
  getLatestSessionProgressForActivity,
} from '../utils/sessionStorage';
import { CardProgressBar } from './CardProgressBar';
import { GameCardArtwork } from './GameCardArtwork';

interface ChooseActivityProps {
  selectedLevel: GameLevel;
  onSelectLevel: (level: GameLevel) => void;
  baseMaxReps?: number;
  sessions: SessionRecord[];
  patients: PatientProfile[];
  activePatientId: string;
  onSelectPatient: (id: string) => void;
  onSelectActivity: (id: MiniGameId, level: GameLevel) => void;
  onBackHome: () => void;
  onOpenSettings: () => void;
  onOpenTherapist: () => void;
}

export const ChooseActivity: React.FC<ChooseActivityProps> = ({
  selectedLevel,
  onSelectLevel,
  baseMaxReps = 5,
  sessions,
  patients,
  activePatientId,
  onSelectPatient,
  onSelectActivity,
  onBackHome,
  onOpenSettings,
  onOpenTherapist,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const levelCfg = LEVEL_CONFIGS[selectedLevel];
  const visibleActivities = getActivitiesForLevel(selectedLevel);

  return (
    <div className="min-h-screen game-world-bg text-[#3E220C] flex flex-col">
      {/* Carved Oak Game Header Bar */}
      <header className="sticky top-0 z-20 game-wood-bar">
        <div className="max-w-6xl mx-auto px-2.5 sm:px-8 h-[60px] sm:h-[70px] flex items-center justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="game-btn-wood inline-flex items-center gap-1.5 sm:gap-2 min-h-[42px] sm:min-h-[44px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-2xl text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.75] shrink-0" aria-hidden="true" />
            <span>Garden</span>
          </button>

          <h1 className="text-base sm:text-2xl font-bold font-display game-header-title tracking-wide truncate min-w-0 text-center">
            Garden Game Zone
          </h1>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Settings"
              className="game-btn-wood min-h-[42px] min-w-[42px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-2xl cursor-pointer"
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-[#238627]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenTherapist}
              aria-label="Therapist"
              className="game-btn-wood min-h-[42px] min-w-[42px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-2xl cursor-pointer"
            >
              <Stethoscope className="w-4 h-4 sm:w-5 sm:h-5 text-[#C2410C]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-7">
        {/* Sunlit Parchment Level World Selector + Active Player Switcher */}
        <section
          aria-label="Select Difficulty Level"
          className="game-panel rounded-[28px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-lg sm:text-xl font-bold text-[#3E220C] font-display">
                {levelCfg.label}: {levelCfg.title}
              </span>
              <span
                className="inline-flex items-center gap-0.5"
                aria-label={`${selectedLevel} of 3 stars`}
              >
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-5 h-5 ${
                      n <= selectedLevel
                        ? 'fill-[#FFD426] text-[#9A4E08] drop-shadow-[0_1px_0_rgba(122,58,8,0.45)]'
                        : 'fill-[#EADBB8] text-[#B89B6E]'
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </span>
            </div>
            <p className="text-sm font-bold text-[#6E4726]">
              {levelCfg.subtitle} · Accuracy goal {levelCfg.targetAccuracyPct}%
            </p>
            {patients.length > 0 && (
              <div className="flex items-center gap-2 pt-0.5 min-w-0">
                <User className="w-4 h-4 text-[#238627] shrink-0 stroke-[2.5]" aria-hidden="true" />
                <label
                  htmlFor="menu-patient-select"
                  className="text-xs font-extrabold text-[#6E4726] shrink-0"
                >
                  Player:
                </label>
                <select
                  id="menu-patient-select"
                  value={activePatientId}
                  onChange={(e) => onSelectPatient(e.target.value)}
                  className="min-h-[38px] flex-1 sm:flex-initial min-w-0 max-w-full sm:max-w-[240px] px-3 py-1 rounded-xl bg-white border-2 border-[#B68449] text-xs sm:text-sm font-extrabold text-[#3E220C] focus:outline-none focus:border-[#249B24] cursor-pointer"
                >
                  {patients.map((pt) => (
                    <option key={pt.patientId} value={pt.patientId}>
                      {formatPatientLabel(pt)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 p-1.5 sm:p-2 bg-[#EAD3A3] border-2 border-[#B68449] rounded-2xl w-full lg:w-auto shrink-0 shadow-[inset_0_2px_4px_rgba(92,50,14,0.2)]">
            {([1, 2, 3] as GameLevel[]).map((lvl) => {
              const cfg = LEVEL_CONFIGS[lvl];
              const shortTitle = cfg.title.split(' ')[0];
              const active = selectedLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onSelectLevel(lvl)}
                  className={`min-h-[48px] sm:min-h-[52px] min-w-0 px-1.5 sm:px-5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer flex flex-col items-center justify-center whitespace-nowrap ${
                    active
                      ? lvl === 1
                        ? 'game-btn-green'
                        : lvl === 2
                        ? 'game-btn-gold'
                        : 'game-btn-coral'
                      : 'bg-[#FFF9E6] text-[#5A3416] border-2 border-[#C89F65] hover:bg-white'
                  }`}
                >
                  <span className="font-display text-xs sm:text-base leading-tight">{cfg.label}</span>
                  <span
                    className={`text-[10px] sm:text-[11px] font-extrabold truncate max-w-full ${
                      active
                        ? lvl === 2
                          ? 'text-[#5A2906]'
                          : 'text-white/95'
                        : 'text-[#7A5029]'
                    }`}
                  >
                    <span className="sm:hidden">{shortTitle}</span>
                    <span className="hidden sm:inline">{cfg.title}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Collectible Gamified Activity Cards Grid (All 12 Games Across Levels 1, 2, 3) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleActivities.map((act) => {
            const cardProgress = getLatestSessionProgressForActivity(
              sessions,
              activePatientId,
              act.id
            );
            const usePhotoTile = Boolean(act.image) && !failedImages[act.id];
            const levelSummary = getActivityLevelChallenge(act.id, selectedLevel, baseMaxReps);
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => onSelectActivity(act.id, selectedLevel)}
                className="group game-card-tile text-left rounded-[26px] overflow-hidden cursor-pointer flex flex-col focus-visible:outline-2 focus-visible:outline-[#165E19]"
              >
                {/* Crisp Full-Bleed 2D Game Artwork Frame (Unified across all 12 cards) */}
                <div className="relative aspect-[4/3] w-full bg-[#8CE0FF] overflow-hidden select-none border-b-[3px] border-[#8B5626]">
                  {usePhotoTile ? (
                    <img
                      src={act.image}
                      alt={act.title}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, [act.id]: true }))}
                      className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-full h-full group-hover:scale-[1.03] transition-transform duration-200">
                      <GameCardArtwork activityId={act.id} />
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 shadow-[inset_0_2px_0_rgba(255,255,255,0.45),inset_0_-10px_18px_rgba(43,25,11,0.12)]"
                  />
                </div>

                {/* Tactile Parchment Card Title & Glossy Play Orb */}
                <div className="px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 flex-1">
                  <div className="min-w-0">
                    <h2 className="text-lg sm:text-xl font-bold text-[#3A1E0A] font-display leading-tight truncate">
                      {act.title}
                    </h2>
                    <p className="text-sm font-bold text-[#6C4625] leading-snug mt-0.5 line-clamp-1">
                      {act.instruction}
                    </p>
                    <p className="text-xs font-extrabold text-[#1E7E24] mt-1 truncate">
                      {levelSummary}
                    </p>
                  </div>

                  <span
                    aria-hidden="true"
                    className="game-btn-green w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                  >
                    <Play className="w-5 h-5 fill-current translate-x-[1px]" />
                  </span>
                </div>

                <CardProgressBar progress={cardProgress} theme="light" />
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
};
