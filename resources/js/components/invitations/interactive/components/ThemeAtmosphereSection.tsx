import { useEffect, useRef, useState } from 'react';
import { ColorPickerPopover } from '../../../ColorPickerPopover';
import { PaletteBuilderModal } from './PaletteBuilderModal';
import { CardBuilderModal, type CardConfigData } from './CardBuilderModal';
import { Check, Edit3, Palette, Plus, Trash2, Upload, X } from 'lucide-react';
import api from '../../../../lib/api';
import { THEME_PRESETS } from '../data/defaultInvitation';
import { invitationApi } from '../lib/apiClient';
import {
  BACKGROUND_STYLE_OPTIONS,
  TEXTURE_OPTIONS,
  buildBackgroundGradient,
  isLightColor,
  shiftHex,
} from '../lib/themeStyle';
import type {
  BackgroundStyle,
  ParticleDirection,
  ParticleLayer,
  ParticlePreset,
  TexturePreset,
  ThemeConfig,
  SceneConfig,
} from '../types/invitation';

interface ThemeAtmosphereSectionProps {
  theme: ThemeConfig;
  firstScene?: SceneConfig;
  onUpdateTheme: (patch: Partial<ThemeConfig>) => void;
  onApplyColorsToElements: () => void;
  simulatedTilt: { x: number; y: number } | null;
  onSimulatedTiltChange: (tilt: { x: number; y: number } | null) => void;
}

interface ColorSwatchInputProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}

function ColorSwatchInput({ label, value, onChange }: ColorSwatchInputProps) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#d9c078';
  return (
    <div className="space-y-1">
      <ColorPickerPopover
        label={label}
        value={safeHex}
        onChange={onChange}
        allowGradient={false}
      />
    </div>
  );
}

export function ThemeAtmosphereSection({
  theme,
  firstScene,
  onUpdateTheme,
  onApplyColorsToElements,
  simulatedTilt,
  onSimulatedTiltChange,
}: ThemeAtmosphereSectionProps) {
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);
  const bgVideoInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [uploadingBgVideo, setUploadingBgVideo] = useState(false);
  const [bgVideoNote, setBgVideoNote] = useState<string | null>(null);
  const [appliedElementsNotice, setAppliedElementsNotice] = useState(false);
  const [showCustomColors, setShowCustomColors] = useState(theme.presetId === 'custom');
  const [showPaletteModal, setShowPaletteModal] = useState(false);
  const [editingPalette, setEditingPalette] = useState<(typeof THEME_PRESETS)[number] | null>(null);
  const [customCards, setCustomCards] = useState<Array<{ id: number; name: string; config: CardConfigData }>>([]);
  const [newCardName, setNewCardName] = useState('');
  const [showCardModal, setShowCardModal] = useState(false);
  const [editingCard, setEditingCard] = useState<{ id: number; name: string; config: CardConfigData } | null>(null);
  const [newPaletteName, setNewPaletteName] = useState('');
  const [customPalettes, setCustomPalettes] = useState<any[]>([]);

  useEffect(() => {
    api
      .get('/invitation-palettes')
      .then((res) => {
        const rows = res.data?.data || [];
        setCustomPalettes(
          rows.map((r: any) => ({
            ...(r.config || {}),
            presetId: `db-${r.id}`,
            dbId: r.id,
            name: r.name,
          }))
        );
      })
      .catch(() => {});
    api
      .get('/invitation-cards')
      .then((res) => {
        setCustomCards(res.data?.data || []);
      })
      .catch(() => {});
  }, []);

  const handleAddPalette = () => {
    const name = newPaletteName.trim() || `Mi paleta ${customPalettes.length + 1}`;
    const id = `custom-${Date.now().toString(36)}`;
    const nextItem = {
      ...theme,
      presetId: id as any,
      name,
    };
    saveCustomPalettes([...customPalettes, nextItem as any]);
    onUpdateTheme({ presetId: id as any, name });
    setNewPaletteName('');
  };

  const currentStyle: BackgroundStyle = theme.backgroundStyle ?? 'radial';
  const currentGlow =
    theme.backgroundGlowColor ||
    shiftHex(theme.backgroundColor, isLightColor(theme.backgroundColor) ? 10 : 18);

  const handleBackgroundChange = (
    nextStyle: BackgroundStyle,
    nextBase: string,
    nextGlow: string
  ) => {
    onUpdateTheme({
      presetId: 'custom',
      backgroundStyle: nextStyle,
      backgroundColor: nextBase,
      backgroundGlowColor: nextGlow,
      backgroundGradient: buildBackgroundGradient(nextStyle, nextBase, nextGlow),
    });
  };

  const handleBgImageUpload = async (file: File) => {
    setUploadingBg(true);
    try {
      const asset = await invitationApi.uploadAsset(file);
      onUpdateTheme({
        presetId: 'custom',
        backgroundStyle: 'image',
        backgroundImageUrl: asset.url,
        backgroundImageOpacity: theme.backgroundImageOpacity ?? 55,
      });
    } finally {
      setUploadingBg(false);
    }
  };

  const handleBgVideoUpload = async (file: File) => {
    setUploadingBgVideo(true);
    setBgVideoNote(null);
    try {
      if (file.size > 2_500_000) {
        const blobUrl = URL.createObjectURL(file);
        onUpdateTheme({
          presetId: 'custom',
          backgroundStyle: 'video',
          backgroundVideoUrl: blobUrl,
          backgroundImageOpacity: theme.backgroundImageOpacity ?? 55,
          backgroundVideoSpeed: theme.backgroundVideoSpeed ?? 1,
          backgroundVideoLoop: theme.backgroundVideoLoop ?? true,
        });
        setBgVideoNote(
          'Vista previa local (archivo > 2.5 MB). Al publicar usa una URL directa o súbelo al servidor.'
        );
        return;
      }
      const asset = await invitationApi.uploadAsset(file);
      onUpdateTheme({
        presetId: 'custom',
        backgroundStyle: 'video',
        backgroundVideoUrl: asset.url,
        backgroundImageOpacity: theme.backgroundImageOpacity ?? 55,
        backgroundVideoSpeed: theme.backgroundVideoSpeed ?? 1,
        backgroundVideoLoop: theme.backgroundVideoLoop ?? true,
      });
    } finally {
      setUploadingBgVideo(false);
    }
  };

  const handleRecolorAll = () => {
    onApplyColorsToElements();
    setAppliedElementsNotice(true);
    window.setTimeout(() => setAppliedElementsNotice(false), 1800);
  };

  return (
    <>
      {/* Paleta (Lista + Agregar paleta) */}
      <div className="space-y-2.5 pt-3 border-t border-[var(--border-color)]">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium text-[var(--primary-accent)]">Paleta</p>
          <button
            type="button"
            onClick={() => setShowCustomColors((v) => !v)}
            className={`h-6 px-2 rounded text-[10px] flex items-center gap-1 border transition-colors cursor-pointer ${
              showCustomColors || theme.presetId === 'custom'
                ? 'border-[var(--primary-accent)]/50 bg-[var(--primary-accent)]/15 text-[var(--primary-accent)]'
                : 'border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--primary-accent)]'
            }`}
          >
            <Palette className="w-3 h-3" />
            {showCustomColors ? 'Ocultar colores' : 'Personalizar'}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={newPaletteName}
            onChange={(e) => setNewPaletteName(e.target.value)}
            placeholder="Nombre de nueva paleta..."
            className="flex-1 h-7 px-2 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[var(--text-main)] text-[11px] focus:outline-none focus:border-[var(--primary-accent)]"
          />
          <button
            type="button"
            onClick={() => setShowPaletteModal(true)}
            className="h-7 px-2.5 rounded bg-[var(--primary-accent)] text-white text-[10px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer hover:opacity-90"
            title="Crear nueva paleta personalizada"
          >
            <Plus className="w-3 h-3" />
            Agregar
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 max-h-56 overflow-y-auto studio-scroll pr-0.5">
          {[...THEME_PRESETS, ...customPalettes].map((preset) => {
            const isSelected = theme.presetId === preset.presetId;
            const isCustomItem = String(preset.presetId).startsWith('custom-');
            return (
              <div
                key={preset.presetId}
                onMouseEnter={(e) => {
                  const vid = e.currentTarget.querySelector('video');
                  if (vid) void vid.play().catch(() => {});
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    const vid = e.currentTarget.querySelector('video');
                    if (vid) vid.pause();
                  }
                }}
                onClick={(e) => {
                  e.currentTarget.parentElement?.querySelectorAll('video').forEach((v) => v.pause());
                  const vid = e.currentTarget.querySelector('video');
                  if (vid) void vid.play().catch(() => {});
                  e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
                  onUpdateTheme({
                    presetId: preset.presetId,
                    name: preset.name,
                    backgroundColor: preset.backgroundColor,
                    backgroundGlowColor: preset.backgroundGlowColor,
                    backgroundStyle: preset.backgroundStyle ?? 'radial',
                    backgroundGradient: preset.backgroundGradient ?? 'none',
                    backgroundImageUrl: undefined,
                    backgroundVideoUrl:
                      (preset as any).backgroundVideoEnabled === false
                        ? undefined
                        : (preset as any).backgroundVideoUrl || undefined,
                    backgroundVideoEnabled: (preset as any).backgroundVideoEnabled ?? true,
                    backgroundVideoOpacity: (preset as any).backgroundVideoOpacity ?? 100,
                    backgroundVideoBlur: (preset as any).backgroundVideoBlur ?? 0,
                    backgroundImageOpacity:
                      (preset as any).backgroundVideoOpacity ??
                      (preset as any).backgroundImageOpacity ??
                      100,
                    backgroundImageBlur: (preset as any).backgroundImageBlur ?? (preset as any).backgroundVideoBlur ?? 0,
                    backgroundVideoChromaEnabled: (preset as any).backgroundVideoChromaEnabled ?? false,
                    backgroundVideoChromaColor: (preset as any).backgroundVideoChromaColor ?? '#00ff00',
                    texturePreset: preset.texturePreset ?? 'none',
                    ambientGlowOpacity: preset.ambientGlowOpacity ?? 55,
                    vignetteOpacity: preset.vignetteOpacity,
                    accentColor: preset.accentColor,
                    secondaryAccent: preset.secondaryAccent,
                    textPrimary: preset.textPrimary,
                    textMuted: preset.textMuted,
                    particleType: preset.particleType,
                    particleDensity: preset.particleDensity,
                    particleSpeed: preset.particleSpeed,
                    parallaxStrength: preset.parallaxStrength,
                    typography: (preset as any).typography,
                    buttons: (preset as any).buttons,
                  });
                  setTimeout(() => onApplyColorsToElements?.(), 0);
                }}
                title={preset.name}
                className={`group p-1.5 rounded border flex flex-col gap-1 transition-colors cursor-pointer relative ${
                  isSelected
                    ? 'border-[var(--primary-accent)] bg-[var(--primary-accent)]/15'
                    : 'border-[var(--border-color)] hover:border-[var(--primary-accent)]/40 bg-[var(--bg-app)]'
                }`}
              >
                <div
                  className="h-6 w-full rounded-sm ring-1 ring-white/10 relative overflow-hidden"
                  style={{
                    backgroundColor: preset.backgroundColor,
                    backgroundImage:
                      preset.backgroundStyle === 'radial' && preset.backgroundGlowColor
                        ? `radial-gradient(circle at 50% 35%, ${preset.backgroundGlowColor} 0%, ${preset.backgroundColor} 85%)`
                        : preset.backgroundStyle === 'linear' && preset.backgroundGlowColor
                          ? `linear-gradient(160deg, ${preset.backgroundGlowColor} 0%, ${preset.backgroundColor} 85%)`
                          : preset.backgroundGradient !== 'none'
                            ? preset.backgroundGradient
                            : undefined,
                  }}
                >
                  {(preset as any).backgroundVideoUrl && (preset as any).backgroundVideoEnabled !== false && (
                    <video
                      src={(preset as any).backgroundVideoUrl}
                      muted
                      loop
                      playsInline
                      autoPlay={isSelected}
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                    />
                  )}
                  <div className="absolute bottom-1 right-1 flex items-center -space-x-1">
                    <span
                      className="w-2.5 h-2.5 rounded-full ring-1 ring-black/25"
                      style={{ backgroundColor: preset.accentColor }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full ring-1 ring-black/25"
                      style={{ backgroundColor: preset.textPrimary }}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-medium text-[var(--text-main)] truncate flex-1 min-w-0">
                    {preset.name}
                  </span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingPalette(preset);
                        setShowPaletteModal(true);
                      }}
                      className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--primary-accent)] cursor-pointer"
                      title="Editar paleta"
                    >
                      <Edit3 className="w-2.5 h-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        const dbId = (preset as any).dbId;
                        if (dbId) {
                          try {
                            await api.delete(`/invitation-palettes/${dbId}`);
                          } catch {
                            // ignore
                          }
                        }
                        setCustomPalettes((prev) => prev.filter((p) => p.presetId !== preset.presetId));
                      }}
                      className="p-0.5 rounded text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                      title="Eliminar paleta"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Custom Color Pickers */}
        {showCustomColors && (
          <div className="pt-2 space-y-2 border-t border-[var(--border-color)]">
            <div className="grid grid-cols-2 gap-1.5">
              <ColorSwatchInput
                label="Fondo base"
                value={theme.backgroundColor}
                onChange={(hex) => handleBackgroundChange(currentStyle, hex, currentGlow)}
              />
              <ColorSwatchInput
                label="Centro / luz"
                value={currentGlow}
                onChange={(hex) => handleBackgroundChange(currentStyle, theme.backgroundColor, hex)}
              />
              <ColorSwatchInput
                label="Acento principal"
                value={theme.accentColor}
                onChange={(hex) => onUpdateTheme({ presetId: 'custom', accentColor: hex })}
              />
              <ColorSwatchInput
                label="Acento secundario"
                value={theme.secondaryAccent}
                onChange={(hex) => onUpdateTheme({ presetId: 'custom', secondaryAccent: hex })}
              />
              <ColorSwatchInput
                label="Texto principal"
                value={theme.textPrimary}
                onChange={(hex) => onUpdateTheme({ presetId: 'custom', textPrimary: hex })}
              />
              <ColorSwatchInput
                label="Texto suave"
                value={theme.textMuted}
                onChange={(hex) => onUpdateTheme({ presetId: 'custom', textMuted: hex })}
              />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleRecolorAll}
          className="w-full h-8 rounded border border-[var(--border-color)] text-[11px] text-[var(--primary-accent)] hover:bg-[var(--primary-accent)]/15 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {appliedElementsNotice ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-300" />
              Colores aplicados a todas las páginas
            </>
          ) : (
            'Aplicar paleta a textos y adornos'
          )}
        </button>
      </div>

      {/* Tarjeta de Apertura (BD + Modal Editor) */}
      <div className="space-y-2.5 pt-3 border-t border-[var(--border-color)]">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium text-[var(--primary-accent)]">Tarjeta</p>
          <label className="flex items-center gap-1.5 text-[10px] font-medium text-[var(--text-main)] cursor-pointer">
            <input
              type="checkbox"
              checked={(theme as any).cardEnabled !== false}
              onChange={(e) => onUpdateTheme({ cardEnabled: e.target.checked } as any)}
              className="accent-[var(--primary-accent)] rounded cursor-pointer"
            />
            Activar
          </label>
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={newCardName}
            onChange={(e) => setNewCardName(e.target.value)}
            placeholder="Nombre de nueva tarjeta..."
            className="flex-1 h-7 px-2 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[var(--text-main)] text-[11px] focus:outline-none focus:border-[var(--primary-accent)]"
          />
          <button
            type="button"
            onClick={() => {
              setEditingCard(null);
              setShowCardModal(true);
            }}
            className="h-7 px-2.5 rounded bg-[var(--primary-accent)] text-white text-[10px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer hover:opacity-90"
          >
            <Plus className="w-3 h-3" />
            Agregar
          </button>
        </div>
        {customCards.length > 0 && (
          <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto studio-scroll pr-0.5">
            {customCards.map((card) => {
              const isSelected = (theme as any).cardId === card.id;
              return (
                <div
                  key={card.id}
                  onClick={() =>
                    onUpdateTheme({
                      cardId: card.id,
                      cardConfig: card.config,
                      cardEnabled: true,
                    } as any)
                  }
                  className={`p-1.5 rounded border flex items-center justify-between gap-1 cursor-pointer ${
                    isSelected
                      ? 'border-[var(--primary-accent)] bg-[var(--primary-accent)]/15'
                      : 'border-[var(--border-color)] bg-[var(--bg-app)] hover:border-[var(--primary-accent)]/40'
                  }`}
                >
                  <span className="text-[10px] font-medium text-[var(--text-main)] truncate flex-1 min-w-0">
                    {card.name}
                  </span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingCard(card);
                        setShowCardModal(true);
                      }}
                      className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--primary-accent)] cursor-pointer"
                      title="Editar tarjeta"
                    >
                      <Edit3 className="w-2.5 h-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        try {
                          await api.delete(`/invitation-cards/${card.id}`);
                        } catch {
                          // ignore
                        }
                        setCustomCards((prev) => prev.filter((c) => c.id !== card.id));
                      }}
                      className="p-0.5 rounded text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                      title="Eliminar tarjeta"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Background Style & Atmosphere */}
      <div className="space-y-3 pt-3 border-t border-[var(--border-color)]">
        <p className="text-[11px] font-medium text-[var(--primary-accent)]">Fondo y textura</p>

        <div className="grid grid-cols-5 gap-1">
          {BACKGROUND_STYLE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => handleBackgroundChange(opt.value, theme.backgroundColor, currentGlow)}
              className={`h-7 rounded text-[10px] border transition-colors cursor-pointer ${
                currentStyle === opt.value
                  ? 'border-[var(--primary-accent)] bg-[var(--primary-accent)]/15 text-[var(--primary-accent)]'
                  : 'border-[var(--border-color)] bg-[#0c1110] text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {currentStyle === 'image' && (
          <div className="space-y-2 p-2.5 rounded border border-[var(--border-color)] bg-[#0c1110]">
            <div className="flex items-center gap-1.5">
              <input
                type="url"
                placeholder="URL de imagen de fondo..."
                value={theme.backgroundImageUrl ?? ''}
                onChange={(e) =>
                  onUpdateTheme({
                    presetId: 'custom',
                    backgroundStyle: 'image',
                    backgroundImageUrl: e.target.value,
                  })
                }
                className="flex-1 min-w-0 h-7 px-2 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[10px] text-[var(--text-main)] placeholder:text-[#6f837c]"
              />
              {theme.backgroundImageUrl && (
                <button
                  type="button"
                  onClick={() => onUpdateTheme({ backgroundImageUrl: undefined })}
                  className="h-7 w-7 rounded border border-[var(--border-color)] flex items-center justify-center text-[var(--text-muted)] hover:text-rose-300 cursor-pointer shrink-0"
                  title="Quitar imagen"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <input
              ref={bgFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleBgImageUpload(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={uploadingBg}
              onClick={() => bgFileInputRef.current?.click()}
              className="w-full h-7 rounded border border-[var(--border-color)] text-[10px] text-[var(--primary-accent)] hover:bg-[var(--primary-accent)]/15 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3 h-3" />
              {uploadingBg ? 'Subiendo...' : 'Subir imagen de fondo'}
            </button>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-[var(--text-muted)]">Opacidad de imagen</span>
                <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                  {theme.backgroundImageOpacity ?? 55}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                value={theme.backgroundImageOpacity ?? 55}
                onChange={(e) => onUpdateTheme({ backgroundImageOpacity: Number(e.target.value) })}
                className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-[var(--text-muted)]">Desenfoque</span>
                <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                  {theme.backgroundImageBlur ?? 0} px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                value={theme.backgroundImageBlur ?? 0}
                onChange={(e) => onUpdateTheme({ backgroundImageBlur: Number(e.target.value) })}
                className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
              />
            </div>
          </div>
        )}

        {currentStyle === 'video' && (
          <div className="space-y-2 p-2.5 rounded border border-[var(--border-color)] bg-[#0c1110]">
            <p className="text-[10px] text-[var(--text-muted)] leading-snug">
              Reproduce un video en silencio detrás de tu invitación. La paleta, textura, brillo y viñeta se mantienen encima para cuidar la lectura.
            </p>

            <div className="flex items-center gap-1.5">
              <input
                type="url"
                placeholder="URL de video MP4 / WebM..."
                value={theme.backgroundVideoUrl ?? ''}
                onChange={(e) => {
                  setBgVideoNote(null);
                  onUpdateTheme({
                    presetId: 'custom',
                    backgroundStyle: 'video',
                    backgroundVideoUrl: e.target.value,
                  });
                }}
                className="flex-1 min-w-0 h-7 px-2 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[10px] text-[var(--text-main)] placeholder:text-[#6f837c]"
              />
              {theme.backgroundVideoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setBgVideoNote(null);
                    onUpdateTheme({ backgroundVideoUrl: undefined });
                  }}
                  className="h-7 w-7 rounded border border-[var(--border-color)] flex items-center justify-center text-[var(--text-muted)] hover:text-rose-300 cursor-pointer shrink-0"
                  title="Quitar video"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <input
              ref={bgVideoInputRef}
              type="file"
              accept="video/mp4,video/webm,video/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleBgVideoUpload(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={uploadingBgVideo}
              onClick={() => bgVideoInputRef.current?.click()}
              className="w-full h-7 rounded border border-[var(--border-color)] text-[10px] text-[var(--primary-accent)] hover:bg-[var(--primary-accent)]/15 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3 h-3" />
              {uploadingBgVideo ? 'Cargando video...' : 'Subir video de fondo (MP4 / WebM)'}
            </button>

            {bgVideoNote && (
              <p className="text-[10px] text-amber-300/90 leading-snug">{bgVideoNote}</p>
            )}

            <input
              type="url"
              placeholder="URL de imagen póster opcional..."
              value={theme.backgroundVideoPosterUrl ?? ''}
              onChange={(e) =>
                onUpdateTheme({
                  backgroundVideoPosterUrl: e.target.value || undefined,
                })
              }
              className="w-full h-7 px-2 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[10px] text-[var(--text-main)] placeholder:text-[#6f837c]"
            />

            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-[var(--text-muted)]">Opacidad del video</span>
                <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                  {theme.backgroundImageOpacity ?? 55}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                value={theme.backgroundImageOpacity ?? 55}
                onChange={(e) => onUpdateTheme({ backgroundImageOpacity: Number(e.target.value) })}
                className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-[var(--text-muted)]">Desenfoque</span>
                <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                  {theme.backgroundImageBlur ?? 0} px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                value={theme.backgroundImageBlur ?? 0}
                onChange={(e) => onUpdateTheme({ backgroundImageBlur: Number(e.target.value) })}
                className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-[var(--text-muted)]">Velocidad</span>
                <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                  {(theme.backgroundVideoSpeed ?? 1).toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={0.25}
                max={2}
                step={0.05}
                value={theme.backgroundVideoSpeed ?? 1}
                onChange={(e) => onUpdateTheme({ backgroundVideoSpeed: Number(e.target.value) })}
                className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
              />
            </div>

            <label className="flex items-center gap-2 text-[10px] text-[var(--text-main)] cursor-pointer pt-0.5">
              <input
                type="checkbox"
                checked={theme.backgroundVideoLoop ?? true}
                onChange={(e) => onUpdateTheme({ backgroundVideoLoop: e.target.checked })}
                className="accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer"
              />
              Repetir en bucle
            </label>
          </div>
        )}

        <label className="block space-y-1">
          <span className="text-[11px] text-[var(--text-muted)]">Textura de superficie</span>
          <select
            value={theme.texturePreset ?? 'none'}
            onChange={(e) => onUpdateTheme({ texturePreset: e.target.value as TexturePreset })}
            className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)]"
          >
            {TEXTURE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[var(--text-muted)]">Intensidad de viñeta</span>
            <span className="font-mono tabular-nums text-[var(--primary-accent)]">
              {Math.round((theme.vignetteOpacity ?? 0.45) * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={85}
            value={Math.round((theme.vignetteOpacity ?? 0.45) * 100)}
            onChange={(e) => onUpdateTheme({ vignetteOpacity: Number(e.target.value) / 100 })}
            className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[var(--text-muted)]">Brillo ambiental</span>
            <span className="font-mono tabular-nums text-[var(--primary-accent)]">
              {theme.ambientGlowOpacity ?? 55}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={theme.ambientGlowOpacity ?? 55}
            onChange={(e) => onUpdateTheme({ ambientGlowOpacity: Number(e.target.value) })}
            className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
          />
        </div>
      </div>

      {/* Floating Particles & Gyroscope */}
      <div className="space-y-3 pt-3 border-t border-[var(--border-color)]">
        <p className="text-[11px] font-medium text-[var(--primary-accent)]">Partículas flotantes (canvas)</p>
        <select
          value={theme.particleType}
          onChange={(e) => onUpdateTheme({ particleType: e.target.value as ParticlePreset })}
          className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)]"
        >
          <option value="dandelion">Dientes de león + polvo</option>
          <option value="gold_dust">Polvo dorado luminoso</option>
          <option value="petals">Pétalos en caída 3D</option>
          <option value="sparkles">Destellos / estrellas</option>
          <option value="bokeh">Bokeh cinematográfico</option>
          <option value="fireflies">Luciérnagas cálidas</option>
          <option value="confetti">Confeti metálico fino</option>
          <option value="snow">Nieve / pelusa suave</option>
          <option value="none">Desactivadas</option>
        </select>

        {theme.particleType !== 'none' && (
          <>
            <div className="flex items-center gap-2">
              <label className="flex-1 flex items-center gap-2 p-1.5 rounded bg-[#0c1110] border border-[var(--border-color)] cursor-pointer">
                <input
                  type="color"
                  value={
                    /^#[0-9a-fA-F]{6}$/.test(theme.particleColor ?? '')
                      ? theme.particleColor
                      : /^#[0-9a-fA-F]{6}$/.test(theme.accentColor)
                        ? theme.accentColor
                        : '#d9c078'
                  }
                  onChange={(e) => onUpdateTheme({ particleColor: e.target.value })}
                  className="w-5 h-5 border-0 bg-transparent cursor-pointer shrink-0 p-0"
                />
                <span className="text-[10px] text-[#c8d4ce] truncate">
                  {theme.particleColor ? `Color propio (${theme.particleColor})` : 'Color del acento'}
                </span>
              </label>
              {theme.particleColor && (
                <button
                  type="button"
                  onClick={() => onUpdateTheme({ particleColor: undefined })}
                  className="h-8 px-2 rounded border border-[var(--border-color)] text-[10px] text-[var(--text-muted)] hover:text-[var(--primary-accent)] cursor-pointer"
                  title="Volver al color de acento"
                >
                  Auto
                </button>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[var(--text-muted)]">Densidad</span>
                <span className="font-mono tabular-nums text-[var(--primary-accent)]">{theme.particleDensity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={theme.particleDensity}
                onChange={(e) => onUpdateTheme({ particleDensity: Number(e.target.value) })}
                className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <div className="flex justify-between text-[10px]">
                  <span className="text-[var(--text-muted)]">Velocidad</span>
                  <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                    {(theme.particleSpeed ?? 0.9).toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2.5}
                  step={0.1}
                  value={theme.particleSpeed ?? 0.9}
                  onChange={(e) => onUpdateTheme({ particleSpeed: Number(e.target.value) })}
                  className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px]">
                  <span className="text-[var(--text-muted)]">Tamaño</span>
                  <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                    {(theme.particleSize ?? 1).toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={theme.particleSize ?? 1}
                  onChange={(e) => onUpdateTheme({ particleSize: Number(e.target.value) })}
                  className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[var(--text-muted)]">Opacidad</span>
                <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                  {theme.particleOpacity ?? 100}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={theme.particleOpacity ?? 100}
                onChange={(e) => onUpdateTheme({ particleOpacity: Number(e.target.value) })}
                className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[10px] text-[var(--text-muted)]">Dirección</span>
                <select
                  value={theme.particleDirection ?? 'default'}
                  onChange={(e) =>
                    onUpdateTheme({ particleDirection: e.target.value as ParticleDirection })
                  }
                  className="w-full h-7 px-1.5 rounded bg-[#0c1110] border border-[var(--border-color)] text-[10px] text-[var(--text-main)]"
                >
                  <option value="default">Natural</option>
                  <option value="up">Hacia arriba</option>
                  <option value="down">Hacia abajo</option>
                  <option value="drift">Brisa lateral</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[10px] text-[var(--text-muted)]">Capa</span>
                <select
                  value={theme.particleLayer ?? 'front'}
                  onChange={(e) =>
                    onUpdateTheme({ particleLayer: e.target.value as ParticleLayer })
                  }
                  className="w-full h-7 px-1.5 rounded bg-[#0c1110] border border-[var(--border-color)] text-[10px] text-[var(--text-main)]"
                >
                  <option value="front">Delante del texto</option>
                  <option value="back">Detrás del texto</option>
                </select>
              </label>
            </div>

            <div className="space-y-1.5 pt-0.5">
              <label className="flex items-center gap-2 text-[11px] text-[var(--text-main)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={theme.particleInteractive ?? true}
                  onChange={(e) => onUpdateTheme({ particleInteractive: e.target.checked })}
                  className="accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer"
                />
                Reaccionar sutilmente al cursor / toque
              </label>
              <label className="flex items-center gap-2 text-[11px] text-[var(--text-main)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={theme.particleBurstEnabled ?? true}
                  onChange={(e) => onUpdateTheme({ particleBurstEnabled: e.target.checked })}
                  className="accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer"
                />
                Ráfaga festiva al abrir o confirmar RSVP
              </label>
            </div>
          </>
        )}

        <div className="space-y-1 pt-1 border-t border-[var(--border-color)]">
          <div className="flex justify-between text-[11px]">
            <span className="text-[var(--text-muted)]">Intensidad de paralaje</span>
            <span className="font-mono tabular-nums text-[var(--primary-accent)]">{theme.parallaxStrength}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={theme.parallaxStrength}
            onChange={(e) => onUpdateTheme({ parallaxStrength: Number(e.target.value) })}
            className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
          />
        </div>

        <div className="pt-2 border-t border-[var(--border-color)] space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--primary-accent)]">Simular giroscopio</span>
            {simulatedTilt && (
              <button
                type="button"
                onClick={() => onSimulatedTiltChange(null)}
                className="text-[10px] text-[var(--text-muted)] hover:text-[var(--primary-accent)] cursor-pointer"
              >
                Centrar
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <div className="flex justify-between text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                <span>Eje X</span>
                <span>{Math.round((simulatedTilt?.x ?? 0) * 22)}°</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={simulatedTilt?.x ?? 0}
                onChange={(e) =>
                  onSimulatedTiltChange({
                    x: Number(e.target.value),
                    y: simulatedTilt?.y ?? 0,
                  })
                }
                className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
              />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                <span>Eje Y</span>
                <span>{Math.round((simulatedTilt?.y ?? 0) * 22)}°</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={simulatedTilt?.y ?? 0}
                onChange={(e) =>
                  onSimulatedTiltChange({
                    x: simulatedTilt?.x ?? 0,
                    y: Number(e.target.value),
                  })
                }
                className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Opening Gate Settings */}
        <div className="pt-2 border-t border-[var(--border-color)] space-y-2">
          <label className="flex items-center gap-2 text-[11px] text-[var(--text-main)] cursor-pointer">
            <input
              type="checkbox"
              checked={theme.openingGateEnabled}
              onChange={(e) => onUpdateTheme({ openingGateEnabled: e.target.checked })}
              className="accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer"
            />
            Mostrar pantalla inicial &ldquo;{theme.openingGateLabel || 'Abrir invitación'}&rdquo;
          </label>

          {theme.openingGateEnabled && (
            <label className="block space-y-1">
              <span className="text-[10px] text-[var(--text-muted)]">Texto del botón de apertura</span>
              <input
                type="text"
                maxLength={48}
                placeholder="Abrir invitación"
                value={theme.openingGateLabel}
                onChange={(e) => onUpdateTheme({ openingGateLabel: e.target.value })}
                className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] text-[11px]"
              />
            </label>
          )}
        </div>
      </div>

      {showPaletteModal && (
        <PaletteBuilderModal
          initialTheme={editingPalette ? { ...theme, ...editingPalette } : theme}
          initialName={editingPalette ? editingPalette.name : newPaletteName}
          onClose={() => {
            setShowPaletteModal(false);
            setEditingPalette(null);
          }}
          onSave={async (name, patch) => {
            const fullConfig = { ...theme, ...patch, name };
            const dbId = (editingPalette as any)?.dbId;
            if (editingPalette && dbId) {
              try {
                const res = await api.put(`/invitation-palettes/${dbId}`, { name, config: fullConfig });
                const saved = res.data?.data;
                setCustomPalettes((prev) =>
                  prev.map((p) =>
                    p.presetId === editingPalette.presetId
                      ? { ...(saved?.config || fullConfig), presetId: `db-${dbId}`, dbId, name }
                      : p
                  )
                );
              } catch {
                // ignore
              }
              onUpdateTheme({ ...patch, presetId: editingPalette.presetId as any, name });
            } else {
              try {
                const res = await api.post('/invitation-palettes', { name, config: fullConfig });
                const saved = res.data?.data;
                const newDbId = saved?.id;
                const presetId = newDbId ? `db-${newDbId}` : `custom-${Date.now().toString(36)}`;
                setCustomPalettes((prev) => [
                  ...prev,
                  { ...(saved?.config || fullConfig), presetId, dbId: newDbId, name },
                ]);
                onUpdateTheme({ ...patch, presetId: presetId as any, name });
              } catch {
                onUpdateTheme({ ...patch, name });
              }
            }
            setNewPaletteName('');
            setEditingPalette(null);
            setShowPaletteModal(false);
          }}
        />
      )}

      {showCardModal && (
        <CardBuilderModal
          initialTheme={theme}
          firstScene={firstScene}
          initialName={editingCard ? editingCard.name : newCardName}
          initialConfig={editingCard?.config}
          onClose={() => {
            setShowCardModal(false);
            setEditingCard(null);
          }}
          onSave={async (name, config) => {
            if (editingCard) {
              try {
                const res = await api.put(`/invitation-cards/${editingCard.id}`, { name, config });
                const saved = res.data?.data || { id: editingCard.id, name, config };
                setCustomCards((prev) => prev.map((c) => (c.id === editingCard.id ? saved : c)));
                onUpdateTheme({ cardId: saved.id, cardConfig: saved.config, cardEnabled: true } as any);
              } catch {
                // ignore
              }
            } else {
              try {
                const res = await api.post('/invitation-cards', { name, config });
                const saved = res.data?.data;
                if (saved) {
                  setCustomCards((prev) => [...prev, saved]);
                  setEditingCard(saved);
                  onUpdateTheme({ cardId: saved.id, cardConfig: saved.config, cardEnabled: true } as any);
                }
              } catch {
                // ignore
              }
            }
            setNewCardName('');
          }}
        />
      )}
    </>
  );
}
