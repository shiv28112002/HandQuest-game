import React from 'react';
import { Play } from 'lucide-react';
import { ActivityCardProgress } from '../utils/sessionStorage';
import { CardProgressBar } from './CardProgressBar';

interface GardenTapCardTileProps {
  onSelect: () => void;
  levelSummary?: string;
  progress: ActivityCardProgress;
}

/**
 * Turn the Garden Tap — Level 2 selection card styled to match Level 1's warm sunlit garden cards.
 * Single static illustration showing half-curled hand grip on brass tap, flowing water channel, and blooming flowers.
 */
export const GardenTapCardTile: React.FC<GardenTapCardTileProps> = ({
  onSelect,
  levelSummary = '5 cycles · Half-curl grip & wrist twist',
  progress,
}) => {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group text-left bg-[#FAF7F0] border-2 border-[#DDD2BA] hover:border-[#2E6B47] rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-colors duration-150 cursor-pointer flex flex-col focus-visible:outline-2 focus-visible:outline-[#2E6B47]"
    >
      {/* Static Sunlit Garden Tap Artwork (zero motion on idle, hover, or tap) */}
      <div className="relative aspect-[4/3] w-full bg-[#DCE8D5] overflow-hidden select-none">
        <svg
          viewBox="0 0 400 300"
          className="w-full h-full block"
          role="img"
          aria-label="Turn the Garden Tap: sunlit garden wall with a brass tap, sparkling water channel, and blooming coral flowers"
        >
          <defs>
            <linearGradient id="tapSkyL1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="55%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#FEF9C3" />
            </linearGradient>
            <linearGradient id="tapGrassL1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#68B281" />
              <stop offset="100%" stopColor="#2E6B47" />
            </linearGradient>
            <linearGradient id="tapBrassL1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="45%" stopColor="#EAB308" />
              <stop offset="100%" stopColor="#A16207" />
            </linearGradient>
            <linearGradient id="tapWaterL1" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="50%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
            <linearGradient id="tapStoneL1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E7DEC8" />
              <stop offset="100%" stopColor="#C4B596" />
            </linearGradient>
          </defs>

          {/* Warm Sky & Soft Sun */}
          <rect width="400" height="300" fill="url(#tapSkyL1)" />
          <circle cx="336" cy="54" r="34" fill="#FDE047" opacity="0.65" />
          <circle cx="336" cy="54" r="22" fill="#FEF08A" />

          {/* Rolling Garden Hedge */}
          <ellipse cx="95" cy="184" rx="115" ry="42" fill="#4E9A68" />
          <ellipse cx="290" cy="186" rx="135" ry="48" fill="#3B8254" />
          <rect x="0" y="176" width="400" height="124" fill="url(#tapGrassL1)" />

          {/* Stone Garden Post on Left */}
          <rect
            x="32"
            y="64"
            width="62"
            height="176"
            rx="12"
            fill="url(#tapStoneL1)"
            stroke="#1E2420"
            strokeWidth="2.8"
          />
          <rect
            x="26"
            y="54"
            width="74"
            height="18"
            rx="7"
            fill="#F2EBDC"
            stroke="#1E2420"
            strokeWidth="2.6"
          />
          <line x1="40" y1="114" x2="86" y2="114" stroke="#9C8D70" strokeWidth="2" />
          <line x1="40" y1="168" x2="86" y2="168" stroke="#9C8D70" strokeWidth="2" />

          {/* Terracotta Water Channel trough */}
          <path
            d="M114 214 L382 214 L374 246 L122 246 Z"
            fill="#8D5B39"
            stroke="#1E2420"
            strokeWidth="2.8"
          />
          <rect
            x="124"
            y="220"
            width="246"
            height="18"
            rx="9"
            fill="url(#tapWaterL1)"
            stroke="#0369A1"
            strokeWidth="1.6"
          />
          <line x1="146" y1="226" x2="184" y2="226" stroke="#E0F2FE" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="214" y1="230" x2="256" y2="230" stroke="#E0F2FE" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="286" y1="226" x2="334" y2="226" stroke="#E0F2FE" strokeWidth="2.5" strokeLinecap="round" />

          {/* Brass Garden Tap */}
          <rect x="86" y="106" width="52" height="22" rx="8" fill="url(#tapBrassL1)" stroke="#1E2420" strokeWidth="2.6" />
          <path
            d="M132 108 Q158 108 158 134 L158 148 L138 148 L138 132 Q138 124 130 124 Z"
            fill="url(#tapBrassL1)"
            stroke="#1E2420"
            strokeWidth="2.6"
          />
          <rect x="108" y="88" width="16" height="22" rx="4" fill="url(#tapBrassL1)" stroke="#1E2420" strokeWidth="2.4" />

          {/* Cross-Bar Valve Handle + Twist Direction Arc */}
          <g transform="translate(116 84)">
            <path
              d="M-36 -8 A38 38 0 0 1 36 -8"
              fill="none"
              stroke="#2E6B47"
              strokeWidth="3"
              strokeDasharray="6 5"
              strokeLinecap="round"
            />
            <polygon points="39,-12 31,-14 35,-4" fill="#2E6B47" />
            <rect x="-34" y="-7" width="68" height="14" rx="7" fill="url(#tapBrassL1)" stroke="#1E2420" strokeWidth="2.6" />
            <circle cx="-34" cy="0" r="8" fill="#FEF08A" stroke="#1E2420" strokeWidth="2.4" />
            <circle cx="34" cy="0" r="8" fill="#FEF08A" stroke="#1E2420" strokeWidth="2.4" />
            <circle cx="0" cy="0" r="9.5" fill="#F59E0B" stroke="#1E2420" strokeWidth="2.4" />
          </g>

          {/* Falling Water Stream */}
          <path
            d="M142 150 Q145 186 144 224 L154 224 Q155 186 153 150 Z"
            fill="#38BDF8"
            stroke="#0284C7"
            strokeWidth="1.6"
          />
          <line x1="148" y1="158" x2="148" y2="212" stroke="#E0F2FE" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="136" cy="218" r="4" fill="#BAE6FD" />
          <circle cx="160" cy="216" r="3.5" fill="#BAE6FD" />

          {/* Blooming Row of Cheerful Garden Flowers */}
          {[
            { x: 206, y: 158, color: '#FB7185', scale: 1 },
            { x: 266, y: 150, color: '#F59E0B', scale: 1.08 },
            { x: 328, y: 162, color: '#EC4899', scale: 0.96 },
          ].map((fl, i) => (
            <g key={i} transform={`translate(${fl.x} ${fl.y}) scale(${fl.scale})`}>
              <line x1="0" y1="8" x2="0" y2="56" stroke="#1E2420" strokeWidth="6" strokeLinecap="round" />
              <line x1="0" y1="8" x2="0" y2="56" stroke="#4ADE80" strokeWidth="3.5" strokeLinecap="round" />
              <ellipse cx="-10" cy="36" rx="10" ry="5" transform="rotate(-24 -10 36)" fill="#4ADE80" stroke="#1E2420" strokeWidth="2" />
              <ellipse cx="10" cy="40" rx="10" ry="5" transform="rotate(24 10 40)" fill="#4ADE80" stroke="#1E2420" strokeWidth="2" />
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy="-15"
                  rx="8.5"
                  ry="12"
                  transform={`rotate(${deg})`}
                  fill={fl.color}
                  stroke="#1E2420"
                  strokeWidth="2.1"
                />
              ))}
              <circle cx="0" cy="0" r="10" fill="#FDE047" stroke="#1E2420" strokeWidth="2.2" />
            </g>
          ))}
        </svg>
      </div>

      {/* Level 1-style Warm Cream Footer */}
      <div className="px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 bg-[#FAF7F0] border-t-2 border-[#EAE2CE] flex-1">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-[#232725] font-display leading-tight truncate">
            Turn the Garden Tap
          </h2>
          <p className="text-sm text-[#4B514D] leading-snug mt-0.5 line-clamp-1">
            Curl fingers halfway to hold, then twist wrist.
          </p>
          <p className="text-xs font-semibold text-[#2E6B47] mt-1 truncate">
            {levelSummary}
          </p>
        </div>

        <span
          aria-hidden="true"
          className="w-11 h-11 rounded-2xl bg-[#E8EFE7] border border-[#C6DBC4] text-[#2E6B47] group-hover:bg-[#2E6B47] group-hover:border-[#2E6B47] group-hover:text-[#FAF7F0] transition-colors duration-150 flex items-center justify-center shrink-0"
        >
          <Play className="w-4 h-4 fill-current translate-x-[1px]" />
        </span>
      </div>

      <CardProgressBar progress={progress} theme="light" />
    </button>
  );
};
