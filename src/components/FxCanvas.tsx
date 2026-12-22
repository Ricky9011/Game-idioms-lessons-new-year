import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';

export interface FxCanvasHandle {
  spawnBurst: (x: number, y: number, count?: number) => void;
  launchFireworks: (bursts?: number) => void;
  spawnConfetti: (count?: number) => void;
}

interface SparkleParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  size: number;
  color: string;
}

interface ConfettiParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  w: number;
  h: number;
  color: string;
}

const SPARKLE_POOL_SIZE = 320;
const CONFETTI_POOL_SIZE = 180;
const SPARKLE_COLORS = ['#fef08a', '#ffffff', '#7dd3fc', '#f472b6', '#c084fc'];
const FIREWORK_COLORS = ['#fb7185', '#facc15', '#4ade80', '#38bdf8', '#c084fc', '#fb923c'];
const CONFETTI_COLORS = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#ec4899', '#a855f7'];

export const FxCanvas = React.forwardRef<FxCanvasHandle>((_, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparklesRef = useRef<SparkleParticle[]>(
    Array.from({ length: SPARKLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      decay: 0.025,
      size: 3,
      color: '#fef08a',
    }))
  );
  const sparkleCursorRef = useRef(0);

  const confettiRef = useRef<ConfettiParticle[]>(
    Array.from({ length: CONFETTI_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rot: 0,
      vrot: 0,
      w: 8,
      h: 5,
      color: '#facc15',
    }))
  );
  const confettiCursorRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const emitSparkle = (
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    decay = 0.026
  ) => {
    const pool = sparklesRef.current;
    const slot = pool[sparkleCursorRef.current % SPARKLE_POOL_SIZE];
    sparkleCursorRef.current = (sparkleCursorRef.current + 1) % SPARKLE_POOL_SIZE;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.life = 1;
    slot.decay = decay;
    slot.size = size;
    slot.color = color;
  };

  useImperativeHandle(ref, () => ({
    spawnBurst(x: number, y: number, count = 20) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.4 + Math.random() * 4.5;
        const color = SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)];
        emitSparkle(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          2.2 + Math.random() * 3.4,
          color,
          0.024
        );
      }
    },
    launchFireworks(bursts = 4) {
      for (let b = 0; b < bursts; b++) {
        const timer = window.setTimeout(() => {
          soundEngine.playFirework();
          const cx = window.innerWidth * (0.18 + Math.random() * 0.64);
          const cy = window.innerHeight * (0.12 + Math.random() * 0.34);
          const color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
          for (let i = 0; i < 36; i++) {
            const angle = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.14;
            const speed = 2.0 + Math.random() * 5.0;
            emitSparkle(
              cx,
              cy,
              Math.cos(angle) * speed,
              Math.sin(angle) * speed,
              2.4 + Math.random() * 2.4,
              color,
              0.017
            );
          }
        }, b * 310);
        timersRef.current.push(timer);
      }
    },
    spawnConfetti(count = 80) {
      const pool = confettiRef.current;
      for (let i = 0; i < count; i++) {
        const slot = pool[confettiCursorRef.current % CONFETTI_POOL_SIZE];
        confettiCursorRef.current = (confettiCursorRef.current + 1) % CONFETTI_POOL_SIZE;
        slot.active = true;
        slot.x = Math.random() * window.innerWidth;
        slot.y = -20 - Math.random() * 180;
        slot.vx = (Math.random() - 0.5) * 2.4;
        slot.vy = 2.1 + Math.random() * 3.1;
        slot.rot = Math.random() * 360;
        slot.vrot = (Math.random() - 0.5) * 9;
        slot.w = 7 + Math.random() * 6;
        slot.h = 4 + Math.random() * 4;
        slot.color = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
      }
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    let lastTrail = 0;
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastTrail > 34) {
        lastTrail = now;
        emitSparkle(
          e.clientX,
          e.clientY,
          (Math.random() - 0.5) * 0.9,
          (Math.random() - 0.5) * 0.7 + 0.35,
          2.2 + Math.random() * 2.2,
          Math.random() > 0.38 ? '#fef08a' : '#e0f2fe',
          0.032
        );
      }
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let rafId = 0;
    let lastFrame = performance.now();
    let hadParticlesLastFrame = false;

    const drawFourPointStar = (x: number, y: number, r: number) => {
      const outer = r * 1.45;
      const inner = r * 0.35;
      ctx.beginPath();
      ctx.moveTo(x, y - outer);
      ctx.lineTo(x + inner, y - inner);
      ctx.lineTo(x + outer, y);
      ctx.lineTo(x + inner, y + inner);
      ctx.lineTo(x, y + outer);
      ctx.lineTo(x - inner, y + inner);
      ctx.lineTo(x - outer, y);
      ctx.lineTo(x - inner, y - inner);
      ctx.closePath();
      ctx.fill();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastFrame) / 16.67, 2.2);
      lastFrame = now;

      const sparkles = sparklesRef.current;
      const confetti = confettiRef.current;

      let anyActive = false;
      for (let i = 0; i < SPARKLE_POOL_SIZE; i++) {
        if (sparkles[i].active) {
          anyActive = true;
          break;
        }
      }
      if (!anyActive) {
        for (let i = 0; i < CONFETTI_POOL_SIZE; i++) {
          if (confetti[i].active) {
            anyActive = true;
            break;
          }
        }
      }

      if (!anyActive) {
        if (hadParticlesLastFrame) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          hadParticlesLastFrame = false;
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      hadParticlesLastFrame = true;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < SPARKLE_POOL_SIZE; i++) {
        const s = sparkles[i];
        if (!s.active) continue;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 0.048 * dt;
        s.vx *= 0.988;
        s.life -= s.decay * dt;
        if (s.life <= 0) {
          s.active = false;
          continue;
        }
        ctx.globalAlpha = s.life;
        ctx.fillStyle = s.color;
        drawFourPointStar(s.x, s.y, s.size * s.life);
      }

      for (let i = 0; i < CONFETTI_POOL_SIZE; i++) {
        const c = confetti[i];
        if (!c.active) continue;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.vrot * dt;
        if (c.y > canvas.height + 24) {
          c.active = false;
          continue;
        }
        ctx.save();
        ctx.globalAlpha = 0.92;
        ctx.translate(c.x, c.y);
        ctx.rotate((c.rot * Math.PI) / 180);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.restore();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
    />
  );
});

FxCanvas.displayName = 'FxCanvas';
