import React from 'react';
import { Play } from 'lucide-react';
import { ActivityCardProgress } from '../utils/sessionStorage';
import { CardProgressBar } from './CardProgressBar';

interface GardenDoorCardTileProps {
  onSelect: () => void;
  levelSummary?: string;
  progress: ActivityCardProgress;
}

/**
 * Unlock the Garden Door — Level 2 selection card styled to match Level 1's warm sunlit garden cards.
 * Single static illustration showing the sunlit wooden greenhouse door, brass keyhole, hanging brass key,
 * and finger-twist cue arc.
 */
export const GardenDoorCardTile: React.FC<GardenDoorCardTileProps> = ({
  onSelect,
  levelSummary = '5 doors · Finger pinch & twist',
  progress,
}) => {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group text-left bg-[#FAF7F0] border-2 border-[#DDD2BA] hover:border-[#2E6B47] rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-colors duration-150 cursor-pointer flex flex-col focus-visible:outline-2 focus-visible:outline-[#2E6B47]"
    >
      {/* Static Sunlit Greenhouse Door & Brass Key Artwork */}
      <div className="relative aspect-[4/3] w-full bg-[#DCE8D5] overflow-hidden select-none">
        <svg
          viewBox="0 0 400 300"
          className="w-full h-full block"
          role="img"
          aria-label="Unlock the Garden Door: sunlit wooden garden gate with brass keyhole, hanging golden key, and finger twist arc"
        >
          <defs>
            <linearGradient id="doorSkyL1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="65%" stopColor="#ECFCCB" />
              <stop offset="100%" stopColor="#BBF7D0" />
            </linearGradient>
            <linearGradient id="doorWoodL1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#B8804A" />
              <stop offset="50%" stopColor="#9A6333" />
              <stop offset="100%" stopColor="#704420" />
            </linearGradient>
            <linearGradient id="doorBrassL1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="48%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
            <linearGradient id="doorGlassL1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#86EFAC" />
            </linearGradient>
          </defs>

          {/* Sunlit Garden Background */}
          <rect width="400" height="300" fill="url(#doorSkyL1)" />
          <ellipse cx="64" cy="240" rx="94" ry="56" fill="#4E9A68" />
          <ellipse cx="348" cy="244" rx="92" ry="56" fill="#3B8254" />
          <rect x="0" y="248" width="400" height="52" fill="#2E6B47" />

          {/* Wooden Wall Hook Plaque on Left */}
          <rect
            x="40"
            y="108"
            width="66"
            height="92"
            rx="14"
            fill="#D6A975"
            stroke="#1E2420"
            strokeWidth="2.8"
          />
          <circle cx="73" cy="134" r="7" fill="#F59E0B" stroke="#1E2420" strokeWidth="2.2" />
          <path d="M73 141 Q73 153 84 150" fill="none" stroke="#1E2420" strokeWidth="3.5" strokeLinecap="round" />

          {/* Hanging Brass Key on Hook */}
          <g transform="translate(73 160)">
            <circle cx="0" cy="-12" r="14" fill="url(#doorBrassL1)" stroke="#1E2420" strokeWidth="2.6" />
            <circle cx="0" cy="-12" r="5" fill="#D6A975" stroke="#1E2420" strokeWidth="2" />
            <rect x="-4" y="2" width="8" height="34" rx="3" fill="url(#doorBrassL1)" stroke="#1E2420" strokeWidth="2.4" />
            <rect x="4" y="20" width="9" height="6" rx="1.5" fill="url(#doorBrassL1)" stroke="#1E2420" strokeWidth="2" />
            <rect x="4" y="29" width="7" height="5" rx="1.5" fill="url(#doorBrassL1)" stroke="#1E2420" strokeWidth="2" />
          </g>

          {/* Dashed Guiding Path from Hook to Lock */}
          <path
            d="M114 156 Q162 126 206 164"
            fill="none"
            stroke="#2E6B47"
            strokeWidth="3.2"
            strokeDasharray="7 6"
            strokeLinecap="round"
          />
          <polygon points="212,167 201,158 202,170" fill="#2E6B47" />

          {/* Arched Greenhouse Door on Right */}
          <path
            d="M214 260 L214 82 Q214 34 292 34 Q370 34 370 82 L370 260 Z"
            fill="#5D3A1F"
            stroke="#1E2420"
            strokeWidth="3"
          />
          <path
            d="M224 256 L224 86 Q224 44 292 44 Q360 44 360 86 L360 256 Z"
            fill="url(#doorWoodL1)"
            stroke="#1E2420"
            strokeWidth="2.6"
          />

          {/* Sunlit Greenhouse Glass Window Panes */}
          <path
            d="M242 134 L242 88 Q242 60 292 60 Q342 60 342 88 L342 134 Z"
            fill="url(#doorGlassL1)"
            stroke="#1E2420"
            strokeWidth="2.6"
          />
          <line x1="292" y1="60" x2="292" y2="134" stroke="#1E2420" strokeWidth="2.4" />
          <line x1="242" y1="98" x2="342" y2="98" stroke="#1E2420" strokeWidth="2.4" />

          {/* Lower Wood Door Panel */}
          <rect
            x="244"
            y="206"
            width="96"
            height="38"
            rx="8"
            fill="#855229"
            stroke="#1E2420"
            strokeWidth="2.2"
          />

          {/* Prominent Brass Lock Plate & Keyhole + Finger Twist Arc */}
          <g transform="translate(248 172)">
            <rect
              x="-24"
              y="-30"
              width="48"
              height="60"
              rx="14"
              fill="url(#doorBrassL1)"
              stroke="#1E2420"
              strokeWidth="2.8"
            />
            <circle cx="0" cy="-6" r="8.5" fill="#1E2420" />
            <path d="M-4.5 -2 L4.5 -2 L7 18 L-7 18 Z" fill="#1E2420" />
            {/* Twist arc indicator */}
            <path
              d="M22 -18 A28 28 0 0 1 22 18"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <polygon points="24,22 16,15 26,13" fill="#FEF08A" />
          </g>

          {/* Decorative Climbing Vines around Arch */}
          <circle cx="222" cy="64" r="9" fill="#4ADE80" stroke="#1E2420" strokeWidth="2" />
          <circle cx="236" cy="52" r="7" fill="#22C55E" stroke="#1E2420" strokeWidth="2" />
          <circle cx="358" cy="64" r="9" fill="#4ADE80" stroke="#1E2420" strokeWidth="2" />
          <circle cx="364" cy="82" r="7" fill="#FB7185" stroke="#1E2420" strokeWidth="2" />
        </svg>
      </div>

      {/* Level 1-style Warm Cream Footer */}
      <div className="px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 bg-[#FAF7F0] border-t-2 border-[#EAE2CE] flex-1">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-[#232725] font-display leading-tight truncate">
            Unlock the Garden Door
          </h2>
          <p className="text-sm text-[#4B514D] leading-snug mt-0.5 line-clamp-1">
            Pinch the key, place in lock, twist fingers.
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
