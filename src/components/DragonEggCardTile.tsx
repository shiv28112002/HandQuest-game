import React from 'react';
import { Play } from 'lucide-react';
import { ActivityCardProgress } from '../utils/sessionStorage';
import { CardProgressBar } from './CardProgressBar';

interface DragonEggCardTileProps {
  onSelect: () => void;
  progress: ActivityCardProgress;
}

export const DragonEggCardTile: React.FC<DragonEggCardTileProps> = ({ onSelect, progress }) => {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label="Dragon Egg Rescue — Balance the egg. Tip to release."
      className="group text-left bg-[#0E2B30] border-2 border-[#C79A3B] hover:border-[#F0C869] rounded-3xl overflow-hidden shadow-md hover:shadow-lg transition-colors duration-150 cursor-pointer flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] ring-1 ring-inset ring-[#F3D27A]/20"
    >
      {/* Static Adult Fantasy Preview: Open Palm Balancing Bronze-and-Teal Egg Above Woven Net */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#092025]">
        <svg
          viewBox="0 0 400 300"
          className="w-full h-full block select-none"
          role="img"
          aria-label="Stylized deep teal scene with an open palm balancing an engraved bronze-and-teal dragon egg directly above a glowing woven rescue net"
        >
          <defs>
            <linearGradient id="deCardBg" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#071C21" />
              <stop offset="52%" stopColor="#0F353B" />
              <stop offset="100%" stopColor="#16494E" />
            </linearGradient>
            <radialGradient id="deSunWash" cx="50%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.18" />
              <stop offset="55%" stopColor="#14B8A6" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#071C21" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="deEggNarrowGlow" cx="50%" cy="48%" r="54%">
              <stop offset="58%" stopColor="#F59E0B" stopOpacity="0" />
              <stop offset="76%" stopColor="#FBBF24" stopOpacity="0.58" />
              <stop offset="92%" stopColor="#F59E0B" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="deEggBody" cx="36%" cy="32%" r="72%">
              <stop offset="0%" stopColor="#F7D58B" />
              <stop offset="22%" stopColor="#C98A32" />
              <stop offset="56%" stopColor="#17696E" />
              <stop offset="88%" stopColor="#0C3F44" />
              <stop offset="100%" stopColor="#07272B" />
            </radialGradient>
            <linearGradient id="deBronzeTrim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#C79A3B" />
              <stop offset="100%" stopColor="#7A5216" />
            </linearGradient>
            <linearGradient id="deHandBody" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#355F64" />
              <stop offset="55%" stopColor="#203F44" />
              <stop offset="100%" stopColor="#12272B" />
            </linearGradient>
            <linearGradient id="deNetPouch" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#C89B54" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#5C3D18" stopOpacity="0.52" />
            </linearGradient>
            <clipPath id="deEggClip">
              <path d="M200 48 C236 68 248 112 242 142 C236 168 220 180 200 180 C180 180 164 168 158 142 C152 112 164 68 200 48 Z" />
            </clipPath>
          </defs>

          {/* Deep Teal Backdrop */}
          <rect width="400" height="300" fill="url(#deCardBg)" />
          <rect width="400" height="300" fill="url(#deSunWash)" />

          {/* Subtle Distant Sanctuary Silhouettes */}
          <path
            d="M0 228 Q112 194 218 214 Q314 232 400 198 L400 300 L0 300 Z"
            fill="#0A272C"
          />
          <ellipse cx="44" cy="242" rx="34" ry="62" fill="#081E23" />
          <ellipse cx="358" cy="244" rx="36" ry="66" fill="#081E23" />

          {/* Overhead Suspension Ropes for the Woven Rescue Net */}
          <line x1="94" y1="0" x2="112" y2="218" stroke="#A67C43" strokeWidth="3.2" />
          <line x1="306" y1="0" x2="288" y2="218" stroke="#A67C43" strokeWidth="3.2" />

          {/* Soft Drop Shadow on Net Rim Helping Judge Landing Alignment */}
          <ellipse cx="200" cy="222" rx="44" ry="8" fill="#061417" fillOpacity="0.52" />

          {/* Woven Rescue Net Directly Beneath Egg & Hand */}
          <g transform="translate(200, 218)">
            {/* Back Rim & Rope Pouch */}
            <path
              d="M-90 0 Q-74 66 0 70 Q74 66 90 0 Z"
              fill="url(#deNetPouch)"
              stroke="#B48242"
              strokeWidth="2.4"
            />
            {/* Engraved Woven Mesh Crosshatch */}
            <g stroke="#D9B16C" strokeOpacity="0.46" strokeWidth="1.35">
              <path d="M-74 12 Q-42 54 14 66" fill="none" />
              <path d="M-48 15 Q-12 58 46 58" fill="none" />
              <path d="M-16 17 Q24 55 72 34" fill="none" />
              <path d="M74 12 Q42 54 -14 66" fill="none" />
              <path d="M48 15 Q12 58 -46 58" fill="none" />
              <path d="M16 17 Q-24 55 -72 34" fill="none" />
              <path d="M-78 24 Q0 42 78 24" fill="none" />
              <path d="M-60 44 Q0 58 60 44" fill="none" />
            </g>
            {/* Glowing Warm Brass Rim */}
            <ellipse
              cx="0"
              cy="0"
              rx="92"
              ry="20"
              fill="none"
              stroke="#F59E0B"
              strokeOpacity="0.32"
              strokeWidth="10"
            />
            <ellipse
              cx="0"
              cy="0"
              rx="92"
              ry="20"
              fill="none"
              stroke="url(#deBronzeTrim)"
              strokeWidth="5"
            />
          </g>

          {/* Subtle Alignment Sightline Between Egg Base and Net Center */}
          <line
            x1="200"
            y1="194"
            x2="200"
            y2="216"
            stroke="#FBBF24"
            strokeOpacity="0.42"
            strokeWidth="2"
            strokeDasharray="3 4"
          />

          {/* Narrow Amber Glow Tightly Hugging the Dragon Egg Silhouette */}
          <ellipse cx="200" cy="116" rx="58" ry="78" fill="url(#deEggNarrowGlow)" />

          {/* Stylized Open Palm Balancing the Dragon Egg (Close-up Frame, wrist anchored left so net stays clear below) */}
          <g transform="translate(200, 170)">
            {/* Splayed Supporting Fingers Cupping the Egg */}
            <g fill="url(#deHandBody)" stroke="#DECBA4" strokeOpacity="0.72" strokeWidth="1.8" strokeLinejoin="round">
              <rect x="-54" y="-56" width="13" height="44" rx="6.5" transform="rotate(-24 -47 -34)" />
              <rect x="-30" y="-66" width="13" height="50" rx="6.5" transform="rotate(-10 -23 -40)" />
              <rect x="20" y="-64" width="13" height="48" rx="6.5" transform="rotate(12 26 -40)" />
              <rect x="44" y="-48" width="12" height="38" rx="6" transform="rotate(26 50 -29)" />
              {/* Thumb extended upward-right on palm side */}
              <rect x="52" y="-14" width="14" height="36" rx="7" transform="rotate(56 59 4)" />
              {/* Open Palm Base tapering cleanly into wrist toward lower-left */}
              <path d="M-46 -18 C-26 -8 24 -8 46 -16 C56 2 44 20 12 24 C-12 26 -30 22 -48 28 L-215 62 L-215 16 L-58 -2 C-52 -10 -50 -14 -46 -18 Z" />
            </g>
            {/* Soft Shadow Cast by Egg onto Palm Cradle */}
            <ellipse cx="0" cy="-2" rx="34" ry="8.5" fill="#07181C" fillOpacity="0.58" />
          </g>

          {/* Bronze-and-Teal Dragon Egg with Engraved Scale Pattern */}
          <g>
            <path
              d="M200 48 C236 68 248 112 242 142 C236 168 220 180 200 180 C180 180 164 168 158 142 C152 112 164 68 200 48 Z"
              fill="url(#deEggBody)"
            />
            {/* Engraved Dragon Scale Lattice Clipped to Shell */}
            <g clipPath="url(#deEggClip)">
              {/* Warm bronze crown & rib bands */}
              <path
                d="M150 92 Q200 112 250 92"
                fill="none"
                stroke="#F5D076"
                strokeOpacity="0.45"
                strokeWidth="2.4"
              />
              <path
                d="M152 122 Q200 142 248 122"
                fill="none"
                stroke="#E5B24C"
                strokeOpacity="0.42"
                strokeWidth="2.4"
              />
              <path
                d="M158 150 Q200 168 242 150"
                fill="none"
                stroke="#C78A28"
                strokeOpacity="0.38"
                strokeWidth="2.2"
              />
              {/* Engraved overlapping chevron diamond scales */}
              {[68, 88, 108, 128, 148, 166].map((sy, rowIdx) =>
                [-34, -14, 6, 26].map((dx, colIdx) => {
                  const xOff = rowIdx % 2 === 0 ? dx : dx + 10;
                  const cx = 200 + xOff;
                  return (
                    <path
                      key={`${rowIdx}-${colIdx}`}
                      d={`M ${cx - 10} ${sy} L ${cx} ${sy - 9} L ${cx + 10} ${sy} L ${cx} ${sy + 9} Z`}
                      fill={colIdx === 0 && rowIdx < 3 ? '#FDE68A' : '#092B30'}
                      fillOpacity={colIdx === 0 && rowIdx < 3 ? 0.16 : 0.22}
                      stroke="#F6D17A"
                      strokeOpacity="0.48"
                      strokeWidth="1.15"
                    />
                  );
                })
              )}
              {/* Crisp rim specular glint along upper-left curve */}
              <path
                d="M194 56 C176 74 166 102 168 134"
                fill="none"
                stroke="#FEF3C7"
                strokeOpacity="0.52"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </g>
            {/* Outer Egg Shell Silhouette & Subtle Amber Rim Edge */}
            <path
              d="M200 48 C236 68 248 112 242 142 C236 168 220 180 200 180 C180 180 164 168 158 142 C152 112 164 68 200 48 Z"
              fill="none"
              stroke="#F3C969"
              strokeWidth="2"
              strokeOpacity="0.88"
            />
          </g>
        </svg>
      </div>

      {/* Compact Deep Teal & Brass Footer matching Windmill Garden & Catch the Fireflies */}
      <div className="px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 bg-[#0E2B30] border-t border-[#C79A3B]/55 flex-1">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-[#FAF5E8] font-display leading-tight truncate">
            Dragon Egg Rescue
          </h2>
          <p className="text-sm text-[#B8D2D4] leading-snug mt-0.5 truncate">
            Balance the egg. Tip to release.
          </p>
        </div>

        <span
          aria-hidden="true"
          className="w-12 h-12 rounded-2xl bg-[#D99B2B] border border-[#F5D67B] text-[#0B2226] group-hover:bg-[#F59E0B] group-focus-visible:bg-[#F59E0B] transition-colors duration-150 flex items-center justify-center shrink-0 shadow-sm"
        >
          <Play className="w-5 h-5 fill-current translate-x-[1px]" />
        </span>
      </div>

      <CardProgressBar progress={progress} theme="dark" />
    </button>
  );
};
