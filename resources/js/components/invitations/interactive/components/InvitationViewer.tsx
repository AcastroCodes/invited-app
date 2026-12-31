import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Compass,
  Move3d,
  X,
} from 'lucide-react';
import type {
  ButtonElement,
  ElementAction,
  GalleryPhotoItem,
  InvitationSchema,
  RsvpSubmission,
} from '../types/invitation';
import { useGyroParallax } from '../hooks/useGyroParallax';
import { ambientAudio, copyTextToClipboard, safeExternalUrl } from '../lib/actions';
import {
  CrossfadeAudioEngine,
  resolveGlobalTrack,
  resolveThemeAudioTracks,
} from '../lib/audioEngine';
import { getTextureOverlayStyle, hexToRgb, isLightColor, resolveBackgroundStyles } from '../lib/themeStyle';
import { getSceneTransitionStyle } from '../lib/transitions';
import { BackgroundVideoLayer } from './BackgroundVideoLayer';
import { BotanicalArt } from './BotanicalArt';
import { ParticleCanvas } from './ParticleCanvas';
import { SceneElementView } from './SceneElementView';
import { ActionInfoSheet, RsvpModal } from './ViewerModals';

interface InvitationViewerProps {
  invitation: InvitationSchema;
  initialSceneIndex?: number;
  embedded?: boolean;
  partnerLogoUrl?: string;
  onExit?: () => void;
  onRsvpSubmitted?: (entry: RsvpSubmission) => void;
}

export function InvitationViewer({
  invitation,
  initialSceneIndex = 0,
  embedded = false,
  partnerLogoUrl,
  onExit,
  onRsvpSubmitted,
}: InvitationViewerProps) {
  const { scenes, theme, canvas, meta } = invitation;
  const [sceneIndex, setSceneIndex] = useState(
    Math.min(Math.max(initialSceneIndex, 0), Math.max(0, scenes.length - 1))
  );
  const [isReady, setIsReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(18);
  const [opened, setOpened] = useState(!theme.openingGateEnabled);
  const [cardAnimPlaying, setCardAnimPlaying] = useState(false);
  const [cardPhase, setCardPhase] = useState<'idle' | 'opening' | 'opened' | 'closing'>(
    !theme.openingGateEnabled ? 'opened' : 'idle'
  );
  const [cardPhasePct, setCardPhasePct] = useState(0);

  // 3-phase card animation loop (idle -> opening -> opened -> closing)
  useEffect(() => {
    const cfg = (theme as any).cardConfig;
    const layers: any[] = Array.isArray(cfg?.layers) ? cfg.layers : [];
    if ((theme as any).cardEnabled === false || layers.length === 0) return;
    if (cardPhase === 'opened') return;

    const phaseDurationMs =
      cardPhase === 'idle'
        ? Math.max(800, Number(cfg?.phaseDurations?.idle ?? 3000))
        : cardPhase === 'closing'
          ? Math.max(400, Number(cfg?.phaseDurations?.close ?? cfg?.durationMs ?? 1500))
          : Math.max(400, Number(cfg?.phaseDurations?.open ?? cfg?.durationMs ?? 1500));

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      if (cardPhase === 'idle') {
        const hasIdleKf = layers.some(
          (l) =>
            (l.phaseTimelines?.idle?.keyframes?.length || 0) > 0 ||
            Object.values(l.phaseTimelines?.idle?.propKeyframes || {}).some(
              (arr: any) => Array.isArray(arr) && arr.length > 0
            )
        );
        if (!hasIdleKf) {
          setCardPhasePct(0);
          return;
        }
        const pct = ((elapsed % phaseDurationMs) / phaseDurationMs) * 100;
        setCardPhasePct(pct);
        rafId = requestAnimationFrame(tick);
        return;
      }

      const rawPct = Math.min(100, (elapsed / phaseDurationMs) * 100);
      setCardPhasePct(rawPct);
      if (rawPct < 100) {
        rafId = requestAnimationFrame(tick);
      } else if (cardPhase === 'opening') {
        setOpened(true);
        setCardAnimPlaying(false);
        setCardPhase('opened');
      } else if (cardPhase === 'closing') {
        setOpened(false);
        setCardAnimPlaying(false);
        setCardPhase('idle');
        setCardPhasePct(0);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [cardPhase, (theme as any).cardEnabled, (theme as any).cardConfig]);
  const [autoPlay, setAutoPlay] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(theme.ambientAudioEnabled);
  const [showTiltPad, setShowTiltPad] = useState(false);
  const [simDot, setSimDot] = useState({ x: 0, y: 0 });
  const [rsvpOpen, setRsvpOpen] = useState(false);
  const [activeAction, setActiveAction] = useState<ElementAction | null>(null);
  const [lightbox, setLightbox] = useState<{ items: GalleryPhotoItem[]; index: number } | null>(
    null
  );
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [frameScale, setFrameScale] = useState(1);

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const audioEngineRef = useRef<CrossfadeAudioEngine | null>(null);
  const tiltPadDraggingRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  const {
    parallax,
    status: gyroStatus,
    isGyroActive,
    requestPermission,
    recalibrate,
    toggleGyro,
    setPointerParallax,
    resetPointer,
    setSimulatedTilt,
  } = useGyroParallax({
    maxTiltDeg: 20,
    smoothing: 0.085,
    enablePointerFallback: true,
  });

  const visibleScenes = scenes.filter((s) => !s.hidden);
  const playableScenes = visibleScenes.length > 0 ? visibleScenes : scenes;
  const activeScene = playableScenes[sceneIndex] ?? playableScenes[0];

  // Clamp sceneIndex if visibleScenes array shrinks while open
  useEffect(() => {
    if (sceneIndex >= playableScenes.length) {
      setSceneIndex(Math.max(0, playableScenes.length - 1));
    }
  }, [playableScenes.length, sceneIndex]);

  // Preload Google fonts & image assets before entering opening screen to avoid flicker
  useEffect(() => {
    let cancelled = false;
    const preload = async () => {
      const fontFamilies = new Set<string>(['Great Vibes', 'Pinyon Script', 'Cormorant Garamond', 'Cinzel']);
      const imageUrls: string[] = [];
      scenes.forEach((s) =>
        s.elements.forEach((el) => {
          if (el.type === 'text' || el.type === 'button') fontFamilies.add(el.fontFamily);
          if (el.type === 'image' && el.src) imageUrls.push(el.src);
        })
      );

      setLoadProgress(42);
      const tasks: Promise<unknown>[] = [];
      if (document.fonts && typeof document.fonts.load === 'function') {
        fontFamilies.forEach((fam) => {
          tasks.push(document.fonts.load(`16px "${fam}"`).catch(() => null));
        });
      }
      imageUrls.forEach((src) => {
        tasks.push(
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => resolve();
            img.onerror = () => resolve();
            img.src = src;
          })
        );
      });

      const timer = window.setTimeout(() => {
        if (!cancelled) setLoadProgress(78);
      }, 180);

      await Promise.race([
        Promise.allSettled(tasks),
        new Promise((resolve) => window.setTimeout(resolve, 1400)),
      ]);
      window.clearTimeout(timer);
      if (!cancelled) {
        setLoadProgress(100);
        window.setTimeout(() => {
          if (!cancelled) setIsReady(true);
        }, 160);
      }
    };
    void preload();
    return () => {
      cancelled = true;
    };
  }, [scenes]);

  // Scale 390x844 artboard proportionally to fill fullscreen viewport height/width cleanly
  useEffect(() => {
    const updateScale = () => {
      const el = stageWrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scaleX = rect.width / canvas.width;
      const scaleY = rect.height / canvas.height;
      const next = Math.min(scaleX, scaleY);
      setFrameScale(Math.max(0.45, Math.min(next, 2.2)));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    if (stageWrapRef.current) ro.observe(stageWrapRef.current);
    window.addEventListener('resize', updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [canvas.width, canvas.height, embedded]);

  const resolveSceneTrack = useCallback(() => {
    const cfg = activeScene?.audio;
    if (cfg?.mode === 'mute') {
      return { muted: true as const, track: null, startAtSec: 0, fadeMs: cfg.fadeMs ?? 900 };
    }
    if (cfg?.mode === 'track' && cfg.trackId) {
      const match = resolveThemeAudioTracks(theme).find((t) => t.id === cfg.trackId && t.url.trim());
      if (match) {
        return {
          muted: false as const,
          track: match,
          startAtSec: cfg.startAtSec ?? match.startAtSec ?? 0,
          fadeMs: cfg.fadeMs ?? 900,
        };
      }
    }
    const globalTrack = resolveGlobalTrack(theme);
    return {
      muted: !globalTrack,
      track: globalTrack,
      startAtSec: globalTrack?.startAtSec ?? 0,
      fadeMs: cfg?.fadeMs ?? 900,
    };
  }, [activeScene, theme]);

  const applySceneAudio = useCallback(
    (forceChimeFallback = false) => {
      if (!audioEngineRef.current) {
        audioEngineRef.current = new CrossfadeAudioEngine();
      }
      const engine = audioEngineRef.current;
      if (!soundEnabled) {
        engine.fadeOut(450);
        return;
      }
      const target = resolveSceneTrack();
      if (target.muted || !target.track) {
        if (forceChimeFallback && activeScene?.audio?.mode !== 'mute') {
          ambientAudio.unlockAndPlay(true);
        }
        engine.fadeOut(target.fadeMs);
        return;
      }
      engine.transitionTo({
        url: target.track.url,
        volume: target.track.volume,
        loop: target.track.loop,
        startAtSec: target.startAtSec,
        fadeMs: target.fadeMs,
      });
    },
    [soundEnabled, resolveSceneTrack, activeScene]
  );

  // Sync music seamlessly whenever opened, sound toggled, or scene changes
  useEffect(() => {
    if (!opened) return;
    applySceneAudio(false);
  }, [opened, soundEnabled, sceneIndex, applySceneAudio]);

  useEffect(() => {
    return () => {
      audioEngineRef.current?.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  const handleOpenInvitation = async () => {
    setOpened(true);
    if (theme.particleBurstEnabled ?? true) {
      setBurstTrigger((n) => n + 1);
    }
    if (soundEnabled) {
      applySceneAudio(true);
    }
    await requestPermission();
  };

  const goNext = useCallback(() => {
    setSceneIndex((prev) => (prev < playableScenes.length - 1 ? prev + 1 : 0));
  }, [playableScenes.length]);

  const goPrev = useCallback(() => {
    setSceneIndex((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  // Auto-story progression
  useEffect(() => {
    if (
      !opened ||
      !autoPlay ||
      rsvpOpen ||
      activeAction !== null ||
      lightbox !== null ||
      playableScenes.length <= 1
    ) {
      return;
    }
    if (sceneIndex === playableScenes.length - 1) return; // Hold gracefully on final visible scene
    const hold = activeScene?.camera.holdMs ?? 4500;
    const timer = window.setTimeout(() => {
      setSceneIndex((prev) => Math.min(prev + 1, playableScenes.length - 1));
    }, hold);
    return () => window.clearTimeout(timer);
  }, [
    opened,
    autoPlay,
    rsvpOpen,
    activeAction,
    lightbox,
    sceneIndex,
    playableScenes.length,
    activeScene,
  ]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (rsvpOpen || activeAction) {
        if (e.key === 'Escape') {
          setRsvpOpen(false);
          setActiveAction(null);
        }
        return;
      }
      if (!opened) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          void handleOpenInvitation();
        }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === ' ') {
        e.preventDefault();
        setAutoPlay((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [opened, rsvpOpen, activeAction, goNext, goPrev]);

  const handleActionClick = (btn: ButtonElement) => {
    setAutoPlay(false);
    if (btn.action.type === 'rsvp') {
      setRsvpOpen(true);
    } else if (btn.action.type === 'map' || btn.action.type === 'calendar') {
      setActiveAction(btn.action);
    } else if (btn.action.type === 'copy') {
      const value = btn.action.copyText ?? '';
      void copyTextToClipboard(value).then((ok) => {
        setCopyToast(
          ok
            ? `Copiado: ${btn.action.copyLabel || value}`
            : 'No se pudo copiar al portapapeles'
        );
        window.setTimeout(() => setCopyToast(null), 2400);
      });
    } else if (btn.action.type === 'url') {
      const safe = safeExternalUrl(btn.action.url);
      if (safe) {
        const a = document.createElement('a');
        a.href = safe;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.click();
      }
    }
  };

  // Relative camera offset + silky gyroscope tilt response
  const cam = activeScene.camera;
  const tiltStrength = theme.parallaxStrength / 100;
  const cameraBaseTransform = `translate3d(${(-cam.x * 0.14).toFixed(2)}px, ${(-cam.y * 0.1).toFixed(2)}px, 0) scale(${cam.scale}) rotate(${(cam.rotate * 0.36).toFixed(2)}deg)`;
  const tiltStageTransform = `rotateY(${(parallax.x * 6.5 * tiltStrength).toFixed(2)}deg) rotateX(${(-parallax.y * 5.2 * tiltStrength).toFixed(2)}deg) translate3d(${(-parallax.x * 12 * tiltStrength).toFixed(2)}px, ${(-parallax.y * 10 * tiltStrength).toFixed(2)}px, 0)`;

  const bg = resolveBackgroundStyles(theme, activeScene);
  const textureStyle = getTextureOverlayStyle(theme.texturePreset, bg.isLight);
  const accentRgb = hexToRgb(theme.accentColor) ?? { r: 232, g: 212, b: 147 };
  const glowAlpha = ((theme.ambientGlowOpacity ?? 55) / 100) * 0.16 * Math.max(0.35, tiltStrength);
  const vignetteRgba = bg.isLight
    ? `rgba(40, 32, 24, ${theme.vignetteOpacity})`
    : `rgba(4, 10, 8, ${theme.vignetteOpacity})`;
  const gateBtnTextColor = isLightColor(theme.accentColor) ? '#17211d' : '#f8f5ec';

  return (
    <div
      ref={stageWrapRef}
      className={`${embedded ? 'relative w-full h-full' : 'fixed inset-0 w-full h-[100dvh]'} flex items-center justify-center overflow-hidden select-none transition-colors duration-700`}
      style={{
        backgroundColor: bg.backgroundColor,
        backgroundImage: bg.backgroundImage,
      }}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        setPointerParallax(nx, ny);
      }}
      onPointerLeave={resetPointer}
      onTouchStart={(e) => {
        const t = e.touches[0];
        touchStartRef.current = { x: t.clientX, y: t.clientY, time: Date.now() };
      }}
      onTouchEnd={(e) => {
        const start = touchStartRef.current;
        touchStartRef.current = null;
        if (!start || !opened || rsvpOpen || activeAction) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - start.x;
        const dy = t.clientY - start.y;
        if (Math.abs(dx) > 42 || Math.abs(dy) > 52) {
          if (dx < -40 || dy < -48) {
            goNext();
          } else if (dx > 40 || dy > 48) {
            goPrev();
          }
        }
      }}
    >
      {/* Optional full-bleed background image (theme or per-scene override) */}
      {bg.imageUrl && (
        <img
          src={bg.imageUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
          style={{
            opacity: bg.imageOpacity,
            filter: bg.imageBlur > 0 ? `blur(${bg.imageBlur}px)` : undefined,
            transform: bg.imageBlur > 0 ? 'scale(1.06)' : undefined,
            zIndex: 0,
          }}
        />
      )}

      {/* Optional full-bleed background video (theme or per-scene override) */}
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

      {/* Full-bleed surface texture overlay */}
      {textureStyle && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ ...textureStyle, zIndex: 1 }}
        />
      )}

      {/* Full-bleed velvet vignette + tilt-tracking warm spotlight */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at ${(50 + parallax.x * 26).toFixed(1)}% ${(44 + parallax.y * 20).toFixed(1)}%, rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${glowAlpha.toFixed(3)}) 0%, transparent 52%), radial-gradient(ellipse at 50% 45%, transparent 30%, ${vignetteRgba} 100%)`,
          zIndex: 1,
        }}
      />

      {/* Full-bleed continuous canvas particle layer (pointer-events: none) */}
      <ParticleCanvas
        preset={theme.particleType}
        density={theme.particleDensity}
        speed={theme.particleSpeed}
        color={theme.particleColor || theme.accentColor}
        secondaryColor={theme.secondaryAccent}
        sizeMultiplier={theme.particleSize ?? 1}
        opacityPercent={theme.particleOpacity ?? 100}
        direction={theme.particleDirection ?? 'default'}
        layer={theme.particleLayer ?? 'front'}
        interactive={theme.particleInteractive ?? true}
        burstTrigger={burstTrigger}
        parallaxX={parallax.x}
        parallaxY={parallax.y}
      />

      {/* Centered 390x844 Artboard scaled to fill fullscreen without clipping florals */}
      <div
        className="relative shrink-0 overflow-visible transition-opacity duration-500"
        style={{
          width: `${canvas.width}px`,
          height: `${canvas.height}px`,
          transform: `scale(${frameScale})`,
          transformOrigin: 'center center',
          opacity: opened ? 1 : 0,
          pointerEvents: opened ? 'auto' : 'none',
          zIndex: 6,
        }}
      >



        {/* 2.5D Perspective Camera Stage (outer: camera transition, inner: real-time 60fps gyro tilt) */}
        <div
          className="absolute inset-0"
          style={{
            perspective: '980px',
            perspectiveOrigin: '50% 50%',
            zIndex: 6,
          }}
        >
          <div
            className="relative w-full h-full"
            style={{
              transformStyle: 'preserve-3d',
              transform: cameraBaseTransform,
              transition: `transform ${cam.durationMs}ms ${cam.easing}`,
            }}
          >
            <div
              className="relative w-full h-full"
              style={{
                transformStyle: 'preserve-3d',
                transform: tiltStageTransform,
                willChange: 'transform',
              }}
            >
            {playableScenes.map((scene, idx) => {
              const isActive = idx === sceneIndex;
              const direction = idx < sceneIndex ? -1 : 1;
              const sceneCam = { ...scene.camera, transitionType: cam.transitionType ?? scene.camera.transitionType };
              return (
                <div
                  key={scene.id}
                  aria-hidden={!isActive}
                  className="absolute inset-0"
                  style={getSceneTransitionStyle(sceneCam, isActive, direction)}
                >
                  {scene.elements.map((el) => (
                    <SceneElementView
                      key={el.id}
                      element={el}
                      theme={theme}
                      interactive={isActive}
                      parallaxX={parallax.x}
                      parallaxY={parallax.y}
                      onActionClick={handleActionClick}
                      onOpenLightbox={(items, idx) => {
                        setAutoPlay(false);
                        setLightbox({ items, index: idx });
                      }}
                    />
                  ))}
                </div>
              );
            })}
            </div>
          </div>
        </div>
      </div>

        {/* Fullscreen invisible side tap zones for effortless story navigation */}
        {opened && !rsvpOpen && !activeAction && (
          <>
            <button
              type="button"
              aria-label="Escena anterior"
              onClick={goPrev}
              className="absolute left-0 top-16 bottom-20 w-[18%] z-20 cursor-pointer bg-transparent"
            />
            <button
              type="button"
              aria-label="Siguiente escena"
              onClick={goNext}
              className="absolute right-0 top-16 bottom-20 w-[18%] z-20 cursor-pointer bg-transparent"
            />
          </>
        )}

        {/* Top Story Progress Bars & Minimal Controls */}
        {opened && (
          <div
            className="absolute top-0 inset-x-0 z-30 px-4 sm:px-6 pb-6 bg-gradient-to-b from-black/35 to-transparent pointer-events-none"
            style={{ paddingTop: 'max(16px, env(safe-area-inset-top))' }}
          >
            <div className="flex items-center gap-1.5 mb-3 max-w-2xl mx-auto">
              {playableScenes.map((scene, idx) => (
                <div
                  key={scene.id}
                  className="h-[2px] flex-1 bg-[#f4efe2]/20 overflow-hidden rounded-full"
                >
                  <div
                    key={`${scene.id}-${sceneIndex}-${autoPlay}`}
                    className="h-full bg-[#e8d493] origin-left"
                    style={{
                      transform:
                        idx < sceneIndex
                          ? 'scaleX(1)'
                          : idx === sceneIndex && (!autoPlay || idx === playableScenes.length - 1)
                            ? 'scaleX(1)'
                            : 'scaleX(0)',
                      animation:
                        idx === sceneIndex && autoPlay && !rsvpOpen && !activeAction && idx < playableScenes.length - 1
                          ? `progressFill ${scene.camera.holdMs}ms linear forwards`
                          : 'none',
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pointer-events-auto max-w-2xl mx-auto">
              <div className="flex items-center gap-2 min-w-0 pr-2">
                {!embedded && onExit && (
                  <button
                    type="button"
                    onClick={onExit}
                    aria-label="Volver al editor"
                    title="Volver al editor"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#e8d493] hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <span className="text-[11px] tracking-[0.14em] uppercase text-[#e8d493]/85 font-medium truncate">
                  {activeScene.name}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setAutoPlay((v) => !v)}
                  aria-label={autoPlay ? 'Pausar reproducción' : 'Reanudar reproducción'}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#e8d493] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !soundEnabled;
                    setSoundEnabled(next);
                    if (!next) {
                      audioEngineRef.current?.fadeOut(350);
                    } else if (!resolveSceneTrack().track) {
                      ambientAudio.unlockAndPlay(true);
                    }
                  }}
                  aria-label={soundEnabled ? 'Silenciar sonido' : 'Activar sonido'}
                  title={
                    resolveSceneTrack().track?.title
                      ? `${soundEnabled ? 'Silenciar' : 'Reproducir'}: ${resolveSceneTrack().track?.title}`
                      : soundEnabled
                        ? 'Silenciar sonido'
                        : 'Activar sonido'
                  }
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#e8d493] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                </button>
                {/* Botón de recalibrar giroscopio oculto por diseño */}
                {!isGyroActive && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = !showTiltPad;
                      setShowTiltPad(next);
                      if (!next) {
                        setSimDot({ x: 0, y: 0 });
                        setSimulatedTilt(0, 0, false);
                      }
                    }}
                    aria-label="Simular inclinación del móvil"
                    title="Simular giroscopio en escritorio"
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      showTiltPad
                        ? 'text-[#f3e3b0] bg-[#d9c078]/20'
                        : 'text-[#e8d493]/75 hover:bg-white/10'
                    }`}
                  >
                    <Move3d className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Compact draggable tilt simulator pad (desktop / non-gyro testing) */}
            {showTiltPad && !isGyroActive && (
              <div className="mt-2 ml-auto w-32 rounded-lg border border-[#d9c078]/30 bg-[#0c1d18]/90 backdrop-blur-md p-2.5 pointer-events-auto shadow-xl">
                <div className="flex items-center justify-between text-[10px] text-[#d9c078] mb-1.5">
                  <span>Inclinación</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSimDot({ x: 0, y: 0 });
                      setSimulatedTilt(0, 0, false);
                    }}
                    className="text-[10px] text-[#e8d493]/70 hover:text-[#f5e6b6] cursor-pointer"
                  >
                    Centro
                  </button>
                </div>
                <div
                  className="relative w-full aspect-square rounded-md border border-[#d9c078]/25 bg-[#081310] cursor-crosshair touch-none"
                  onPointerDown={(e) => {
                    tiltPadDraggingRef.current = true;
                    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                    const rect = e.currentTarget.getBoundingClientRect();
                    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
                    const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
                    setSimDot({ x: nx, y: ny });
                    setSimulatedTilt(nx, ny, true);
                  }}
                  onPointerMove={(e) => {
                    if (!tiltPadDraggingRef.current) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
                    const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
                    setSimDot({ x: nx, y: ny });
                    setSimulatedTilt(nx, ny, true);
                  }}
                  onPointerUp={() => {
                    tiltPadDraggingRef.current = false;
                  }}
                >
                  <div className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-px bg-[#d9c078]/15" />
                  <div className="pointer-events-none absolute top-1/2 left-0 right-0 h-px bg-[#d9c078]/15" />
                  <div
                    className="pointer-events-none absolute w-3 h-3 rounded-full bg-[#e8d493] shadow-sm -translate-x-1/2 -translate-y-1/2"
                    style={{
                      left: `${50 + simDot.x * 42}%`,
                      top: `${50 + simDot.y * 42}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bottom Manual Navigation Strip */}
        {opened && (
          <div
            className="absolute bottom-0 inset-x-0 z-30 px-4 sm:px-6 pt-6 bg-gradient-to-t from-black/40 to-transparent"
            style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
          >
            <div className="flex items-center justify-between max-w-2xl mx-auto">
            <button
              type="button"
              onClick={goPrev}
              disabled={sceneIndex === 0}
              className="min-w-[40px] min-h-[40px] rounded-full border border-[#d9c078]/30 bg-[#0d1f1a]/55 backdrop-blur-sm flex items-center justify-center text-[#e8d493] disabled:opacity-30 hover:bg-[#d9c078]/15 transition-colors cursor-pointer"
              aria-label="Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-[11px] tabular-nums tracking-[0.14em] text-[#e8d493]/85">
              <span>
                {String(sceneIndex + 1).padStart(2, '0')} / {String(playableScenes.length).padStart(2, '0')}
              </span>
              {sceneIndex === playableScenes.length - 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setSceneIndex(0);
                    setAutoPlay(true);
                  }}
                  aria-label="Repetir historia"
                  className="ml-1 w-7 h-7 rounded-full border border-[#d9c078]/35 flex items-center justify-center text-[#e8d493] hover:bg-[#d9c078]/15 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={goNext}
              className="min-w-[40px] min-h-[40px] rounded-full border border-[#d9c078]/30 bg-[#0d1f1a]/55 backdrop-blur-sm flex items-center justify-center text-[#e8d493] hover:bg-[#d9c078]/15 transition-colors cursor-pointer"
              aria-label="Siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            </div>
          </div>
        )}

        {/* Fullscreen Opening Gate ("Abrir invitación") + Font/Asset Preloader */}
        {!opened && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center px-8 text-center">
            {!embedded && onExit && (
              <button
                type="button"
                onClick={onExit}
                className="absolute top-4 left-4 z-50 h-9 px-3 rounded-full text-xs text-[#e8d493]/85 hover:bg-white/10 flex items-center gap-1.5 transition-colors cursor-pointer"
                style={{ top: 'max(16px, env(safe-area-inset-top))' }}
              >
                <X className="w-4 h-4" />
                Volver al editor
              </button>
            )}
            <div
              className="w-60 h-60 sm:w-80 sm:h-80 absolute opacity-45 -top-6 -right-8 pointer-events-none"
              style={{
                transform: `translate3d(${(-parallax.x * 16 * tiltStrength).toFixed(1)}px, ${(-parallax.y * 12 * tiltStrength).toFixed(1)}px, 0)`,
              }}
            >
              <BotanicalArt id="ranunculus" color={theme.accentColor} strokeWidth={0.85} />
            </div>
            <div
              className="w-64 h-48 sm:w-88 sm:h-64 absolute opacity-45 -bottom-2 -left-8 pointer-events-none"
              style={{
                transform: `translate3d(${(parallax.x * 14 * tiltStrength).toFixed(1)}px, ${(parallax.y * 10 * tiltStrength).toFixed(1)}px, 0)`,
              }}
            >
              <BotanicalArt id="magnolia-branch" color={theme.accentColor} strokeWidth={0.85} />
            </div>

            <div
              className="relative z-10 flex flex-col items-center space-y-6 animate-subtle-float"
              style={{
                transform: `translate3d(${(parallax.x * 10 * tiltStrength).toFixed(1)}px, ${(parallax.y * 8 * tiltStrength).toFixed(1)}px, 0)`,
              }}
            >
              <div
                className="text-7xl italic gold-foil-text tracking-tight select-none"
                style={{
                  fontFamily: '"Cormorant Garamond", serif',
                  backgroundSize: '200% 200%',
                  backgroundPosition: `${(50 + parallax.x * 36).toFixed(1)}% ${(50 + parallax.y * 28).toFixed(1)}%`,
                }}
              >
                {meta.monogram}
              </div>

              <div className="w-36 opacity-80">
                <BotanicalArt id="divider-ornament" color={theme.accentColor} strokeWidth={0.9} />
              </div>

              <div className="space-y-1.5">
                <h2
                  className="text-4xl"
                  style={{ fontFamily: '"Great Vibes", cursive', color: theme.textPrimary }}
                >
                  {meta.coupleTitle}
                </h2>
                <p
                  className="text-xs tracking-[0.2em] uppercase"
                  style={{ fontFamily: '"Cinzel", serif', color: theme.textMuted }}
                >
                  {meta.dateDisplay}
                </p>
              </div>

              {!isReady ? (
                <div className="w-44 pt-2 space-y-2">
                  <div
                    className="h-[2px] w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: `${theme.accentColor}33` }}
                  >
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${loadProgress}%`, backgroundColor: theme.accentColor }}
                    />
                  </div>
                  <p className="text-[11px]" style={{ color: theme.textMuted }}>
                    Preparando fuentes y escenas...
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleOpenInvitation()}
                  className="mt-2 min-h-[46px] px-8 rounded-sm border text-xs font-semibold tracking-[0.2em] uppercase shadow-xl shadow-black/25 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
                  style={{
                    fontFamily: '"Cinzel", serif',
                    backgroundColor: theme.accentColor,
                    borderColor: theme.secondaryAccent,
                    color: gateBtnTextColor,
                  }}
                >
                  {theme.openingGateLabel || 'Abrir invitación'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Interactive RSVP & Info Sheets */}
        {rsvpOpen && (
          <RsvpModal
            slug={invitation.slug}
            coupleTitle={meta.coupleTitle}
            deadline={meta.rsvpDeadline}
            onClose={() => setRsvpOpen(false)}
            onSubmitted={(entry) => {
              if (theme.particleBurstEnabled ?? true) {
                setBurstTrigger((n) => n + 1);
              }
              onRsvpSubmitted?.(entry);
            }}
          />
        )}

        {activeAction && (
          <ActionInfoSheet
            action={activeAction}
            theme={theme}
            onClose={() => setActiveAction(null)}
          />
        )}

        {/* Gallery Lightbox */}
        {lightbox && lightbox.items[lightbox.index] && (
          <div
            className="absolute inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-5"
            onClick={() => setLightbox(null)}
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Cerrar galería"
              className="absolute top-4 right-4 w-9 h-9 rounded-full border border-[#d9c078]/35 text-[#ebd798] flex items-center justify-center hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div
              className="relative max-w-[92vw] max-h-[75dvh] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              {lightbox.items[lightbox.index].src ? (
                <img
                  src={lightbox.items[lightbox.index].src}
                  alt={lightbox.items[lightbox.index].caption || ''}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[75dvh] object-contain rounded-lg border border-[#d9c078]/25"
                />
              ) : (
                <div className="w-[300px] aspect-[4/5] rounded-lg border border-dashed border-[#d9c078]/40 flex items-center justify-center text-xs text-[#e8d493]/80 p-6 text-center">
                  {lightbox.items[lightbox.index].caption || 'Espacio listo para fotografía'}
                </div>
              )}

              {lightbox.items.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Anterior"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? {
                              ...prev,
                              index:
                                prev.index > 0 ? prev.index - 1 : prev.items.length - 1,
                            }
                          : null
                      )
                    }
                    className="absolute left-2 w-9 h-9 rounded-full bg-black/60 border border-[#d9c078]/40 text-[#ebd798] flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Siguiente"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? {
                              ...prev,
                              index:
                                prev.index < prev.items.length - 1 ? prev.index + 1 : 0,
                            }
                          : null
                      )
                    }
                    className="absolute right-2 w-9 h-9 rounded-full bg-black/60 border border-[#d9c078]/40 text-[#ebd798] flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            <div className="mt-4 text-center space-y-1 text-[#ebd798]">
              {lightbox.items[lightbox.index].caption && (
                <p
                  className="text-base italic"
                  style={{ fontFamily: '"Cormorant Garamond", serif' }}
                >
                  {lightbox.items[lightbox.index].caption}
                </p>
              )}
              <p className="text-[11px] font-mono tabular-nums text-[#c8b377]/80">
                {String(lightbox.index + 1).padStart(2, '0')} /{' '}
                {String(lightbox.items.length).padStart(2, '0')}
              </p>
            </div>
          </div>
        )}

        {/* Copy feedback toast */}
        {copyToast && (
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-md border border-[#d9c078]/45 bg-[#0d1f1a]/95 text-xs text-[#f3e3b0] shadow-xl whitespace-nowrap">
            {copyToast}
          </div>
        )}
        {/* Partner Logo in Opening Gate (abajo en el centro, se oculta con fade al abrir) */}
        {partnerLogoUrl && (
          <div
            className={`absolute bottom-6 left-1/2 -translate-x-1/2 z-30 pointer-events-none transition-opacity duration-500 ${
              !opened ? 'opacity-85' : 'opacity-0'
            }`}
          >
            <img
              src={partnerLogoUrl}
              alt="Partner"
              className="h-8 max-w-[130px] object-contain drop-shadow-md"
            />
          </div>
        )}

        {/* Tarjeta de Apertura Personalizada (3 fases: Idle -> Apertura -> Clausura) */}
        {(theme as any).cardEnabled !== false &&
          Array.isArray((theme as any).cardConfig?.layers) &&
          (theme as any).cardConfig.layers.length > 0 && (() => {
            const cardLayers: any[] = (theme as any).cardConfig.layers;
            const hasOpenTrigger = cardLayers.some((l) => l.triggerAction === 'open-card');
            const hasCloseTrigger = cardLayers.some((l) => l.triggerAction === 'close-card');
            const interp = (list: Array<{ timePct: number; value: number }> | undefined, fallback: number, pct: number) => {
              if (!list || list.length === 0) return fallback;
              const sorted = [...list].sort((a, b) => a.timePct - b.timePct);
              if (pct <= sorted[0].timePct) return sorted[0].value;
              if (pct >= sorted[sorted.length - 1].timePct) return sorted[sorted.length - 1].value;
              for (let i = 0; i < sorted.length - 1; i++) {
                const a = sorted[i];
                const b = sorted[i + 1];
                if (pct >= a.timePct && pct <= b.timePct) {
                  const t = (pct - a.timePct) / Math.max(0.0001, b.timePct - a.timePct);
                  return a.value + (b.value - a.value) * t;
                }
              }
              return fallback;
            };
            const triggerOpenCard = () => {
              if (cardPhase !== 'idle') return;
              setCardAnimPlaying(true);
              setCardPhasePct(0);
              setCardPhase('opening');
            };
            const triggerCloseCard = () => {
              if (cardPhase !== 'opened') return;
              setOpened(false);
              setCardAnimPlaying(true);
              setCardPhasePct(0);
              setCardPhase('closing');
            };
            if (cardPhase === 'opened') {
              return hasCloseTrigger ? (
                <button
                  type="button"
                  onClick={triggerCloseCard}
                  className="fixed bottom-4 left-4 z-40 px-3 py-1.5 rounded-full text-xs font-semibold shadow-lg backdrop-blur-md border border-white/20 text-white bg-black/50 hover:bg-black/70 transition cursor-pointer"
                >
                  Cerrar tarjeta
                </button>
              ) : null;
            }
            const activePhaseKey = cardPhase === 'idle' ? 'idle' : cardPhase === 'closing' ? 'close' : 'open';
            return (
              <div
                onClick={!hasOpenTrigger ? triggerOpenCard : undefined}
                className={`absolute inset-0 z-40 overflow-hidden transition-opacity duration-500 ${
                  !hasOpenTrigger ? 'cursor-pointer' : ''
                }`}
                style={{ backgroundColor: cardPhase === 'idle' ? theme.backgroundColor : 'transparent' }}
              >
                {cardLayers.map((layer: any, idx: number) => {
                  const phaseKfs =
                    activePhaseKey === 'idle'
                      ? layer.phaseTimelines?.idle
                      : activePhaseKey === 'close'
                        ? layer.phaseTimelines?.close
                        : { keyframes: layer.keyframes, propKeyframes: layer.propKeyframes };
                  const pkf = phaseKfs?.propKeyframes || {};
                  const opVal = interp(pkf.opacity, layer.opacity ?? 100, cardPhasePct) / 100;
                  const blurVal = interp(pkf.blur, layer.blur ?? 0, cardPhasePct);
                  const backdropVal = interp(pkf.backdropBlur, layer.backdropBlur ?? 0, cardPhasePct);
                  const brightVal = interp(pkf.brightness, layer.brightness ?? 100, cardPhasePct);
                  const contrastVal = interp(pkf.contrast, layer.contrast ?? 100, cardPhasePct);
                  const satVal = interp(pkf.saturate, layer.saturate ?? 100, cardPhasePct);
                  const scaleVal = interp(pkf.scale, layer.scale ?? 1, cardPhasePct);
                  const isOpenTarget = layer.triggerAction === 'open-card';
                  const hasPhaseAnim =
                    (phaseKfs?.keyframes?.length || 0) > 0 ||
                    Object.values(pkf).some((arr: any) => Array.isArray(arr) && arr.length > 0);
                  const legacyTransform =
                    cardPhase !== 'opening' || hasPhaseAnim || layer.anim === 'none'
                      ? `translate(-50%, -50%) scale(${scaleVal})`
                      : layer.anim === 'slide-left'
                        ? layer.kind === 'seal'
                          ? `translate(-320%, -50%) scale(${scaleVal})`
                          : `translate(-155%, -50%) scale(${scaleVal})`
                        : layer.anim === 'slide-right'
                          ? `translate(55%, -50%) scale(${scaleVal})`
                          : layer.anim === 'slide-up'
                            ? `translate(-50%, -155%) scale(${scaleVal})`
                            : layer.anim === 'scale'
                              ? `translate(-50%, -50%) scale(${scaleVal * 1.06})`
                              : `translate(-50%, -50%) scale(${scaleVal})`;
                  return (
                    <div
                      key={layer.id}
                      onClick={(e) => {
                        if (isOpenTarget) {
                          e.stopPropagation();
                          triggerOpenCard();
                        }
                      }}
                      className={isOpenTarget ? 'cursor-pointer' : undefined}
                      style={{
                        position: 'absolute',
                        left: `${layer.x}%`,
                        top: `${layer.y}%`,
                        width: `${layer.width}%`,
                        height: layer.heightPct ? `${layer.heightPct}%` : undefined,
                        transform: legacyTransform,
                        transition: hasPhaseAnim
                          ? undefined
                          : `transform ${layer.durationMs || 1500}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${layer.durationMs || 1500}ms ease`,
                        opacity: cardPhase === 'opening' && !hasPhaseAnim && layer.anim === 'fade' ? 0 : opVal,
                        filter: `blur(${blurVal}px) brightness(${brightVal}%) contrast(${contrastVal}%) saturate(${satVal}%)`,
                        backdropFilter: backdropVal > 0 ? `blur(${backdropVal}px)` : undefined,
                        zIndex: cardLayers.length - idx,
                        backgroundColor: layer.kind === 'flap' ? layer.color : undefined,
                        border: layer.kind === 'frame' ? `1px solid ${layer.color}` : undefined,
                      }}
                    >
                      {layer.kind === 'text' && (
                        <p
                          className="text-center font-serif leading-tight break-words"
                          style={{ color: layer.color, fontSize: `${layer.fontSize || 14}px` }}
                        >
                          {layer.content}
                        </p>
                      )}
                      {layer.kind === 'seal' && (
                        <div
                          className="w-full aspect-square rounded-full shadow-lg flex items-center justify-center border-2 border-white/30"
                          style={{ backgroundColor: layer.color }}
                        >
                          <span className="text-[10px] font-bold text-black/60">SELLO</span>
                        </div>
                      )}
                      {layer.kind === 'image' && layer.mediaUrl && (
                        <img
                          src={layer.mediaUrl}
                          alt={layer.name}
                          className="w-full h-auto object-contain pointer-events-none"
                        />
                      )}
                      {layer.kind === 'video' && layer.mediaUrl && (
                        <video
                          src={layer.mediaUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-auto object-cover rounded pointer-events-none"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}
    </div>
  );
}
