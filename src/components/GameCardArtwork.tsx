import React from 'react';
import { MiniGameId } from '../types/handquest';

interface GameCardArtworkProps {
  activityId: MiniGameId;
}

const INK = '#2B190B';

const PuffyCloud: React.FC<{ x: number | string; y: number | string; scale?: number }> = ({
  x,
  y,
  scale = 1,
}) => (
  <g transform={`translate(${x},${y}) scale(${scale})`}>
    <path
      d="M-42,10 C-50,10 -55,3 -52,-4 C-49,-11 -40,-13 -33,-10 C-29,-22 -14,-28 -2,-23 C7,-29 22,-25 26,-13 C36,-15 47,-8 47,2 C47,10 39,14 30,14 L-36,14 C-40,14 -42,12 -42,10 Z"
      fill="#FFFFFF"
      stroke="#B2E2FA"
      strokeWidth="2.2"
    />
    <path
      d="M-36,11 C-20,6 15,6 35,11"
      fill="none"
      stroke="#E2F4FF"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
  </g>
);

const DaisyDot: React.FC<{
  x: number | string;
  y: number | string;
  color?: string;
  scale?: number;
}> = ({ x, y, color = '#FFFFFF', scale = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${scale})`}>
    {[0, 60, 120, 180, 240, 300].map((a) => (
      <circle
        key={a}
        cx={Math.cos((a * Math.PI) / 180) * 6}
        cy={Math.sin((a * Math.PI) / 180) * 6}
        r="4.2"
        fill={color}
        stroke={INK}
        strokeWidth="1.4"
      />
    ))}
    <circle cx="0" cy="0" r="3.8" fill="#FACC15" stroke={INK} strokeWidth="1.4" />
  </g>
);

/**
 * Rich cel-shaded 2D casual mobile game illustrations (4:3 viewBox 400x300)
 * styled to match the bright cartoon garden references (multi-layered foliage,
 * warm specular highlights, puffy clouds, daisies, crisp #2B190B outlines).
 */
export const GameCardArtwork: React.FC<GameCardArtworkProps> = ({ activityId }) => {
  switch (activityId) {
    case 'collect_stars':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full block" aria-hidden="true">
          <defs>
            <linearGradient id="cs-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0E1B4D" />
              <stop offset="52%" stopColor="#1A3A7E" />
              <stop offset="100%" stopColor="#2B67A8" />
            </linearGradient>
            <radialGradient id="cs-glow" cx="50%" cy="54%" r="48%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.88" />
              <stop offset="55%" stopColor="#FACC15" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="cs-moon-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF7CC" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#FFF7CC" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="cs-glass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E6FAFF" stopOpacity="0.92" />
              <stop offset="40%" stopColor="#8BDFFF" stopOpacity="0.44" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.82" />
            </linearGradient>
            <linearGradient id="cs-star" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFF9B0" />
              <stop offset="52%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#EA8C00" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#cs-sky)" />
          {/* Moon halo & moon */}
          <circle cx="326" cy="58" r="64" fill="url(#cs-moon-glow)" />
          <circle cx="326" cy="58" r="32" fill="#FFF9D6" stroke={INK} strokeWidth="3" />
          <circle cx="316" cy="50" r="6.5" fill="#EBDDA6" />
          <circle cx="336" cy="68" r="4.8" fill="#EBDDA6" />
          {/* Twinkling sky stars */}
          {[
            [42, 38, 3.2], [86, 62, 2.4], [148, 34, 3.5], [224, 48, 2.6],
            [266, 30, 3], [58, 122, 2.5], [360, 128, 3.2], [292, 112, 2.5],
          ].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#FEF08A" opacity="0.92" />
          ))}
          {/* Layered night garden hills */}
          <path d="M0,210 Q105,168 206,198 T400,192 L400,300 L0,300 Z" fill="#134C48" stroke={INK} strokeWidth="3.2" />
          <path d="M-10,242 Q115,212 215,238 T410,232 L410,305 L-10,305 Z" fill="#1D6D58" stroke={INK} strokeWidth="3.2" />
          {/* Lush corner bushes with soft rim highlights */}
          <g stroke={INK} strokeWidth="3.2">
            <circle cx="34" cy="238" r="42" fill="#155748" />
            <circle cx="72" cy="252" r="32" fill="#1E7358" />
            <circle cx="366" cy="234" r="46" fill="#155748" />
            <circle cx="326" cy="250" r="34" fill="#1E7358" />
          </g>
          {/* Wooden garden bench ledge */}
          <rect x="64" y="246" width="272" height="34" rx="12" fill="#9E5E29" stroke={INK} strokeWidth="3.5" />
          <rect x="72" y="250" width="256" height="9" rx="4" fill="#CE8847" />
          {/* Warm starlight aura */}
          <circle cx="200" cy="172" r="102" fill="url(#cs-glow)" />
          {/* Jar cork & brass neck */}
          <rect x="160" y="88" width="80" height="18" rx="6" fill="#C47D3E" stroke={INK} strokeWidth="3.2" />
          <rect x="148" y="102" width="104" height="20" rx="8" fill="#E5A252" stroke={INK} strokeWidth="3.5" />
          <rect x="155" y="106" width="90" height="6" rx="3" fill="#FAD28C" />
          {/* Glass Jar Body */}
          <rect x="134" y="118" width="132" height="134" rx="28" fill="url(#cs-glass)" stroke={INK} strokeWidth="4" />
          {/* Stars glowing inside jar */}
          {[
            { x: 170, y: 215, s: 1.05, r: -14 },
            { x: 224, y: 218, s: 1.0, r: 16 },
            { x: 198, y: 186, s: 1.18, r: 6 },
            { x: 164, y: 160, s: 0.94, r: -18 },
            { x: 232, y: 162, s: 0.96, r: 20 },
          ].map((st, idx) => (
            <g key={idx} transform={`translate(${st.x},${st.y}) rotate(${st.r}) scale(${st.s})`}>
              <polygon
                points="0,-20 6,-7 20,-5 9,4 12,18 0,11 -12,18 -9,4 -20,-5 -6,-7"
                fill="url(#cs-star)"
                stroke={INK}
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
            </g>
          ))}
          {/* Glossy white jar reflections */}
          <rect x="148" y="136" width="13" height="92" rx="6.5" fill="#FFFFFF" opacity="0.68" />
          <rect x="242" y="148" width="7" height="58" rx="3.5" fill="#FFFFFF" opacity="0.45" />
          {/* Swooping golden stars & fairy trails */}
          <path d="M90,94 Q138,76 176,104" fill="none" stroke="#FEF08A" strokeWidth="3.5" strokeDasharray="6 7" strokeLinecap="round" />
          <g transform="translate(104,76) rotate(-14) scale(1.22)">
            <polygon
              points="0,-20 6,-7 20,-5 9,4 12,18 0,11 -12,18 -9,4 -20,-5 -6,-7"
              fill="url(#cs-star)"
              stroke={INK}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
          </g>
          <g transform="translate(284,114) rotate(14) scale(0.92)">
            <polygon
              points="0,-20 6,-7 20,-5 9,4 12,18 0,11 -12,18 -9,4 -20,-5 -6,-7"
              fill="url(#cs-star)"
              stroke={INK}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
          </g>
          <DaisyDot x="54" y="258" color="#BAE6FD" scale={0.95} />
          <DaisyDot x="348" y="262" color="#FDE68A" scale={0.95} />
        </svg>
      );

    case 'fruit_collector':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full block" aria-hidden="true">
          <defs>
            <linearGradient id="fc-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2EB4FF" />
              <stop offset="65%" stopColor="#9CE4FF" />
              <stop offset="100%" stopColor="#DCF8FF" />
            </linearGradient>
            <linearGradient id="fc-grass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#92EC42" />
              <stop offset="100%" stopColor="#2F9B27" />
            </linearGradient>
            <radialGradient id="fc-apple" cx="34%" cy="28%" r="68%">
              <stop offset="0%" stopColor="#FF968C" />
              <stop offset="42%" stopColor="#EF233C" />
              <stop offset="100%" stopColor="#99091A" />
            </radialGradient>
            <linearGradient id="fc-basket" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E19B4B" />
              <stop offset="100%" stopColor="#A66122" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#fc-sky)" />
          <PuffyCloud x="78" y="54" scale={0.9} />
          <PuffyCloud x="330" y="50" scale={0.85} />
          {/* Distant sunlit hills */}
          <path d="M0,188 Q125,148 250,174 T400,162 L400,300 L0,300 Z" fill="#63CF42" stroke={INK} strokeWidth="3" />
          {/* Wooden garden fence with highlight bevel */}
          {[18, 60, 102, 144, 246, 288, 330, 372].map((fx) => (
            <g key={fx}>
              <path d={`M${fx},150 L${fx + 14},134 L${fx + 28},150 L${fx + 28},212 L${fx},212 Z`} fill="#E7A14D" stroke={INK} strokeWidth="3" />
              <rect x={fx + 5} y="152" width="5" height="52" rx="2.5" fill="#F8C67D" />
            </g>
          ))}
          <rect x="0" y="168" width="400" height="12" fill="#CE8032" stroke={INK} strokeWidth="3" />
          {/* Foreground sunlit lawn */}
          <path d="M0,214 Q200,188 400,214 L400,300 L0,300 Z" fill="url(#fc-grass)" stroke={INK} strokeWidth="3.5" />
          {/* Lush layered apple tree canopy & branch */}
          <g stroke={INK} strokeWidth="3.5">
            <circle cx="52" cy="18" r="54" fill="#2CA332" />
            <circle cx="132" cy="12" r="62" fill="#4BD145" />
            <circle cx="222" cy="8" r="64" fill="#32AE37" />
            <circle cx="308" cy="18" r="58" fill="#4BD145" />
          </g>
          <path d="M-8,72 Q155,98 326,62" fill="none" stroke={INK} strokeWidth="22" strokeLinecap="round" />
          <path d="M-8,72 Q155,98 326,62" fill="none" stroke="#8C5327" strokeWidth="14" strokeLinecap="round" />
          <path d="M8,69 Q155,92 314,59" fill="none" stroke="#BC7A42" strokeWidth="4" strokeLinecap="round" />
          {/* Hanging glossy cartoon apples */}
          {[
            { x: 108, y: 118, r: 24 },
            { x: 204, y: 112, r: 28 },
            { x: 294, y: 110, r: 23 },
          ].map((ap, i) => (
            <g key={i}>
              <line x1={ap.x} y1={ap.y - ap.r - 16} x2={ap.x} y2={ap.y - ap.r + 3} stroke={INK} strokeWidth="3.5" />
              <circle cx={ap.x} cy={ap.y} r={ap.r} fill="url(#fc-apple)" stroke={INK} strokeWidth="3.5" />
              <ellipse
                cx={ap.x - ap.r * 0.34}
                cy={ap.y - ap.r * 0.3}
                rx={ap.r * 0.26}
                ry={ap.r * 0.14}
                transform={`rotate(-32 ${ap.x - ap.r * 0.34} ${ap.y - ap.r * 0.3})`}
                fill="#FFFFFF"
                opacity="0.72"
              />
              <ellipse
                cx={ap.x + 12}
                cy={ap.y - ap.r - 3}
                rx="13"
                ry="6.5"
                transform={`rotate(-26 ${ap.x + 12} ${ap.y - ap.r - 3})`}
                fill="#62DF4A"
                stroke={INK}
                strokeWidth="2.6"
              />
            </g>
          ))}
          {/* Wicker Harvest Basket */}
          <ellipse cx="204" cy="274" rx="96" ry="15" fill="#1D661A" opacity="0.38" />
          {[164, 204, 244, 184, 224].map((ax, i) => (
            <circle key={i} cx={ax} cy={i < 3 ? 202 : 186} r="21" fill="url(#fc-apple)" stroke={INK} strokeWidth="3.2" />
          ))}
          <path d="M120,206 L288,206 L266,272 L142,272 Z" fill="url(#fc-basket)" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <line x1="128" y1="228" x2="280" y2="228" stroke="#7A4416" strokeWidth="3" />
          <line x1="135" y1="250" x2="273" y2="250" stroke="#7A4416" strokeWidth="3" />
          <line x1="168" y1="206" x2="176" y2="272" stroke="#7A4416" strokeWidth="3" />
          <line x1="204" y1="206" x2="204" y2="272" stroke="#7A4416" strokeWidth="3" />
          <line x1="240" y1="206" x2="232" y2="272" stroke="#7A4416" strokeWidth="3" />
          <rect x="110" y="194" width="188" height="18" rx="9" fill="#F0AD58" stroke={INK} strokeWidth="3.5" />
          <DaisyDot x="56" y="256" color="#FFFFFF" scale={1.1} />
          <DaisyDot x="344" y="248" color="#FEF08A" scale={1.05} />
          <DaisyDot x="88" y="274" color="#FBCFE8" scale={0.9} />
        </svg>
      );

    case 'musical_fingers':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full block" aria-hidden="true">
          <defs>
            <linearGradient id="mf-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1FA8FF" />
              <stop offset="56%" stopColor="#77D8FF" />
              <stop offset="100%" stopColor="#D1F6FF" />
            </linearGradient>
            <radialGradient id="mf-lawn" cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#A6F23B" />
              <stop offset="55%" stopColor="#65C92F" />
              <stop offset="100%" stopColor="#358C20" />
            </radialGradient>
            <linearGradient id="mf-picket" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFCA62" />
              <stop offset="55%" stopColor="#F0A239" />
              <stop offset="100%" stopColor="#C9731E" />
            </linearGradient>
            <linearGradient id="mf-beam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E19548" />
              <stop offset="48%" stopColor="#B46728" />
              <stop offset="100%" stopColor="#7E4215" />
            </linearGradient>
            <linearGradient id="mf-post" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#D68A3E" />
              <stop offset="55%" stopColor="#9E5620" />
              <stop offset="100%" stopColor="#6E3811" />
            </linearGradient>
            <linearGradient id="mf-c0" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FF9696" />
              <stop offset="32%" stopColor="#FF4F5E" />
              <stop offset="100%" stopColor="#B81D32" />
            </linearGradient>
            <linearGradient id="mf-c1" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFF59D" />
              <stop offset="35%" stopColor="#FFC82B" />
              <stop offset="100%" stopColor="#C97B08" />
            </linearGradient>
            <linearGradient id="mf-c2" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#AEFC9C" />
              <stop offset="35%" stopColor="#3ED44D" />
              <stop offset="100%" stopColor="#1B852B" />
            </linearGradient>
            <linearGradient id="mf-c3" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#B5ECFF" />
              <stop offset="35%" stopColor="#2BB4F8" />
              <stop offset="100%" stopColor="#1268AB" />
            </linearGradient>
            <linearGradient id="mf-c4" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#EAD1FF" />
              <stop offset="35%" stopColor="#B36DFC" />
              <stop offset="100%" stopColor="#6E28BA" />
            </linearGradient>
          </defs>

          {/* Bright sunlit sky + layered cartoon clouds */}
          <rect width="400" height="300" fill="url(#mf-sky)" />
          <PuffyCloud x="56" y="42" scale={1.08} />
          <PuffyCloud x="228" y="34" scale={0.78} />
          <PuffyCloud x="352" y="46" scale={1.12} />

          {/* Lush green trees & hedges behind the picket fence */}
          <g stroke={INK} strokeWidth="2.6">
            <circle cx="24" cy="112" r="44" fill="#46BE3D" />
            <circle cx="72" cy="126" r="36" fill="#5ED44A" />
            <circle cx="136" cy="138" r="34" fill="#3FA834" />
            <circle cx="268" cy="134" r="38" fill="#46BE3D" />
            <circle cx="332" cy="122" r="42" fill="#5ED44A" />
            <circle cx="384" cy="108" r="46" fill="#3FA834" />
          </g>

          {/* Matching Honey-Wood Garden Picket Fence with Silver Rivets */}
          <rect x="0" y="142" width="400" height="12" fill="#CE7D27" stroke={INK} strokeWidth="2.6" />
          <rect x="0" y="182" width="400" height="12" fill="#B96C1E" stroke={INK} strokeWidth="2.6" />
          {[6, 42, 78, 114, 150, 186, 222, 258, 294, 330, 366].map((fx) => (
            <g key={fx}>
              <path
                d={`M${fx},120 L${fx + 14},102 L${fx + 28},120 L${fx + 28},212 L${fx},212 Z`}
                fill="url(#mf-picket)"
                stroke={INK}
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <line x1={fx + 7} y1="122" x2={fx + 7} y2="206" stroke="#FFE09E" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
              <circle cx={fx + 14} cy="148" r="2.6" fill="#D4DCE5" stroke={INK} strokeWidth="1.2" />
              <circle cx={fx + 14} cy="188" r="2.6" fill="#D4DCE5" stroke={INK} strokeWidth="1.2" />
            </g>
          ))}

          {/* Sunlit Grass Meadow */}
          <path d="M-8,208 Q200,194 408,208 L408,308 L-8,308 Z" fill="url(#mf-lawn)" stroke={INK} strokeWidth="3" />

          {/* Corner Flowerbed Bushes & Stone Edging (matches Grow a Flower & Pick a Fruit) */}
          <g stroke={INK} strokeWidth="2.4">
            <path d="M-4,200 Q34,174 62,206 Q46,226 -4,224 Z" fill="#3EB335" />
            <circle cx="14" cy="192" r="18" fill="#64DC4B" />
            <circle cx="38" cy="200" r="14" fill="#52CA3E" />
            <rect x="-2" y="214" width="24" height="12" rx="4" fill="#A67A5B" />
            <rect x="20" y="216" width="22" height="12" rx="4" fill="#8E6448" />
            <rect x="40" y="218" width="20" height="11" rx="4" fill="#A67A5B" />

            <path d="M404,200 Q366,174 338,206 Q354,226 404,224 Z" fill="#3EB335" />
            <circle cx="386" cy="192" r="18" fill="#64DC4B" />
            <circle cx="362" cy="200" r="14" fill="#52CA3E" />
            <rect x="378" y="214" width="24" height="12" rx="4" fill="#A67A5B" />
            <rect x="358" y="216" width="22" height="12" rx="4" fill="#8E6448" />
            <rect x="340" y="218" width="20" height="11" rx="4" fill="#A67A5B" />
          </g>
          <DaisyDot x="18" y="196" color="#FF80AE" scale={0.78} />
          <DaisyDot x="44" y="206" color="#FFF275" scale={0.72} />
          <DaisyDot x="380" y="196" color="#C084FC" scale={0.78} />
          <DaisyDot x="356" y="206" color="#FF80AE" scale={0.72} />

          {/* Soft ground shadows beneath pergola posts & chimes */}
          <ellipse cx="64" cy="268" rx="22" ry="7" fill="#1F6318" opacity="0.38" />
          <ellipse cx="336" cy="268" rx="22" ry="7" fill="#1F6318" opacity="0.38" />
          <ellipse cx="200" cy="264" rx="112" ry="12" fill="#1F6318" opacity="0.22" />

          {/* Wooden Garden Chime Stand (Hand-drawn bevels & wood grain) */}
          <rect x="52" y="64" width="24" height="204" rx="6" fill="url(#mf-post)" stroke={INK} strokeWidth="3.2" />
          <line x1="60" y1="78" x2="60" y2="256" stroke="#E5A25A" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
          <rect x="324" y="64" width="24" height="204" rx="6" fill="url(#mf-post)" stroke={INK} strokeWidth="3.2" />
          <line x1="332" y1="78" x2="332" y2="256" stroke="#E5A25A" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />

          {/* Crossbar with decorative end caps & grain */}
          <rect x="34" y="42" width="332" height="30" rx="11" fill="url(#mf-beam)" stroke={INK} strokeWidth="3.4" />
          <rect x="46" y="47" width="308" height="7" rx="3.5" fill="#F6BC73" opacity="0.65" />
          <circle cx="64" cy="57" r="4.2" fill="#D4DCE5" stroke={INK} strokeWidth="1.6" />
          <circle cx="336" cy="57" r="4.2" fill="#D4DCE5" stroke={INK} strokeWidth="1.6" />

          {/* Climbing Vines & Blossoms on Crossbar Corners */}
          {[
            { x: 54, y: 42, r: -28 },
            { x: 82, y: 50, r: 24 },
            { x: 318, y: 50, r: -24 },
            { x: 346, y: 42, r: 28 },
          ].map((lv, i) => (
            <ellipse
              key={i}
              cx={lv.x}
              cy={lv.y}
              rx="16"
              ry="8.5"
              transform={`rotate(${lv.r} ${lv.x} ${lv.y})`}
              fill="#5AE04B"
              stroke={INK}
              strokeWidth="2.4"
            />
          ))}
          <DaisyDot x="64" y="44" color="#FF8DB8" scale={0.92} />
          <DaisyDot x="336" y="44" color="#FEF08A" scale={0.92} />

          {/* 5 Glossy 3D-Shaded Musical Wind Chime Tubes */}
          {[
            { x: 108, h: 142, grad: 'url(#mf-c0)' },
            { x: 154, h: 128, grad: 'url(#mf-c1)' },
            { x: 200, h: 114, grad: 'url(#mf-c2)' },
            { x: 246, h: 102, grad: 'url(#mf-c3)' },
            { x: 292, h: 90, grad: 'url(#mf-c4)' },
          ].map((ch, idx) => (
            <g key={idx}>
              {/* Hanging string & knot */}
              <line x1={ch.x} y1="72" x2={ch.x} y2="96" stroke={INK} strokeWidth="2.8" />
              <circle cx={ch.x} cy="73" r="3.5" fill="#FDE68A" stroke={INK} strokeWidth="1.6" />
              {/* Glossy Chime Tube */}
              <rect
                x={ch.x - 16}
                y="94"
                width="32"
                height={ch.h}
                rx="13"
                fill={ch.grad}
                stroke={INK}
                strokeWidth="3.2"
              />
              {/* Specular glossy streak */}
              <rect
                x={ch.x - 10}
                y="104"
                width="6.5"
                height={ch.h - 24}
                rx="3.2"
                fill="#FFFFFF"
                opacity="0.7"
              />
              <circle cx={ch.x} cy="105" r="4" fill={INK} />
              <circle cx={ch.x} cy="105" r="1.8" fill="#FFF7D6" />
            </g>
          ))}

          {/* Twinkling Golden Sparkles & Musical Notes */}
          {[
            [130, 232, 1.0],
            [228, 214, 0.85],
            [284, 198, 0.9],
            [176, 84, 0.72],
          ].map(([sx, sy, sc], i) => (
            <g key={i} transform={`translate(${sx},${sy}) scale(${sc})`}>
              <polygon
                points="0,-10 2.5,-2.5 10,0 2.5,2.5 0,10 -2.5,2.5 -10,0 -2.5,-2.5"
                fill="#FFFCE0"
                stroke="#F59E0B"
                strokeWidth="1.2"
              />
            </g>
          ))}

          {[
            { x: 132, y: 254, fill: '#FFD426' },
            { x: 204, y: 242, fill: '#FF6B8B' },
            { x: 274, y: 224, fill: '#38BDF8' },
          ].map((n, i) => (
            <g key={i} transform={`translate(${n.x},${n.y})`}>
              <ellipse cx="0" cy="10" rx="10" ry="7.2" fill={n.fill} stroke={INK} strokeWidth="2.8" />
              <path
                d="M8,9 L8,-18 L22,-13 L22,-4 L13,-7 L13,9"
                fill={n.fill}
                stroke={INK}
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <ellipse cx="-3" cy="8" rx="3" ry="1.8" fill="#FFFFFF" opacity="0.7" />
            </g>
          ))}

          {/* Foreground Lawn Daisies & Grass Blades */}
          {[
            [36, 260], [92, 276], [176, 282], [254, 276], [312, 262], [364, 278],
          ].map(([gx, gy], i) => (
            <path
              key={i}
              d={`M${gx},${gy} Q${gx - 3},${gy - 8} ${gx - 6},${gy - 11} M${gx},${gy} Q${gx + 2},${gy - 9} ${gx + 5},${gy - 12}`}
              fill="none"
              stroke="#2C7A1C"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          ))}
          <DaisyDot x="88" y="256" color="#FFFFFF" scale={0.95} />
          <DaisyDot x="314" y="274" color="#FFFFFF" scale={0.95} />
          <DaisyDot x="366" y="252" color="#FFF59D" scale={0.85} />
          <DaisyDot x="30" y="276" color="#FFFFFF" scale={0.88} />
        </svg>
      );

    case 'turn_garden_tap':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full block" aria-hidden="true">
          <defs>
            <linearGradient id="gt-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2EB4FF" />
              <stop offset="62%" stopColor="#A6E8FF" />
              <stop offset="100%" stopColor="#E0F7FF" />
            </linearGradient>
            <linearGradient id="gt-brass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFF59D" />
              <stop offset="48%" stopColor="#F5B31A" />
              <stop offset="100%" stopColor="#B86B09" />
            </linearGradient>
            <linearGradient id="gt-lawn" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#86E844" />
              <stop offset="100%" stopColor="#359E28" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#gt-sky)" />
          <PuffyCloud x="308" y="48" scale={0.95} />
          <PuffyCloud x="108" y="46" scale={0.8} />
          {/* Lush bushes behind fence */}
          <circle cx="28" cy="136" r="34" fill="#46BE3E" stroke={INK} strokeWidth="3" />
          <circle cx="372" cy="134" r="38" fill="#46BE3E" stroke={INK} strokeWidth="3" />
          {/* Honey-wood picket fence */}
          {[22, 66, 110, 154, 198, 242, 286, 330, 374].map((fx) => (
            <g key={fx}>
              <path d={`M${fx},122 L${fx + 14},104 L${fx + 28},122 L${fx + 28},196 L${fx},196 Z`} fill="#E8A24E" stroke={INK} strokeWidth="3" />
              <rect x={fx + 5} y="124" width="5" height="60" rx="2.5" fill="#F8C87D" />
            </g>
          ))}
          <rect x="0" y="138" width="400" height="12" fill="#D28636" stroke={INK} strokeWidth="3" />
          {/* Lush sunlit lawn */}
          <rect x="0" y="180" width="400" height="120" fill="url(#gt-lawn)" stroke={INK} strokeWidth="3.5" />
          {/* Carved stone water channel */}
          <rect x="136" y="216" width="248" height="48" rx="18" fill="#D4DBE4" stroke={INK} strokeWidth="3.8" />
          <rect x="148" y="226" width="224" height="28" rx="12" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.5" />
          <path d="M168,240 Q196,232 224,240 T280,240 T346,240" fill="none" stroke="#E0F2FE" strokeWidth="4" strokeLinecap="round" />
          {/* Wooden tap stand post */}
          <rect x="44" y="84" width="54" height="186" rx="10" fill="#9E5B28" stroke={INK} strokeWidth="3.8" />
          <rect x="53" y="92" width="12" height="168" rx="5" fill="#C98242" />
          {/* Chunky Brass Garden Tap */}
          <path d="M98,126 L166,126 Q188,126 188,148 L188,166 L162,166 L162,150 L98,150 Z" fill="url(#gt-brass)" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <rect x="128" y="98" width="20" height="30" rx="5" fill="url(#gt-brass)" stroke={INK} strokeWidth="3.5" />
          {/* Cross valve handle */}
          <rect x="94" y="84" width="88" height="18" rx="9" fill="#EF4444" stroke={INK} strokeWidth="3.5" />
          <rect x="104" y="88" width="68" height="5" rx="2.5" fill="#FCA5A5" />
          <circle cx="138" cy="93" r="11" fill="#FACC15" stroke={INK} strokeWidth="3.5" />
          {/* Sparkling blue water stream pouring into channel */}
          <path d="M166,166 Q175,196 175,232" fill="none" stroke="#0EA5E9" strokeWidth="18" strokeLinecap="round" />
          <path d="M166,166 Q175,196 175,232" fill="none" stroke="#E0F2FE" strokeWidth="7" strokeLinecap="round" />
          <circle cx="158" cy="218" r="6" fill="#7DD3FC" stroke={INK} strokeWidth="2" />
          <circle cx="192" cy="214" r="7" fill="#7DD3FC" stroke={INK} strokeWidth="2" />
          {/* Blooming cartoon flowers along the channel */}
          {[
            { x: 236, y: 184, c: '#FF6B9D' },
            { x: 294, y: 178, c: '#FACC15' },
            { x: 350, y: 186, c: '#C084FC' },
          ].map((fl, idx) => (
            <g key={idx}>
              <line x1={fl.x} y1={fl.y + 8} x2={fl.x} y2="216" stroke="#1E7A25" strokeWidth="5.5" strokeLinecap="round" />
              <ellipse cx={fl.x - 10} cy="206" rx="9" ry="5" transform={`rotate(-25 ${fl.x - 10} 206)`} fill="#52D648" stroke={INK} strokeWidth="2" />
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <circle
                  key={deg}
                  cx={fl.x + Math.cos((deg * Math.PI) / 180) * 14}
                  cy={fl.y + Math.sin((deg * Math.PI) / 180) * 14}
                  r="10"
                  fill={fl.c}
                  stroke={INK}
                  strokeWidth="2.8"
                />
              ))}
              <circle cx={fl.x} cy={fl.y} r="9" fill="#FEF08A" stroke={INK} strokeWidth="2.8" />
            </g>
          ))}
          <DaisyDot x="28" y="270" color="#FFFFFF" scale={1.0} />
          <DaisyDot x="116" y="276" color="#FEF08A" scale={0.9} />
        </svg>
      );

    case 'unlock_garden_door':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full block" aria-hidden="true">
          <defs>
            <linearGradient id="gd-wall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFF5D6" />
              <stop offset="100%" stopColor="#F5DBA6" />
            </linearGradient>
            <linearGradient id="gd-key" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF59D" />
              <stop offset="50%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          {/* Sunlit blue sky sliver + terracotta tile eaves */}
          <rect width="400" height="300" fill="#46C4FF" />
          <rect x="0" y="34" width="400" height="266" fill="url(#gd-wall)" stroke={INK} strokeWidth="3.5" />
          {/* Warm cottage bricks */}
          {[
            [20, 62], [322, 66], [336, 98], [18, 206], [326, 204],
          ].map(([bx, by], i) => (
            <rect key={i} x={bx} y={by} width="48" height="18" rx="5" fill="#EAC486" stroke="#B6854B" strokeWidth="2" />
          ))}
          {/* Green lawn & cobblestone step */}
          <rect x="0" y="252" width="400" height="48" fill="#63CF42" stroke={INK} strokeWidth="3.5" />
          <ellipse cx="214" cy="274" rx="88" ry="16" fill="#E6C999" stroke={INK} strokeWidth="3.2" />
          {/* Arched Greenhouse Garden Door */}
          <path d="M128,264 L128,128 A86,86 0 0,1 300,128 L300,264 Z" fill="#8C4E20" stroke={INK} strokeWidth="4.5" />
          <path d="M142,260 L142,130 A72,72 0 0,1 286,130 L286,260 Z" fill="#C47E3E" stroke={INK} strokeWidth="3.5" />
          {/* Sunlit greenhouse glass pane */}
          <path d="M160,152 L160,128 A54,54 0 0,1 268,128 L268,152 Z" fill="#86E3FF" stroke={INK} strokeWidth="3.5" />
          <path d="M172,118 L194,96" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
          <line x1="214" y1="74" x2="214" y2="152" stroke={INK} strokeWidth="3.5" />
          <line x1="160" y1="122" x2="268" y2="122" stroke={INK} strokeWidth="3.5" />
          {/* Door wood panels */}
          <rect x="160" y="170" width="44" height="72" rx="6" fill="#A8652B" stroke={INK} strokeWidth="3" />
          <rect x="224" y="170" width="44" height="72" rx="6" fill="#A8652B" stroke={INK} strokeWidth="3" />
          {/* Glowing Brass Lock Plate & Keyhole */}
          <rect x="146" y="180" width="30" height="50" rx="10" fill="url(#gd-key)" stroke={INK} strokeWidth="3.2" />
          <circle cx="161" cy="198" r="6" fill={INK} />
          <polygon points="158,201 164,201 166,218 156,218" fill={INK} />
          {/* Climbing flowering ivy garland around arch */}
          {[
            [122, 122], [138, 84], [174, 54], [218, 44], [264, 56], [298, 90], [310, 134],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="19" fill={i % 2 ? '#54DC4A' : '#2FA832'} stroke={INK} strokeWidth="3" />
          ))}
          <DaisyDot x="138" y="84" color="#FF85B3" scale={0.95} />
          <DaisyDot x="218" y="46" color="#FEF08A" scale={1.0} />
          <DaisyDot x="298" y="90" color="#FFFFFF" scale={0.95} />
          {/* Hanging Brass Key with golden glow halo */}
          <circle cx="68" cy="170" r="46" fill="#FEF08A" opacity="0.55" />
          <circle cx="68" cy="116" r="10" fill="#64748B" stroke={INK} strokeWidth="3" />
          <g transform="translate(68,140) rotate(16)">
            <circle cx="0" cy="0" r="24" fill="url(#gd-key)" stroke={INK} strokeWidth="3.8" />
            <circle cx="0" cy="0" r="9" fill="#FFF2CA" stroke={INK} strokeWidth="3" />
            <rect x="-7" y="20" width="14" height="66" rx="5" fill="url(#gd-key)" stroke={INK} strokeWidth="3.8" />
            <rect x="7" y="54" width="18" height="10" rx="3" fill="url(#gd-key)" stroke={INK} strokeWidth="3.2" />
            <rect x="7" y="70" width="14" height="10" rx="3" fill="url(#gd-key)" stroke={INK} strokeWidth="3.2" />
          </g>
          <DaisyDot x="352" y="274" color="#FFFFFF" scale={1.0} />
          <DaisyDot x="44" y="272" color="#FBCFE8" scale={1.0} />
        </svg>
      );

    case 'rake_garden_path':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full block" aria-hidden="true">
          <defs>
            <linearGradient id="rp-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#32B8FF" />
              <stop offset="100%" stopColor="#C3F0FF" />
            </linearGradient>
            <linearGradient id="rp-lawn" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8CE844" />
              <stop offset="100%" stopColor="#38A32B" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#rp-sky)" />
          <PuffyCloud x="94" y="46" scale={0.85} />
          <PuffyCloud x="316" y="42" scale={0.9} />
          {/* Sunny Meadow + Curved Cobblestone Path */}
          <rect x="0" y="102" width="400" height="198" fill="url(#rp-lawn)" stroke={INK} strokeWidth="3.5" />
          {/* White picket garden fence along top */}
          {[14, 52, 90, 128, 250, 288, 326, 364].map((fx) => (
            <path key={fx} d={`M${fx},74 L${fx + 12},58 L${fx + 24},74 L${fx + 24},118 L${fx},118 Z`} fill="#FFFDF5" stroke={INK} strokeWidth="2.8" />
          ))}
          <rect x="0" y="88" width="400" height="9" fill="#EFE7D2" stroke={INK} strokeWidth="2.6" />
          {/* Cobblestone Path */}
          <path d="M156,102 L246,102 L326,300 L74,300 Z" fill="#ECD0A2" stroke={INK} strokeWidth="3.8" />
          {[
            [196, 132, 34, 14], [176, 166, 38, 15], [228, 174, 34, 14],
            [168, 214, 42, 16], [234, 224, 40, 16], [198, 266, 48, 18],
          ].map(([cx, cy, rx, ry], i) => (
            <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill="#D6B07B" stroke="#9C7544" strokeWidth="2.5" />
          ))}
          {/* Autumn Leaf Pile */}
          {[
            { x: 164, y: 214, c: '#F97316', r: -24 },
            { x: 204, y: 202, c: '#EF4444', r: 16 },
            { x: 242, y: 218, c: '#FACC15', r: 30 },
            { x: 186, y: 234, c: '#EA580C', r: -8 },
            { x: 222, y: 238, c: '#F59E0B', r: 22 },
            { x: 146, y: 242, c: '#EAB308', r: -35 },
            { x: 256, y: 244, c: '#DC2626', r: 12 },
          ].map((lf, i) => (
            <g key={i} transform={`translate(${lf.x},${lf.y}) rotate(${lf.r})`}>
              <ellipse cx="0" cy="0" rx="22" ry="13" fill={lf.c} stroke={INK} strokeWidth="3" />
              <line x1="-14" y1="0" x2="14" y2="0" stroke={INK} strokeWidth="2" />
            </g>
          ))}
          {/* Chunky Wooden-Handled Garden Hand Rake */}
          <g transform="translate(268,142) rotate(36)">
            <rect x="-11" y="-82" width="22" height="106" rx="11" fill="#C97B2C" stroke={INK} strokeWidth="3.8" />
            <rect x="-5" y="-72" width="6" height="84" rx="3" fill="#F6BC6A" />
            <path d="M-12,18 L12,18 L24,42 L-24,42 Z" fill="#374151" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
            <rect x="-46" y="38" width="92" height="16" rx="7" fill="#374151" stroke={INK} strokeWidth="3.5" />
            {[-36, -18, 0, 18, 36].map((tx) => (
              <rect key={tx} x={tx - 5} y="50" width="10" height="36" rx="5" fill="#4B5563" stroke={INK} strokeWidth="3.2" />
            ))}
          </g>
          {/* Woven leaf basket bottom-left */}
          <path d="M30,214 L112,214 L100,272 L42,272 Z" fill="#C9833C" stroke={INK} strokeWidth="3.5" />
          <line x1="34" y1="236" x2="108" y2="236" stroke="#7A4416" strokeWidth="2.8" />
          <line x1="38" y1="254" x2="104" y2="254" stroke="#7A4416" strokeWidth="2.8" />
          <rect x="24" y="204" width="94" height="14" rx="7" fill="#E8A252" stroke={INK} strokeWidth="3.2" />
          <DaisyDot x="54" y="156" color="#FFFFFF" scale={1.0} />
          <DaisyDot x="348" y="258" color="#FEF08A" scale={1.05} />
          <DaisyDot x="356" y="162" color="#FBCFE8" scale={0.95} />
        </svg>
      );

    case 'dragon_egg_rescue':
    default:
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full block" aria-hidden="true">
          <defs>
            <linearGradient id="de-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2EA8FF" />
              <stop offset="60%" stopColor="#9EE4FF" />
              <stop offset="100%" stopColor="#FEF3C7" />
            </linearGradient>
            <radialGradient id="de-egg" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#B8FBE0" />
              <stop offset="44%" stopColor="#14B8A6" />
              <stop offset="100%" stopColor="#0D5754" />
            </radialGradient>
            <radialGradient id="de-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="400" height="300" fill="url(#de-sky)" />
          <PuffyCloud x="76" y="54" scale={0.92} />
          <PuffyCloud x="328" y="50" scale={0.9} />
          {/* Distant lush mountain hills */}
          <path d="M0,208 Q115,148 228,192 T400,172 L400,300 L0,300 Z" fill="#63CF42" stroke={INK} strokeWidth="3.5" />
          <path d="M0,244 Q195,212 400,244 L400,300 L0,300 Z" fill="#359A2F" stroke={INK} strokeWidth="3.5" />
          {/* Carved Stone Pedestal on Left */}
          <rect x="48" y="176" width="96" height="24" rx="7" fill="#E7E5E4" stroke={INK} strokeWidth="3.5" />
          <rect x="56" y="181" width="80" height="6" rx="3" fill="#FFFFFF" opacity="0.7" />
          <rect x="64" y="200" width="64" height="72" rx="4" fill="#B8B2AA" stroke={INK} strokeWidth="3.5" />
          <line x1="78" y1="208" x2="78" y2="262" stroke="#78716C" strokeWidth="3" />
          <line x1="114" y1="208" x2="114" y2="262" stroke="#78716C" strokeWidth="3" />
          {/* Glossy Cartoon Dragon Egg floating with radiant golden halo */}
          <circle cx="192" cy="110" r="72" fill="url(#de-halo)" />
          <g transform="translate(192,110) rotate(-6)">
            <ellipse cx="0" cy="0" rx="35" ry="45" fill="url(#de-egg)" stroke={INK} strokeWidth="4" />
            <path d="M-21,-8 Q-10,5 0,-8 Q10,5 21,-8" fill="none" stroke="#FDE047" strokeWidth="4.2" strokeLinecap="round" />
            <path d="M-25,11 Q-12,23 0,11 Q12,23 25,11" fill="none" stroke="#FDE047" strokeWidth="4.2" strokeLinecap="round" />
            <ellipse cx="-13" cy="-18" rx="8" ry="14" transform="rotate(-18 -13 -18)" fill="#FFFFFF" opacity="0.65" />
          </g>
          {/* Dotted flight arc into rescue basket */}
          <path d="M230,126 Q278,142 296,194" fill="none" stroke="#FEF08A" strokeWidth="4.5" strokeDasharray="8 8" strokeLinecap="round" />
          {/* Woven Rescue Nest / Basket on Right */}
          <ellipse cx="296" cy="266" rx="78" ry="14" fill="#1C5B19" opacity="0.4" />
          <path d="M226,206 L366,206 L346,262 L246,262 Z" fill="#C9833C" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <line x1="236" y1="226" x2="356" y2="226" stroke="#7A4416" strokeWidth="3" />
          <line x1="242" y1="244" x2="350" y2="244" stroke="#7A4416" strokeWidth="3" />
          <line x1="274" y1="206" x2="280" y2="262" stroke="#7A4416" strokeWidth="3" />
          <line x1="318" y1="206" x2="312" y2="262" stroke="#7A4416" strokeWidth="3" />
          <rect x="218" y="194" width="156" height="16" rx="8" fill="#FACC15" stroke={INK} strokeWidth="3.5" />
          {/* Golden sparkles */}
          <polygon points="122,68 126,78 136,82 126,86 122,96 118,86 108,82 118,78" fill="#FEF08A" stroke={INK} strokeWidth="2.2" />
          <polygon points="274,76 277,85 286,88 277,91 274,100 271,91 262,88 271,85" fill="#FEF08A" stroke={INK} strokeWidth="2.2" />
          <DaisyDot x="166" y="264" color="#FFFFFF" scale={1.0} />
          <DaisyDot x="36" y="256" color="#FEF08A" scale={0.95} />
        </svg>
      );
  }
};
