import React from 'react';
import { Play } from 'lucide-react';
import { ActivityCardProgress } from '../utils/sessionStorage';
import { CardProgressBar } from './CardProgressBar';

interface FirefliesCardTileProps {
  onSelect: () => void;
  progress: ActivityCardProgress;
}

const PREVIEW_FIREFLIES = [
  { x: 74, y: 92, tx: 54, ty: 108, r: 5.2, ring: false },
  { x: 148, y: 66, tx: 126, ty: 78, r: 4.8, ring: false },
  { x: 232, y: 124, tx: 214, ty: 142, r: 5.8, ring: true },
  { x: 102, y: 184, tx: 82, ty: 198, r: 5.0, ring: false },
  { x: 276, y: 214, tx: 254, ty: 224, r: 4.8, ring: false },
  { x: 344, y: 174, tx: 360, ty: 192, r: 4.9, ring: false },
];

export const FirefliesCardTile: React.FC<FirefliesCardTileProps> = ({ onSelect, progress }) => {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label="Catch the Fireflies — Catch all six with your hand."
      className="group text-left bg-[#101832] border-2 border-[#C79A3B] hover:border-[#F0C869] rounded-3xl overflow-hidden shadow-md hover:shadow-lg transition-colors duration-150 cursor-pointer flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] ring-1 ring-inset ring-[#F3D27A]/20"
    >
      {/* Static Twilight Garden Preview matching playable scene */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B1228]">
        <svg
          viewBox="0 0 400 300"
          className="w-full h-full block select-none"
          role="img"
          aria-label="Stylized twilight garden with deep indigo foliage, six glowing amber fireflies, a six-pane brass lantern in the background, and an open hand reaching toward one firefly"
        >
          <defs>
            <linearGradient id="ffCardSky" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#080F24" />
              <stop offset="55%" stopColor="#121F42" />
              <stop offset="100%" stopColor="#1A2C54" />
            </linearGradient>
            <radialGradient id="ffLanternGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.65" />
              <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="ffFireflyAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ffBrassFrame" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#855917" />
              <stop offset="50%" stopColor="#ECC15E" />
              <stop offset="100%" stopColor="#6E4810" />
            </linearGradient>
            <linearGradient id="ffHandFill" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#405482" />
              <stop offset="65%" stopColor="#26355B" />
              <stop offset="100%" stopColor="#192442" />
            </linearGradient>
          </defs>

          {/* Deep Indigo Twilight Sky */}
          <rect width="400" height="300" fill="url(#ffCardSky)" />

          {/* Soft Distant Moonlit Wash */}
          <circle cx="88" cy="54" r="68" fill="#3B538C" fillOpacity="0.16" />
          <path
            d="M72 42 A14 14 0 1 0 88 58 A11 11 0 1 1 72 42 Z"
            fill="#E2E8F0"
            fillOpacity="0.65"
          />

          {/* Layered Deep Indigo Garden Silhouettes */}
          <path
            d="M0 218 Q105 182 214 206 Q314 226 400 188 L400 300 L0 300 Z"
            fill="#0D1631"
          />
          <path
            d="M0 248 Q130 226 264 244 Q342 254 400 232 L400 300 L0 300 Z"
            fill="#080F23"
          />

          {/* Deep Indigo Foliage & Fern Fronds Framing the Garden */}
          <g fill="#0A132B">
            <ellipse cx="26" cy="252" rx="18" ry="44" transform="rotate(-18 26 252)" />
            <ellipse cx="52" cy="264" rx="14" ry="34" transform="rotate(14 52 264)" />
            <ellipse cx="372" cy="248" rx="18" ry="48" transform="rotate(16 372 248)" />
            <ellipse cx="344" cy="264" rx="14" ry="34" transform="rotate(-12 344 264)" />
            <ellipse cx="144" cy="284" rx="22" ry="18" />
            <ellipse cx="296" cy="282" rx="26" ry="18" />
          </g>

          {/* Overhead Twilight Bough Holding Brass Lantern */}
          <path
            d="M226 0 Q290 26 398 18 L400 30 Q296 36 232 10 Z"
            fill="#091024"
          />
          <line x1="330" y1="22" x2="330" y2="42" stroke="#C79A3B" strokeWidth="2.2" />

          {/* Background Six-Pane Brass Lantern (upper right, matching playable lantern) */}
          <g transform="translate(330, 82)">
            <circle cx="0" cy="4" r="56" fill="url(#ffLanternGlow)" />

            {/* Hanging ring & sculpted brass roof */}
            <circle cx="0" cy="-38" r="4.5" fill="none" stroke="url(#ffBrassFrame)" strokeWidth="2.2" />
            <path
              d="M-20 -24 L0 -36 L20 -24 Z"
              fill="url(#ffBrassFrame)"
              stroke="#070B18"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <rect
              x="-24"
              y="-25"
              width="48"
              height="6"
              rx="2.5"
              fill="url(#ffBrassFrame)"
              stroke="#070B18"
              strokeWidth="1.5"
            />

            {/* Lantern Housing Frame */}
            <rect
              x="-20"
              y="-19"
              width="40"
              height="44"
              rx="3"
              fill="#0E1730"
              stroke="url(#ffBrassFrame)"
              strokeWidth="2.4"
            />

            {/* 6 Glass Panes (3 cols x 2 rows) — 2 panes gently glowing warm amber */}
            {[
              { col: 0, row: 0, lit: true },
              { col: 1, row: 0, lit: false },
              { col: 2, row: 0, lit: false },
              { col: 0, row: 1, lit: false },
              { col: 1, row: 1, lit: true },
              { col: 2, row: 1, lit: false },
            ].map((pane, idx) => {
              const px = -16.5 + pane.col * 11.5;
              const py = -15 + pane.row * 19;
              return (
                <g key={idx}>
                  <rect
                    x={px}
                    y={py}
                    width="9.5"
                    height="16.5"
                    rx="1.5"
                    fill={pane.lit ? '#FBBF24' : '#162244'}
                    fillOpacity={pane.lit ? 0.92 : 0.85}
                    stroke="#0A1024"
                    strokeWidth="0.9"
                  />
                  {pane.lit && (
                    <circle cx={px + 4.75} cy={py + 8.5} r="2.6" fill="#FEF3C7" />
                  )}
                </g>
              );
            })}

            {/* Lantern Brass Base */}
            <rect
              x="-24"
              y="25"
              width="48"
              height="6.5"
              rx="2.5"
              fill="url(#ffBrassFrame)"
              stroke="#070B18"
              strokeWidth="1.5"
            />
          </g>

          {/* Foreground Open Hand Reaching Toward Target Firefly */}
          <g transform="translate(178, 210) rotate(-14)">
            {/* Subtle reach boundary ring centered over open palm */}
            <circle
              cx="2"
              cy="-22"
              r="52"
              fill="#F59E0B"
              fillOpacity="0.06"
              stroke="#FBBF24"
              strokeOpacity="0.34"
              strokeWidth="1.5"
              strokeDasharray="5 5"
            />

            {/* Stylized Open Hand Silhouette (forearm + palm + 5 spread fingers) */}
            <path
              d="M-14 96 L-12 22 C-26 12 -38 0 -46 -10 C-50 -16 -44 -23 -37 -17 L-20 -2 L-27 -48 C-28 -55 -18 -57 -16 -49 L-7 -12 L-5 -58 C-4 -66 6 -66 7 -58 L7 -12 L16 -53 C18 -61 28 -58 26 -50 L18 -8 L31 -37 C34 -44 43 -40 40 -32 L24 12 C20 24 16 32 14 40 L18 96 Z"
              fill="url(#ffHandFill)"
              stroke="#E2D4B7"
              strokeOpacity="0.72"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Palm amber highlight ring */}
            <circle
              cx="1"
              cy="4"
              r="11"
              fill="none"
              stroke="#FBBF24"
              strokeOpacity="0.55"
              strokeWidth="1.8"
            />
          </g>

          {/* Six Warm Amber Fireflies with Short Curved Trails */}
          {PREVIEW_FIREFLIES.map((ff, idx) => (
            <g key={idx}>
              {/* Short fading curved flight trail */}
              <path
                d={`M ${ff.tx} ${ff.ty} Q ${(ff.tx + ff.x) / 2 - 4} ${(ff.ty + ff.y) / 2 + 5} ${ff.x} ${ff.y}`}
                fill="none"
                stroke="#F59E0B"
                strokeOpacity="0.48"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              {/* Thin amber reach ring on firefly within reach of open palm */}
              {ff.ring && (
                <circle
                  cx={ff.x}
                  cy={ff.y}
                  r="17"
                  fill="none"
                  stroke="#FBBF24"
                  strokeWidth="1.8"
                  strokeOpacity="0.92"
                />
              )}
              {/* Firefly amber aura */}
              <circle cx={ff.x} cy={ff.y} r={ff.r * 3.1} fill="url(#ffFireflyAura)" />
              {/* Delicate wings */}
              <ellipse
                cx={ff.x - 4.5}
                cy={ff.y - 4.2}
                rx="5.5"
                ry="2.6"
                transform={`rotate(-28 ${ff.x - 4.5} ${ff.y - 4.2})`}
                fill="#E2E8F0"
                fillOpacity="0.74"
              />
              <ellipse
                cx={ff.x + 4.5}
                cy={ff.y - 4.2}
                rx="5.5"
                ry="2.6"
                transform={`rotate(28 ${ff.x + 4.5} ${ff.y - 4.2})`}
                fill="#E2E8F0"
                fillOpacity="0.74"
              />
              {/* Firefly silhouette & glowing amber core */}
              <circle
                cx={ff.x}
                cy={ff.y}
                r={ff.r}
                fill="#FDE68A"
                stroke="#78350F"
                strokeWidth="1.3"
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Compact Deep Indigo & Brass Footer */}
      <div className="px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 bg-[#101832] border-t border-[#C79A3B]/50 flex-1">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-[#FAF5E8] font-display leading-tight truncate">
            Catch the Fireflies
          </h2>
          <p className="text-sm text-[#C7D0E4] leading-snug mt-0.5 truncate">
            Catch all six with your hand.
          </p>
        </div>

        <span
          aria-hidden="true"
          className="w-12 h-12 rounded-2xl bg-[#D99B2B] border border-[#F5D67B] text-[#0E152B] group-hover:bg-[#F59E0B] group-focus-visible:bg-[#F59E0B] transition-colors duration-150 flex items-center justify-center shrink-0 shadow-sm"
        >
          <Play className="w-5 h-5 fill-current translate-x-[1px]" />
        </span>
      </div>

      <CardProgressBar progress={progress} theme="dark" />
    </button>
  );
};
