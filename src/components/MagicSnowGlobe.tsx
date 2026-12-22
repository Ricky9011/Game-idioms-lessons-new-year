import React, { useEffect, useRef } from 'react';
import { ITEM_IDS, type FixedMap, type ItemId } from '../types/snowGlobe';

interface MagicSnowGlobeProps {
  fixed: FixedMap;
  partyOn: boolean;
  shaking: boolean;
  onToggleItem: (id: ItemId, clientX?: number, clientY?: number) => void;
  sphereRef: React.RefObject<HTMLDivElement | null>;
  snowmanRef: React.RefObject<SVGGElement | null>;
}

interface WeatherParticle {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  depth: number;
  kind: 'bubble' | 'duck' | 'candy';
  hue: string;
}

const PARTICLE_COUNT = 64;
const BUBBLE_COLORS = ['#f472b6', '#38bdf8', '#fde047', '#4ade80', '#c084fc'];

export const MagicSnowGlobe: React.FC<MagicSnowGlobeProps> = ({
  fixed,
  partyOn,
  shaking,
  onToggleItem,
  sphereRef,
  snowmanRef,
}) => {
  const weatherCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const snowFixedRef = useRef<boolean>(fixed[5]);
  const shakingRef = useRef<boolean>(shaking);

  useEffect(() => {
    snowFixedRef.current = fixed[5];
  }, [fixed]);

  useEffect(() => {
    shakingRef.current = shaking;
  }, [shaking]);

  // Pooled zero-GC weather particle animation loop inside the crystal globe
  useEffect(() => {
    const canvas = weatherCanvasRef.current;
    const sphere = sphereRef.current;
    if (!canvas || !sphere) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles: WeatherParticle[] = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
      x: Math.random() * 440,
      y: Math.random() * 440,
      r: 2.1 + Math.random() * 3.8,
      speed: 0.55 + Math.random() * 1.15,
      drift: Math.random() * Math.PI * 2,
      depth: 0.45 + Math.random() * 0.55,
      kind: i % 10 === 0 ? 'duck' : i % 6 === 0 ? 'candy' : 'bubble',
      hue: BUBBLE_COLORS[i % BUBBLE_COLORS.length],
    }));

    const syncSize = () => {
      const rect = sphere.getBoundingClientRect();
      const w = Math.max(220, Math.floor(rect.width));
      const h = Math.max(220, Math.floor(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(sphere);

    let rafId = 0;
    let lastTime = performance.now();

    const drawDuck = (x: number, y: number, scale: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 4, 8, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5, -2.5, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(8.5, -3.5);
      ctx.lineTo(13, -1.8);
      ctx.lineTo(8.5, -0.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(6.2, -3.5, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawCandy = (x: number, y: number, angle: number, color: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-11, -4);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-11, 4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(11, -4);
      ctx.lineTo(6, 0);
      ctx.lineTo(11, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2, -4);
      ctx.lineTo(2, 4);
      ctx.stroke();
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.67, 2.2);
      lastTime = now;

      const gw = canvas.width;
      const gh = canvas.height;
      ctx.clearRect(0, 0, gw, gh);

      const snowMode = snowFixedRef.current;
      const swirlBoost = shakingRef.current ? 3.2 : 1;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particles[i];
        p.drift += 0.028 * dt * swirlBoost;

        if (snowMode) {
          p.y += p.speed * p.depth * 0.92 * dt * swirlBoost;
          p.x += Math.sin(p.drift) * 0.72 * p.depth * dt * swirlBoost;
          if (p.y > gh + 10) {
            p.y = -10;
            p.x = Math.random() * gw;
          }
          if (p.x < -10) p.x = gw + 10;
          if (p.x > gw + 10) p.x = -10;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * p.depth * 0.95, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.55 + p.depth * 0.4).toFixed(2)})`;
          ctx.fill();
        } else {
          p.y -= p.speed * 0.92 * dt * swirlBoost;
          p.x += Math.cos(p.drift) * 0.9 * dt * swirlBoost;
          if (p.y < -22) {
            p.y = gh + 18;
            p.x = Math.random() * gw;
          }
          if (p.x < -20) p.x = gw + 20;
          if (p.x > gw + 20) p.x = -20;

          if (p.kind === 'duck') {
            drawDuck(p.x, p.y, 0.85 + p.depth * 0.25);
          } else if (p.kind === 'candy') {
            drawCandy(p.x, p.y, Math.sin(p.drift) * 0.45, p.hue);
          } else {
            const rad = p.r * 2.15;
            ctx.beginPath();
            ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
            ctx.fill();
            ctx.strokeStyle = p.hue;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(p.x - rad * 0.34, p.y - rad * 0.34, rad * 0.24, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.fill();
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [sphereRef]);

  const handleSvgClick = (id: ItemId) => (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleItem(id, e.clientX, e.clientY);
  };

  const skyFixed = fixed[6];

  return (
    <section
      aria-label="Fluff's Magic Snow Globe"
      data-testid="magic-snow-globe"
      className={`pointer-events-auto relative flex w-[min(78vw,40vh,320px)] flex-col items-center justify-center md:w-[min(60vh,46vw,530px)] ${
        shaking ? 'animate-globe-shake' : ''
      }`}
    >
      {/* Tabletop contact shadow under the ornate pedestal */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-3 h-10 w-[86%] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(10, 4, 2, 0.78) 0%, rgba(10, 4, 2, 0.35) 55%, transparent 78%)',
        }}
      />

      {/* Crystal Sphere Container */}
      <div
        ref={sphereRef}
        className="relative aspect-square w-full overflow-hidden rounded-full transition-shadow duration-700"
        style={{
          backgroundColor: '#122042',
          boxShadow: skyFixed
            ? '0 26px 64px rgba(0,0,0,0.68), 0 0 58px rgba(253, 218, 110, 0.44), 0 0 0 3px rgba(254, 243, 199, 0.65), inset 0 0 48px rgba(255, 232, 165, 0.24)'
            : '0 26px 60px rgba(0,0,0,0.68), 0 0 0 3px rgba(255, 255, 255, 0.28), inset 0 0 46px rgba(186, 230, 253, 0.16)',
        }}
      >
        {/* Inner Atmosphere Sky */}
        <div
          className="absolute inset-0 rounded-full transition-all duration-700"
          style={{
            background: skyFixed
              ? 'radial-gradient(circle at 50% 24%, #1e428f 0%, #0f1f4c 56%, #071029 100%)'
              : 'radial-gradient(circle at 50% 28%, #3c4d7a 0%, #1d2951 60%, #111834 100%)',
          }}
        />

        {/* Subtle Inner Aurora & Stars when Sky (Item 6) is Fixed */}
        <div
          className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
            skyFixed ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div
            className="animate-aurora-shimmer absolute -inset-x-8 top-4 h-40"
            style={{
              background:
                'linear-gradient(110deg, transparent 15%, rgba(52, 211, 153, 0.28) 42%, rgba(167, 139, 250, 0.24) 65%, transparent 88%)',
            }}
          />
        </div>

        {/* Pooled Weather Canvas (Bubbles/Ducks/Candies <-> Snow) */}
        <canvas
          ref={weatherCanvasRef}
          data-testid="globe-weather-canvas"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full rounded-full"
        />

        {/* Painterly 3D-Shaded Interactive Diorama SVG */}
        <svg
          className="absolute inset-0 z-20 h-full w-full"
          viewBox="0 0 420 420"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="snowBankFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#e6f4fe" />
              <stop offset="100%" stopColor="#93c5fd" />
            </linearGradient>
            <linearGradient id="snowBankBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dbeafe" />
              <stop offset="100%" stopColor="#93c5fd" />
            </linearGradient>
            <linearGradient id="greenPine" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="45%" stopColor="#16a34a" />
              <stop offset="100%" stopColor="#0f3f24" />
            </linearGradient>
            <linearGradient id="pinkTree" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#ff74c6" />
              <stop offset="50%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#9d174d" />
            </linearGradient>
            <radialGradient id="snowballGrad" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#e2effd" />
              <stop offset="100%" stopColor="#a7c7e7" />
            </radialGradient>
            <linearGradient id="cottageWall" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#d0834d" />
              <stop offset="55%" stopColor="#a55b2c" />
              <stop offset="100%" stopColor="#6f3616" />
            </linearGradient>
            <linearGradient id="cottageRoof" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
            <radialGradient id="warmWindowGlow" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor="#fffbeb" />
              <stop offset="55%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#f59e0b" />
            </radialGradient>
            <radialGradient id="goldStarGrad" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#fffbeb" />
              <stop offset="50%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#d97706" />
            </radialGradient>
          </defs>

          {/* Twinkling inner stars when Sky is fixed */}
          {skyFixed && (
            <g fill="#fef9c3" opacity="0.88">
              <circle cx="72" cy="78" r="2.2" />
              <circle cx="152" cy="54" r="2.6" />
              <circle cx="242" cy="48" r="2" />
              <circle cx="318" cy="74" r="2.5" />
              <circle cx="352" cy="134" r="1.9" />
              <circle cx="62" cy="148" r="1.9" />
              <circle cx="204" cy="96" r="1.8" />
            </g>
          )}

          {/* ITEM 5 CLICK ZONE: Upper Sky Weather */}
          <rect
            x="0"
            y="0"
            width="420"
            height="240"
            fill="transparent"
            className="cursor-pointer"
            onClick={handleSvgClick(5)}
          >
            <title>Click to fix Weather! (Key 5)</title>
          </rect>

          {/* Distant Snowy Ridge */}
          <path
            d="M 0 308 Q 108 272 222 296 Q 326 270 420 306 L 420 420 L 0 420 Z"
            fill="url(#snowBankBack)"
          />
          {/* Foreground Snowdrift */}
          <path
            d="M 0 330 Q 112 294 218 318 Q 322 292 420 326 L 420 420 L 0 420 Z"
            fill="url(#snowBankFront)"
          />
          <path
            d="M 10 348 Q 158 318 298 342 Q 362 328 418 346 L 420 420 L 0 420 Z"
            fill="#f8fafc"
            opacity="0.85"
          />

          {/* Soft Ground Contact Shadows */}
          <ellipse cx="128" cy="324" rx="54" ry="11" fill="#64748b" opacity="0.22" />
          <ellipse cx="216" cy="330" rx="34" ry="9" fill="#64748b" opacity="0.24" />
          <ellipse cx="306" cy="312" rx="46" ry="10" fill="#64748b" opacity="0.2" />

          {/* ==================== ITEM 4: COZY COTTAGE / UPSIDE-DOWN CACTUS HOUSE ==================== */}
          <g
            id="house-group"
            onClick={handleSvgClick(4)}
            className="cursor-pointer transition-[filter] duration-200 hover:brightness-110"
            style={{
              transformBox: 'fill-box',
              transformOrigin: 'center',
              transition: 'transform 0.9s cubic-bezier(0.34, 1.56, 0.64, 1)',
              transform: fixed[4]
                ? 'translate(0px, 0px) rotate(0deg)'
                : 'translate(-2px, -18px) rotate(172deg)',
            }}
          >
            <title>Click to fix the House! (Key 4)</title>
            {/* Chimney */}
            <rect
              x="318"
              y="212"
              width="19"
              height="32"
              rx="2.5"
              fill="#7c2d12"
              stroke="#431407"
              strokeWidth="1.8"
            />
            <rect x="315" y="210" width="25" height="6" rx="2" fill="#9a3412" />

            {/* Silly Desert Cactus in Chimney (Mixed-Up) */}
            <g className={`swap-layer ${fixed[4] ? 'swap-hidden' : 'swap-visible'}`}>
              <rect
                x="322"
                y="172"
                width="11"
                height="40"
                rx="5.5"
                fill="#22c55e"
                stroke="#15803d"
                strokeWidth="2"
              />
              <path
                d="M 322 194 L 311 194 L 311 182"
                fill="none"
                stroke="#22c55e"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 333 190 L 343 190 L 343 179"
                fill="none"
                stroke="#22c55e"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="327.5" cy="171" r="4.5" fill="#fb7185" />
              <circle cx="327.5" cy="171" r="1.8" fill="#fef08a" />
            </g>

            {/* Warm Chimney Smoke (Fixed) */}
            <g
              className={fixed[4] ? 'animate-smoke-rise opacity-90' : 'opacity-0'}
              style={{ transition: 'opacity 0.5s ease' }}
            >
              <circle cx="327" cy="198" r="6.5" fill="#ffffff" opacity="0.88" />
              <circle cx="336" cy="184" r="8.5" fill="#f1f5f9" opacity="0.78" />
              <circle cx="330" cy="168" r="6" fill="#e2e8f0" opacity="0.68" />
            </g>

            {/* Timber Walls */}
            <rect
              x="264"
              y="248"
              width="84"
              height="62"
              rx="4"
              fill="url(#cottageWall)"
              stroke="#5c2b12"
              strokeWidth="2.2"
            />
            {/* Horizontal log lines */}
            <line x1="266" y1="262" x2="346" y2="262" stroke="#6b3416" strokeWidth="1.2" opacity="0.55" />
            <line x1="266" y1="278" x2="346" y2="278" stroke="#6b3416" strokeWidth="1.2" opacity="0.55" />
            <line x1="266" y1="294" x2="346" y2="294" stroke="#6b3416" strokeWidth="1.2" opacity="0.55" />

            {/* Arched Door */}
            <rect x="297" y="274" width="18" height="36" rx="9" fill="#4a200d" stroke="#2d1206" strokeWidth="1.5" />
            <circle cx="311" cy="292" r="2.4" fill="#fde047" />

            {/* Cozy Windows */}
            <rect
              x="272"
              y="260"
              width="18"
              height="18"
              rx="2.5"
              fill={fixed[4] ? 'url(#warmWindowGlow)' : '#1e293b'}
              stroke="#4a200d"
              strokeWidth="2"
              style={{ transition: 'fill 0.6s ease' }}
            />
            <line x1="281" y1="260" x2="281" y2="278" stroke="#4a200d" strokeWidth="1.6" />
            <line x1="272" y1="269" x2="290" y2="269" stroke="#4a200d" strokeWidth="1.6" />

            <rect
              x="322"
              y="260"
              width="18"
              height="18"
              rx="2.5"
              fill={fixed[4] ? 'url(#warmWindowGlow)' : '#1e293b'}
              stroke="#4a200d"
              strokeWidth="2"
              style={{ transition: 'fill 0.6s ease' }}
            />
            <line x1="331" y1="260" x2="331" y2="278" stroke="#4a200d" strokeWidth="1.6" />
            <line x1="322" y1="269" x2="340" y2="269" stroke="#4a200d" strokeWidth="1.6" />

            {/* Red Snow-Blanketed Roof */}
            <polygon
              points="253,253 306,208 359,253"
              fill="url(#cottageRoof)"
              stroke="#7f1d1d"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M 252 252 Q 278 242 306 210 Q 334 242 360 252"
              fill="none"
              stroke="#ffffff"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M 256 254 Q 280 245 306 214 Q 332 245 356 254"
              fill="none"
              stroke="#dbeafe"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>

          {/* ==================== ITEM 1: PINK BANANA TREE <-> GREEN STAR TREE ==================== */}
          <g
            id="tree-hit"
            onClick={handleSvgClick(1)}
            className="cursor-pointer transition-[filter] duration-200 hover:brightness-110"
          >
            <title>Click to fix the Tree! (Key 1)</title>
            <rect
              x="115"
              y="292"
              width="26"
              height="32"
              rx="4"
              fill="#6b3a1e"
              stroke="#3f1f0e"
              strokeWidth="1.8"
            />

            {/* MIXED-UP: Hot Pink Tree with Bananas, Socks & Winter Boot */}
            <g className={`swap-layer ${fixed[1] ? 'swap-hidden' : 'swap-visible'}`}>
              <polygon
                points="128,202 62,298 194,298"
                fill="url(#pinkTree)"
                stroke="#831843"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <polygon
                points="128,162 74,252 182,252"
                fill="url(#pinkTree)"
                stroke="#831843"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <polygon
                points="128,128 88,206 168,206"
                fill="url(#pinkTree)"
                stroke="#831843"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              {/* Polka dots */}
              <circle cx="99" cy="276" r="6" fill="#fef08a" />
              <circle cx="156" cy="280" r="6.5" fill="#fef08a" />
              <circle cx="128" cy="242" r="5.5" fill="#fef08a" />
              <circle cx="105" cy="222" r="4.8" fill="#fef08a" />
              <circle cx="148" cy="190" r="4.8" fill="#fef08a" />
              {/* Bananas */}
              <path
                d="M 92 252 Q 108 270 124 256 Q 109 258 92 252 Z"
                fill="#facc15"
                stroke="#a16207"
                strokeWidth="1.6"
              />
              <path
                d="M 139 224 Q 155 240 170 226 Q 155 229 139 224 Z"
                fill="#facc15"
                stroke="#a16207"
                strokeWidth="1.6"
              />
              <path
                d="M 108 182 Q 124 196 138 183 Q 124 186 108 182 Z"
                fill="#facc15"
                stroke="#a16207"
                strokeWidth="1.6"
              />
              {/* Silly Striped Socks */}
              <g transform="translate(142, 258) rotate(14)">
                <path
                  d="M 0 0 L 9 0 L 9 15 L 17 15 Q 19 23 11 23 L 0 23 Z"
                  fill="#38bdf8"
                  stroke="#0369a1"
                  strokeWidth="1.6"
                />
                <line x1="0" y1="6" x2="9" y2="6" stroke="#ffffff" strokeWidth="2.4" />
                <line x1="0" y1="12" x2="9" y2="12" stroke="#ffffff" strokeWidth="2.4" />
              </g>
              <g transform="translate(94, 198) rotate(-15)">
                <path
                  d="M 0 0 L 8.5 0 L 8.5 14 L 16 14 Q 18 21 10 21 L 0 21 Z"
                  fill="#4ade80"
                  stroke="#15803d"
                  strokeWidth="1.6"
                />
                <line x1="0" y1="6" x2="8.5" y2="6" stroke="#fde047" strokeWidth="2.4" />
              </g>
              {/* Leather Winter Boot on Top */}
              <g transform="translate(110, 92) rotate(-10)">
                <path
                  d="M 6 4 L 23 4 L 23 25 L 39 27 Q 43 37 33 38 L 6 38 Z"
                  fill="#78350f"
                  stroke="#451a03"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <rect x="4" y="34" width="35" height="4.5" rx="2" fill="#292524" />
                <line x1="16" y1="12" x2="23" y2="12" stroke="#fde68a" strokeWidth="2" />
                <line x1="16" y1="18" x2="23" y2="18" stroke="#fde68a" strokeWidth="2" />
              </g>
            </g>

            {/* FIXED: Lush Green Evergreen Tree with Gold Garland, Glossy Baubles & Golden Star */}
            <g className={`swap-layer ${fixed[1] ? 'swap-visible' : 'swap-hidden'}`}>
              <polygon
                points="128,202 62,298 194,298"
                fill="url(#greenPine)"
                stroke="#0f3f24"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <polygon
                points="128,162 74,252 182,252"
                fill="url(#greenPine)"
                stroke="#0f3f24"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <polygon
                points="128,128 88,206 168,206"
                fill="url(#greenPine)"
                stroke="#0f3f24"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Shimmering Gold Garlands */}
              <path
                d="M 85 272 Q 128 288 171 272"
                fill="none"
                stroke="#fde047"
                strokeWidth="3.5"
                strokeDasharray="6 4"
                strokeLinecap="round"
              />
              <path
                d="M 94 228 Q 128 243 162 228"
                fill="none"
                stroke="#fde047"
                strokeWidth="3"
                strokeDasharray="6 4"
                strokeLinecap="round"
              />
              <path
                d="M 104 186 Q 128 197 152 186"
                fill="none"
                stroke="#fde047"
                strokeWidth="2.5"
                strokeDasharray="5 4"
                strokeLinecap="round"
              />
              {/* Glossy Ornaments with Specular Dots */}
              {[
                { cx: 102, cy: 278, r: 7, fill: '#ef4444' },
                { cx: 154, cy: 280, r: 7, fill: '#3b82f6' },
                { cx: 128, cy: 260, r: 6.5, fill: '#facc15' },
                { cx: 104, cy: 236, r: 6, fill: '#f472b6' },
                { cx: 151, cy: 234, r: 6.5, fill: '#ef4444' },
                { cx: 128, cy: 212, r: 5.8, fill: '#38bdf8' },
                { cx: 115, cy: 184, r: 5.5, fill: '#facc15' },
                { cx: 142, cy: 186, r: 5.5, fill: '#ef4444' },
              ].map((o, idx) => (
                <g key={idx}>
                  <circle cx={o.cx} cy={o.cy} r={o.r} fill={o.fill} stroke="#1e293b" strokeWidth="0.8" />
                  <circle cx={o.cx - o.r * 0.32} cy={o.cy - o.r * 0.32} r={o.r * 0.28} fill="#ffffff" opacity="0.75" />
                </g>
              ))}
              {/* Radiant 3D Golden Star */}
              <polygon
                className="animate-star-pulse"
                points="128,101 134.5,116 151,117 138,128 142.5,144 128,135 113.5,144 118,128 105,117 121.5,116"
                fill="url(#goldStarGrad)"
                stroke="#fffbeb"
                strokeWidth="1.8"
              />
            </g>
          </g>

          {/* ==================== ITEM 2: SNOWMAN (DUCK ON HEAD <-> CARROT & TOP HAT) ==================== */}
          <g
            ref={snowmanRef}
            id="snowman-hit"
            onClick={handleSvgClick(2)}
            className="cursor-pointer transition-[filter] duration-200 hover:brightness-110"
          >
            <title>Click to swap Carrot & Hat! (Key 2)</title>
            {/* Body Snowballs */}
            <circle cx="216" cy="304" r="25" fill="url(#snowballGrad)" stroke="#cbd5e1" strokeWidth="1.6" />
            <path
              d="M 197 272 L 174 256 M 235 272 L 258 256"
              stroke="#6b3e26"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            <circle cx="216" cy="270" r="19" fill="url(#snowballGrad)" stroke="#cbd5e1" strokeWidth="1.6" />
            <circle cx="216" cy="264" r="2.6" fill="#1e293b" />
            <circle cx="216" cy="274" r="2.6" fill="#1e293b" />
            {/* Cozy Striped Scarf */}
            <rect x="199" y="250" width="34" height="7.5" rx="3.7" fill="#dc2626" />
            <rect x="223" y="254" width="7.5" height="17" rx="3" fill="#16a34a" />
            <line x1="223" y1="262" x2="230.5" y2="262" stroke="#fde047" strokeWidth="2" />
            {/* Head */}
            <circle cx="216" cy="239" r="15.5" fill="url(#snowballGrad)" stroke="#cbd5e1" strokeWidth="1.6" />
            <circle cx="210" cy="235" r="2.5" fill="#0f172a" />
            <circle cx="222" cy="235" r="2.5" fill="#0f172a" />
            <circle cx="209.2" cy="234.2" r="0.9" fill="#ffffff" />
            <circle cx="221.2" cy="234.2" r="0.9" fill="#ffffff" />

            {/* MIXED-UP: Rubber Ducky on Head & Sad Face */}
            <g className={`swap-layer ${fixed[2] ? 'swap-hidden' : 'swap-visible'}`}>
              <path
                d="M 210 246 Q 216 241 222 246"
                fill="none"
                stroke="#1e293b"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <g transform="translate(201, 203)">
                <ellipse cx="15" cy="15" rx="11.5" ry="7.2" fill="#facc15" stroke="#ca8a04" strokeWidth="1.5" />
                <circle cx="22" cy="7.5" r="6.2" fill="#facc15" stroke="#ca8a04" strokeWidth="1.5" />
                <polygon points="27,6.5 34,8.5 27,10.5" fill="#f97316" />
                <circle cx="23.2" cy="6" r="1.4" fill="#1e293b" />
                <path d="M 11 14 Q 16 11 20 15" fill="none" stroke="#eab308" strokeWidth="1.8" strokeLinecap="round" />
              </g>
            </g>

            {/* FIXED: Smiling Snowman with Carrot Nose & Red-Banded Top Hat */}
            <g className={`swap-layer ${fixed[2] ? 'swap-visible' : 'swap-hidden'}`}>
              <path
                d="M 209 244 Q 216 251 223 244"
                fill="none"
                stroke="#1e293b"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <polygon points="216,237 236,242 216,244" fill="#f97316" stroke="#c2410c" strokeWidth="1" />
              <rect x="197" y="221" width="38" height="6" rx="2.8" fill="#1e293b" />
              <rect x="203" y="201" width="26" height="21" rx="3" fill="#0f172a" />
              <rect x="203" y="216" width="26" height="5" fill="#ef4444" />
            </g>
          </g>

          {/* ==================== ITEM 3: BEACH PENGUINS <-> WINTER BEANIE PENGUINS ==================== */}
          <g
            id="penguins-hit"
            onClick={handleSvgClick(3)}
            className="cursor-pointer transition-[filter] duration-200 hover:brightness-110"
          >
            <title>Click to fix the Beach Penguins! (Key 3)</title>
            <rect x="138" y="314" width="146" height="56" fill="transparent" />

            {/* MIXED-UP: Sunbathing Penguins with Sunglasses, Floatie & Beach Umbrella */}
            <g className={`swap-layer ${fixed[3] ? 'swap-hidden' : 'swap-visible'}`}>
              {/* Striped Beach Towel */}
              <polygon
                points="152,344 268,344 282,366 138,366"
                fill="#fde047"
                stroke="#f59e0b"
                strokeWidth="1.5"
              />
              <line x1="176" y1="344" x2="168" y2="366" stroke="#ec4899" strokeWidth="8" />
              <line x1="216" y1="344" x2="216" y2="366" stroke="#38bdf8" strokeWidth="8" />
              <line x1="254" y1="344" x2="262" y2="366" stroke="#ec4899" strokeWidth="8" />
              {/* Beach Umbrella */}
              <line x1="254" y1="352" x2="258" y2="294" stroke="#92400e" strokeWidth="3.2" />
              <path d="M 224 300 Q 258 272 292 300 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="1.5" />
              <path d="M 241 299 Q 258 278 275 299 Z" fill="#ffffff" />
              {/* Left Beach Penguin + Pink Floatie */}
              <g transform="translate(166, 304)">
                <ellipse cx="18" cy="28" rx="14.5" ry="18.5" fill="#1e293b" />
                <ellipse cx="18" cy="30" rx="9.5" ry="13.5" fill="#ffffff" />
                <circle cx="18" cy="12" r="11" fill="#1e293b" />
                <polygon points="15,15 21,15 18,20" fill="#f97316" />
                <rect x="8" y="8" width="9" height="6" rx="2" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.3" />
                <rect x="19" y="8" width="9" height="6" rx="2" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.3" />
                <line x1="17" y1="10" x2="19" y2="10" stroke="#38bdf8" strokeWidth="1.6" />
                <ellipse cx="18" cy="34" rx="19.5" ry="8" fill="none" stroke="#f472b6" strokeWidth="7.5" />
                <ellipse cx="18" cy="34" rx="19.5" ry="8" fill="none" stroke="#fbcfe8" strokeWidth="2" strokeDasharray="6 8" />
              </g>
              {/* Right Beach Penguin */}
              <g transform="translate(215, 310)">
                <ellipse cx="16" cy="24" rx="13" ry="16" fill="#1e293b" />
                <ellipse cx="16" cy="26" rx="8.5" ry="11.5" fill="#ffffff" />
                <circle cx="16" cy="10" r="10" fill="#1e293b" />
                <polygon points="13,13 19,13 16,18" fill="#f97316" />
                <rect x="7" y="6" width="8" height="5.5" rx="2" fill="#0f172a" stroke="#facc15" strokeWidth="1.3" />
                <rect x="17" y="6" width="8" height="5.5" rx="2" fill="#0f172a" stroke="#facc15" strokeWidth="1.3" />
                <line x1="15" y1="8" x2="17" y2="8" stroke="#facc15" strokeWidth="1.5" />
              </g>
            </g>

            {/* FIXED: Cozy Winter Penguins in Knit Beanies & Scarves */}
            <g className={`swap-layer ${fixed[3] ? 'swap-visible' : 'swap-hidden'}`}>
              <g
                className={partyOn ? 'animate-penguin-party' : 'animate-penguin-waddle'}
                transform="translate(160, 305)"
              >
                <ellipse cx="18" cy="28" rx="14.5" ry="18.5" fill="#1e293b" />
                <ellipse cx="18" cy="30" rx="9.5" ry="13.5" fill="#ffffff" />
                <circle cx="18" cy="12" r="11" fill="#1e293b" />
                <circle cx="14" cy="11" r="2.2" fill="#ffffff" />
                <circle cx="22" cy="11" r="2.2" fill="#ffffff" />
                <circle cx="14.3" cy="11" r="1" fill="#0f172a" />
                <circle cx="22.3" cy="11" r="1" fill="#0f172a" />
                <polygon points="15,14 21,14 18,19.5" fill="#f97316" />
                <path d="M 8 8 Q 18 -7 28 8 Z" fill="#38bdf8" />
                <rect x="7" y="6" width="22" height="4.5" rx="2.2" fill="#ffffff" />
                <circle cx="18" cy="-2" r="4.2" fill="#ffffff" />
                <rect x="9" y="19" width="18" height="5.5" rx="2.5" fill="#ef4444" />
                <ellipse cx="12" cy="45" rx="5.2" ry="3" fill="#f97316" />
                <ellipse cx="24" cy="45" rx="5.2" ry="3" fill="#f97316" />
              </g>
              <g
                className={partyOn ? 'animate-penguin-party' : 'animate-penguin-waddle'}
                style={{ animationDelay: '0.35s' }}
                transform="translate(216, 310)"
              >
                <ellipse cx="16" cy="24" rx="13" ry="16.5" fill="#1e293b" />
                <ellipse cx="16" cy="26" rx="8.5" ry="11.5" fill="#ffffff" />
                <circle cx="16" cy="10" r="10" fill="#1e293b" />
                <circle cx="12" cy="9" r="2" fill="#ffffff" />
                <circle cx="20" cy="9" r="2" fill="#ffffff" />
                <circle cx="12.3" cy="9" r="0.9" fill="#0f172a" />
                <circle cx="20.3" cy="9" r="0.9" fill="#0f172a" />
                <polygon points="13,12 19,12 16,17.5" fill="#f97316" />
                <path d="M 7 6 Q 16 -8 25 6 Z" fill="#ef4444" />
                <rect x="6" y="4" width="20" height="4.2" rx="2" fill="#fde047" />
                <circle cx="16" cy="-2.5" r="3.8" fill="#fde047" />
                <rect x="8" y="17" width="16" height="4.8" rx="2.2" fill="#22c55e" />
                <ellipse cx="11" cy="39" rx="4.6" ry="2.8" fill="#f97316" />
                <ellipse cx="21" cy="39" rx="4.6" ry="2.8" fill="#f97316" />
              </g>
            </g>
          </g>
        </svg>

        {/* Realistic Curved Crystal Glass Dome Reflection Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at 25% 19%, rgba(255, 255, 255, 0.52) 0%, rgba(255, 255, 255, 0.14) 17%, transparent 36%), radial-gradient(ellipse at 77% 79%, rgba(186, 230, 253, 0.22) 0%, transparent 34%), radial-gradient(ellipse at 14% 72%, rgba(255, 168, 76, 0.16) 0%, transparent 28%), radial-gradient(circle at 50% 50%, transparent 64%, rgba(7, 13, 30, 0.42) 100%)',
            boxShadow: 'inset 0 6px 22px rgba(255, 255, 255, 0.42)',
          }}
        />
      </div>

      {/* Ornate Engraved Mahogany & Antique Brass Musical Base with 6 Golden Progress Stars */}
      <svg
        className="pointer-events-none z-30 -mt-[11%] w-[92%]"
        style={{ filter: 'drop-shadow(0 18px 26px rgba(0, 0, 0, 0.7))' }}
        viewBox="0 0 380 108"
        xmlns="http://www.w3.org/2000/svg"
        aria-label={`Progress: ${ITEM_IDS.filter((id) => fixed[id]).length} of 6 stars lit`}
      >
        <defs>
          <linearGradient id="mahoganyBase" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#3c1e0e" />
            <stop offset="22%" stopColor="#774223" />
            <stop offset="50%" stopColor="#9d5b34" />
            <stop offset="78%" stopColor="#69381d" />
            <stop offset="100%" stopColor="#32170a" />
          </linearGradient>
          <linearGradient id="antiqueGoldRim" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#855a24" />
            <stop offset="30%" stopColor="#f3cf7a" />
            <stop offset="52%" stopColor="#fff3c4" />
            <stop offset="75%" stopColor="#d49e46" />
            <stop offset="100%" stopColor="#6e471a" />
          </linearGradient>
        </defs>

        {/* Brass Collar Rim */}
        <ellipse cx="190" cy="18" rx="135" ry="16" fill="#4f2915" stroke="url(#antiqueGoldRim)" strokeWidth="3" />
        {/* Turned Wooden Pedestal Body */}
        <path
          d="M 55 18 L 30 84 Q 190 109 350 84 L 325 18 Q 190 39 55 18 Z"
          fill="url(#mahoganyBase)"
          stroke="#2a1308"
          strokeWidth="2"
        />
        {/* Decorative Gold Filigree Trim */}
        <path d="M 40 77 Q 190 99 340 77" fill="none" stroke="url(#antiqueGoldRim)" strokeWidth="3.2" />
        <path d="M 53 28 Q 190 48 327 28" fill="none" stroke="#241108" strokeWidth="2.2" />

        {/* Miniature Base Fairy Lights */}
        {[
          { cx: 72, cy: 31, fill: '#fde047' },
          { cx: 111, cy: 36, fill: '#fb7185' },
          { cx: 150, cy: 39, fill: '#4ade80' },
          { cx: 190, cy: 40, fill: '#60a5fa' },
          { cx: 230, cy: 39, fill: '#fde047' },
          { cx: 269, cy: 36, fill: '#f472b6' },
          { cx: 308, cy: 31, fill: '#4ade80' },
        ].map((b, idx) => (
          <circle
            key={idx}
            cx={b.cx}
            cy={b.cy}
            r="4.5"
            fill={b.fill}
            style={{ color: b.fill }}
            className={skyFixed ? 'bulb-fixed' : 'bulb-broken'}
          />
        ))}

        {/* Recessed Brass Star Plaque */}
        <rect
          x="84"
          y="49"
          width="212"
          height="33"
          rx="12"
          fill="#24130a"
          stroke="url(#antiqueGoldRim)"
          strokeWidth="2.2"
        />

        {/* 6 Golden Progress Stars */}
        {ITEM_IDS.map((id, idx) => {
          const cx = 112 + idx * 31;
          const lit = fixed[id];
          return (
            <g key={id}>
              {lit && <circle cx={cx} cy="65" r="12" fill="#facc15" opacity="0.28" />}
              <polygon
                data-testid={`progress-star-${id}`}
                data-lit={lit ? 'true' : 'false'}
                points={`${cx},56.5 ${cx + 2.6},62 ${cx + 8.6},62.6 ${cx + 4},66.6 ${cx + 5.4},72.6 ${cx},69.4 ${cx - 5.4},72.6 ${cx - 4},66.6 ${cx - 8.6},62.6 ${cx - 2.6},62`}
                fill={lit ? '#fde047' : '#4a3525'}
                stroke={lit ? '#fffbeb' : '#856140'}
                strokeWidth="1.5"
                style={{
                  transformBox: 'fill-box',
                  transformOrigin: 'center',
                  transform: lit ? 'scale(1.22)' : 'scale(1)',
                  transition: 'all 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)',
                }}
              />
            </g>
          );
        })}
      </svg>
    </section>
  );
};
