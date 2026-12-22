import { useEffect, useRef } from 'react';
import { hexToRgb } from '../lib/themeStyle';
import type { ParticleDirection, ParticleLayer, ParticlePreset } from '../types/invitation';

export interface ParticleCanvasProps {
  preset: ParticlePreset;
  density: number; // 0-100
  speed: number; // 0.2-2.5
  color: string;
  secondaryColor?: string;
  sizeMultiplier?: number; // 0.5-2.0
  opacityPercent?: number; // 10-100
  direction?: ParticleDirection;
  layer?: ParticleLayer;
  interactive?: boolean;
  burstTrigger?: number;
  parallaxX?: number; // -1 to 1
  parallaxY?: number; // -1 to 1
}

type ParticleKind =
  | 'dust'
  | 'seed'
  | 'petal'
  | 'sparkle'
  | 'bokeh'
  | 'firefly'
  | 'confetti'
  | 'snow';

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  tiltPhase: number;
  vTilt: number;
  alpha: number;
  phase: number;
  depthFactor: number;
  colorVariant: 0 | 1;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  shape: 'dot' | 'star' | 'rect';
  colorVariant: 0 | 1;
}

function getDirectionalVelocity(
  kind: ParticleKind,
  direction: ParticleDirection,
  baseVx: number,
  baseVy: number
): { vx: number; vy: number } {
  if (direction === 'default') return { vx: baseVx, vy: baseVy };
  const mag = Math.max(0.24, Math.hypot(baseVx, baseVy));
  switch (direction) {
    case 'up':
      return { vx: baseVx * 0.4, vy: -Math.abs(baseVy || mag) };
    case 'down':
      return { vx: baseVx * 0.4, vy: Math.abs(baseVy || mag) };
    case 'drift':
      return { vx: Math.abs(baseVx) + 0.36, vy: baseVy * 0.28 };
    default:
      return { vx: baseVx, vy: baseVy };
  }
}

/**
 * GPU-light <canvas> particle overlay with pointer-events: none.
 * Live slider updates read from refs so particles never reset or jump.
 */
export function ParticleCanvas({
  preset,
  density,
  speed,
  color,
  secondaryColor = '#f4e7bd',
  sizeMultiplier = 1,
  opacityPercent = 100,
  direction = 'default',
  layer = 'front',
  interactive = true,
  burstTrigger = 0,
  parallaxX = 0,
  parallaxY = 0,
}: ParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const parallaxRef = useRef({ x: parallaxX, y: parallaxY });
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const livePropsRef = useRef({
    speed,
    color,
    secondaryColor,
    sizeMultiplier,
    opacityPercent,
    direction,
    interactive,
  });
  const burstRef = useRef<BurstParticle[]>([]);
  const lastBurstRef = useRef<number>(burstTrigger);
  const sizeRef = useRef({ w: 1080, h: 1920 });

  useEffect(() => {
    parallaxRef.current = { x: parallaxX, y: parallaxY };
  }, [parallaxX, parallaxY]);

  useEffect(() => {
    livePropsRef.current = {
      speed,
      color,
      secondaryColor,
      sizeMultiplier,
      opacityPercent,
      direction,
      interactive,
    };
  }, [speed, color, secondaryColor, sizeMultiplier, opacityPercent, direction, interactive]);

  // Trigger celebratory burst from the center when burstTrigger increments
  useEffect(() => {
    if (burstTrigger === lastBurstRef.current) return;
    lastBurstRef.current = burstTrigger;
    if (burstTrigger === 0) return;

    const { w, h } = sizeRef.current;
    const cx = w * 0.5;
    const cy = h * 0.48;
    const count = 42;
    const shapes: BurstParticle['shape'][] = ['star', 'rect', 'dot'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 2.6 + Math.random() * 5.4;
      burstRef.current.push({
        x: cx + (Math.random() - 0.5) * 18,
        y: cy + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 1.4,
        size: 3 + Math.random() * 5,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.18,
        life: 0,
        maxLife: 70 + Math.random() * 55,
        shape: shapes[i % shapes.length],
        colorVariant: i % 2 === 0 ? 0 : 1,
      });
    }
  }, [burstTrigger]);

  // Lightweight window pointer listener for gentle particle breeze
  useEffect(() => {
    if (!interactive) {
      pointerRef.current.active = false;
      return;
    }
    const handleMove = (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        pointerRef.current = {
          x: clientX - rect.left,
          y: clientY - rect.top,
          active: true,
        };
      } else {
        pointerRef.current.active = false;
      }
    };
    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) handleMove(t.clientX, t.clientY);
    };
    const onLeave = () => {
      pointerRef.current.active = false;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('touchend', onLeave, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('touchend', onLeave);
    };
  }, [interactive]);

  useEffect(() => {
    const shouldRenderPool = preset !== 'none' && density > 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = canvas.clientWidth || 1080;
    let height = canvas.clientHeight || 1920;
    sizeRef.current = { w: width, h: height };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      sizeRef.current = { w: width, h: height };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const particles: Particle[] = [];
    const ratio = density / 100;

    if (shouldRenderPool) {
      const pushDust = (count: number) => {
        for (let i = 0; i < count; i++) {
          particles.push({
            kind: 'dust',
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.35) * 0.25,
            vy: -0.18 - Math.random() * 0.3,
            size: 1.0 + Math.random() * 2.1,
            rotation: 0,
            vRot: 0,
            tiltPhase: 0,
            vTilt: 0,
            alpha: 0.2 + Math.random() * 0.54,
            phase: Math.random() * Math.PI * 2,
            depthFactor: 0.2 + Math.random() * 0.9,
            colorVariant: i % 3 === 0 ? 1 : 0,
          });
        }
      };

      if (preset === 'dandelion') {
        pushDust(Math.max(8, Math.round(ratio * 40)));
        const seedCount = Math.max(3, Math.round(ratio * 8));
        for (let i = 0; i < seedCount; i++) {
          particles.push({
            kind: 'seed',
            x: Math.random() * width,
            y: Math.random() * height,
            vx: 0.28 + Math.random() * 0.38,
            vy: -0.14 - Math.random() * 0.26,
            size: 10 + Math.random() * 10,
            rotation: -0.4 + Math.random() * 0.8,
            vRot: (Math.random() - 0.5) * 0.008,
            tiltPhase: Math.random() * Math.PI * 2,
            vTilt: 0.015,
            alpha: 0.4 + Math.random() * 0.44,
            phase: Math.random() * Math.PI * 2,
            depthFactor: 0.5 + Math.random() * 0.9,
            colorVariant: 1,
          });
        }
      } else if (preset === 'gold_dust') {
        pushDust(Math.max(12, Math.round(ratio * 58)));
      } else if (preset === 'petals') {
        pushDust(Math.max(4, Math.round(ratio * 16)));
        const petalCount = Math.max(7, Math.round(ratio * 20));
        for (let i = 0; i < petalCount; i++) {
          particles.push({
            kind: 'petal',
            x: Math.random() * width,
            y: Math.random() * height,
            vx: -0.22 + Math.random() * 0.44,
            vy: 0.24 + Math.random() * 0.42,
            size: 6 + Math.random() * 7.5,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.02,
            tiltPhase: Math.random() * Math.PI * 2,
            vTilt: 0.022 + Math.random() * 0.022,
            alpha: 0.3 + Math.random() * 0.42,
            phase: Math.random() * Math.PI * 2,
            depthFactor: 0.4 + Math.random() * 0.9,
            colorVariant: i % 2 === 0 ? 1 : 0,
          });
        }
      } else if (preset === 'sparkles') {
        pushDust(Math.max(6, Math.round(ratio * 20)));
        const count = Math.max(10, Math.round(ratio * 28));
        for (let i = 0; i < count; i++) {
          particles.push({
            kind: 'sparkle',
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.08,
            vy: -0.05 - Math.random() * 0.14,
            size: 4 + Math.random() * 6.5,
            rotation: Math.random() * 0.3,
            vRot: (Math.random() - 0.5) * 0.008,
            tiltPhase: Math.random() * Math.PI * 2,
            vTilt: 0.03 + Math.random() * 0.03,
            alpha: 0.35 + Math.random() * 0.6,
            phase: Math.random() * Math.PI * 2,
            depthFactor: 0.3 + Math.random() * 0.85,
            colorVariant: i % 2 === 0 ? 1 : 0,
          });
        }
      } else if (preset === 'bokeh') {
        const count = Math.max(6, Math.round(ratio * 16));
        for (let i = 0; i < count; i++) {
          particles.push({
            kind: 'bokeh',
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.16,
            vy: -0.08 - Math.random() * 0.16,
            size: 22 + Math.random() * 44,
            rotation: 0,
            vRot: 0,
            tiltPhase: 0,
            vTilt: 0,
            alpha: 0.06 + Math.random() * 0.14,
            phase: Math.random() * Math.PI * 2,
            depthFactor: 0.18 + Math.random() * 0.5,
            colorVariant: i % 2 === 0 ? 0 : 1,
          });
        }
      } else if (preset === 'fireflies') {
        const count = Math.max(10, Math.round(ratio * 26));
        for (let i = 0; i < count; i++) {
          particles.push({
            kind: 'firefly',
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.45,
            vy: (Math.random() - 0.5) * 0.35,
            size: 2.2 + Math.random() * 2.8,
            rotation: 0,
            vRot: 0,
            tiltPhase: Math.random() * Math.PI * 2,
            vTilt: 0.02 + Math.random() * 0.025,
            alpha: 0.25 + Math.random() * 0.65,
            phase: Math.random() * Math.PI * 2,
            depthFactor: 0.4 + Math.random() * 0.9,
            colorVariant: i % 3 === 0 ? 1 : 0,
          });
        }
      } else if (preset === 'confetti') {
        const count = Math.max(14, Math.round(ratio * 34));
        for (let i = 0; i < count; i++) {
          particles.push({
            kind: 'confetti',
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.42,
            vy: 0.42 + Math.random() * 0.58,
            size: 4.5 + Math.random() * 4.5,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.055,
            tiltPhase: Math.random() * Math.PI * 2,
            vTilt: 0.05 + Math.random() * 0.05,
            alpha: 0.48 + Math.random() * 0.42,
            phase: Math.random() * Math.PI * 2,
            depthFactor: 0.45 + Math.random() * 0.95,
            colorVariant: i % 2 === 0 ? 0 : 1,
          });
        }
      } else if (preset === 'snow') {
        const count = Math.max(18, Math.round(ratio * 60));
        for (let i = 0; i < count; i++) {
          particles.push({
            kind: 'snow',
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.22,
            vy: 0.28 + Math.random() * 0.56,
            size: 1.4 + Math.random() * 3.4,
            rotation: 0,
            vRot: 0,
            tiltPhase: 0,
            vTilt: 0,
            alpha: 0.35 + Math.random() * 0.55,
            phase: Math.random() * Math.PI * 2,
            depthFactor: 0.25 + Math.random() * 1.0,
            colorVariant: i % 3 === 0 ? 1 : 0,
          });
        }
      }
    }

    const drawSeed = (
      p: Particle,
      drawX: number,
      drawY: number,
      scale: number,
      primary: string,
      secondary: string,
      opacityMul: number
    ) => {
      const s = p.size * scale;
      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.rotate(p.rotation + Math.sin(p.phase) * 0.14);
      ctx.strokeStyle = secondary;
      ctx.globalAlpha = p.alpha * opacityMul;
      ctx.lineWidth = Math.max(0.7, 0.85 * scale);
      ctx.beginPath();
      ctx.moveTo(-s * 0.38, s * 0.7);
      ctx.quadraticCurveTo(-s * 0.1, s * 0.3, 0, 0);
      ctx.stroke();
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.ellipse(-s * 0.4, s * 0.72, 1.3 * scale, 2.5 * scale, 0.5, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 7; i++) {
        const angle = -Math.PI * 0.95 + (i / 6) * Math.PI * 0.88;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * s * 0.65, Math.sin(angle) * s * 0.65);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawPetal = (
      p: Particle,
      drawX: number,
      drawY: number,
      scale: number,
      fillHex: string,
      opacityMul: number
    ) => {
      const s = p.size * scale;
      const tumble = Math.cos(p.tiltPhase);
      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.rotate(p.rotation);
      ctx.scale(Math.max(0.26, Math.abs(tumble)), 1);
      ctx.fillStyle = fillHex;
      ctx.globalAlpha = p.alpha * opacityMul * (0.72 + Math.abs(tumble) * 0.28);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.95);
      ctx.bezierCurveTo(s * 0.78, -s * 0.6, s * 0.82, s * 0.48, 0, s * 0.92);
      ctx.bezierCurveTo(-s * 0.62, s * 0.52, -s * 0.76, -s * 0.46, 0, -s * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawFourPointStar = (
      x: number,
      y: number,
      r: number,
      rotation: number,
      fillHex: string,
      alpha: number
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.fillStyle = fillHex;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const radius = i % 2 === 0 ? r : r * 0.2;
        const angle = (i * Math.PI) / 4;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawFrame = (timeMs: number) => {
      ctx.clearRect(0, 0, width, height);
      const lp = livePropsRef.current;
      const spd = lp.speed;
      const scale = lp.sizeMultiplier;
      const opacityMul = Math.max(0.05, Math.min(1, lp.opacityPercent / 100));
      const primaryRgb = hexToRgb(lp.color) ?? { r: 217, g: 192, b: 120 };
      const secondaryRgb = hexToRgb(lp.secondaryColor) ?? { r: 244, g: 231, b: 189 };
      const zeroPrimary = `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0)`;
      const zeroSecondary = `rgba(${secondaryRgb.r}, ${secondaryRgb.g}, ${secondaryRgb.b}, 0)`;

      const px = parallaxRef.current.x * 16;
      const py = parallaxRef.current.y * 12;
      const ptr = pointerRef.current;

      for (const p of particles) {
        if (!prefersReduced) {
          p.phase += 0.015 * spd;
          p.tiltPhase += p.vTilt * spd;
          const vel = getDirectionalVelocity(p.kind, lp.direction, p.vx, p.vy);
          const swayX =
            p.kind === 'firefly'
              ? Math.sin(p.phase * 1.3) * 0.42
              : Math.sin(p.phase) * 0.16;
          const swayY =
            p.kind === 'firefly'
              ? Math.cos(p.phase * 0.9) * 0.34
              : Math.cos(p.phase * 0.7) * 0.06;

          p.x += (vel.vx + swayX) * spd;
          p.y += (vel.vy + swayY) * spd;
          p.rotation += p.vRot * spd;

          // Subtle breeze pushing particles away from cursor/touch
          if (lp.interactive && ptr.active) {
            const dx = p.x - ptr.x;
            const dy = p.y - ptr.y;
            const distSq = dx * dx + dy * dy;
            const radius = 92;
            if (distSq > 4 && distSq < radius * radius) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / radius) * 0.85 * p.depthFactor;
              p.x += (dx / dist) * force;
              p.y += (dy / dist) * force;
            }
          }

          const pad = p.kind === 'bokeh' ? p.size * scale + 20 : 38;
          if (p.x > width + pad) p.x = -pad * 0.7;
          if (p.x < -pad) p.x = width + pad * 0.7;
          if (p.y < -pad) p.y = height + pad * 0.7;
          if (p.y > height + pad) p.y = -pad * 0.7;
        }

        const drawX = p.x + px * p.depthFactor;
        const drawY = p.y + py * p.depthFactor;
        const fillHex = p.colorVariant === 1 ? lp.secondaryColor : lp.color;

        if (p.kind === 'dust') {
          const twinkle = 0.7 + Math.sin(timeMs * 0.002 + p.phase) * 0.3;
          const r = p.size * scale * (0.85 + twinkle * 0.2);
          ctx.save();
          ctx.globalAlpha = p.alpha * twinkle * opacityMul;
          const grad = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, r * 3.1);
          grad.addColorStop(0, lp.secondaryColor);
          grad.addColorStop(0.45, lp.color);
          grad.addColorStop(1, zeroPrimary);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(drawX, drawY, r * 3.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.kind === 'seed') {
          drawSeed(p, drawX, drawY, scale, lp.color, lp.secondaryColor, opacityMul);
        } else if (p.kind === 'petal') {
          drawPetal(p, drawX, drawY, scale, fillHex, opacityMul);
        } else if (p.kind === 'sparkle') {
          const pulse = Math.max(0.08, 0.5 + Math.sin(timeMs * 0.0032 + p.phase * 2) * 0.5);
          const r = p.size * scale * (0.55 + pulse * 0.65);
          drawFourPointStar(drawX, drawY, r, p.rotation, fillHex, p.alpha * pulse * opacityMul);
        } else if (p.kind === 'bokeh') {
          const breathe = 0.88 + Math.sin(timeMs * 0.001 + p.phase) * 0.12;
          const r = p.size * scale * breathe;
          const zero = p.colorVariant === 1 ? zeroSecondary : zeroPrimary;
          ctx.save();
          ctx.globalAlpha = p.alpha * opacityMul;
          const grad = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, r);
          grad.addColorStop(0, fillHex);
          grad.addColorStop(0.55, fillHex);
          grad.addColorStop(1, zero);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(drawX, drawY, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.kind === 'firefly') {
          const glow = Math.pow(0.5 + Math.sin(p.tiltPhase) * 0.5, 1.5);
          const r = p.size * scale * (0.85 + glow * 0.45);
          ctx.save();
          ctx.globalAlpha = Math.max(0.08, p.alpha * glow) * opacityMul;
          const grad = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, r * 4.2);
          grad.addColorStop(0, lp.secondaryColor);
          grad.addColorStop(0.35, lp.color);
          grad.addColorStop(1, zeroPrimary);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(drawX, drawY, r * 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.kind === 'confetti') {
          const s = p.size * scale;
          const flip = Math.cos(p.tiltPhase);
          ctx.save();
          ctx.translate(drawX, drawY);
          ctx.rotate(p.rotation);
          ctx.scale(1, Math.max(0.18, Math.abs(flip)));
          ctx.fillStyle = fillHex;
          ctx.globalAlpha = p.alpha * opacityMul;
          ctx.fillRect(-s * 0.65, -s * 0.34, s * 1.3, s * 0.68);
          ctx.restore();
        } else if (p.kind === 'snow') {
          const r = p.size * scale;
          ctx.save();
          ctx.globalAlpha = p.alpha * opacityMul;
          const grad = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, r * 1.8);
          grad.addColorStop(0, fillHex);
          grad.addColorStop(0.65, fillHex);
          grad.addColorStop(1, p.colorVariant === 1 ? zeroSecondary : zeroPrimary);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(drawX, drawY, r * 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Render active celebratory burst particles
      const burst = burstRef.current;
      if (burst.length > 0) {
        for (let i = burst.length - 1; i >= 0; i--) {
          const b = burst[i];
          b.life += 1;
          if (b.life >= b.maxLife) {
            burst.splice(i, 1);
            continue;
          }
          b.vx *= 0.965;
          b.vy = b.vy * 0.965 + 0.065;
          b.x += b.vx;
          b.y += b.vy;
          b.rotation += b.vRot;
          const fade = 1 - b.life / b.maxLife;
          const fillHex = b.colorVariant === 1 ? lp.secondaryColor : lp.color;
          if (b.shape === 'star') {
            drawFourPointStar(b.x, b.y, b.size * 1.2 * scale, b.rotation, fillHex, fade * 0.95);
          } else if (b.shape === 'rect') {
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.rotation);
            ctx.fillStyle = fillHex;
            ctx.globalAlpha = fade * 0.9;
            ctx.fillRect(-b.size * 0.65, -b.size * 0.35, b.size * 1.3, b.size * 0.7);
            ctx.restore();
          } else {
            ctx.save();
            ctx.fillStyle = fillHex;
            ctx.globalAlpha = fade * 0.85;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.size * 0.52, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      if (!prefersReduced || burst.length > 0) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [preset, density, burstTrigger > 0 ? 1 : 0]);

  if ((preset === 'none' || density <= 0) && burstTrigger === 0) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ zIndex: layer === 'back' ? 3 : 18 }}
      aria-hidden="true"
    />
  );
}
