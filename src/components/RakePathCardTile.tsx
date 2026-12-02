import React from 'react';
import { Play } from 'lucide-react';
import { ActivityCardProgress } from '../utils/sessionStorage';
import { CardProgressBar } from './CardProgressBar';

interface RakePathCardTileProps {
  onSelect: () => void;
  levelSummary?: string;
  progress: ActivityCardProgress;
}

/**
 * Rake the Garden Path — Level 2 selection card styled to match Level 1's warm sunlit garden cards.
 * Single static illustration showing the sunlit stone garden path, wooden rake, autumn leaves, and wicker basket.
 */
export const RakePathCardTile: React.FC<RakePathCardTileProps> = ({
  onSelect,
  levelSummary = '5 piles · Reach, curl, collect',
  progress,
}) => {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group text-left bg-[#FAF7F0] border-2 border-[#DDD2BA] hover:border-[#2E6B47] rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-colors duration-150 cursor-pointer flex flex-col focus-visible:outline-2 focus-visible:outline-[#2E6B47]"
    >
      {/* Static Sunlit Garden Path & Rake Artwork */}
      <div className="relative aspect-[4/3] w-full bg-[#DCE8D5] overflow-hidden select-none">
        <svg
          viewBox="0 0 400 300"
          className="w-full h-full block"
          role="img"
          aria-label="Rake the Garden Path: sunlit cobblestone garden walkway with autumn leaves, a wooden rake, and a woven basket"
        >
          <defs>
            <linearGradient id="rakeSkyL1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="60%" stopColor="#FEF9C3" />
              <stop offset="100%" stopColor="#D9F99D" />
            </linearGradient>
            <linearGradient id="rakePathL1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#EFE6D2" />
              <stop offset="100%" stopColor="#CFC0A1" />
            </linearGradient>
            <linearGradient id="rakeBasketL1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#D99B58" />
              <stop offset="100%" stopColor="#8B5A2B" />
            </linearGradient>
          </defs>

          {/* Sunlit Sky & Lawn */}
          <rect width="400" height="300" fill="url(#rakeSkyL1)" />
          <ellipse cx="88" cy="144" rx="115" ry="44" fill="#68B281" />
          <ellipse cx="318" cy="146" rx="125" ry="46" fill="#4E9A68" />
          <rect x="0" y="138" width="400" height="162" fill="#3B8254" />

          {/* Sunlit Garden Stone Path */}
          <path
            d="M28 192 Q195 166 376 196 L392 276 Q200 264 12 278 Z"
            fill="url(#rakePathL1)"
            stroke="#1E2420"
            strokeWidth="2.8"
          />
          <ellipse cx="182" cy="218" rx="46" ry="15" fill="#DFD3BA" stroke="#9C8D70" strokeWidth="1.8" />
          <ellipse cx="290" cy="222" rx="52" ry="16" fill="#DFD3BA" stroke="#9C8D70" strokeWidth="1.8" />

          {/* Woven Leaf Basket on Left */}
          <g transform="translate(88 228)">
            <ellipse cx="0" cy="30" rx="46" ry="10" fill="rgba(20, 24, 21, 0.25)" />
            <path
              d="M-42 -22 L42 -22 L32 28 L-32 28 Z"
              fill="url(#rakeBasketL1)"
              stroke="#1E2420"
              strokeWidth="2.8"
            />
            <line x1="-38" y1="-6" x2="38" y2="-6" stroke="#6E441F" strokeWidth="2.2" />
            <line x1="-35" y1="10" x2="35" y2="10" stroke="#6E441F" strokeWidth="2.2" />
            <rect x="-47" y="-30" width="94" height="13" rx="6.5" fill="#E3AD6F" stroke="#1E2420" strokeWidth="2.6" />
            {/* Leaves peeking out */}
            <ellipse cx="-16" cy="-34" rx="12" ry="7" transform="rotate(-18 -16 -34)" fill="#F97316" stroke="#1E2420" strokeWidth="2" />
            <ellipse cx="8" cy="-36" rx="13" ry="7" transform="rotate(14 8 -36)" fill="#FACC15" stroke="#1E2420" strokeWidth="2" />
            <ellipse cx="24" cy="-32" rx="11" ry="6" transform="rotate(26 24 -32)" fill="#EA580C" stroke="#1E2420" strokeWidth="2" />
          </g>

          {/* Pile of Warm Autumn Leaves on Path */}
          {[
            { x: 248, y: 222, rot: -20, color: '#F97316' },
            { x: 274, y: 214, rot: 16, color: '#FACC15' },
            { x: 298, y: 224, rot: -12, color: '#EA580C' },
            { x: 264, y: 234, rot: 28, color: '#FB923C' },
            { x: 318, y: 216, rot: -26, color: '#F59E0B' },
            { x: 288, y: 238, rot: 8, color: '#DC2626' },
          ].map((leaf, i) => (
            <g key={i} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rot})`}>
              <ellipse cx="0" cy="0" rx="16" ry="9" fill={leaf.color} stroke="#1E2420" strokeWidth="2.2" />
              <line x1="-12" y1="0" x2="12" y2="0" stroke="#7C2D12" strokeWidth="1.6" />
            </g>
          ))}

          {/* Wooden Garden Rake Reaching Over Leaves */}
          <g transform="translate(278 168)">
            {/* Handle */}
            <line x1="-108" y1="-82" x2="-4" y2="2" stroke="#1E2420" strokeWidth="12" strokeLinecap="round" />
            <line x1="-108" y1="-82" x2="-4" y2="2" stroke="#C88B4B" strokeWidth="7" strokeLinecap="round" />
            {/* Crossbar */}
            <rect x="-28" y="-2" width="56" height="11" rx="5" fill="#D99B58" stroke="#1E2420" strokeWidth="2.6" />
            {/* 4 Rake Tines */}
            {[-20, -7, 7, 20].map((tx) => (
              <path
                key={tx}
                d={`M${tx} 9 L${tx} 34 Q${tx} 42 ${tx - 5} 42`}
                fill="none"
                stroke="#1E2420"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            ))}
          </g>

          {/* Gather Direction Arrow */}
          <path
            d="M226 172 Q186 154 148 176"
            fill="none"
            stroke="#2E6B47"
            strokeWidth="3.2"
            strokeDasharray="7 5"
            strokeLinecap="round"
          />
          <polygon points="142,179 152,170 153,182" fill="#2E6B47" />
        </svg>
      </div>

      {/* Level 1-style Warm Cream Footer */}
      <div className="px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 bg-[#FAF7F0] border-t-2 border-[#EAE2CE] flex-1">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-[#232725] font-display leading-tight truncate">
            Rake the Garden Path
          </h2>
          <p className="text-sm text-[#4B514D] leading-snug mt-0.5 line-clamp-1">
            Reach leaves, curl to gather, open to collect.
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
