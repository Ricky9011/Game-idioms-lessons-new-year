import React from 'react';

const CABIN_BG_SRC = '/src/assets/images/cabin_cozy_backdrop_1797735340269.jpg';
const SUMMER_VISTA_SRC = '/src/assets/images/window_summer_vista_1797735341429.jpg';
const WINTER_VISTA_SRC = '/src/assets/images/window_winter_aurora_1797735341294.jpg';

interface CabinBackdropProps {
  skyFixed: boolean;
  partyOn: boolean;
  onToggleSky: () => void;
}

const GARLAND_BULBS: Array<{ cx: number; cy: number; color: string }> = [
  { cx: 68, cy: 29, color: '#fde047' },
  { cx: 145, cy: 42, color: '#fb7185' },
  { cx: 226, cy: 33, color: '#4ade80' },
  { cx: 318, cy: 22, color: '#fde047' },
  { cx: 396, cy: 38, color: '#60a5fa' },
  { cx: 476, cy: 44, color: '#fde047' },
  { cx: 556, cy: 30, color: '#f472b6' },
  { cx: 642, cy: 24, color: '#4ade80' },
  { cx: 724, cy: 41, color: '#fb7185' },
  { cx: 808, cy: 38, color: '#fde047' },
  { cx: 892, cy: 23, color: '#60a5fa' },
  { cx: 974, cy: 37, color: '#f472b6' },
  { cx: 1054, cy: 42, color: '#fde047' },
  { cx: 1134, cy: 28, color: '#4ade80' },
];

export const CabinBackdrop: React.FC<CabinBackdropProps> = ({
  skyFixed,
  partyOn,
  onToggleSky,
}) => {
  return (
    <>
      {/* Cozy Pixar-lit Wooden Cabin Background */}
      <div
        className="fixed inset-0 z-0 overflow-hidden bg-[#1e1008]"
        aria-hidden="true"
      >
        <img
          src={CABIN_BG_SRC}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center transition-[filter] duration-700"
          style={{
            filter: skyFixed
              ? 'brightness(0.86) saturate(1.06)'
              : 'brightness(0.78) saturate(0.95)',
          }}
        />
        {/* Subtle depth vignette so Snow Globe & Fluff read cleanly */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 48%, rgba(20, 10, 6, 0.08) 0%, rgba(15, 8, 4, 0.45) 100%)',
          }}
        />
        {/* Animated crackling warm fireplace light glow from the left hearth */}
        <div
          className="animate-fire-flicker pointer-events-none absolute -left-[8vw] bottom-[10vh] h-[62vh] w-[46vw]"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 148, 48, 0.32) 0%, rgba(255, 96, 20, 0.1) 46%, transparent 72%)',
          }}
        />
        {/* Party Mode festive color spotlights */}
        <div
          className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
            partyOn ? 'animate-party-lights opacity-100' : 'opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(circle at 22% 18%, rgba(244, 114, 182, 0.24), transparent 42%), radial-gradient(circle at 78% 22%, rgba(56, 189, 248, 0.24), transparent 42%), radial-gradient(circle at 50% 78%, rgba(250, 204, 21, 0.22), transparent 48%)',
          }}
        />
      </div>

      {/* Top Festive Evergreen & Fairy Lights Garland (Item 6) */}
      <svg
        className="pointer-events-none fixed top-0 left-0 z-[15] h-[72px] w-full"
        viewBox="0 0 1200 72"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {/* Evergreen garland swag silhouette */}
        <path
          d="M -10 8 Q 145 54 300 14 Q 455 56 600 12 Q 745 56 900 14 Q 1055 54 1210 8"
          fill="none"
          stroke="#143322"
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.88"
        />
        <path
          d="M -10 10 Q 145 56 300 16 Q 455 58 600 14 Q 745 58 900 16 Q 1055 56 1210 10"
          fill="none"
          stroke="#25160e"
          strokeWidth="3"
        />
        {GARLAND_BULBS.map((b, idx) => (
          <g key={idx}>
            {skyFixed && (
              <circle
                cx={b.cx}
                cy={b.cy}
                r="16"
                fill={b.color}
                opacity="0.24"
              />
            )}
            <rect
              x={b.cx - 3}
              y={b.cy - 9}
              width="6"
              height="5"
              rx="1.5"
              fill="#3b2618"
            />
            <circle
              cx={b.cx}
              cy={b.cy}
              r="7.5"
              fill={b.color}
              style={{ color: b.color }}
              className={skyFixed ? 'bulb-fixed' : 'bulb-broken'}
            />
            <circle
              cx={b.cx - 2}
              cy={b.cy - 2.2}
              r="2.2"
              fill="#ffffff"
              opacity={skyFixed ? 0.85 : 0.25}
            />
          </g>
        ))}
      </svg>

      {/* Interactive Frosty Wooden Cabin Window (Item 6: Summer Beach -> Starry Northern Lights) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleSky();
        }}
        aria-label={
          skyFixed
            ? 'Cabin window showing starry winter sky and Northern Lights. Click to mix up Sky and Lights (Key 6)'
            : 'Cabin window showing silly summer beach sun. Click to fix Sky and Lights (Key 6)'
        }
        title="Click to fix Sky & Lights! (Key 6)"
        className="group fixed top-2.5 right-2.5 z-[25] h-[56px] w-[72px] cursor-pointer overflow-hidden rounded-[12px] border-[4px] border-[#4b2814] bg-[#0b132b] p-0 text-left shadow-[0_12px_28px_rgba(0,0,0,0.65),0_0_0_2px_#2a1409] transition-transform duration-200 hover:scale-[1.018] hover:shadow-[0_18px_48px_rgba(0,0,0,0.68),0_0_28px_rgba(253,224,71,0.52),0_0_0_3px_#facc15] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 md:top-[2.5vh] md:right-[1.8vw] md:h-[min(21vh,185px)] md:w-[min(18vw,250px)] md:rounded-[18px] md:border-[8px] md:shadow-[0_18px_44px_rgba(0,0,0,0.65),0_0_0_3px_#2a1409]"
      >
        {/* Summer Vista (Mixed-Up) */}
        <div
          className={`absolute inset-0 transition-opacity duration-700 ${
            skyFixed ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <img
            src={SUMMER_VISTA_SRC}
            alt="Sunny tropical summer beach"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 75% 24%, rgba(254, 240, 138, 0.32), transparent 52%)',
            }}
          />
        </div>

        {/* Winter Starry Aurora Vista (Fixed) */}
        <div
          className={`absolute inset-0 transition-opacity duration-700 ${
            skyFixed ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <img
            src={WINTER_VISTA_SRC}
            alt="Starry winter night with Northern Lights"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div
            className="animate-aurora-shimmer pointer-events-none absolute -inset-4"
            style={{
              background:
                'linear-gradient(112deg, transparent 15%, rgba(52, 211, 153, 0.28) 40%, rgba(167, 139, 250, 0.24) 60%, transparent 85%)',
            }}
          />
        </div>

        {/* Frosted glass rim & wooden cross mullions */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 24px rgba(224, 242, 254, 0.34)',
          }}
        />
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-[8px] -translate-x-1/2 bg-[#4b2814] shadow-[2px_0_6px_rgba(0,0,0,0.45)]" />
        <div className="pointer-events-none absolute inset-x-0 top-[52%] h-[8px] -translate-y-1/2 bg-[#4b2814] shadow-[0_2px_6px_rgba(0,0,0,0.45)]" />
      </button>
    </>
  );
};
