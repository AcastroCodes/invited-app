import { useEffect, useRef, useState } from 'react';
import { hexToRgb } from '../lib/themeStyle';
import type { OrnamentVideoKeyMode } from '../types/invitation';

interface ChromaVideoOrnamentProps {
  src: string;
  keyMode?: OrnamentVideoKeyMode;
  chromaColor?: string;
  similarity?: number; // 0-100
  smoothness?: number; // 0-100
  spill?: number; // 0-100
  speed?: number; // 0.3-2.0
}

/**
 * Renders a looping ornament video with either:
 * - 'chroma': real-time RGB distance chroma key removal on <canvas> (with despill & soft edge)
 * - 'screen': GPU blend-mode knockout for black-background effects (sparkles, petals, smoke)
 * - 'alpha': native WebM alpha-channel transparency
 */
export function ChromaVideoOrnament({
  src,
  keyMode = 'chroma',
  chromaColor = '#00ff00',
  similarity = 38,
  smoothness = 20,
  spill = 40,
  speed = 1,
}: ChromaVideoOrnamentProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [corsBlocked, setCorsBlocked] = useState(false);

  const keyParamsRef = useRef({ chromaColor, similarity, smoothness, spill, speed });
  useEffect(() => {
    keyParamsRef.current = { chromaColor, similarity, smoothness, spill, speed };
    if (videoRef.current) {
      videoRef.current.playbackRate = Math.max(0.25, Math.min(2.5, speed));
    }
  }, [chromaColor, similarity, smoothness, spill, speed]);

  // Reset CORS error state whenever source or mode changes
  useEffect(() => {
    setCorsBlocked(false);
  }, [src, keyMode]);

  useEffect(() => {
    if (keyMode !== 'chroma' || !src) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    let rafId = 0;
    let cancelled = false;

    const processFrame = () => {
      if (cancelled) return;
      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        // Keep processing resolution crisp yet light on mobile CPUs
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
        const targetW = Math.max(1, Math.round(video.videoWidth * scale));
        const targetH = Math.max(1, Math.round(video.videoHeight * scale));

        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        ctx.drawImage(video, 0, 0, targetW, targetH);

        let frame: ImageData;
        try {
          frame = ctx.getImageData(0, 0, targetW, targetH);
        } catch {
          setCorsBlocked(true);
          return;
        }

        const data = frame.data;
        const params = keyParamsRef.current;
        const keyRgb = hexToRgb(params.chromaColor) ?? { r: 0, g: 255, b: 0 };
        const kr = keyRgb.r;
        const kg = keyRgb.g;
        const kb = keyRgb.b;

        // Normalized thresholds (Euclidean RGB distance max ~441.67)
        const sim = (Math.max(1, Math.min(100, params.similarity)) / 100) * 260;
        const smooth = Math.max(2, (Math.max(0, Math.min(100, params.smoothness)) / 100) * 140);
        const spillFactor = Math.max(0, Math.min(100, params.spill)) / 100;

        // Detect dominant channel of the key color for smarter despill
        const isGreenKey = kg > kr + 30 && kg > kb + 30;
        const isBlueKey = kb > kr + 30 && kb > kg + 30;

        for (let i = 0; i < data.length; i += 4) {
          let r = data[i];
          let g = data[i + 1];
          let b = data[i + 2];

          const dr = r - kr;
          const dg = g - kg;
          const db = b - kb;
          const dist = Math.sqrt(dr * dr + dg * dg + db * db);

          if (dist <= sim) {
            data[i + 3] = 0;
          } else if (dist < sim + smooth) {
            const t = (dist - sim) / smooth;
            const alpha = t * t * (3 - 2 * t); // smoothstep edge feather
            data[i + 3] = Math.round(data[i + 3] * alpha);

            if (spillFactor > 0) {
              const despillAmt = (1 - alpha) * spillFactor;
              if (isGreenKey) {
                const maxRb = Math.max(r, b);
                if (g > maxRb) g = Math.round(g - (g - maxRb) * despillAmt);
                data[i + 1] = g;
              } else if (isBlueKey) {
                const maxRg = Math.max(r, g);
                if (b > maxRg) b = Math.round(b - (b - maxRg) * despillAmt);
                data[i + 2] = b;
              }
            }
          } else if (spillFactor > 0.25 && dist < sim + smooth * 2.1) {
            const edge = 1 - (dist - (sim + smooth)) / (smooth * 1.1);
            const despillAmt = edge * spillFactor * 0.45;
            if (isGreenKey) {
              const maxRb = Math.max(r, b);
              if (g > maxRb) data[i + 1] = Math.round(g - (g - maxRb) * despillAmt);
            } else if (isBlueKey) {
              const maxRg = Math.max(r, g);
              if (b > maxRg) data[i + 2] = Math.round(b - (b - maxRg) * despillAmt);
            }
          }
        }

        ctx.putImageData(frame, 0, 0);
      }

      rafId = window.requestAnimationFrame(processFrame);
    };

    const startPlay = () => {
      video.playbackRate = Math.max(0.25, Math.min(2.5, keyParamsRef.current.speed));
      void video.play().catch(() => {
        // Autoplay may be deferred until user gesture
      });
    };

    startPlay();
    rafId = window.requestAnimationFrame(processFrame);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [src, keyMode]);

  if (!src) return null;

  if (keyMode !== 'chroma' || corsBlocked) {
    return (
      <div className="relative w-full">
        <video
          src={src}
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-auto block pointer-events-none"
          style={keyMode === 'screen' ? { mixBlendMode: 'screen' } : undefined}
        />
        {corsBlocked && (
          <p className="mt-1 text-[9px] text-center text-amber-300/90 bg-black/55 rounded px-1.5 py-0.5">
            Este video externo bloquea Chroma Key (CORS). Súbelo como archivo o usa modo Pantalla.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full">
      <video
        ref={videoRef}
        src={src}
        autoPlay
        loop
        muted
        playsInline
        crossOrigin="anonymous"
        className="hidden"
      />
      <canvas
        ref={canvasRef}
        className="w-full h-auto block pointer-events-none"
        aria-hidden="true"
      />
    </div>
  );
}
