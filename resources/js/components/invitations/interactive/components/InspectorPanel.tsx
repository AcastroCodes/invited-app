import { useEffect, useRef, useState } from 'react';
import { ColorPickerPopover } from '../../../ColorPickerPopover';
import { StylePickerPopover } from '../../../StylePickerPopover';
import FontPicker from '../../../events/FontPicker';
import { CtrlPixelPorcentage } from '../../../events/PhotoManager';
import { Copy, Download, Trash2, Upload, Check, Music, X, ChevronDown, ChevronRight, ZoomIn } from 'lucide-react';
import { EASING_OPTIONS } from '../data/defaultInvitation';
import { invitationApi, validateInvitationSchema } from '../lib/apiClient';
import { formatSecondsMmSs, resolveThemeAudioTracks } from '../lib/audioEngine';
import { BACKGROUND_STYLE_OPTIONS } from '../lib/themeStyle';
import { TRANSITION_CATEGORIES, TRANSITION_OPTIONS } from '../lib/transitions';
import type {
  ActionType,
  BackgroundStyle,
  CameraConfig,
  EasingCurve,
  FontFamilyKey,
  InvitationElement,
  InvitationScene,
  InvitationSchema,
  MapStyleMode,
  SceneAudioConfig,
  SceneAudioMode,
  SceneBackgroundOverride,
  ThemeConfig,
  TransitionType,
} from '../types/invitation';
import { AudioLibrarySection } from './AudioLibrarySection';
import { OrnamentInspector } from './OrnamentInspector';
import { MAP_STYLE_OPTIONS, geocodeAddress } from './OsmMapView';
import { RichElementInspector } from './RichElementInspector';
import { ThemeAtmosphereSection } from './ThemeAtmosphereSection';

type InspectorTab = 'element' | 'camera' | 'theme' | 'json';

interface InspectorPanelProps {
  invitation: InvitationSchema;
  scene: InvitationScene;
  selectedElement: InvitationElement | null;
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  onUpdateElement: (id: string, patch: Partial<InvitationElement>) => void;
  onDeleteElement: (id: string) => void;
  onFocusElement?: (element: SceneElement) => void;
  onUpdateCamera: (patch: Partial<CameraConfig>) => void;
  onUpdateAllCameras: (patch: Partial<CameraConfig>) => void;
  onUpdateSceneHoldMs: (sceneIndex: number, holdMs: number) => void;
  onUpdateSceneAudio: (audio: SceneAudioConfig) => void;
  onUpdateSceneBackground: (bg: SceneBackgroundOverride) => void;
  onApplyColorsToElements: () => void;
  onToggleSceneVisibility: () => void;
  onUpdateTheme: (patch: Partial<ThemeConfig>) => void;
  onUpdateMeta: (patch: Partial<InvitationSchema['meta']> & { slug?: string }) => void;
  onImportSchema: (schema: InvitationSchema) => void;
  onPreviewTransition: () => void;
  simulatedTilt: { x: number; y: number } | null;
  onSimulatedTiltChange: (tilt: { x: number; y: number } | null) => void;
}

const FONT_OPTIONS: FontFamilyKey[] = [
  'Great Vibes',
  'Pinyon Script',
  'Cormorant Garamond',
  'Cinzel',
  'Plus Jakarta Sans',
];

export function InspectorPanel({
  invitation,
  scene,
  selectedElement,
  activeTab,
  onTabChange,
  onUpdateElement,
  onDeleteElement,
  onFocusElement,
  onUpdateCamera,
  onUpdateAllCameras,
  onUpdateSceneHoldMs,
  onUpdateSceneAudio,
  onUpdateSceneBackground,
  onApplyColorsToElements,
  onToggleSceneVisibility,
  onUpdateTheme,
  onUpdateMeta,
  onImportSchema,
  onPreviewTransition,
  simulatedTilt,
  onSimulatedTiltChange,
}: InspectorPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sceneBgVideoInputRef = useRef<HTMLInputElement | null>(null);
  const [jsonDraft, setJsonDraft] = useState('');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    position: true,
    effects: true,
    specific: true,
  });
  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  useEffect(() => {
    if (activeTab === 'json') {
      setJsonDraft(JSON.stringify(invitation, null, 2));
      setJsonError('');
    }
  }, [activeTab]);
  const [jsonError, setJsonError] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingSceneBgVideo, setUploadingSceneBgVideo] = useState(false);
  const [sceneBgVideoNote, setSceneBgVideoNote] = useState<string | null>(null);
  const [cameraScope, setCameraScope] = useState<'single' | 'all'>('single');
  const [appliedAllNotice, setAppliedAllNotice] = useState(false);
  const [searchingBtnMap, setSearchingBtnMap] = useState(false);
  const [btnMapMsg, setBtnMapMsg] = useState<string | null>(null);
  const availableTracks = resolveThemeAudioTracks(invitation.theme);

  const handleSceneBgVideoUpload = async (file: File) => {
    setUploadingSceneBgVideo(true);
    setSceneBgVideoNote(null);
    try {
      const current = scene.backgroundOverride ?? { enabled: true };
      if (file.size > 2_500_000) {
        const blobUrl = URL.createObjectURL(file);
        onUpdateSceneBackground({
          ...current,
          enabled: true,
          backgroundStyle: 'video',
          backgroundVideoUrl: blobUrl,
          overlayOpacity: current.overlayOpacity ?? 55,
          backgroundVideoSpeed: current.backgroundVideoSpeed ?? 1,
          backgroundVideoLoop: current.backgroundVideoLoop ?? true,
        });
        setSceneBgVideoNote(
          'Vista previa local (archivo > 2.5 MB). Al publicar usa una URL directa o súbelo al servidor.'
        );
        return;
      }
      const asset = await invitationApi.uploadAsset(file);
      onUpdateSceneBackground({
        ...current,
        enabled: true,
        backgroundStyle: 'video',
        backgroundVideoUrl: asset.url,
        overlayOpacity: current.overlayOpacity ?? 55,
        backgroundVideoSpeed: current.backgroundVideoSpeed ?? 1,
        backgroundVideoLoop: current.backgroundVideoLoop ?? true,
      });
    } finally {
      setUploadingSceneBgVideo(false);
    }
  };

  const handleUploadFile = async (file: File) => {
    if (!selectedElement || selectedElement.type !== 'image') return;
    setUploading(true);
    try {
      const asset = await invitationApi.uploadAsset(file);
      onUpdateElement(selectedElement.id, { src: asset.url, alt: asset.filename });
    } finally {
      setUploading(false);
    }
  };

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(invitation, null, 2));
    setCopiedJson(true);
    window.setTimeout(() => setCopiedJson(false), 1600);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(invitation, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invitation.slug || 'invitacion'}-schema.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 800);
  };

  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonDraft);
      const check = validateInvitationSchema(parsed);
      if (!check.valid) {
        setJsonError(check.errors.join(' '));
        return;
      }
      setJsonError('');
      onImportSchema(parsed as InvitationSchema);
    } catch {
      setJsonError('JSON inválido: revisa la sintaxis.');
    }
  };

  return (
    <aside className="w-[310px] shrink-0 border-l border-[var(--border-color)] bg-[var(--bg-card)] flex flex-col h-full overflow-hidden">
      {/* Clean Inspector Header */}
      <div className="h-10 px-4 border-b border-[var(--border-color)] flex items-center justify-between shrink-0 bg-[var(--bg-app)]">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--primary-accent)]">
          {activeTab === 'theme'
            ? 'Invitación · Propiedades'
            : activeTab === 'camera'
              ? 'Escena · Propiedades'
              : activeTab === 'element'
                ? 'Elemento · Propiedades'
                : 'JSON'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll p-2 space-y-3 text-xs">
        {activeTab === 'element' && (
          <>
            {!selectedElement ? (
              <div className="py-10 text-center space-y-2 text-[var(--text-muted)]">
                <p className="text-[var(--text-main)] font-medium">Sin elemento seleccionado</p>
                <p className="text-[11px] leading-relaxed">
                  Haz clic en cualquier texto, adorno botánico o botón del lienzo para editar su
                  tipografía, posición y profundidad de paralaje.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-color)]">
                  <input
                    type="text"
                    value={selectedElement.name}
                    onChange={(e) => onUpdateElement(selectedElement.id, { name: e.target.value })}
                    className="bg-transparent text-sm font-medium text-[var(--text-main)] focus:outline-none focus:border-b focus:border-[var(--primary-accent)] truncate w-full"
                  />
                  {onFocusElement && (
                    <button
                      type="button"
                      onClick={() => onFocusElement(selectedElement)}
                      aria-label="Acercar al elemento"
                      title="Acercar / enfocar elemento en el visor"
                      className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--primary-accent)] hover:bg-[var(--primary-accent)]/10 transition-colors cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteElement(selectedElement.id)}
                    aria-label="Eliminar elemento"
                    className="p-1.5 rounded text-[#a2938d] hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Transform & Position Accordion */}
                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)]/50 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSection('position')}
                    className="w-full px-2.5 py-2 flex items-center justify-between text-left hover:bg-white/[0.02] cursor-pointer"
                  >
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--primary-accent)]">
                      Posición y escala
                    </span>
                    <div className="flex items-center gap-2">
                      {selectedElement.type === 'text' && (
                        <label
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1 text-[10px] font-medium text-[var(--text-main)] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={(selectedElement as any).boxMode !== false}
                            onChange={(e) =>
                              onUpdateElement(selectedElement.id, { boxMode: e.target.checked } as any)
                            }
                            className="accent-[var(--primary-accent)] rounded cursor-pointer"
                          />
                          Ajustar
                        </label>
                      )}
                      {openSections.position ? (
                        <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      )}
                    </div>
                  </button>
                  {openSections.position && (
                  <div className="px-2 pb-2.5 space-y-2 border-t border-[var(--border-color)]/60 pt-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">Posición X</span>
                      <CtrlPixelPorcentage
                          value={selectedElement.x}
                          unit={(selectedElement as any).xUnit || '%'}
                          onChangeValue={(v) => onUpdateElement(selectedElement.id, { x: v })}
                          onChangeUnit={(u) => onUpdateElement(selectedElement.id, { xUnit: u } as any)}
                          min={0}
                          max={((selectedElement as any).xUnit || '%') === '%' ? 100 : 1080}
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">Posición Y</span>
                      <CtrlPixelPorcentage
                          value={selectedElement.y}
                          unit={(selectedElement as any).yUnit || '%'}
                          onChangeValue={(v) => onUpdateElement(selectedElement.id, { y: v })}
                          onChangeUnit={(u) => onUpdateElement(selectedElement.id, { yUnit: u } as any)}
                          min={0}
                          max={((selectedElement as any).yUnit || '%') === '%' ? 100 : 1920}
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">Ancho</span>
                      <CtrlPixelPorcentage
                          value={selectedElement.width}
                          unit={(selectedElement as any).wUnit || '%'}
                          onChangeValue={(v) => onUpdateElement(selectedElement.id, { width: v })}
                          onChangeUnit={(u) => onUpdateElement(selectedElement.id, { wUnit: u } as any)}
                          min={8}
                          max={((selectedElement as any).wUnit || '%') === '%' ? 120 : 1080}
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">Alto</span>
                      <CtrlPixelPorcentage
                          value={(selectedElement as any).heightPx ?? 0}
                          unit={(selectedElement as any).hUnit || 'px'}
                          onChangeValue={(v) =>
                            onUpdateElement(selectedElement.id, {
                              heightPx: v > 0 ? v : undefined,
                            } as any)
                          }
                          onChangeUnit={(u) => onUpdateElement(selectedElement.id, { hUnit: u } as any)}
                          min={0}
                          max={((selectedElement as any).hUnit || 'px') === '%' ? 100 : 1920}
                        />
                    </div>
                    <div className="flex flex-col gap-1 col-span-2">
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">Rotación</span>
                      <div className="flex items-center gap-1.5 w-full">
                        <div
                          className="flex-1 flex items-center h-8 rounded-xl border overflow-hidden transition-all focus-within:ring-1 focus-within:ring-[var(--primary-accent)] shadow-2xs min-w-0"
                          style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                        >
                          <button
                            type="button"
                            onClick={() => onUpdateElement(selectedElement.id, { rotate: Math.max(-180, selectedElement.rotate - 1) })}
                            className="w-7 h-full flex items-center justify-center border-r hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0 font-bold text-xs"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                            title="Disminuir"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min={-180}
                            max={180}
                            value={selectedElement.rotate}
                            onChange={(e) => onUpdateElement(selectedElement.id, { rotate: Number(e.target.value) })}
                            className="w-full h-full text-center bg-transparent outline-none font-bold text-xs text-[var(--text-main)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                          <button
                            type="button"
                            onClick={() => onUpdateElement(selectedElement.id, { rotate: Math.min(180, selectedElement.rotate + 1) })}
                            className="w-7 h-full flex items-center justify-center border-l hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0 font-bold text-xs"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                            title="Aumentar"
                          >
                            +
                          </button>
                        </div>
                        <div
                          className="flex items-center h-7 rounded-md border p-0.5 shrink-0 shadow-2xs"
                          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        >
                          <span
                            className="px-2 h-full text-[9px] font-bold rounded-sm flex items-center justify-center text-white"
                            style={{ backgroundColor: 'var(--primary-accent)' }}
                          >
                            °
                          </span>
                        </div>
                      </div>
                    </div>
                    </div>
                    </div>
                  )}
                </div>

                {/* TEXT SPECIFIC */}
                {selectedElement.type === 'text' && (
                  <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)]/50 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleSection('specific')}
                      className="w-full px-2.5 py-2 flex items-center justify-between text-left hover:bg-white/[0.02] cursor-pointer"
                    >
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--primary-accent)]">
                        Tipografía y texto
                      </span>
                      {openSections.specific ? (
                        <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      )}
                    </button>
                    {openSections.specific && (
                    <div className="px-2 pb-2.5 space-y-2.5 border-t border-[var(--border-color)]/60 pt-2">
                    <textarea
                      rows={3}
                      value={selectedElement.content}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, { content: e.target.value })
                      }
                      className="w-full p-2.5 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] focus:outline-none focus:border-[var(--primary-accent)] resize-y"
                    />
                    <FontPicker
                      label="Fuente"
                      value={selectedElement.fontFamily}
                      onChange={(val) =>
                        onUpdateElement(selectedElement.id, {
                          fontFamily: val as FontFamilyKey,
                        })
                      }
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold text-[var(--text-muted)]">Tamaño</span>
                        <div className="flex items-center gap-1 w-full">
                          <div
                            className="flex-1 flex items-center h-7 rounded-md border overflow-hidden transition-all focus-within:ring-1 focus-within:ring-[var(--primary-accent)] min-w-0"
                            style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateElement(selectedElement.id, {
                                  fontSize: Math.max(9, selectedElement.fontSize - 1),
                                })
                              }
                              className="w-6 h-full flex items-center justify-center border-r hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0 font-bold text-xs"
                              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                              title="Disminuir"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min={9}
                              max={200}
                              value={selectedElement.fontSize}
                              onChange={(e) =>
                                onUpdateElement(selectedElement.id, {
                                  fontSize: Number(e.target.value),
                                })
                              }
                              className="w-full h-full text-center bg-transparent outline-none font-bold text-xs text-[var(--text-main)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateElement(selectedElement.id, {
                                  fontSize: Math.min(200, selectedElement.fontSize + 1),
                                })
                              }
                              className="w-6 h-full flex items-center justify-center border-l hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0 font-bold text-xs"
                              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                              title="Aumentar"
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
                        <span className="text-[11px] font-semibold text-[var(--text-muted)]">Formato</span>
                        <div className="flex items-center gap-0.5 h-7 p-0.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-app)]">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateElement(selectedElement.id, {
                                fontWeight: Number(selectedElement.fontWeight) >= 700 ? 400 : 700,
                              })
                            }
                            className={`flex-1 h-full rounded-sm text-[10px] font-bold transition-colors cursor-pointer ${
                              Number(selectedElement.fontWeight) >= 700
                                ? 'bg-[var(--primary-accent)] text-white'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                            }`}
                            title="Negrita"
                          >
                            B
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateElement(selectedElement.id, {
                                fontStyle: selectedElement.fontStyle === 'italic' ? 'normal' : 'italic',
                              })
                            }
                            className={`flex-1 h-full rounded-sm text-[10px] italic font-serif transition-colors cursor-pointer ${
                              selectedElement.fontStyle === 'italic'
                                ? 'bg-[var(--primary-accent)] text-white'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                            }`}
                            title="Cursiva"
                          >
                            I
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateElement(selectedElement.id, {
                                textTransform: selectedElement.textTransform === 'uppercase' ? 'none' : 'uppercase',
                              })
                            }
                            className={`flex-1 h-full rounded-sm text-[9px] font-bold transition-colors cursor-pointer ${
                              selectedElement.textTransform === 'uppercase'
                                ? 'bg-[var(--primary-accent)] text-white'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                            }`}
                            title="Mayúsculas"
                          >
                            AA
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <span className="text-[11px] text-[var(--text-muted)]">Estilo fuente</span>
                        <StylePickerPopover
                          label=""
                          elementType="text"
                          styleConfig={{
                            color: selectedElement.color,
                            backgroundColor: (selectedElement as any).backgroundColor,
                            borderColor: (selectedElement as any).borderColor,
                            borderWidth: (selectedElement as any).borderWidth,
                            borderStyle: (selectedElement as any).borderStyle,
                            borderRadius: (selectedElement as any).borderRadius,
                            shadowColor: (selectedElement as any).shadowColor,
                            shadowBlur: (selectedElement as any).shadowBlur,
                            shadowOffsetX: (selectedElement as any).shadowOffsetX,
                            shadowOffsetY: (selectedElement as any).shadowOffsetY,
                            textAboveBorder: (selectedElement as any).textAboveBorder,
                          }}
                          onChange={(updated) => {
                            onUpdateElement(selectedElement.id, updated as any);
                          }}
                        />
                      </div>
                      <div
                        className={`space-y-1 transition-opacity ${
                          (selectedElement as any).boxMode === false ? 'opacity-40 pointer-events-none select-none' : ''
                        }`}
                        title={(selectedElement as any).boxMode === false ? 'Activa "Ajustar" en Posición y escala para editar el contenedor' : undefined}
                      >
                        <span className="text-[11px] text-[var(--text-muted)]">Estilo contenedor</span>
                        <StylePickerPopover
                          label=""
                          elementType="container"
                          styleConfig={{
                            backgroundColor: (selectedElement as any).containerBackgroundColor,
                            borderColor: (selectedElement as any).containerBorderColor,
                            borderWidth: (selectedElement as any).containerBorderWidth,
                            borderStyle: (selectedElement as any).containerBorderStyle,
                            borderRadius: (selectedElement as any).containerBorderRadius,
                            shadowColor: (selectedElement as any).containerShadowColor,
                            shadowBlur: (selectedElement as any).containerShadowBlur,
                            shadowOffsetX: (selectedElement as any).containerShadowOffsetX,
                            shadowOffsetY: (selectedElement as any).containerShadowOffsetY,
                          }}
                          onChange={(updated) => {
                            const mapped: Record<string, any> = {};
                            if (updated.backgroundColor !== undefined) mapped.containerBackgroundColor = updated.backgroundColor;
                            if (updated.borderColor !== undefined) mapped.containerBorderColor = updated.borderColor;
                            if (updated.borderWidth !== undefined) mapped.containerBorderWidth = updated.borderWidth;
                            if (updated.borderStyle !== undefined) mapped.containerBorderStyle = updated.borderStyle;
                            if (updated.borderRadius !== undefined) mapped.containerBorderRadius = updated.borderRadius;
                            if (updated.shadowColor !== undefined) mapped.containerShadowColor = updated.shadowColor;
                            if (updated.shadowBlur !== undefined) mapped.containerShadowBlur = updated.shadowBlur;
                            if (updated.shadowOffsetX !== undefined) mapped.containerShadowOffsetX = updated.shadowOffsetX;
                            if (updated.shadowOffsetY !== undefined) mapped.containerShadowOffsetY = updated.shadowOffsetY;
                            onUpdateElement(selectedElement.id, mapped as any);
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {(['left', 'center', 'right'] as const).map((align) => (
                        <button
                          key={align}
                          type="button"
                          onClick={() => onUpdateElement(selectedElement.id, { textAlign: align })}
                          className={`flex-1 h-7 rounded border text-[11px] cursor-pointer ${
                            selectedElement.textAlign === align
                              ? 'border-[var(--primary-accent)] bg-[var(--primary-accent)]/15 text-[var(--primary-accent)]'
                              : 'border-[var(--border-color)] text-[var(--text-muted)]'
                          }`}
                        >
                          {align === 'left' ? 'Izq' : align === 'center' ? 'Centro' : 'Der'}
                        </button>
                      ))}
                    </div>

                    <label className="flex items-center gap-2 text-[11px] text-[var(--text-main)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedElement.foilGradient)}
                        onChange={(e) =>
                          onUpdateElement(selectedElement.id, { foilGradient: e.target.checked })
                        }
                        className="accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer"
                      />
                      Aplicar efecto foil dorado degradado
                    </label>
                    </div>
                    )}
                  </div>
                )}

                {/* Effects Accordion */}
                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)]/50 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSection('effects')}
                    className="w-full px-2.5 py-2 flex items-center justify-between text-left hover:bg-white/[0.02] cursor-pointer"
                  >
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--primary-accent)]">
                      Efectos y visibilidad
                    </span>
                    {openSections.effects ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    )}
                  </button>
                  {openSections.effects && (
                  <div className="px-2 pb-2.5 space-y-2 border-t border-[var(--border-color)]/60 pt-2">
                  {/* Parallax Depth (-200 to +150) */}
                  <div className="pt-1 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[var(--primary-accent)]">Profundidad paralaje (depth)</span>
                      <span className="font-mono tabular-nums text-[var(--text-main)]">
                        {selectedElement.depth > 0 ? `+${selectedElement.depth}` : selectedElement.depth}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-200}
                      max={150}
                      step={5}
                      value={selectedElement.depth}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, { depth: Number(e.target.value) })
                      }
                      className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-[#83968f] font-mono tabular-nums">
                      <span>-200 fondo</span>
                      <span>0 plano</span>
                      <span>+150 frente</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[var(--text-muted)]">Opacidad</span>
                      <span className="font-mono tabular-nums text-[var(--text-main)]">
                        {Math.round(selectedElement.opacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={selectedElement.opacity}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, { opacity: Number(e.target.value) })
                      }
                      className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
                    />
                  </div>
                  </div>
                  )}
                </div>

                {/* ORNAMENT SPECIFIC */}
                {selectedElement.type === 'svg_ornament' && (
                  <OrnamentInspector
                    element={selectedElement}
                    onUpdate={(patch) => onUpdateElement(selectedElement.id, patch)}
                  />
                )}

                {/* IMAGE SPECIFIC */}
                {selectedElement.type === 'image' && (
                  <div className="space-y-3 pt-3 border-t border-[var(--border-color)]">
                    <p className="text-[11px] font-medium text-[var(--primary-accent)]">Imagen / SVG / WebP</p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,.svg,.webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadFile(file);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="w-full h-9 rounded border border-[var(--primary-accent)]/40 text-[var(--primary-accent)] hover:bg-[var(--primary-accent)]/15 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {uploading ? 'Subiendo...' : 'Subir archivo (POST /api/assets/upload)'}
                    </button>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[var(--text-muted)]">URL pública</span>
                      <input
                        type="url"
                        value={selectedElement.src}
                        onChange={(e) =>
                          onUpdateElement(selectedElement.id, { src: e.target.value })
                        }
                        placeholder="https://..."
                        className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] text-[11px]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[var(--text-muted)]">Radio de borde (px)</span>
                      <input
                        type="number"
                        min={0}
                        max={80}
                        value={selectedElement.borderRadius}
                        onChange={(e) =>
                          onUpdateElement(selectedElement.id, {
                            borderRadius: Number(e.target.value),
                          })
                        }
                        className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] font-mono tabular-nums"
                      />
                    </label>
                  </div>
                )}

                {/* BUTTON SPECIFIC */}
                {selectedElement.type === 'button' && (
                  <div className="space-y-3 pt-3 border-t border-[var(--border-color)]">
                    <p className="text-[11px] font-medium text-[var(--primary-accent)]">Botón interactivo</p>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[var(--text-muted)]">Texto del botón</span>
                      <input
                        type="text"
                        value={selectedElement.label}
                        onChange={(e) =>
                          onUpdateElement(selectedElement.id, { label: e.target.value })
                        }
                        className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[var(--text-muted)]">Acción</span>
                      <select
                        value={selectedElement.action.type}
                        onChange={(e) =>
                          onUpdateElement(selectedElement.id, {
                            action: {
                              ...selectedElement.action,
                              type: e.target.value as ActionType,
                            },
                          })
                        }
                        className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)]"
                      >
                        <option value="rsvp">Abrir formulario RSVP</option>
                        <option value="map">Abrir ubicación / Mapa</option>
                        <option value="calendar">Guardar en calendario (.ics)</option>
                        <option value="copy">Copiar texto / cuenta / código</option>
                        <option value="url">Enlace externo</option>
                      </select>
                    </label>

                    {selectedElement.action.type === 'map' && (
                      <div className="space-y-2 p-2.5 rounded border border-[var(--border-color)] bg-[#0b110f]">
                        <label className="block space-y-1">
                          <span className="text-[10px] text-[var(--text-muted)]">Nombre del lugar</span>
                          <input
                            type="text"
                            value={selectedElement.action.placeName ?? ''}
                            placeholder="Ej. Capilla Jardín"
                            onChange={(e) =>
                              onUpdateElement(selectedElement.id, {
                                action: { ...selectedElement.action, placeName: e.target.value },
                              })
                            }
                            className="w-full h-7 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] text-[11px]"
                          />
                        </label>
                        <div className="space-y-1">
                          <span className="text-[10px] text-[var(--text-muted)]">Dirección</span>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={selectedElement.action.address ?? ''}
                              onChange={(e) =>
                                onUpdateElement(selectedElement.id, {
                                  action: { ...selectedElement.action, address: e.target.value },
                                })
                              }
                              className="flex-1 min-w-0 h-7 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] text-[11px]"
                            />
                            <button
                              type="button"
                              disabled={searchingBtnMap}
                              onClick={async () => {
                                const q = selectedElement.action.address || selectedElement.action.placeName || '';
                                if (!q.trim()) return;
                                setSearchingBtnMap(true);
                                setBtnMapMsg(null);
                                try {
                                  const res = await geocodeAddress(q);
                                  if (res) {
                                    onUpdateElement(selectedElement.id, {
                                      action: {
                                        ...selectedElement.action,
                                        lat: Number(res.lat.toFixed(6)),
                                        lng: Number(res.lng.toFixed(6)),
                                      },
                                    });
                                    setBtnMapMsg('Coordenadas encontradas');
                                  } else {
                                    setBtnMapMsg('No encontrado');
                                  }
                                } finally {
                                  setSearchingBtnMap(false);
                                }
                              }}
                              className="h-7 px-2 rounded border border-[var(--border-color)] text-[var(--primary-accent)] text-[10px] cursor-pointer hover:bg-[var(--primary-accent)]/15 disabled:opacity-50 shrink-0"
                            >
                              {searchingBtnMap ? '...' : 'Buscar'}
                            </button>
                          </div>
                          {btnMapMsg && <p className="text-[10px] text-[#c8b377]">{btnMapMsg}</p>}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <label className="space-y-0.5">
                            <span className="text-[9px] text-[var(--text-muted)]">Lat</span>
                            <input
                              type="number"
                              step={0.0001}
                              value={selectedElement.action.lat ?? ''}
                              placeholder="auto"
                              onChange={(e) =>
                                onUpdateElement(selectedElement.id, {
                                  action: {
                                    ...selectedElement.action,
                                    lat: e.target.value === '' ? undefined : Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full h-7 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] font-mono text-[10px]"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-[9px] text-[var(--text-muted)]">Lng</span>
                            <input
                              type="number"
                              step={0.0001}
                              value={selectedElement.action.lng ?? ''}
                              placeholder="auto"
                              onChange={(e) =>
                                onUpdateElement(selectedElement.id, {
                                  action: {
                                    ...selectedElement.action,
                                    lng: e.target.value === '' ? undefined : Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full h-7 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] font-mono text-[10px]"
                            />
                          </label>
                        </div>
                        <label className="block space-y-1">
                          <span className="text-[10px] text-[var(--text-muted)]">Color del mapa en modal</span>
                          <select
                            value={selectedElement.action.mapStyle ?? 'theme'}
                            onChange={(e) =>
                              onUpdateElement(selectedElement.id, {
                                action: {
                                  ...selectedElement.action,
                                  mapStyle: e.target.value as MapStyleMode,
                                },
                              })
                            }
                            className="w-full h-7 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] text-[10px]"
                          >
                            {MAP_STYLE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        {selectedElement.action.mapStyle === 'custom' && (
                          <div className="grid grid-cols-2 gap-1.5">
                            <label className="flex items-center gap-1.5 p-1 rounded bg-[#0c1110] border border-[var(--border-color)] cursor-pointer">
                              <input
                                type="color"
                                value={
                                  /^#[0-9a-fA-F]{6}$/.test(selectedElement.action.mapBaseColor ?? '')
                                    ? selectedElement.action.mapBaseColor
                                    : invitation.theme.backgroundColor
                                }
                                onChange={(e) =>
                                  onUpdateElement(selectedElement.id, {
                                    action: { ...selectedElement.action, mapBaseColor: e.target.value },
                                  })
                                }
                                className="w-5 h-5 border-0 bg-transparent cursor-pointer shrink-0 p-0"
                              />
                              <span className="text-[9.5px] text-[#c8d4ce] truncate">Fondo</span>
                            </label>
                            <label className="flex items-center gap-1.5 p-1 rounded bg-[#0c1110] border border-[var(--border-color)] cursor-pointer">
                              <input
                                type="color"
                                value={
                                  /^#[0-9a-fA-F]{6}$/.test(selectedElement.action.mapPinColor ?? '')
                                    ? selectedElement.action.mapPinColor
                                    : invitation.theme.accentColor
                                }
                                onChange={(e) =>
                                  onUpdateElement(selectedElement.id, {
                                    action: { ...selectedElement.action, mapPinColor: e.target.value },
                                  })
                                }
                                className="w-5 h-5 border-0 bg-transparent cursor-pointer shrink-0 p-0"
                              />
                              <span className="text-[9.5px] text-[#c8d4ce] truncate">Pin</span>
                            </label>
                          </div>
                        )}
                      </div>
                    )}

                    {selectedElement.action.type === 'calendar' && (
                      <div className="space-y-2">
                        <label className="block space-y-1">
                          <span className="text-[11px] text-[var(--text-muted)]">Título del evento</span>
                          <input
                            type="text"
                            value={selectedElement.action.eventTitle ?? ''}
                            onChange={(e) =>
                              onUpdateElement(selectedElement.id, {
                                action: { ...selectedElement.action, eventTitle: e.target.value },
                              })
                            }
                            className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)]"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] text-[var(--text-muted)]">Inicio (ISO)</span>
                          <input
                            type="text"
                            value={selectedElement.action.eventStartIso ?? ''}
                            onChange={(e) =>
                              onUpdateElement(selectedElement.id, {
                                action: {
                                  ...selectedElement.action,
                                  eventStartIso: e.target.value,
                                },
                              })
                            }
                            className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] font-mono text-[10px]"
                          />
                        </label>
                      </div>
                    )}

                    {selectedElement.action.type === 'copy' && (
                      <div className="space-y-2">
                        <label className="block space-y-1">
                          <span className="text-[11px] text-[var(--text-muted)]">Etiqueta del aviso</span>
                          <input
                            type="text"
                            value={selectedElement.action.copyLabel ?? ''}
                            onChange={(e) =>
                              onUpdateElement(selectedElement.id, {
                                action: { ...selectedElement.action, copyLabel: e.target.value },
                              })
                            }
                            placeholder="Ej. Datos bancarios"
                            className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)]"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] text-[var(--text-muted)]">Texto a copiar</span>
                          <textarea
                            rows={2}
                            value={selectedElement.action.copyText ?? ''}
                            onChange={(e) =>
                              onUpdateElement(selectedElement.id, {
                                action: { ...selectedElement.action, copyText: e.target.value },
                              })
                            }
                            placeholder="CLABE, código o hashtag..."
                            className="w-full p-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] text-[11px]"
                          />
                        </label>
                      </div>
                    )}

                    {selectedElement.action.type === 'url' && (
                      <label className="block space-y-1">
                        <span className="text-[11px] text-[var(--text-muted)]">URL destino</span>
                        <input
                          type="url"
                          value={selectedElement.action.url ?? ''}
                          onChange={(e) =>
                            onUpdateElement(selectedElement.id, {
                              action: { ...selectedElement.action, url: e.target.value },
                            })
                          }
                          placeholder="https://..."
                          className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)]"
                        />
                      </label>
                    )}
                  </div>
                )}

                {/* RICH ELEMENTS: VIDEO, GALLERY, COUNTDOWN, TIMELINE, SWATCHES, MAP */}
                {(selectedElement.type === 'video' ||
                  selectedElement.type === 'gallery' ||
                  selectedElement.type === 'countdown' ||
                  selectedElement.type === 'timeline' ||
                  selectedElement.type === 'swatches' ||
                  selectedElement.type === 'map') && (
                  <RichElementInspector
                    element={selectedElement}
                    onUpdate={(patch) => onUpdateElement(selectedElement.id, patch)}
                  />
                )}
              </div>
            )}
          </>
        )}

        {activeTab === 'camera' && (
          <div className="space-y-4">
            {/* Scope Toggle: Individual vs Bulk */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-[#0b100f] border border-[var(--border-color)] text-[11px]">
              <button
                type="button"
                onClick={() => setCameraScope('single')}
                className={`h-7 rounded transition-colors cursor-pointer whitespace-nowrap ${
                  cameraScope === 'single'
                    ? 'bg-[var(--primary-accent)] text-white font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                Esta página
              </button>
              <button
                type="button"
                onClick={() => setCameraScope('all')}
                className={`h-7 rounded transition-colors cursor-pointer whitespace-nowrap ${
                  cameraScope === 'all'
                    ? 'bg-[var(--primary-accent)] text-white font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                Todas ({invitation.scenes.length})
              </button>
            </div>

            <div className="pb-2 border-b border-[var(--border-color)] flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[var(--text-main)] truncate">
                  {cameraScope === 'single' ? scene.name : 'Ajuste grupal'}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {cameraScope === 'single'
                    ? 'Delay y transición exclusivos para esta página'
                    : 'Los cambios se aplican a todas las páginas a la vez'}
                </p>
              </div>
              {cameraScope === 'single' && (
                <button
                  type="button"
                  onClick={onToggleSceneVisibility}
                  className={`shrink-0 h-7 px-2 rounded border text-[10px] transition-colors cursor-pointer whitespace-nowrap ${
                    scene.hidden
                      ? 'border-amber-400/40 text-amber-300 bg-amber-500/10'
                      : 'border-[var(--border-color)] text-[#c8b377] hover:text-[var(--primary-accent)]'
                  }`}
                >
                  {scene.hidden ? 'Oculta' : 'Visible'}
                </button>
              )}
            </div>

            {/* Transition Style Selector */}
            <div className="space-y-1.5">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[var(--primary-accent)]">Tipo de transición</span>
                <select
                  value={scene.camera.transitionType ?? 'camera_25d'}
                  onChange={(e) => {
                    const nextType = e.target.value as TransitionType;
                    if (cameraScope === 'all') {
                      onUpdateAllCameras({ transitionType: nextType });
                    } else {
                      onUpdateCamera({ transitionType: nextType });
                    }
                  }}
                  className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] focus:outline-none focus:border-[var(--primary-accent)]"
                >
                  {TRANSITION_CATEGORIES.map((category) => (
                    <optgroup key={category} label={category}>
                      {TRANSITION_OPTIONS.filter((opt) => opt.category === category).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <p className="text-[10px] text-[#849891] leading-snug">
                {
                  TRANSITION_OPTIONS.find(
                    (o) => o.value === (scene.camera.transitionType ?? 'camera_25d')
                  )?.description
                }
              </p>
            </div>

            {/* Hold Delay (auto-story pause per page or global) */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-[var(--primary-accent)]">
                  {cameraScope === 'single' ? 'Delay en esta página' : 'Delay para todas las páginas'}
                </span>
                <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                  {(scene.camera.holdMs / 1000).toFixed(1)} s
                </span>
              </div>
              <input
                type="range"
                min={1000}
                max={15000}
                step={250}
                value={scene.camera.holdMs}
                onChange={(e) => {
                  const holdMs = Number(e.target.value);
                  if (cameraScope === 'all') {
                    onUpdateAllCameras({ holdMs });
                  } else {
                    onUpdateCamera({ holdMs });
                  }
                }}
                className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                <span>1.0 s rápido</span>
                <span>15.0 s</span>
              </div>
            </div>

            {/* Transition Speed / Duration */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-[var(--text-muted)]">Duración de transición</span>
                <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                  {scene.camera.durationMs} ms
                </span>
              </div>
              <input
                type="range"
                min={250}
                max={2600}
                step={50}
                value={scene.camera.durationMs}
                onChange={(e) => {
                  const durationMs = Number(e.target.value);
                  if (cameraScope === 'all') {
                    onUpdateAllCameras({ durationMs });
                  } else {
                    onUpdateCamera({ durationMs });
                  }
                }}
                className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
              />
            </div>

            {/* Easing Curve */}
            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--text-muted)]">Curva de aceleración (easing)</span>
              <select
                value={scene.camera.easing}
                onChange={(e) => {
                  const easing = e.target.value as EasingCurve;
                  if (cameraScope === 'all') {
                    onUpdateAllCameras({ easing });
                  } else {
                    onUpdateCamera({ easing });
                  }
                }}
                className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)]"
              >
                {EASING_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            {/* Fine 2.5D camera pan/scale/rotate when single & camera_25d */}
            {cameraScope === 'single' && (scene.camera.transitionType ?? 'camera_25d') === 'camera_25d' && (
              <div className="pt-2 border-t border-[var(--border-color)] space-y-2">
                <p className="text-[11px] text-[var(--text-muted)]">Movimiento de cámara libre</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[var(--text-muted)]">Pan X (px)</span>
                    <input
                      type="number"
                      min={-240}
                      max={240}
                      value={scene.camera.x}
                      onChange={(e) => onUpdateCamera({ x: Number(e.target.value) })}
                      className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] font-mono tabular-nums"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[var(--text-muted)]">Pan Y (px)</span>
                    <input
                      type="number"
                      min={-320}
                      max={320}
                      value={scene.camera.y}
                      onChange={(e) => onUpdateCamera({ y: Number(e.target.value) })}
                      className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] font-mono tabular-nums"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[var(--text-muted)]">Scale</span>
                    <input
                      type="number"
                      step="0.02"
                      min={0.6}
                      max={1.8}
                      value={scene.camera.scale}
                      onChange={(e) => onUpdateCamera({ scale: Number(e.target.value) })}
                      className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] font-mono tabular-nums"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[var(--text-muted)]">Rotación (°)</span>
                    <input
                      type="number"
                      min={-25}
                      max={25}
                      value={scene.camera.rotate}
                      onChange={(e) => onUpdateCamera({ rotate: Number(e.target.value) })}
                      className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] font-mono tabular-nums"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Quick Bulk List of per-page delays when viewing All */}
            {cameraScope === 'all' && (
              <div className="pt-2 border-t border-[var(--border-color)] space-y-2">
                <p className="text-[11px] text-[var(--text-muted)]">Delay individual por página (s)</p>
                <div className="space-y-1.5">
                  {invitation.scenes.map((sc, idx) => (
                    <div
                      key={sc.id}
                      className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-[#0c1110] border border-[var(--border-color)]"
                    >
                      <span className="text-[11px] text-[var(--text-main)] truncate">
                        <span className="font-mono text-[10px] text-[var(--text-muted)] mr-1.5 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {sc.name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <input
                          type="number"
                          min={1}
                          max={15}
                          step={0.5}
                          value={Number((sc.camera.holdMs / 1000).toFixed(1))}
                          onChange={(e) => {
                            const sec = Math.max(1, Math.min(15, Number(e.target.value) || 1));
                            onUpdateSceneHoldMs(idx, Math.round(sec * 1000));
                          }}
                          className="w-14 h-7 px-1.5 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[var(--primary-accent)] font-mono text-[11px] text-right tabular-nums focus:outline-none focus:border-[var(--primary-accent)]"
                        />
                        <span className="text-[10px] text-[var(--text-muted)]">s</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Per-scene Background Music Override */}
            {cameraScope === 'single' && (
              <div className="pt-3 border-t border-[var(--border-color)] space-y-2.5">
                <p className="text-[11px] font-medium text-[var(--primary-accent)] flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5" />
                  Música en esta escena
                </p>
                <select
                  value={scene.audio?.mode ?? 'inherit'}
                  onChange={(e) => {
                    const mode = e.target.value as SceneAudioMode;
                    onUpdateSceneAudio({
                      ...scene.audio,
                      mode,
                      trackId:
                        mode === 'track'
                          ? scene.audio?.trackId || availableTracks[0]?.id
                          : undefined,
                      fadeMs: scene.audio?.fadeMs ?? 900,
                    });
                  }}
                  className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] focus:outline-none focus:border-[var(--primary-accent)]"
                >
                  <option value="inherit">Seguir música global / anterior</option>
                  <option value="track">Cambiar a otra pista</option>
                  <option value="mute">Silenciar en esta escena</option>
                </select>

                {scene.audio?.mode === 'track' && (
                  <div className="space-y-2">
                    {availableTracks.length === 0 ? (
                      <p className="text-[10px] text-amber-300/90 leading-snug">
                        Primero agrega canciones en la pestaña Atmósfera.
                      </p>
                    ) : (
                      <>
                        <label className="block space-y-1">
                          <span className="text-[11px] text-[var(--text-muted)]">Pista a reproducir</span>
                          <select
                            value={scene.audio.trackId ?? availableTracks[0]?.id ?? ''}
                            onChange={(e) =>
                              onUpdateSceneAudio({
                                ...scene.audio,
                                mode: 'track',
                                trackId: e.target.value,
                              })
                            }
                            className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)]"
                          >
                            {availableTracks.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.title || 'Sin título'}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] text-[var(--text-muted)] flex justify-between">
                            <span>Empezar en (seg)</span>
                            <span className="font-mono text-[var(--primary-accent)] tabular-nums">
                              {formatSecondsMmSs(
                                scene.audio.startAtSec ??
                                  availableTracks.find((t) => t.id === scene.audio?.trackId)
                                    ?.startAtSec ??
                                  0
                              )}
                            </span>
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={600}
                            value={
                              scene.audio.startAtSec ??
                              availableTracks.find((t) => t.id === scene.audio?.trackId)
                                ?.startAtSec ??
                              0
                            }
                            onChange={(e) =>
                              onUpdateSceneAudio({
                                ...scene.audio,
                                mode: 'track',
                                startAtSec: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] font-mono tabular-nums"
                          />
                        </label>
                      </>
                    )}
                  </div>
                )}

                {(scene.audio?.mode === 'track' || scene.audio?.mode === 'mute') && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[var(--text-muted)]">Fundido suave (crossfade)</span>
                      <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                        {scene.audio.fadeMs ?? 900} ms
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={3000}
                      step={100}
                      value={scene.audio.fadeMs ?? 900}
                      onChange={(e) => {
                        if (!scene.audio) return;
                        onUpdateSceneAudio({
                          ...scene.audio,
                          mode: scene.audio.mode,
                          fadeMs: Number(e.target.value),
                        });
                      }}
                      className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Per-scene background override */}
            {cameraScope === 'single' && (
              <div className="pt-3 border-t border-[var(--border-color)] space-y-2.5">
                <label className="flex items-center justify-between text-[11px] cursor-pointer">
                  <span className="font-medium text-[var(--primary-accent)]">Fondo propio en esta página</span>
                  <input
                    type="checkbox"
                    checked={Boolean(scene.backgroundOverride?.enabled)}
                    onChange={(e) =>
                      onUpdateSceneBackground({
                        enabled: e.target.checked,
                        backgroundStyle:
                          scene.backgroundOverride?.backgroundStyle ??
                          invitation.theme.backgroundStyle ??
                          'radial',
                        backgroundColor:
                          scene.backgroundOverride?.backgroundColor ??
                          invitation.theme.backgroundColor,
                        backgroundGlowColor:
                          scene.backgroundOverride?.backgroundGlowColor ??
                          invitation.theme.backgroundGlowColor,
                        backgroundImageUrl: scene.backgroundOverride?.backgroundImageUrl,
                        backgroundVideoUrl: scene.backgroundOverride?.backgroundVideoUrl,
                        backgroundVideoPosterUrl:
                          scene.backgroundOverride?.backgroundVideoPosterUrl,
                        backgroundVideoSpeed: scene.backgroundOverride?.backgroundVideoSpeed ?? 1,
                        backgroundVideoLoop: scene.backgroundOverride?.backgroundVideoLoop ?? true,
                        overlayOpacity: scene.backgroundOverride?.overlayOpacity ?? 55,
                      })
                    }
                    className="accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer"
                  />
                </label>

                {scene.backgroundOverride?.enabled && (
                  <div className="space-y-2 p-2.5 rounded border border-[var(--border-color)] bg-[#0c1110]">
                    <div className="grid grid-cols-5 gap-1">
                      {BACKGROUND_STYLE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            onUpdateSceneBackground({
                              ...scene.backgroundOverride!,
                              enabled: true,
                              backgroundStyle: opt.value as BackgroundStyle,
                            })
                          }
                          className={`h-6 rounded text-[10px] border transition-colors cursor-pointer ${
                            (scene.backgroundOverride?.backgroundStyle ?? 'radial') === opt.value
                              ? 'border-[var(--primary-accent)] bg-[var(--primary-accent)]/15 text-[var(--primary-accent)]'
                              : 'border-[var(--border-color)] bg-[var(--bg-app)] text-[var(--text-muted)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="flex items-center gap-2 p-1 rounded bg-[var(--bg-app)] border border-[var(--border-color)] cursor-pointer">
                        <input
                          type="color"
                          value={
                            /^#[0-9a-fA-F]{6}$/.test(
                              scene.backgroundOverride.backgroundColor ?? ''
                            )
                              ? scene.backgroundOverride.backgroundColor
                              : invitation.theme.backgroundColor
                          }
                          onChange={(e) =>
                            onUpdateSceneBackground({
                              ...scene.backgroundOverride!,
                              enabled: true,
                              backgroundColor: e.target.value,
                            })
                          }
                          className="w-5 h-5 border-0 bg-transparent cursor-pointer shrink-0 p-0"
                        />
                        <span className="text-[10px] text-[#c8d4ce] truncate">Base</span>
                      </label>

                      <label className="flex items-center gap-2 p-1 rounded bg-[var(--bg-app)] border border-[var(--border-color)] cursor-pointer">
                        <input
                          type="color"
                          value={
                            /^#[0-9a-fA-F]{6}$/.test(
                              scene.backgroundOverride.backgroundGlowColor ?? ''
                            )
                              ? scene.backgroundOverride.backgroundGlowColor
                              : invitation.theme.backgroundGlowColor ??
                                invitation.theme.backgroundColor
                          }
                          onChange={(e) =>
                            onUpdateSceneBackground({
                              ...scene.backgroundOverride!,
                              enabled: true,
                              backgroundGlowColor: e.target.value,
                            })
                          }
                          className="w-5 h-5 border-0 bg-transparent cursor-pointer shrink-0 p-0"
                        />
                        <span className="text-[10px] text-[#c8d4ce] truncate">Centro</span>
                      </label>
                    </div>

                    {scene.backgroundOverride.backgroundStyle === 'image' && (
                      <div className="space-y-1.5">
                        <input
                          type="url"
                          placeholder="URL de imagen para esta página..."
                          value={scene.backgroundOverride.backgroundImageUrl ?? ''}
                          onChange={(e) =>
                            onUpdateSceneBackground({
                              ...scene.backgroundOverride!,
                              enabled: true,
                              backgroundImageUrl: e.target.value,
                            })
                          }
                          className="w-full h-7 px-2 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[10px] text-[var(--text-main)] placeholder:text-[#6f837c]"
                        />
                        <div className="flex justify-between text-[10px]">
                          <span className="text-[var(--text-muted)]">Opacidad</span>
                          <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                            {scene.backgroundOverride.overlayOpacity ?? 55}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={5}
                          max={100}
                          value={scene.backgroundOverride.overlayOpacity ?? 55}
                          onChange={(e) =>
                            onUpdateSceneBackground({
                              ...scene.backgroundOverride!,
                              enabled: true,
                              overlayOpacity: Number(e.target.value),
                            })
                          }
                          className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
                        />
                      </div>
                    )}

                    {scene.backgroundOverride.backgroundStyle === 'video' && (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="url"
                            placeholder="URL de video MP4 / WebM..."
                            value={scene.backgroundOverride.backgroundVideoUrl ?? ''}
                            onChange={(e) => {
                              setSceneBgVideoNote(null);
                              onUpdateSceneBackground({
                                ...scene.backgroundOverride!,
                                enabled: true,
                                backgroundVideoUrl: e.target.value,
                              });
                            }}
                            className="flex-1 min-w-0 h-7 px-2 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[10px] text-[var(--text-main)] placeholder:text-[#6f837c]"
                          />
                          {scene.backgroundOverride.backgroundVideoUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                setSceneBgVideoNote(null);
                                onUpdateSceneBackground({
                                  ...scene.backgroundOverride!,
                                  enabled: true,
                                  backgroundVideoUrl: undefined,
                                });
                              }}
                              className="h-7 w-7 rounded border border-[var(--border-color)] flex items-center justify-center text-[var(--text-muted)] hover:text-rose-300 cursor-pointer shrink-0"
                              title="Quitar video"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        <input
                          ref={sceneBgVideoInputRef}
                          type="file"
                          accept="video/mp4,video/webm,video/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void handleSceneBgVideoUpload(file);
                            e.target.value = '';
                          }}
                        />
                        <button
                          type="button"
                          disabled={uploadingSceneBgVideo}
                          onClick={() => sceneBgVideoInputRef.current?.click()}
                          className="w-full h-7 rounded border border-[var(--border-color)] text-[10px] text-[var(--primary-accent)] hover:bg-[var(--primary-accent)]/15 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Upload className="w-3 h-3" />
                          {uploadingSceneBgVideo ? 'Cargando video...' : 'Subir video (MP4 / WebM)'}
                        </button>

                        {sceneBgVideoNote && (
                          <p className="text-[10px] text-amber-300/90 leading-snug">
                            {sceneBgVideoNote}
                          </p>
                        )}

                        <input
                          type="url"
                          placeholder="URL de imagen póster opcional..."
                          value={scene.backgroundOverride.backgroundVideoPosterUrl ?? ''}
                          onChange={(e) =>
                            onUpdateSceneBackground({
                              ...scene.backgroundOverride!,
                              enabled: true,
                              backgroundVideoPosterUrl: e.target.value || undefined,
                            })
                          }
                          className="w-full h-7 px-2 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[10px] text-[var(--text-main)] placeholder:text-[#6f837c]"
                        />

                        <div className="flex justify-between text-[10px]">
                          <span className="text-[var(--text-muted)]">Opacidad</span>
                          <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                            {scene.backgroundOverride.overlayOpacity ?? 55}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={5}
                          max={100}
                          value={scene.backgroundOverride.overlayOpacity ?? 55}
                          onChange={(e) =>
                            onUpdateSceneBackground({
                              ...scene.backgroundOverride!,
                              enabled: true,
                              overlayOpacity: Number(e.target.value),
                            })
                          }
                          className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
                        />

                        <div className="flex justify-between text-[10px]">
                          <span className="text-[var(--text-muted)]">Velocidad</span>
                          <span className="font-mono tabular-nums text-[var(--primary-accent)]">
                            {(scene.backgroundOverride.backgroundVideoSpeed ?? 1).toFixed(2)}×
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.25}
                          max={2}
                          step={0.05}
                          value={scene.backgroundOverride.backgroundVideoSpeed ?? 1}
                          onChange={(e) =>
                            onUpdateSceneBackground({
                              ...scene.backgroundOverride!,
                              enabled: true,
                              backgroundVideoSpeed: Number(e.target.value),
                            })
                          }
                          className="w-full accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer cursor-pointer"
                        />

                        <label className="flex items-center gap-2 text-[10px] text-[var(--text-main)] cursor-pointer pt-0.5">
                          <input
                            type="checkbox"
                            checked={scene.backgroundOverride.backgroundVideoLoop ?? true}
                            onChange={(e) =>
                              onUpdateSceneBackground({
                                ...scene.backgroundOverride!,
                                enabled: true,
                                backgroundVideoLoop: e.target.checked,
                              })
                            }
                            className="accent-[var(--primary-accent)] h-1.5 rounded-lg cursor-pointer"
                          />
                          Repetir en bucle
                        </label>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={onPreviewTransition}
                className="w-full h-9 rounded border border-[var(--primary-accent)]/45 text-[var(--primary-accent)] hover:bg-[var(--primary-accent)]/15 transition-colors font-medium cursor-pointer"
              >
                Probar transición
              </button>

              {cameraScope === 'single' && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateAllCameras({
                      holdMs: scene.camera.holdMs,
                      durationMs: scene.camera.durationMs,
                      easing: scene.camera.easing,
                      transitionType: scene.camera.transitionType ?? 'camera_25d',
                    });
                    setAppliedAllNotice(true);
                    window.setTimeout(() => setAppliedAllNotice(false), 1800);
                  }}
                  className="w-full h-8 rounded border border-[var(--border-color)] text-[11px] text-[#c8b377] hover:text-[var(--primary-accent)] hover:border-[var(--primary-accent)]/45 transition-colors cursor-pointer"
                >
                  {appliedAllNotice
                    ? `Aplicado a las ${invitation.scenes.length} páginas`
                    : 'Aplicar delay y transición a todas'}
                </button>
              )}
            </div>
          </div>
        )}

        {activeTab === 'theme' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-[11px] font-medium text-[var(--primary-accent)]">Datos principales</p>
              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--text-muted)]">Título de pareja / evento</span>
                <input
                  type="text"
                  value={invitation.meta.coupleTitle}
                  onChange={(e) => onUpdateMeta({ coupleTitle: e.target.value })}
                  className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)]"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--text-muted)]">Monograma</span>
                  <input
                    type="text"
                    maxLength={4}
                    value={invitation.meta.monogram}
                    onChange={(e) => onUpdateMeta({ monogram: e.target.value })}
                    className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--text-muted)]">Slug público</span>
                  <input
                    type="text"
                    value={invitation.slug}
                    onChange={(e) =>
                      onUpdateMeta({
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                      })
                    }
                    className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[var(--border-color)] text-[var(--text-main)] font-mono text-[10px]"
                  />
                </label>
              </div>
            </div>

            <ThemeAtmosphereSection
              theme={invitation.theme}
              firstScene={invitation.scenes?.[0]}
              onUpdateTheme={onUpdateTheme}
              onApplyColorsToElements={onApplyColorsToElements}
              simulatedTilt={simulatedTilt}
              onSimulatedTiltChange={onSimulatedTiltChange}
            />

            {/* Multi-track Background Music Library */}
            <AudioLibrarySection
              theme={invitation.theme}
              onUpdateTheme={onUpdateTheme}
            />
          </div>
        )}

        {activeTab === 'json' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium text-[var(--primary-accent)]">Contrato InvitationSchema</p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleCopyJson()}
                  className="h-7 px-2 rounded border border-[var(--border-color)] text-[var(--text-main)] hover:text-[var(--primary-accent)] flex items-center gap-1 text-[10px] cursor-pointer"
                >
                  {copiedJson ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedJson ? 'Copiado' : 'Copiar'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="h-7 px-2 rounded border border-[var(--border-color)] text-[var(--text-main)] hover:text-[var(--primary-accent)] flex items-center gap-1 text-[10px] cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  .json
                </button>
              </div>
            </div>

            <textarea
              value={jsonDraft}
              onChange={(e) => setJsonDraft(e.target.value)}
              spellCheck={false}
              className="w-full h-[380px] p-2.5 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[var(--text-main)] font-mono text-[10px] leading-relaxed focus:outline-none focus:border-[var(--primary-accent)] studio-scroll resize-y"
            />
            {jsonError && <p className="text-[11px] text-rose-300">{jsonError}</p>}
            <button
              type="button"
              onClick={handleApplyJson}
              className="w-full h-9 rounded bg-[var(--primary-accent)] text-white font-semibold text-xs hover:bg-[#e8d493] transition-colors cursor-pointer"
            >
              Aplicar JSON validado
            </button>
          </div>
        )}
      </div>

      {/* Bottom JSON Button */}
      <div className="p-2.5 border-t border-[var(--border-color)] bg-[var(--bg-app)] shrink-0">
        <button
          type="button"
          onClick={() => onTabChange('json')}
          className={`w-full h-9 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'json'
              ? 'border-[var(--primary-accent)] bg-[var(--primary-accent)]/15 text-[var(--primary-accent)]'
              : 'border-[var(--border-color)] bg-[var(--bg-app)] text-[var(--text-main)] hover:border-[var(--primary-accent)]/50 hover:text-[var(--primary-accent)]'
          }`}
        >
          JSON
        </button>
      </div>
    </aside>
  );
}
