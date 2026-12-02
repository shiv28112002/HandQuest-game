import React, { useState } from 'react';
import { Play, Settings, Stethoscope } from 'lucide-react';
import { GARDEN_HOME_IMAGE, GARDEN_HOME_PORTRAIT_IMAGE } from '../data/activities';

interface GardenHomeProps {
  onPlay: () => void;
  onOpenSettings: () => void;
  onOpenTherapist: () => void;
}

export const GardenHome: React.FC<GardenHomeProps> = ({
  onPlay,
  onOpenSettings,
  onOpenTherapist,
}) => {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="relative h-[100dvh] min-h-[100dvh] w-full overflow-hidden flex flex-col justify-between bg-[#1F5A29]">
      {/* Responsive Full-Bleed Clean Garden Artwork: 9:16 portrait scene on portrait viewports, 16:9 panoramic scene on landscape viewports */}
      {!imageError ? (
        <picture className="absolute inset-0 block w-full h-full select-none">
          <source media="(orientation: portrait)" srcSet={GARDEN_HOME_PORTRAIT_IMAGE} />
          <img
            src={GARDEN_HOME_IMAGE}
            alt="Sunlit Hand Quest garden with limestone fish fountain, green hedge arch, wooden footbridge over a lily pond, stepping stones, and blooming flowers"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-full h-full object-cover object-center select-none"
          />
        </picture>
      ) : (
        <div aria-hidden="true" className="absolute inset-0 game-world-bg" />
      )}

      {/* Gentle bottom edge lift behind the Play button while keeping the artwork crisp */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-32 sm:h-40 bg-gradient-to-t from-[#122D14]/45 via-[#122D14]/15 to-transparent pointer-events-none"
      />

      {/* Top Floating Tactile Game Buttons: Settings & Therapist */}
      <header className="relative z-10 w-full max-w-[1440px] mx-auto px-3 sm:px-8 pt-3 sm:pt-6 flex items-center justify-end gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenSettings}
          className="game-btn-wood inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] px-3 sm:px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Settings className="w-4 h-4 text-[#238627] shrink-0" aria-hidden="true" />
          Settings
        </button>
        <button
          type="button"
          onClick={onOpenTherapist}
          className="game-btn-wood inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] px-3 sm:px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Stethoscope className="w-4 h-4 text-[#C2410C] shrink-0" aria-hidden="true" />
          Therapist
        </button>
      </header>

      {/* Responsive Fluid Storybook Hero Title & Subtitle */}
      <section className="relative z-10 flex-1 w-full flex flex-col items-center justify-center px-5 sm:px-8 py-2 text-center pointer-events-none">
        <div className="max-w-[92vw] sm:max-w-3xl px-4 sm:px-10 py-3 sm:py-5 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(12,42,14,0.44)_0%,rgba(12,42,14,0.18)_52%,transparent_76%)]">
          <h1 className="font-storybook font-bold text-[#FFF9E6] text-[clamp(2.4rem,11.5vw,6.25rem)] landscape:text-[clamp(2.1rem,min(8.5vw,16dvh),6.25rem)] leading-[1.03] tracking-[-0.015em] text-balance [text-shadow:0_3px_0_rgba(12,38,15,0.92),0_10px_24px_rgba(8,26,10,0.78)]">
            Hand Quest
          </h1>
          <p className="font-storybook font-semibold text-[#FFFDF5] mt-1.5 sm:mt-2.5 text-[clamp(0.95rem,4vw,1.8rem)] landscape:text-[clamp(0.88rem,min(2.6vw,5.2dvh),1.8rem)] leading-snug text-balance [text-shadow:0_2px_0_rgba(12,38,15,0.9),0_4px_14px_rgba(8,26,10,0.82)]">
            Hand exercises at your own pace.
          </p>
        </div>
      </section>

      {/* Bottom Floating Primary PLAY Action positioned cleanly over the garden stepping stones */}
      <main className="relative z-10 w-full max-w-xl mx-auto px-4 sm:px-6 pb-8 sm:pb-10 lg:pb-12 landscape:pb-4 landscape:md:pb-10 flex flex-col items-center justify-end text-center">
        <button
          type="button"
          onClick={onPlay}
          className="game-btn-green w-full max-w-[290px] sm:w-auto sm:min-w-[270px] min-h-[56px] sm:min-h-[64px] inline-flex items-center justify-center gap-3 px-8 sm:px-10 py-3 sm:py-3.5 rounded-2xl text-xl sm:text-2xl font-bold font-display tracking-wide cursor-pointer shadow-[0_10px_28px_rgba(12,42,14,0.45)] whitespace-nowrap"
        >
          <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current shrink-0" aria-hidden="true" />
          PLAY
        </button>
      </main>
    </div>
  );
};
