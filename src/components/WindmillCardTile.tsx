import React from 'react';
import { Play } from 'lucide-react';
import { ActivityCardProgress } from '../utils/sessionStorage';
import { CardProgressBar } from './CardProgressBar';

interface WindmillCardTileProps {
  onSelect: () => void;
  progress: ActivityCardProgress;
}

export const WindmillCardTile: React.FC<WindmillCardTileProps> = ({ onSelect, progress }) => {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label="Windmill Garden — Trace a full circle to score"
      className="group text-left bg-[#102E24] border-2 border-[#C79A3B] hover:border-[#F0C869] rounded-3xl overflow-hidden shadow-md hover:shadow-lg transition-colors duration-150 cursor-pointer flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] ring-1 ring-inset ring-[#F3D27A]/25"
    >
      {/* Close-up 3/4 Stylized 3D Puzzle Wheel Scene */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0C2B30]">
        <svg
          viewBox="0 0 400 300"
          className="w-full h-full block select-none"
          role="img"
          aria-label="Sculpted wooden windmill wheel with brass hub, circular track, starting notch, and warm amber arc trail in a deep teal garden"
        >
          <defs>
            <linearGradient id="wmCardBg" x1="0%" y1="0%" x2="35%" y2="100%">
              <stop offset="0%" stopColor="#092327" />
              <stop offset="52%" stopColor="#113C41" />
              <stop offset="100%" stopColor="#174D50" />
            </linearGradient>
            <radialGradient id="wmSunWash" cx="16%" cy="14%" r="72%">
              <stop offset="0%" stopColor="#F7C666" stopOpacity="0.28" />
              <stop offset="48%" stopColor="#F5B34C" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#092327" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="wmTerrace" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#134243" />
              <stop offset="100%" stopColor="#082124" />
            </linearGradient>
            <linearGradient id="wmWoodLit" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#CE894B" />
              <stop offset="55%" stopColor="#A8652F" />
              <stop offset="100%" stopColor="#7A441D" />
            </linearGradient>
            <linearGradient id="wmWoodDark" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#854B22" />
              <stop offset="100%" stopColor="#522C11" />
            </linearGradient>
            <linearGradient id="wmBrassBand" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8F6318" />
              <stop offset="48%" stopColor="#F4CC6A" />
              <stop offset="100%" stopColor="#734C10" />
            </linearGradient>
            <radialGradient id="wmHubFace" cx="38%" cy="35%" r="68%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="55%" stopColor="#D99B2B" />
              <stop offset="100%" stopColor="#784E10" />
            </radialGradient>
            <linearGradient id="wmTower" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#734423" />
              <stop offset="45%" stopColor="#9B6034" />
              <stop offset="100%" stopColor="#482712" />
            </linearGradient>
            <linearGradient id="wmAmberTrail" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <radialGradient id="wmCursorGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Softly illustrated deep teal garden backdrop */}
          <rect width="400" height="300" fill="url(#wmCardBg)" />
          <rect width="400" height="300" fill="url(#wmSunWash)" />

          {/* Misty distant hills & cypress silhouettes */}
          <path
            d="M0 212 Q115 162 248 198 Q336 218 400 182 L400 300 L0 300 Z"
            fill="#0D2F33"
          />
          <ellipse cx="352" cy="186" rx="10" ry="30" fill="#092427" />
          <ellipse cx="374" cy="194" rx="8" ry="23" fill="#092427" />
          <ellipse cx="34" cy="204" rx="9" ry="25" fill="#092427" />

          {/* Foreground terrace */}
          <path
            d="M0 248 Q145 232 280 244 Q355 250 400 240 L400 300 L0 300 Z"
            fill="url(#wmTerrace)"
          />
          <path
            d="M0 248 Q145 232 280 244 Q355 250 400 240"
            fill="none"
            stroke="#C79A3B"
            strokeOpacity="0.25"
            strokeWidth="1.2"
          />

          {/* Distant stone garden fountain on the right */}
          <g transform="translate(342, 238)">
            <ellipse cx="0" cy="16" rx="38" ry="6.5" fill="#061618" fillOpacity="0.45" />
            <path
              d="M-34 0 L34 0 L26 14 L-26 14 Z"
              fill="#6C8B8C"
              stroke="#08181A"
              strokeWidth="1.5"
            />
            <ellipse cx="0" cy="0" rx="35" ry="6.5" fill="#9BB4B3" stroke="#08181A" strokeWidth="1.5" />
            <ellipse cx="0" cy="0" rx="29" ry="4.5" fill="#1A3538" />
            <ellipse cx="0" cy="0.5" rx="22" ry="3" fill="#38BDF8" fillOpacity="0.82" />
            <rect x="-5" y="-22" width="10" height="22" rx="2.5" fill="#89A6A6" stroke="#08181A" strokeWidth="1.4" />
            <ellipse cx="0" cy="-22" rx="12" ry="3.5" fill="#AFC6C5" stroke="#08181A" strokeWidth="1.4" />
            <path
              d="M0 -24 Q-10 -36 -20 -1"
              fill="none"
              stroke="#BAE6FD"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeOpacity="0.82"
            />
            <path
              d="M0 -24 Q10 -36 20 -1"
              fill="none"
              stroke="#BAE6FD"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeOpacity="0.82"
            />
          </g>

          {/* Close-up 3/4 almost face-on sculpted windmill */}
          <g transform="translate(182, 150) skewY(-2) scale(0.97, 1)">
            {/* Subtle windmill tower base behind hub */}
            <path
              d="M-24 -12 L24 -12 L38 118 L-38 118 Z"
              fill="url(#wmTower)"
              stroke="#08181A"
              strokeWidth="2"
            />
            <path
              d="M-30 -9 L0 -40 L30 -9 Z"
              fill="#2B4646"
              stroke="#08181A"
              strokeWidth="2"
            />
            <path
              d="M-11 86 A11 11 0 0 1 11 86 L11 118 L-11 118 Z"
              fill="#26140A"
              stroke="#08181A"
              strokeWidth="1.6"
            />

            {/* Thin circular track around blade tips (r = 108) */}
            <circle
              cx="0"
              cy="0"
              r="108"
              fill="none"
              stroke="#061416"
              strokeOpacity="0.82"
              strokeWidth="10"
            />
            <circle
              cx="0"
              cy="0"
              r="103"
              fill="none"
              stroke="#C79A3B"
              strokeOpacity="0.45"
              strokeWidth="1.1"
            />
            <circle
              cx="0"
              cy="0"
              r="113"
              fill="none"
              stroke="#C79A3B"
              strokeOpacity="0.45"
              strokeWidth="1.1"
            />

            {/* Partially completed glowing amber trail (~64% clockwise arc from top notch) */}
            {/* Start (0, -108) -> large arc (230 deg CW) -> (-82.7, 69.4) */}
            <g>
              <path
                d="M 0 -108 A 108 108 0 1 1 -82.7 69.4"
                fill="none"
                stroke="#F59E0B"
                strokeOpacity="0.34"
                strokeWidth="14"
                strokeLinecap="round"
              />
              <path
                d="M 0 -108 A 108 108 0 1 1 -82.7 69.4"
                fill="none"
                stroke="url(#wmAmberTrail)"
                strokeWidth="6"
                strokeLinecap="round"
              />
            </g>

            {/* Clearly visible starting brass notch at 12 o'clock */}
            <g transform="translate(0, -108)">
              <rect
                x="-4.5"
                y="-8.5"
                width="9"
                height="17"
                rx="2.5"
                fill="#EAB308"
                stroke="#08181A"
                strokeWidth="1.6"
              />
              <polygon points="0,-12 4,-6 -4,-6" fill="#FEF3C7" />
            </g>

            {/* Static sculpted wooden blades with brass fittings */}
            <g>
              <g transform="rotate(24)">
                {[0, 90, 180, 270].map((deg) => (
                  <g key={deg} transform={`rotate(${deg})`}>
                    {/* Blade shadow */}
                    <path
                      d="M-3 -16 L12 -20 L15 -88 L3 -96 L-8 -86 Z"
                      fill="#061416"
                      fillOpacity="0.32"
                    />
                    {/* Lit carved left wood bevel */}
                    <path
                      d="M-5 -16 L1 -16 L1 -95 L-9 -84 Z"
                      fill="url(#wmWoodLit)"
                    />
                    {/* Shadowed right wood bevel */}
                    <path
                      d="M1 -16 L11 -20 L14 -86 L1 -95 Z"
                      fill="url(#wmWoodDark)"
                    />
                    {/* Blade silhouette */}
                    <path
                      d="M-5 -16 L11 -20 L14 -86 L1 -95 L-9 -84 Z"
                      fill="none"
                      stroke="#08181A"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                    {/* Center ridge */}
                    <line
                      x1="1"
                      y1="-22"
                      x2="1"
                      y2="-88"
                      stroke="#FEF3C7"
                      strokeOpacity="0.28"
                      strokeWidth="1.2"
                    />
                    {/* Brass root & tip fittings */}
                    <rect
                      x="-6.5"
                      y="-32"
                      width="17"
                      height="8"
                      rx="2"
                      fill="url(#wmBrassBand)"
                      stroke="#08181A"
                      strokeWidth="1.5"
                    />
                    <rect
                      x="-7"
                      y="-82"
                      width="18"
                      height="6"
                      rx="2"
                      fill="url(#wmBrassBand)"
                      stroke="#08181A"
                      strokeWidth="1.5"
                    />
                    <circle cx="-2" cy="-28" r="1.2" fill="#FFFBEB" />
                    <circle cx="6.5" cy="-28" r="1.2" fill="#FFFBEB" />
                  </g>
                ))}
              </g>
            </g>

            {/* Central stepped brass gear hub */}
            <g>
              <circle
                cx="0"
                cy="0"
                r="19.5"
                fill="#C89B3C"
                stroke="#08181A"
                strokeWidth="1.8"
                strokeDasharray="4.5 5.7"
              />
              <circle
                cx="0"
                cy="0"
                r="15"
                fill="url(#wmHubFace)"
                stroke="#08181A"
                strokeWidth="2"
              />
              <circle
                cx="0"
                cy="0"
                r="5.5"
                fill="#2B1B0C"
                stroke="#08181A"
                strokeWidth="1.4"
              />
            </g>

            {/* Bright fingertip cursor partway around the track */}
            <g transform="translate(-82.7, 69.4)">
              <circle cx="0" cy="0" r="17" fill="url(#wmCursorGlow)" />
              <circle
                cx="0"
                cy="0"
                r="7.5"
                fill="#FEF3C7"
                stroke="#92400E"
                strokeWidth="2.4"
              />
            </g>
          </g>
        </svg>
      </div>

      {/* Compact Forest-Green & Brass Footer */}
      <div className="px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 bg-[#102E24] border-t border-[#C79A3B]/55 flex-1">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-[#FAF5E8] font-display leading-tight truncate">
            Windmill Garden
          </h2>
          <p className="text-sm text-[#D6C7A3] leading-snug mt-0.5 truncate">
            Trace a full circle to score
          </p>
        </div>

        <span
          aria-hidden="true"
          className="w-12 h-12 rounded-2xl bg-[#D99B2B] border border-[#F5D67B] text-[#0E241C] group-hover:bg-[#F59E0B] group-focus-visible:bg-[#F59E0B] transition-colors duration-150 flex items-center justify-center shrink-0 shadow-sm"
        >
          <Play className="w-5 h-5 fill-current translate-x-[1px]" />
        </span>
      </div>

      <CardProgressBar progress={progress} theme="dark" />
    </button>
  );
};
