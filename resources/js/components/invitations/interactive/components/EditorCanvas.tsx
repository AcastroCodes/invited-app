import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Eye, EyeOff, Grid, Move3d, Play } from 'lucide-react';
import type {
  CanvasConfig,
  InvitationElement,
  InvitationScene,
  ThemeConfig,
} from '../types/invitation';
import { getTextureOverlayStyle, hexToRgb, resolveBackgroundStyles } from '../lib/themeStyle';
import { getEditorPreviewStyle } from '../lib/transitions';
import { BackgroundVideoLayer } from './BackgroundVideoLayer';
import { ParticleCanvas } from './ParticleCanvas';
import { SceneElementView } from './SceneElementView';

interface EditorCanvasProps {
  canvas: CanvasConfig;
  theme: ThemeConfig;
  scene: InvitationScene;
  selectedElementId: string | null;
  onSelectElement: (id: string | null) => void;
  onMoveElement: (id: string, x: number, y: number) => void;
  transitionTrigger: number;
  onPreviewTransition: () => void;
  simulatedTilt?: { x: number; y: number } | null;
}

export function EditorCanvas({
  canvas,
  theme,
  scene,
  selectedElementId,
  onSelectElement,
  onMoveElement,
  transitionTrigger,
  onPreviewTransition,
  simulatedTilt = null,
}: EditorCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [zoomMode, setZoomMode] = useState<'fit' | '75' | '100' | 'custom'>('fit');

  useEffect(() => {
    const onFocus = (e: Event) => {
      const id = (e as CustomEvent)?.detail?.id;
      setZoomMode('100');
      if (id) {
        setTimeout(() => {
          const node = document.querySelector(`[data-element-id="${id}"]`);
          node?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        }, 80);
      }
    };
    window.addEventListener('editor-focus-element', onFocus);
    return () => window.removeEventListener('editor-focus-element', onFocus);
  }, []);

  useEffect(() => {
    if (zoomMode === 'fit' || !selectedElementId) return;
    const timer = setTimeout(() => {
      const node = document.querySelector(`[data-element-id="${selectedElementId}"]`);
      node?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    }, 60);
    return () => clearTimeout(timer);
  }, [selectedElementId, zoomMode]);
  const [customZoomPct, setCustomZoomPct] = useState<number>(75);
  const [fitScale, setFitScale] = useState(0.76);
  const [showSafeAreas, setShowSafeAreas] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [previewParallax, setPreviewParallax] = useState(true);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [animatingTransition, setAnimatingTransition] = useState(false);

  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const suppressBackgroundClickRef = useRef(false);

  useEffect(() => {
    const updateFit = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const sX = (rect.width - 64) / canvas.width;
      const sY = (rect.height - 96) / canvas.height;
      setFitScale(Math.max(0.2, Math.min(sX, sY, 0.96) * 0.88));
    };
    updateFit();
    const ro = new ResizeObserver(updateFit);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [canvas.width, canvas.height]);

  const prevSceneIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (prevSceneIdRef.current === null) {
      prevSceneIdRef.current = scene.id;
      return;
    }
    if (prevSceneIdRef.current !== scene.id) {
      prevSceneIdRef.current = scene.id;
      setAnimatingTransition(true);
      const t = window.setTimeout(
        () => setAnimatingTransition(false),
        Math.max(200, (scene.camera?.durationMs ?? 700) + 100),
      );
      return () => window.clearTimeout(t);
    }
  }, [scene.id, scene.camera?.durationMs]);

  useEffect(() => {
    if (transitionTrigger === 0) return;
    setAnimatingTransition(true);
    const t = window.setTimeout(() => setAnimatingTransition(false), scene.camera.durationMs + 100);
    return () => window.clearTimeout(t);
  }, [transitionTrigger, scene.camera.durationMs]);

  const activeScale =
    zoomMode === 'fit'
      ? fitScale
      : zoomMode === '75'
      ? 0.75
      : zoomMode === '100'
      ? 1
      : customZoomPct / 100;

  const handleElementPointerDown = (
    e: ReactPointerEvent<HTMLDivElement>,
    el: InvitationElement
  ) => {
    e.stopPropagation();
    suppressBackgroundClickRef.current = true;
    onSelectElement(el.id);
    dragRef.current = {
      id: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handleCanvasPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current && frameRef.current) {
      const { id, startX, startY, origX, origY } = dragRef.current;
      const dxPx = (e.clientX - startX) / activeScale;
      const dyPx = (e.clientY - startY) / activeScale;
      const nextX = Number(Math.max(0, Math.min(100, origX + (dxPx / canvas.width) * 100)).toFixed(1));
      const nextY = Number(Math.max(0, Math.min(100, origY + (dyPx / canvas.height) * 100)).toFixed(1));
      onMoveElement(id, nextX, nextY);
      return;
    }

    if (previewParallax && frameRef.current) {
      const rect = frameRef.current.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      setParallax({
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      });
    }
  };

  const handleCanvasPointerUp = () => {
    dragRef.current = null;
    window.setTimeout(() => {
      suppressBackgroundClickRef.current = false;
    }, 0);
  };

  const handleBackgroundClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (suppressBackgroundClickRef.current) {
      suppressBackgroundClickRef.current = false;
      return;
    }
    if (e.target === e.currentTarget) {
      onSelectElement(null);
    }
  };

  const effectiveParallax = simulatedTilt ?? (previewParallax ? parallax : { x: 0, y: 0 });
  const tiltStrength = theme.parallaxStrength / 100;
  const cam = scene.camera;
  const restStageTransform = `rotateY(${(effectiveParallax.x * 5 * tiltStrength).toFixed(2)}deg) rotateX(${(-effectiveParallax.y * 4 * tiltStrength).toFixed(2)}deg)`;
  const bg = resolveBackgroundStyles(theme, scene);
  const textureStyle = getTextureOverlayStyle(theme.texturePreset, bg.isLight);
  const accentRgb = hexToRgb(theme.accentColor) ?? { r: 232, g: 212, b: 147 };
  const glowAlpha = ((theme.ambientGlowOpacity ?? 55) / 100) * 0.14;
  const vignetteRgba = bg.isLight
    ? `rgba(40, 32, 24, ${theme.vignetteOpacity})`
    : `rgba(4, 10, 8, ${theme.vignetteOpacity})`;

  return (
    <div
      ref={containerRef}
      className="relative flex-1 flex flex-col overflow-hidden bg-[#0b0f0e]"
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={handleCanvasPointerUp}
      onPointerLeave={() => {
        dragRef.current = null;
        setParallax({ x: 0, y: 0 });
      }}
      onClick={handleBackgroundClick}
    >
      {/* Quiet Canvas Toolbar (Arriba fijo) */}
      <div className="shrink-0 pt-2.5 pb-1.5 z-30 flex justify-center">
        <div
          className="h-9 flex items-center gap-1 px-2 py-1 rounded-md border border-[#d9c078]/15 bg-[#121917]/95 backdrop-blur-md text-[11px] shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
        <span className="px-2 text-[#9eb0a9] tabular-nums whitespace-nowrap">
          1080 × 1920
        </span>
        <span className="h-3.5 w-px bg-[#d9c078]/15" aria-hidden="true" />
        <button
          type="button"
          onClick={() => setShowSafeAreas((v) => !v)}
          className={`h-7 px-2.5 rounded flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
            showSafeAreas ? 'bg-[#d9c078]/15 text-[#ebd798]' : 'text-[#9eb0a9] hover:text-[#f4efe2]'
          }`}
          title="Mostrar zonas seguras móviles"
        >
          {showSafeAreas ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
          Zonas seguras
        </button>
        <button
          type="button"
          onClick={() => setShowGrid((v) => !v)}
          className={`h-7 px-2.5 rounded flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
            showGrid ? 'bg-[#d9c078]/15 text-[#ebd798]' : 'text-[#9eb0a9] hover:text-[#f4efe2]'
          }`}
          title="Cuadrícula de alineación"
        >
          <Grid className="w-3 h-3" />
          Grilla
        </button>
        <button
          type="button"
          onClick={() => setPreviewParallax((v) => !v)}
          className={`h-7 px-2.5 rounded flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
            previewParallax ? 'bg-[#d9c078]/15 text-[#ebd798]' : 'text-[#9eb0a9] hover:text-[#f4efe2]'
          }`}
          title="Probar paralaje con cursor"
        >
          <Move3d className="w-3 h-3" />
          Paralaje
        </button>
        <span className="h-3.5 w-px bg-[#d9c078]/15" aria-hidden="true" />
        <button
          type="button"
          onClick={onPreviewTransition}
          className="h-7 px-2.5 rounded flex items-center gap-1.5 text-[#ebd798] hover:bg-[#d9c078]/15 transition-colors whitespace-nowrap cursor-pointer"
          title="Previsualizar transición de cámara"
        >
          <Play className="w-3 h-3" />
          Cámara
        </button>
        <span className="h-3.5 w-px bg-[#d9c078]/15" aria-hidden="true" />
        <div className="flex items-center gap-0.5">
          {(['fit', '75', '100'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setZoomMode(m);
                if (m === '75') setCustomZoomPct(75);
                if (m === '100') setCustomZoomPct(100);
              }}
              className={`h-7 px-2 rounded text-[10px] tabular-nums transition-colors cursor-pointer ${
                zoomMode === m
                  ? 'bg-[#d9c078]/20 text-[#f3e3b0]'
                  : 'text-[#8ea099] hover:text-[#f4efe2]'
              }`}
            >
              {m === 'fit' ? 'Ajustar' : `${m}%`}
            </button>
          ))}
          <div className="flex items-center h-7 rounded border border-[#d9c078]/20 ml-1 overflow-hidden">
            <button
              type="button"
              onClick={() => {
                const base = zoomMode === 'fit' ? Math.round(fitScale * 100) : customZoomPct;
                setCustomZoomPct(Math.max(20, base - 5));
                setZoomMode('custom');
              }}
              className="px-1.5 h-full text-[11px] font-bold text-[#8ea099] hover:text-[#f4efe2] cursor-pointer"
              title="Reducir zoom"
            >
              -
            </button>
            <input
              type="number"
              min={20}
              max={150}
              value={zoomMode === 'fit' ? Math.round(fitScale * 100) : zoomMode === '75' ? 75 : zoomMode === '100' ? 100 : customZoomPct}
              onChange={(e) => {
                const val = Math.min(150, Math.max(20, Number(e.target.value) || 20));
                setCustomZoomPct(val);
                setZoomMode('custom');
              }}
              className="w-10 h-full text-center bg-transparent outline-none text-[10px] font-bold tabular-nums text-[#f4efe2] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <span className="text-[9px] text-[#8ea099] pr-1">%</span>
            <button
              type="button"
              onClick={() => {
                const base = zoomMode === 'fit' ? Math.round(fitScale * 100) : customZoomPct;
                setCustomZoomPct(Math.min(150, base + 5));
                setZoomMode('custom');
              }}
              className="px-1.5 h-full text-[11px] font-bold text-[#8ea099] hover:text-[#f4efe2] cursor-pointer"
              title="Aumentar zoom"
            >
              +
            </button>
          </div>
        </div>
        </div>
      </div>

      {/* Centro: Área con scroll y zoom solo para la invitación */}
      <div
        className={`flex-1 min-h-0 w-full flex relative p-4 ${
          zoomMode === 'fit' ? 'overflow-hidden items-center justify-center' : 'overflow-auto'
        }`}
      >
        {/* Subtle ambient background dots */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: 'radial-gradient(rgba(217,192,120,0.35) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Base 390x844 Mobile Frame */}
      <div
        ref={frameRef}
        className="relative shrink-0 rounded-[24px] overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.65)] ring-1 ring-[#d9c078]/28"
        style={{
          width: `${canvas.width}px`,
          height: `${canvas.height}px`,
          transform: `scale(${activeScale})`,
          transformOrigin: 'center center',
          marginTop: '34px',
          backgroundColor: bg.backgroundColor,
          backgroundImage: bg.backgroundImage,
        }}
        onClick={(e) => {
          e.stopPropagation();
          handleBackgroundClick(e);
        }}
      >
        {/* Optional Background Image */}
        {bg.imageUrl && (
          <img
            src={bg.imageUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover"
            style={{
              opacity: bg.imageOpacity,
              filter: bg.imageBlur > 0 ? `blur(${bg.imageBlur}px)` : undefined,
              transform: bg.imageBlur > 0 ? 'scale(1.06)' : undefined,
              zIndex: 0,
            }}
          />
        )}

        {/* Optional Background Video */}
        {bg.videoUrl && (
          <BackgroundVideoLayer
            src={bg.videoUrl}
            poster={bg.videoPosterUrl}
            opacity={bg.imageOpacity}
            blurPx={bg.imageBlur}
            speed={bg.videoSpeed}
            loop={bg.videoLoop}
          />
        )}

        {/* Surface Texture Overlay */}
        {textureStyle && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{ ...textureStyle, zIndex: 1 }}
          />
        )}

        {/* Subtle Vignette + Ambient Glow */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse at ${(50 + effectiveParallax.x * 22).toFixed(1)}% ${(44 + effectiveParallax.y * 18).toFixed(1)}%, rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${glowAlpha.toFixed(3)}) 0%, transparent 54%), radial-gradient(ellipse at 50% 45%, transparent 32%, ${vignetteRgba} 100%)`,
            zIndex: 1,
          }}
        />

        {/* Grid Guide */}
        {showGrid && (
          <div className="pointer-events-none absolute inset-0 safe-area-canvas z-[15] opacity-75">
            <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#d9c078]/35" />
            <div className="absolute top-1/2 left-0 right-0 h-px bg-[#d9c078]/35" />
          </div>
        )}

        {/* Safe Areas Overlay */}
        {showSafeAreas && (
          <div
            className="pointer-events-none absolute border border-dashed border-[#e8d493]/35 z-[16]"
            style={{
              top: `${canvas.safeAreas.top}px`,
              right: `${canvas.safeAreas.right}px`,
              bottom: `${canvas.safeAreas.bottom}px`,
              left: `${canvas.safeAreas.left}px`,
            }}
          >
            <span className="absolute -top-4 left-0 text-[9px] font-mono text-[#e8d493]/60 tracking-wider uppercase">
              Zona segura ({canvas.safeAreas.top}/{canvas.safeAreas.right}/{canvas.safeAreas.bottom}/{canvas.safeAreas.left})
            </span>
          </div>
        )}

        {/* Live Canvas Particle Preview */}
        <ParticleCanvas
          preset={theme.particleType}
          density={Math.round(theme.particleDensity * 0.7)}
          speed={theme.particleSpeed}
          color={theme.particleColor || theme.accentColor}
          secondaryColor={theme.secondaryAccent}
          sizeMultiplier={theme.particleSize ?? 1}
          opacityPercent={theme.particleOpacity ?? 100}
          direction={theme.particleDirection ?? 'default'}
          layer={theme.particleLayer ?? 'front'}
          interactive={theme.particleInteractive ?? true}
          parallaxX={effectiveParallax.x}
          parallaxY={effectiveParallax.y}
        />

        {/* Scene Layers */}
        <div
          className="absolute inset-0"
          style={{
            ...getEditorPreviewStyle(cam, animatingTransition, restStageTransform),
            zIndex: 5,
          }}
        >
          {scene.elements.map((el) => (
            <SceneElementView
              key={el.id}
              element={el}
              theme={theme}
              selected={el.id === selectedElementId}
              parallaxX={effectiveParallax.x}
              parallaxY={effectiveParallax.y}
              onPointerDown={handleElementPointerDown}
            />
          ))}
        </div>
      </div>
      </div>

      {/* Bottom Scale Caption (Abajo fijo) */}
      <div className="shrink-0 py-2 text-center text-[11px] text-[#8ca098] tabular-nums whitespace-nowrap pointer-events-none z-20">
        {scene.name} · Escala {Math.round(activeScale * 100)}% · Arrastra cualquier elemento para reposicionar
      </div>
    </div>
  );
}
