import { useEffect, useRef, useState } from 'react';
import { X, Check, Upload } from 'lucide-react';
import { ColorPickerPopover } from '../../../ColorPickerPopover';
import { StylePickerPopover } from '../../../StylePickerPopover';
import FontPicker from '../../../events/FontPicker';
import { getTextureOverlayStyle } from '../lib/themeStyle';
import { invitationApi } from '../lib/apiClient';
import type { InvitationTheme } from '../types/invitation';

interface PaletteBuilderModalProps {
  initialTheme: InvitationTheme;
  initialName?: string;
  onClose: () => void;
  onSave: (name: string, patch: Partial<InvitationTheme>) => void;
}

export function PaletteBuilderModal({
  initialTheme,
  initialName = '',
  onClose,
  onSave,
}: PaletteBuilderModalProps) {
  const [tab, setTab] = useState<'colors' | 'background' | 'texts' | 'buttons'>('colors');
  const [textTarget, setTextTarget] = useState<'title' | 'subtitle' | 'content' | 'button'>('title');
  const [btnState, setBtnState] = useState<'normal' | 'hover' | 'disabled'>('normal');
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadedVideoName, setUploadedVideoName] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const chromaCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [name, setName] = useState(initialName);
  const [draft, setDraft] = useState({
    backgroundColor: initialTheme.backgroundColor,
    backgroundGlowColor: initialTheme.backgroundGlowColor || '#1e352d',
    backgroundStyle: initialTheme.backgroundStyle ?? 'radial',
    backgroundGradient: initialTheme.backgroundGradient || 'none',
    backgroundVideoUrl: initialTheme.backgroundVideoUrl || '',
    backgroundVideoEnabled: (initialTheme as any).backgroundVideoEnabled ?? true,
    backgroundVideoOpacity: initialTheme.backgroundVideoOpacity ?? 100,
    backgroundVideoVolume: (initialTheme as any).backgroundVideoVolume ?? 0,
    backgroundVideoBlur: (initialTheme as any).backgroundVideoBlur ?? 0,
    backgroundVideoChromaEnabled: (initialTheme as any).backgroundVideoChromaEnabled ?? false,
    backgroundVideoChromaColor: (initialTheme as any).backgroundVideoChromaColor ?? '#00ff00',
    texturePreset: initialTheme.texturePreset ?? 'none',
    ambientGlowOpacity: initialTheme.ambientGlowOpacity ?? 55,
    vignetteOpacity: initialTheme.vignetteOpacity ?? 0.35,
    accentColor: initialTheme.accentColor,
    secondaryAccent: initialTheme.secondaryAccent,
    textPrimary: initialTheme.textPrimary,
    textMuted: initialTheme.textMuted,
    buttons: {
      normal: { bg: initialTheme.accentColor, text: initialTheme.backgroundColor },
      hover: { bg: initialTheme.secondaryAccent, text: initialTheme.backgroundColor },
      disabled: { bg: '#4b5563', text: '#9ca3af' },
    },
    typography: {
      title: { fontFamily: 'Cormorant Garamond', fontSize: 24, bold: true, italic: false, uppercase: false, color: initialTheme.textPrimary },
      subtitle: { fontFamily: 'Montserrat', fontSize: 10, bold: true, italic: false, uppercase: true, color: initialTheme.accentColor },
      content: { fontFamily: 'Montserrat', fontSize: 12, bold: false, italic: false, uppercase: false, color: initialTheme.textMuted },
      button: { fontFamily: 'Montserrat', fontSize: 12, bold: true, italic: false, uppercase: false, color: initialTheme.backgroundColor },
    },
  });

  const activeTypo = draft.typography[textTarget];
  const updateTypo = (patch: Partial<typeof activeTypo>) =>
    setDraft((d) => ({
      ...d,
      typography: {
        ...d.typography,
        [textTarget]: { ...d.typography[textTarget], ...patch },
      },
    }));

  const getPreviewTextStyle = (t: any, defaultFont: string) => ({
    color: t.color,
    fontFamily: `"${t.fontFamily}", ${defaultFont}`,
    fontSize: `${t.fontSize}px`,
    fontWeight: t.bold ? 700 : 400,
    fontStyle: t.italic ? ('italic' as const) : ('normal' as const),
    textTransform: t.uppercase ? ('uppercase' as const) : ('none' as const),
    WebkitTextStroke: t.borderWidth ? `${t.borderWidth}px ${t.borderColor || '#000000'}` : undefined,
    paintOrder: t.textAboveBorder ? ('stroke fill' as const) : undefined,
    textShadow: t.shadowBlur
      ? `${t.shadowOffsetX || 0}px ${t.shadowOffsetY || 0}px ${t.shadowBlur}px ${t.shadowColor || 'rgba(0,0,0,0.45)'}`
      : undefined,
  });

  useEffect(() => {
    if (!draft.backgroundVideoUrl || !draft.backgroundVideoChromaEnabled) return;
    let rafId = 0;
    const hex = draft.backgroundVideoChromaColor.replace('#', '');
    const tr = parseInt(hex.slice(0, 2), 16) || 0;
    const tg = parseInt(hex.slice(2, 4), 16) || 255;
    const tb = parseInt(hex.slice(4, 6), 16) || 0;

    const renderFrame = () => {
      const video = videoRef.current;
      const canvas = chromaCanvasRef.current;
      if (video && canvas && video.readyState >= 2 && video.videoWidth > 0) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          try {
            const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = frame.data;
            for (let i = 0; i < data.length; i += 4) {
              const dr = data[i] - tr;
              const dg = data[i + 1] - tg;
              const db = data[i + 2] - tb;
              if (dr * dr + dg * dg + db * db < 9500) {
                data[i + 3] = 0;
              }
            }
            ctx.putImageData(frame, 0, 0);
          } catch {
            // cross-origin video fallback
          }
        }
      }
      rafId = requestAnimationFrame(renderFrame);
    };
    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [draft.backgroundVideoUrl, draft.backgroundVideoChromaEnabled, draft.backgroundVideoChromaColor]);

  const handleSave = () => {
    const finalName = name.trim() || 'Mi paleta';
    onSave(finalName, {
      backgroundColor: draft.backgroundColor,
      backgroundGlowColor: draft.backgroundGlowColor,
      backgroundStyle: draft.backgroundStyle,
      backgroundGradient: 'none',
      backgroundVideoUrl: draft.backgroundVideoEnabled && draft.backgroundVideoUrl ? draft.backgroundVideoUrl : undefined,
      backgroundVideoEnabled: draft.backgroundVideoEnabled,
      backgroundVideoOpacity: draft.backgroundVideoOpacity,
      backgroundVideoVolume: draft.backgroundVideoVolume,
      backgroundVideoBlur: draft.backgroundVideoBlur,
      backgroundImageOpacity: draft.backgroundVideoOpacity ?? 100,
      backgroundImageBlur: draft.backgroundVideoBlur,
      backgroundVideoChromaEnabled: draft.backgroundVideoChromaEnabled,
      backgroundVideoChromaColor: draft.backgroundVideoChromaColor,
      texturePreset: draft.texturePreset,
      ambientGlowOpacity: draft.ambientGlowOpacity,
      vignetteOpacity: draft.vignetteOpacity,
      accentColor: draft.accentColor,
      secondaryAccent: draft.secondaryAccent,
      textPrimary: draft.textPrimary,
      textMuted: draft.textMuted,
      typography: draft.typography,
      buttons: draft.buttons,
    } as any);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-xl border overflow-hidden flex flex-col max-h-[90vh]"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-4 py-3 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <h3 className="text-sm font-bold" style={{ color: 'var(--primary-accent)' }}>
            Nueva Paleta de Colores
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/5 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 flex-1 min-h-0 md:h-[580px] overflow-auto">
          {/* Lado izquierdo: Preview en vivo */}
          <div
            className="p-5 flex items-center justify-center border-b md:border-b-0 md:border-r h-full"
            style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
          >
            <div
              className="aspect-[9/16] h-[480px] max-h-full w-auto rounded-2xl border border-white/15 shadow-xl p-5 flex flex-col items-center justify-center text-center gap-3 relative overflow-hidden"
              style={{
                backgroundColor: draft.backgroundColor,
                backgroundImage:
                  draft.backgroundStyle === 'radial'
                    ? `radial-gradient(circle at 50% 35%, ${draft.backgroundGlowColor} 0%, ${draft.backgroundColor} 75%)`
                    : draft.backgroundStyle === 'linear'
                      ? `linear-gradient(160deg, ${draft.backgroundGlowColor} 0%, ${draft.backgroundColor} 80%)`
                      : undefined,
              }}
            >
              {draft.backgroundVideoUrl && draft.backgroundVideoEnabled && (
                <>
                  <video
                    ref={videoRef}
                    key={draft.backgroundVideoUrl}
                    src={draft.backgroundVideoUrl}
                    crossOrigin="anonymous"
                    autoPlay
                    loop
                    muted={draft.backgroundVideoVolume === 0}
                    playsInline
                    style={{
                      opacity: draft.backgroundVideoChromaEnabled ? 0 : (draft.backgroundVideoOpacity ?? 100) / 100,
                      filter: draft.backgroundVideoBlur ? `blur(${draft.backgroundVideoBlur}px)` : undefined,
                    }}
                    className="absolute inset-0 z-0 w-full h-full object-cover pointer-events-none"
                  />
                  {draft.backgroundVideoChromaEnabled && (
                    <canvas
                      ref={chromaCanvasRef}
                      style={{
                        opacity: (draft.backgroundVideoOpacity ?? 100) / 100,
                        filter: draft.backgroundVideoBlur ? `blur(${draft.backgroundVideoBlur}px)` : undefined,
                      }}
                      className="absolute inset-0 z-0 w-full h-full object-cover pointer-events-none"
                    />
                  )}
                </>
              )}
              {draft.texturePreset !== 'none' && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={getTextureOverlayStyle(draft.texturePreset, false)}
                />
              )}
              {draft.vignetteOpacity > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at center, transparent 45%, rgba(4, 10, 8, ${draft.vignetteOpacity}) 100%)`,
                  }}
                />
              )}
              <span
                className="tracking-[0.25em] relative z-10"
                style={getPreviewTextStyle(draft.typography.subtitle, 'sans-serif')}
              >
                Nuestra Boda
              </span>
              <h4
                className="leading-tight relative z-10"
                style={getPreviewTextStyle(draft.typography.title, 'serif')}
              >
                Camila &amp; Mateo
              </h4>
              <p
                className="leading-relaxed relative z-10"
                style={getPreviewTextStyle(draft.typography.content, 'sans-serif')}
              >
                Te invitamos a celebrar este día tan especial con nosotros.
              </p>
              <div className="w-12 h-px my-1 relative z-10" style={{ backgroundColor: draft.secondaryAccent }} />
              <button
                type="button"
                className="px-4 py-2 rounded-full shadow relative z-10"
                style={{
                  backgroundColor: draft.accentColor,
                  ...getPreviewTextStyle(draft.typography.button, 'sans-serif'),
                }}
              >
                Confirmar Asistencia
              </button>
            </div>
          </div>

          {/* Lado derecho: Tabs de configuración */}
          <div className="p-4 flex flex-col gap-3">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Nombre de la paleta
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Esmeralda & Oro"
                className="w-full h-8 px-2.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--bg-app)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-main)',
                }}
              />
            </label>

            <div className="grid grid-cols-4 gap-1 p-1 rounded-lg border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
              {(
                [
                  { id: 'colors', label: 'Paleta' },
                  { id: 'background', label: 'Fondo' },
                  { id: 'texts', label: 'Textos' },
                  { id: 'buttons', label: 'Botones' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`py-1.5 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                    tab === t.id ? 'text-white' : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: tab === t.id ? 'var(--primary-accent)' : 'transparent',
                    color: tab === t.id ? '#ffffff' : 'var(--text-main)',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-3 pt-1">
              {tab === 'colors' && (
                <>
                  <ColorPickerPopover
                    label="Color principal / Acento"
                    value={draft.accentColor}
                    onChange={(v) => setDraft((d) => ({ ...d, accentColor: v }))}
                    allowGradient={false}
                  />
                  <ColorPickerPopover
                    label="Acento secundario"
                    value={draft.secondaryAccent}
                    onChange={(v) => setDraft((d) => ({ ...d, secondaryAccent: v }))}
                    allowGradient={false}
                  />
                </>
              )}

              {tab === 'background' && (
                <>
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      Estilo de fondo
                    </span>
                    <div className="grid grid-cols-4 gap-1">
                      {(['solid', 'radial', 'linear', 'video'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setDraft((d) => ({ ...d, backgroundStyle: st as any }))}
                          className="h-7 rounded border text-[10px] capitalize cursor-pointer"
                          style={{
                            borderColor: draft.backgroundStyle === st ? 'var(--primary-accent)' : 'var(--border-color)',
                            color: draft.backgroundStyle === st ? 'var(--primary-accent)' : 'var(--text-muted)',
                          }}
                        >
                          {st === 'solid' ? 'Sólido' : st === 'radial' ? 'Radial' : st === 'linear' ? 'Lineal' : 'Video'}
                        </button>
                      ))}
                    </div>
                  </div>
                  {(draft.backgroundStyle as string) === 'video' && (
                    <div
                      className="p-2.5 rounded-lg border space-y-2.5"
                      style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold" style={{ color: 'var(--primary-accent)' }}>
                          Video de fondo
                        </p>
                        <label className="flex items-center gap-1.5 text-[11px] font-medium cursor-pointer" style={{ color: 'var(--text-main)' }}>
                          <input
                            type="checkbox"
                            checked={draft.backgroundVideoEnabled}
                            onChange={(e) => setDraft((d) => ({ ...d, backgroundVideoEnabled: e.target.checked }))}
                            className="accent-[var(--primary-accent)] rounded cursor-pointer"
                          />
                          Usar video
                        </label>
                      </div>
                      {uploadedVideoName ? (
                        <div
                          className="h-8 px-2.5 rounded border flex items-center justify-between gap-2 text-xs"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--border-color)',
                            color: 'var(--text-main)',
                          }}
                        >
                          <span className="truncate">{uploadedVideoName}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setUploadedVideoName(null);
                              setDraft((d) => ({ ...d, backgroundVideoUrl: '' }));
                            }}
                            className="p-0.5 rounded hover:text-rose-400 cursor-pointer shrink-0"
                            title="Quitar video subido"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <label className="block space-y-1">
                          <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                            URL del video (MP4 / WebM)
                          </span>
                          <input
                            type="url"
                            value={draft.backgroundVideoUrl}
                            onChange={(e) => setDraft((d) => ({ ...d, backgroundVideoUrl: e.target.value }))}
                            placeholder="https://.../video.mp4"
                            className="w-full h-8 px-2 rounded border text-xs"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--border-color)',
                              color: 'var(--text-main)',
                            }}
                          />
                        </label>
                      )}
                      <label
                        className="h-8 px-3 rounded border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                        style={{
                          borderColor: 'var(--border-color)',
                          backgroundColor: 'var(--bg-card)',
                          color: 'var(--primary-accent)',
                        }}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingVideo ? 'Subiendo video...' : 'Subir video al servidor'}
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/*"
                          className="hidden"
                          disabled={uploadingVideo}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setUploadingVideo(true);
                            try {
                              const uploaded = await invitationApi.uploadMedia(file);
                              setDraft((d) => ({ ...d, backgroundVideoUrl: uploaded.url }));
                              setUploadedVideoName(file.name);
                            } catch {
                              const localUrl = URL.createObjectURL(file);
                              setDraft((d) => ({ ...d, backgroundVideoUrl: localUrl }));
                              setUploadedVideoName(file.name);
                            } finally {
                              setUploadingVideo(false);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            <span>Alfa</span>
                            <span className="font-mono">{draft.backgroundVideoOpacity}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={draft.backgroundVideoOpacity}
                            onChange={(e) => setDraft((d) => ({ ...d, backgroundVideoOpacity: Number(e.target.value) }))}
                            className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            <span>Desenfoque</span>
                            <span className="font-mono">{draft.backgroundVideoBlur}px</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={20}
                            value={draft.backgroundVideoBlur}
                            onChange={(e) => setDraft((d) => ({ ...d, backgroundVideoBlur: Number(e.target.value) }))}
                            className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          <span>Volumen del video</span>
                          <span className="font-mono">
                            {draft.backgroundVideoVolume === 0 ? 'Silencio' : `${draft.backgroundVideoVolume}%`}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={draft.backgroundVideoVolume}
                          onChange={(e) => {
                            const vol = Number(e.target.value);
                            setDraft((d) => ({ ...d, backgroundVideoVolume: vol }));
                            if (videoRef.current) {
                              videoRef.current.muted = vol === 0;
                              videoRef.current.volume = vol / 100;
                            }
                          }}
                          className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t" style={{ borderColor: 'var(--border-color)' }}>
                        <label className="flex items-center gap-1.5 text-[11px] font-medium cursor-pointer" style={{ color: 'var(--text-main)' }}>
                          <input
                            type="checkbox"
                            checked={draft.backgroundVideoChromaEnabled}
                            onChange={(e) => setDraft((d) => ({ ...d, backgroundVideoChromaEnabled: e.target.checked }))}
                            className="accent-[var(--primary-accent)] rounded cursor-pointer"
                          />
                          Chroma Key
                        </label>
                        {draft.backgroundVideoChromaEnabled && (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={draft.backgroundVideoChromaColor}
                              onChange={(e) => setDraft((d) => ({ ...d, backgroundVideoChromaColor: e.target.value }))}
                              className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer p-0"
                            />
                            <span className="text-[10px] font-mono uppercase" style={{ color: 'var(--text-muted)' }}>
                              {draft.backgroundVideoChromaColor}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <ColorPickerPopover
                      label="Fondo base"
                      value={draft.backgroundColor}
                      onChange={(v) => setDraft((d) => ({ ...d, backgroundColor: v }))}
                      allowGradient={false}
                    />
                    {draft.backgroundStyle !== 'solid' && (
                      <ColorPickerPopover
                        label="Color de luz / degradado"
                        value={draft.backgroundGlowColor}
                        onChange={(v) => setDraft((d) => ({ ...d, backgroundGlowColor: v }))}
                        allowGradient={false}
                      />
                    )}
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      Textura
                    </span>
                    <div className="grid grid-cols-5 gap-1">
                      {(
                        [
                          { id: 'none', label: 'Ninguna' },
                          { id: 'linen', label: 'Lino' },
                          { id: 'paper', label: 'Papel' },
                          { id: 'silk', label: 'Seda' },
                          { id: 'grain', label: 'Grano' },
                        ] as const
                      ).map((tx) => (
                        <button
                          key={tx.id}
                          type="button"
                          onClick={() => setDraft((d) => ({ ...d, texturePreset: tx.id as any }))}
                          className="h-7 rounded border text-[10px] cursor-pointer"
                          style={{
                            borderColor: draft.texturePreset === tx.id ? 'var(--primary-accent)' : 'var(--border-color)',
                            color: draft.texturePreset === tx.id ? 'var(--primary-accent)' : 'var(--text-muted)',
                          }}
                        >
                          {tx.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      <span>Luz ambiental</span>
                      <span className="font-mono">{draft.ambientGlowOpacity}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={draft.ambientGlowOpacity}
                      onChange={(e) => setDraft((d) => ({ ...d, ambientGlowOpacity: Number(e.target.value) }))}
                      className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      <span>Viñeta</span>
                      <span className="font-mono">{Math.round(draft.vignetteOpacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.85}
                      step={0.05}
                      value={draft.vignetteOpacity}
                      onChange={(e) => setDraft((d) => ({ ...d, vignetteOpacity: Number(e.target.value) }))}
                      className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer"
                    />
                  </div>
                </>
              )}

              {tab === 'texts' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'title', label: 'Título' },
                        { id: 'subtitle', label: 'Subtítulo' },
                        { id: 'content', label: 'Contenido' },
                        { id: 'button', label: 'Botón' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTextTarget(item.id)}
                        className="h-7 rounded border text-[10px] font-semibold cursor-pointer"
                        style={{
                          borderColor: textTarget === item.id ? 'var(--primary-accent)' : 'var(--border-color)',
                          backgroundColor: textTarget === item.id ? 'var(--primary-accent)' : 'transparent',
                          color: textTarget === item.id ? '#ffffff' : 'var(--text-muted)',
                        }}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <FontPicker
                    label="Fuente"
                    value={activeTypo.fontFamily}
                    onChange={(v) => updateTypo({ fontFamily: v })}
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                        Tamaño
                      </span>
                      <div className="flex items-center gap-1 w-full">
                        <div
                          className="flex-1 flex items-center h-7 rounded-md border overflow-hidden min-w-0"
                          style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                        >
                          <button
                            type="button"
                            onClick={() => updateTypo({ fontSize: Math.max(8, activeTypo.fontSize - 1) })}
                            className="w-6 h-full flex items-center justify-center border-r cursor-pointer shrink-0 font-bold text-xs"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min={8}
                            max={72}
                            value={activeTypo.fontSize}
                            onChange={(e) => updateTypo({ fontSize: Number(e.target.value) || 12 })}
                            className="w-full h-full text-center bg-transparent outline-none font-bold text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            style={{ color: 'var(--text-main)' }}
                          />
                          <button
                            type="button"
                            onClick={() => updateTypo({ fontSize: Math.min(72, activeTypo.fontSize + 1) })}
                            className="w-6 h-full flex items-center justify-center border-l cursor-pointer shrink-0 font-bold text-xs"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                          >
                            +
                          </button>
                        </div>
                        <div
                          className="flex items-center h-7 rounded-md border p-0.5 shrink-0"
                          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        >
                          <span
                            className="px-1.5 h-full text-[9px] font-bold rounded-sm flex items-center justify-center text-white"
                            style={{ backgroundColor: 'var(--primary-accent)' }}
                          >
                            px
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                        Estilo
                      </span>
                      <div
                        className="flex items-center gap-0.5 h-7 p-0.5 rounded-md border"
                        style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                      >
                        <button
                          type="button"
                          onClick={() => updateTypo({ bold: !activeTypo.bold })}
                          className={`flex-1 h-full rounded-sm text-[10px] font-bold cursor-pointer ${
                            activeTypo.bold ? 'text-white' : ''
                          }`}
                          style={{
                            backgroundColor: activeTypo.bold ? 'var(--primary-accent)' : 'transparent',
                            color: activeTypo.bold ? '#ffffff' : 'var(--text-muted)',
                          }}
                        >
                          B
                        </button>
                        <button
                          type="button"
                          onClick={() => updateTypo({ italic: !activeTypo.italic })}
                          className="flex-1 h-full rounded-sm text-[10px] italic font-serif cursor-pointer"
                          style={{
                            backgroundColor: activeTypo.italic ? 'var(--primary-accent)' : 'transparent',
                            color: activeTypo.italic ? '#ffffff' : 'var(--text-muted)',
                          }}
                        >
                          I
                        </button>
                        <button
                          type="button"
                          onClick={() => updateTypo({ uppercase: !activeTypo.uppercase })}
                          className="flex-1 h-full rounded-sm text-[9px] font-bold cursor-pointer"
                          style={{
                            backgroundColor: activeTypo.uppercase ? 'var(--primary-accent)' : 'transparent',
                            color: activeTypo.uppercase ? '#ffffff' : 'var(--text-muted)',
                          }}
                        >
                          AA
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      Estilo de fuente
                    </span>
                    <StylePickerPopover
                      label=""
                      elementType="text"
                      styleConfig={activeTypo as any}
                      onChange={(updated) => updateTypo(updated as any)}
                    />
                  </div>
                </div>
              )}

              {tab === 'buttons' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'normal', label: 'Normal' },
                        { id: 'hover', label: 'Sobre' },
                        { id: 'disabled', label: 'Deshabilitado' },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setBtnState(st.id)}
                        className="h-7 rounded border text-[10px] font-semibold cursor-pointer"
                        style={{
                          borderColor: btnState === st.id ? 'var(--primary-accent)' : 'var(--border-color)',
                          backgroundColor: btnState === st.id ? 'var(--primary-accent)' : 'transparent',
                          color: btnState === st.id ? '#ffffff' : 'var(--text-muted)',
                        }}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                  <ColorPickerPopover
                    label={`Fondo del botón (${btnState === 'normal' ? 'Normal' : btnState === 'hover' ? 'Sobre' : 'Deshabilitado'})`}
                    value={draft.buttons[btnState].bg}
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        accentColor: btnState === 'normal' ? v : d.accentColor,
                        buttons: { ...d.buttons, [btnState]: { ...d.buttons[btnState], bg: v } },
                      }))
                    }
                    allowGradient={false}
                  />
                  <ColorPickerPopover
                    label={`Texto del botón (${btnState === 'normal' ? 'Normal' : btnState === 'hover' ? 'Sobre' : 'Deshabilitado'})`}
                    value={draft.buttons[btnState].text}
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        backgroundColor: btnState === 'normal' ? v : d.backgroundColor,
                        buttons: { ...d.buttons, [btnState]: { ...d.buttons[btnState], text: v } },
                      }))
                    }
                    allowGradient={false}
                  />
                </div>
              )}
            </div>

            <div className="pt-2 border-t flex justify-end gap-2" style={{ borderColor: 'var(--border-color)' }}>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
                style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--primary-accent)' }}
              >
                <Check className="w-3.5 h-3.5" />
                Guardar paleta
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
