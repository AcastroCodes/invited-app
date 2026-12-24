import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Film,
  Flower2,
  Image as ImageIcon,
  Images,
  Map as MapIcon,
  MapPin,
  Plus,
  RefreshCw,
  Trash2,
  Type,
  Users,
} from 'lucide-react';
import type { SceneTemplateDefinition } from '../data/sceneTemplates';
import { applyThemeColorsToElements } from '../lib/themeStyle';
import type {
  CameraConfig,
  ElementType,
  InvitationElement,
  InvitationSchema,
  SaveStatus,
  SceneAudioConfig,
  SceneBackgroundOverride,
  ThemeConfig,
} from '../types/invitation';
import { EditorCanvas } from './EditorCanvas';
import { InspectorPanel } from './InspectorPanel';
import { SceneTemplateModal } from './SceneTemplateModal';

interface InvitationEditorProps {
  invitation: InvitationSchema;
  saveStatus: SaveStatus;
  statusMessage?: string;
  activeSceneIndex: number;
  onSelectScene: (idx: number) => void;
  onChangeInvitation: (updater: (prev: InvitationSchema) => InvitationSchema) => void;
  onRetrySync: () => void;
  onResetDefault: () => void;
  onSave?: () => void;
  onPreview?: () => void;
}

export function InvitationEditor({
  invitation,
  saveStatus,
  statusMessage,
  activeSceneIndex,
  onSelectScene,
  onChangeInvitation,
  onRetrySync,
  onResetDefault,
  onSave,
  onPreview,
}: InvitationEditorProps) {
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'element' | 'camera' | 'theme' | 'json'>('theme');
  const [transitionTrigger, setTransitionTrigger] = useState(0);
  const [simulatedTilt, setSimulatedTilt] = useState<{ x: number; y: number } | null>(null);
  const [scenePickerOpen, setScenePickerOpen] = useState(false);

  const safeSceneIdx = Math.min(Math.max(activeSceneIndex, 0), invitation.scenes.length - 1);
  const activeScene = invitation.scenes[safeSceneIdx];
  const selectedElement =
    activeScene?.elements.find((el) => el.id === selectedElementId) ?? null;

  const updateElement = (id: string, patch: Partial<InvitationElement>) => {
    onChangeInvitation((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, idx) =>
        idx !== safeSceneIdx
          ? scene
          : {
              ...scene,
              elements: scene.elements.map((el) =>
                el.id === id ? ({ ...el, ...patch } as InvitationElement) : el
              ),
            }
      ),
    }));
  };

  const deleteElement = (id: string) => {
    onChangeInvitation((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, idx) =>
        idx !== safeSceneIdx
          ? scene
          : { ...scene, elements: scene.elements.filter((el) => el.id !== id) }
      ),
    }));
    setSelectedElementId(null);
  };

  const addElement = (kind: ElementType, buttonKind?: 'rsvp' | 'map' | 'calendar') => {
    const id = `el_${Date.now().toString(36)}`;
    let nextEl: InvitationElement;

    if (kind === 'text') {
      nextEl = {
        id,
        type: 'text',
        name: 'Nuevo texto',
        content: 'Edita este texto',
        x: 50,
        y: 50,
        width: 74,
        rotate: 0,
        opacity: 1,
        depth: 25,
        zIndex: 5,
        fontFamily: 'Cormorant Garamond',
        fontSize: 24,
        fontWeight: 400,
        fontStyle: 'italic',
        color: invitation.theme.textPrimary,
        letterSpacing: 0.03,
        lineHeight: 1.4,
        textAlign: 'center',
      };
    } else if (kind === 'svg_ornament') {
      nextEl = {
        id,
        type: 'svg_ornament',
        name: 'Adorno botánico',
        ornamentId: 'corner-botanical',
        x: 50,
        y: 50,
        width: 44,
        rotate: 0,
        opacity: 0.8,
        depth: -60,
        zIndex: 2,
        color: invitation.theme.accentColor,
        scale: 1,
        strokeWidth: 0.9,
      };
    } else if (kind === 'image') {
      nextEl = {
        id,
        type: 'image',
        name: 'Imagen / SVG',
        src: '',
        alt: 'Imagen decorativa',
        x: 50,
        y: 50,
        width: 56,
        rotate: 0,
        opacity: 1,
        depth: 10,
        zIndex: 3,
        objectFit: 'cover',
        borderRadius: 12,
      };
    } else if (kind === 'video') {
      nextEl = {
        id,
        type: 'video',
        name: 'Video',
        src: '',
        caption: 'Agrega un enlace MP4, YouTube o Vimeo',
        aspectRatio: '16:9',
        borderRadius: 12,
        controls: true,
        muted: true,
        x: 50,
        y: 50,
        width: 86,
        rotate: 0,
        opacity: 1,
        depth: 26,
        zIndex: 5,
      };
    } else if (kind === 'gallery') {
      nextEl = {
        id,
        type: 'gallery',
        name: 'Galería',
        layout: 'carousel',
        borderRadius: 12,
        accentColor: invitation.theme.accentColor,
        items: [
          { id: `${id}_1`, src: '', caption: 'Foto 1' },
          { id: `${id}_2`, src: '', caption: 'Foto 2' },
        ],
        x: 50,
        y: 52,
        width: 86,
        rotate: 0,
        opacity: 1,
        depth: 26,
        zIndex: 5,
      };
    } else if (kind === 'countdown') {
      nextEl = {
        id,
        type: 'countdown',
        name: 'Cuenta regresiva',
        targetIso: '2027-06-16T14:00:00',
        color: invitation.theme.textPrimary,
        labelColor: invitation.theme.textMuted,
        showSeconds: true,
        x: 50,
        y: 52,
        width: 88,
        rotate: 0,
        opacity: 1,
        depth: 30,
        zIndex: 5,
      };
    } else if (kind === 'map') {
      nextEl = {
        id,
        type: 'map',
        name: 'Mapa OpenStreetMap',
        placeName: invitation.meta.venueSummary || 'Ubicación del evento',
        address: invitation.meta.venueSummary || 'Av. Principal 150',
        lat: -33.8688,
        lng: 151.2093,
        zoom: 15,
        heightPx: 260,
        borderRadius: 10,
        mapStyle: 'theme',
        tintStrength: 78,
        showAddressCard: true,
        showOpenButton: true,
        x: 50,
        y: 54,
        width: 86,
        rotate: 0,
        opacity: 1,
        depth: 22,
        zIndex: 5,
      };
    } else {
      const actionType = buttonKind ?? 'rsvp';
      const label =
        actionType === 'rsvp'
          ? 'Confirmar asistencia'
          : actionType === 'map'
            ? 'Ver ubicación'
            : 'Guardar fecha';
      nextEl = {
        id,
        type: 'button',
        name: `Botón ${label}`,
        label,
        x: 50,
        y: 78,
        width: 54,
        rotate: 0,
        opacity: 1,
        depth: 40,
        zIndex: 6,
        styleVariant: actionType === 'rsvp' ? 'solid-gold' : 'outline-gold',
        fontFamily: 'Cinzel',
        fontSize: 11,
        color: actionType === 'rsvp' ? '#10241e' : '#e8d493',
        backgroundColor: actionType === 'rsvp' ? '#d9c078' : undefined,
        action:
          actionType === 'map'
            ? {
                type: 'map',
                address: 'Garden Chapel, 150 Kingfisher Lane, Sydney',
              }
            : actionType === 'calendar'
              ? {
                  type: 'calendar',
                  eventTitle: invitation.meta.coupleTitle,
                  eventStartIso: '2027-06-16T14:00:00',
                  eventEndIso: '2027-06-16T22:00:00',
                  eventLocation: invitation.meta.venueSummary,
                }
              : { type: 'rsvp' },
      };
    }

    onChangeInvitation((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, idx) =>
        idx !== safeSceneIdx ? scene : { ...scene, elements: [...scene.elements, nextEl] }
      ),
    }));
    setSelectedElementId(id);
    setInspectorTab('element');
  };

  const hasSelectedScene =
    activeSceneIndex >= 0 && activeSceneIndex < invitation.scenes.length;

  const handleInsertSceneTemplate = (tpl: SceneTemplateDefinition) => {
    const newScene = tpl.build({
      theme: invitation.theme,
      meta: invitation.meta,
    });
    const insertIndex = hasSelectedScene
      ? activeSceneIndex + 1
      : invitation.scenes.length;
    onChangeInvitation((prev) => {
      const next = [...prev.scenes];
      const target =
        activeSceneIndex >= 0 && activeSceneIndex < prev.scenes.length
          ? activeSceneIndex + 1
          : prev.scenes.length;
      next.splice(target, 0, newScene);
      return { ...prev, scenes: next };
    });
    onSelectScene(insertIndex);
    setSelectedElementId(null);
    setInspectorTab('camera');
    setScenePickerOpen(false);
  };

  const duplicateScene = (index: number) => {
    const source = invitation.scenes[index];
    if (!source) return;
    const copy = JSON.parse(JSON.stringify(source));
    copy.id = `scene_${Date.now().toString(36)}`;
    copy.name = `${source.name} (copia)`;
    copy.elements = copy.elements.map((el: InvitationElement, i: number) => ({
      ...el,
      id: `${el.id}_c${i}_${Date.now().toString(36).slice(-3)}`,
    }));
    onChangeInvitation((prev) => {
      const next = [...prev.scenes];
      next.splice(index + 1, 0, copy);
      return { ...prev, scenes: next };
    });
    onSelectScene(index + 1);
  };

  const isTarjetaScene = (s?: { id?: string; name?: string }) =>
    Boolean(s && (s.id?.startsWith('scene-tarjeta-') || s.name === 'Tarjeta'));

  const moveScene = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= invitation.scenes.length) return;
    if (isTarjetaScene(invitation.scenes[index])) return;
    if (target === 0 && isTarjetaScene(invitation.scenes[0])) return;
    onChangeInvitation((prev) => {
      const next = [...prev.scenes];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, scenes: next };
    });
    onSelectScene(target);
  };

  const deleteScene = (index: number) => {
    if (invitation.scenes.length <= 1) return;
    onChangeInvitation((prev) => ({
      ...prev,
      scenes: prev.scenes.filter((_, idx) => idx !== index),
    }));
    onSelectScene(Math.max(0, index - 1));
    setSelectedElementId(null);
  };

  const updateCamera = (patch: Partial<CameraConfig>) => {
    onChangeInvitation((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, idx) =>
        idx !== safeSceneIdx ? scene : { ...scene, camera: { ...scene.camera, ...patch } }
      ),
    }));
  };

  const updateAllCameras = (patch: Partial<CameraConfig>) => {
    onChangeInvitation((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene) => ({
        ...scene,
        camera: { ...scene.camera, ...patch },
      })),
    }));
  };

  const updateSceneHoldMs = (sceneIndex: number, holdMs: number) => {
    onChangeInvitation((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, idx) =>
        idx !== sceneIndex ? scene : { ...scene, camera: { ...scene.camera, holdMs } }
      ),
    }));
  };

  const updateSceneAudio = (audio: SceneAudioConfig) => {
    onChangeInvitation((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, idx) =>
        idx !== safeSceneIdx ? scene : { ...scene, audio }
      ),
    }));
  };

  const updateSceneBackground = (backgroundOverride: SceneBackgroundOverride) => {
    onChangeInvitation((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, idx) =>
        idx !== safeSceneIdx ? scene : { ...scene, backgroundOverride }
      ),
    }));
  };

  const applyColorsToElements = () => {
    onChangeInvitation((prev) => {
      let nextScenes = applyThemeColorsToElements(prev.scenes, prev.theme);
      const typo = (prev.theme as any).typography;
      const btns = (prev.theme as any).buttons;
      if (typo || btns) {
        nextScenes = nextScenes.map((scene) => ({
          ...scene,
          elements: scene.elements.map((el) => {
            if (el.type === 'text' && typo) {
              const role =
                el.fontSize >= 26
                  ? typo.title
                  : el.textTransform === 'uppercase'
                    ? typo.subtitle
                    : typo.content;
              if (role) {
                return {
                  ...el,
                  color: role.color || el.color,
                  foilGradient: false,
                  fontFamily: role.fontFamily || el.fontFamily,
                  fontWeight: role.bold ? 700 : 400,
                  fontStyle: role.italic ? 'italic' : 'normal',
                  textTransform: role.uppercase ? 'uppercase' : 'none',
                  borderWidth: role.borderWidth,
                  borderColor: role.borderColor,
                  textAboveBorder: role.textAboveBorder,
                  shadowBlur: role.shadowBlur,
                  shadowColor: role.shadowColor,
                  shadowOffsetX: role.shadowOffsetX,
                  shadowOffsetY: role.shadowOffsetY,
                } as any;
              }
            }
            if (el.type === 'button' && (btns?.normal || typo?.button)) {
              return {
                ...el,
                ...(btns?.normal
                  ? { backgroundColor: btns.normal.bg, color: btns.normal.text }
                  : {}),
                ...(typo?.button
                  ? { fontFamily: typo.button.fontFamily || (el as any).fontFamily }
                  : {}),
              } as any;
            }
            return el;
          }),
        }));
      }
      return { ...prev, scenes: nextScenes };
    });
  };

  const toggleSceneVisibility = (sceneIndex: number) => {
    onChangeInvitation((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, idx) =>
        idx !== sceneIndex ? scene : { ...scene, hidden: !scene.hidden }
      ),
    }));
  };

  const updateTheme = (patch: Partial<ThemeConfig>) => {
    onChangeInvitation((prev) => ({ ...prev, theme: { ...prev.theme, ...patch } }));
  };

  const statusLabel =
    saveStatus === 'saving'
      ? 'Guardando...'
      : saveStatus === 'saved'
        ? 'Guardado'
        : saveStatus === 'conflict'
          ? 'Conflicto de versión (409)'
          : 'Sin conexión · Pendiente';

  const statusColor =
    saveStatus === 'saved'
      ? 'text-emerald-300'
      : saveStatus === 'saving'
        ? 'text-[#e8d493]'
        : saveStatus === 'conflict'
          ? 'text-rose-300'
          : 'text-amber-300';

  return (
    <div className="flex flex-col flex-1 min-h-0 h-[calc(100vh-56px)] overflow-hidden">
      {/* Workspace Save Status & Quick Context Strip */}
      <div className="h-10 shrink-0 px-4 border-b border-[#d9c078]/12 bg-[#101614] flex items-center justify-between gap-4 text-[11px]">
        <div className="flex items-center gap-3 min-w-0">
          <span className={`font-medium whitespace-nowrap ${statusColor}`}>{statusLabel}</span>
          <span aria-hidden="true" className="text-[#5e6f69]">
            ·
          </span>
          <span className="text-[#96a9a2] tabular-nums whitespace-nowrap">
            v{invitation.version} · /{invitation.slug}
          </span>
          {statusMessage && saveStatus !== 'saved' && (
            <span className="hidden lg:inline text-[#8da099] truncate">{statusMessage}</span>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {(saveStatus === 'offline_pending' || saveStatus === 'conflict') && (
            <button
              type="button"
              onClick={onRetrySync}
              className="text-[#ebd798] hover:underline flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Reintentar sincronización
            </button>
          )}
          <button
            type="button"
            onClick={onResetDefault}
            className="text-[#8fa29b] hover:text-[#f4efe2] transition-colors whitespace-nowrap cursor-pointer"
          >
            Restaurar ejemplo
          </button>
        </div>
      </div>

      {/* Three-Column Desktop Studio */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Sidebar: Preview/Save + Add Elements + Scenes */}
        <aside className="w-[292px] shrink-0 border-r border-[#d9c078]/14 bg-[#111715] flex flex-col h-full overflow-hidden">
          {(onPreview || onSave) && (
            <div className="order-1 p-3 border-b border-[#d9c078]/14 grid grid-cols-2 gap-2 shrink-0">
              {onPreview && (
                <button
                  type="button"
                  onClick={onPreview}
                  className="h-8 px-2.5 rounded-lg border border-[#d9c078]/25 bg-[#0e1412] hover:bg-white/5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Vista previa</span>
                </button>
              )}
              {onSave && (
                <button
                  type="button"
                  onClick={onSave}
                  className="h-8 px-2.5 rounded-lg bg-[#d9c078] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <span>{saveStatus === 'saving' ? 'Guardando...' : 'Guardar'}</span>
                </button>
              )}
            </div>
          )}
          <div className="order-3 px-4 h-10 border-b border-[#d9c078]/12 flex items-center justify-between shrink-0">
            <span className="text-xs font-medium text-[#e5dcc6]">Escenas</span>
            <button
              type="button"
              onClick={() => setScenePickerOpen(true)}
              className="h-6 px-2.5 rounded bg-[#d9c078]/15 text-[#ebd798] hover:bg-[#d9c078]/25 text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              Agregar
            </button>
          </div>

          <div
            className="order-4 flex-1 overflow-y-auto studio-scroll p-2.5 space-y-1"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                onSelectScene(-1);
                setSelectedElementId(null);
              }
            }}
          >
            {invitation.scenes.map((scene, idx) => {
              const isActive = hasSelectedScene && idx === activeSceneIndex;
              const isHidden = Boolean(scene.hidden);
              const metaSummary = `${scene.elements.length} capas · ${(scene.camera.holdMs / 1000).toFixed(1)}s${
                scene.audio?.mode === 'mute'
                  ? ' · Mute'
                  : scene.audio?.mode === 'track'
                    ? ' · Audio propio'
                    : ''
              }${isHidden ? ' · Oculta' : ''}`;
              return (
                <div
                  key={scene.id}
                  className={`rounded-md border transition-colors ${
                    isActive
                      ? 'border-[#d9c078]/65 bg-[#d9c078]/10'
                      : 'border-transparent hover:border-[#d9c078]/20 hover:bg-white/[0.02]'
                  } ${isHidden ? 'opacity-60' : ''}`}
                >
                  <div
                    title={`${scene.name} — ${metaSummary}`}
                    onClick={() => {
                      onSelectScene(idx);
                      setSelectedElementId(null);
                      setInspectorTab('camera');
                    }}
                    className="group px-2 py-1.5 flex items-center justify-between gap-1.5 cursor-pointer"
                  >
                  <p className="min-w-0 flex-1 text-sm font-semibold text-[#f4efe2] truncate">
                    <span className="font-mono text-[10px] text-[#9eb0a9] mr-1 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {scene.name}
                  </p>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <span className="text-[10px] text-[#8fa29b] font-mono tabular-nums mr-2 whitespace-nowrap">
                      {(scene.camera.holdMs / 1000).toFixed(1)}s
                      {scene.audio?.mode === 'mute'
                        ? ' M'
                        : scene.audio?.mode === 'track'
                          ? ' ♪'
                          : ''}
                    </span>
                    <div className="flex items-center gap-0.5 mr-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveScene(idx, -1);
                        }}
                        disabled={idx === 0}
                        aria-label="Subir escena"
                        className="p-0.5 rounded text-[#9eb0a9] hover:text-[#ebd798] disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveScene(idx, 1);
                        }}
                        disabled={idx === invitation.scenes.length - 1}
                        aria-label="Bajar escena"
                        className="p-0.5 rounded text-[#9eb0a9] hover:text-[#ebd798] disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSceneVisibility(idx);
                      }}
                      aria-label={isHidden ? 'Mostrar escena en el visor' : 'Ocultar escena en el visor'}
                      title={isHidden ? 'Oculta en el visor (clic para mostrar)' : 'Visible en el visor (clic para ocultar)'}
                      className={`p-0.5 rounded transition-colors cursor-pointer ${
                        isHidden
                          ? 'text-amber-300 hover:text-[#ebd798]'
                          : 'text-[#9eb0a9] hover:text-[#ebd798]'
                      }`}
                    >
                      {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateScene(idx);
                      }}
                      aria-label="Duplicar escena"
                      className="p-0.5 rounded text-[#9eb0a9] hover:text-[#ebd798] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteScene(idx);
                      }}
                      disabled={invitation.scenes.length <= 1}
                      aria-label="Eliminar escena"
                      className="p-0.5 rounded text-[#9eb0a9] hover:text-rose-300 disabled:opacity-25 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  </div>

                  {/* Acordeón: Agregar elementos y capas de esta escena cuando está activa */}
                  {isActive && (
                    <div className="px-2.5 pb-2.5 pt-2 border-t border-[#d9c078]/20 bg-[#0e1412] rounded-b-md space-y-2">
                      <div className="space-y-1 pb-1.5 border-b border-[#d9c078]/14">
                        <p className="text-[10px] text-[#9eb0a9]">Agregar a escena</p>
                        <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1">
                          {[
                            { label: 'Texto', icon: Type, onClick: () => addElement('text') },
                            { label: 'SVG', icon: Flower2, onClick: () => addElement('svg_ornament') },
                            { label: 'Imagen', icon: ImageIcon, onClick: () => addElement('image') },
                            { label: 'RSVP', icon: Users, onClick: () => addElement('button', 'rsvp') },
                            { label: 'Mapa', icon: MapPin, onClick: () => addElement('button', 'map') },
                            { label: 'Agenda', icon: Calendar, onClick: () => addElement('button', 'calendar') },
                            { label: 'Video', icon: Film, onClick: () => addElement('video') },
                            { label: 'Galería', icon: Images, onClick: () => addElement('gallery') },
                            { label: 'Contador', icon: Clock, onClick: () => addElement('countdown') },
                            { label: 'Mapa interactivo (OpenStreetMap)', icon: MapIcon, onClick: () => addElement('map') },
                          ].map((item) => {
                            const Icon = item.icon;
                            return (
                              <button
                                key={item.label}
                                type="button"
                                title={item.label}
                                aria-label={item.label}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  item.onClick();
                                }}
                                className="w-11 h-11 shrink-0 rounded-md border border-[#d9c078]/18 hover:border-[#d9c078]/50 bg-[#141d1a] flex items-center justify-center text-[#d9c078] transition-colors cursor-pointer"
                              >
                                <Icon className="w-5 h-5" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="space-y-1">
                      {scene.elements.length === 0 ? (
                        <p className="text-[10px] text-[#7c9089] px-1 py-1">Sin capas en esta escena</p>
                      ) : (
                        scene.elements.map((el, elIdx) => (
                          <div
                            key={el.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedElementId(el.id);
                              setInspectorTab('element');
                            }}
                            className={`w-full px-2 py-1 rounded text-left text-[11px] flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                              el.id === selectedElementId
                                ? 'bg-[#d9c078]/18 text-[#f3e3b0]'
                                : 'text-[#a3b5ae] hover:bg-white/[0.03]'
                            } ${el.hidden ? 'opacity-50' : ''}`}
                          >
                            <div className="flex items-center gap-0.5 shrink-0 mr-1.5">
                              <button
                                type="button"
                                disabled={elIdx === 0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (elIdx === 0) return;
                                  onChangeInvitation((prev) => ({
                                    ...prev,
                                    scenes: prev.scenes.map((s, sIdx) => {
                                      if (sIdx !== idx) return s;
                                      const nextEls = [...s.elements];
                                      [nextEls[elIdx - 1], nextEls[elIdx]] = [nextEls[elIdx], nextEls[elIdx - 1]];
                                      return { ...s, elements: nextEls };
                                    }),
                                  }));
                                }}
                                className="p-0.5 rounded text-[#9eb0a9] hover:text-[#f4efe2] disabled:opacity-25 cursor-pointer"
                                title="Subir capa"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={elIdx === scene.elements.length - 1}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (elIdx === scene.elements.length - 1) return;
                                  onChangeInvitation((prev) => ({
                                    ...prev,
                                    scenes: prev.scenes.map((s, sIdx) => {
                                      if (sIdx !== idx) return s;
                                      const nextEls = [...s.elements];
                                      [nextEls[elIdx], nextEls[elIdx + 1]] = [nextEls[elIdx + 1], nextEls[elIdx]];
                                      return { ...s, elements: nextEls };
                                    }),
                                  }));
                                }}
                                className="p-0.5 rounded text-[#9eb0a9] hover:text-[#f4efe2] disabled:opacity-25 cursor-pointer"
                                title="Bajar capa"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                            {(() => {
                              const ElIcon =
                                el.type === 'text'
                                  ? Type
                                  : el.type === 'svg_ornament'
                                    ? Flower2
                                    : el.type === 'image'
                                      ? ImageIcon
                                      : el.type === 'video'
                                        ? Film
                                        : el.type === 'gallery'
                                          ? Images
                                          : el.type === 'countdown'
                                            ? Clock
                                            : el.type === 'map'
                                              ? MapIcon
                                              : el.type === 'button'
                                                ? el.action === 'map'
                                                  ? MapPin
                                                  : el.action === 'calendar'
                                                    ? Calendar
                                                    : Users
                                                : Type;
                              return <ElIcon className="w-3.5 h-3.5 shrink-0 text-[#d9c078]/85" />;
                            })()}
                            <span className="truncate flex-1 min-w-0">{el.name}</span>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateElement(el.id, { hidden: !el.hidden });
                                }}
                                className="p-0.5 rounded text-[#9eb0a9] hover:text-[#f4efe2] cursor-pointer"
                                title={el.hidden ? 'Mostrar capa' : 'Ocultar capa'}
                              >
                                {el.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const copyEl = {
                                    ...el,
                                    id: `${el.id}-copy-${Date.now().toString(36)}`,
                                    name: `${el.name} (copia)`,
                                  };
                                  onChangeInvitation((prev) => ({
                                    ...prev,
                                    scenes: prev.scenes.map((s, sIdx) => {
                                      if (sIdx !== idx) return s;
                                      const nextEls = [...s.elements];
                                      nextEls.splice(elIdx + 1, 0, copyEl);
                                      return { ...s, elements: nextEls };
                                    }),
                                  }));
                                }}
                                className="p-0.5 rounded text-[#9eb0a9] hover:text-[#f4efe2] cursor-pointer"
                                title="Duplicar capa"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onChangeInvitation((prev) => ({
                                    ...prev,
                                    scenes: prev.scenes.map((s, sIdx) =>
                                      sIdx !== idx
                                        ? s
                                        : { ...s, elements: s.elements.filter((item) => item.id !== el.id) }
                                    ),
                                  }));
                                  if (selectedElementId === el.id) setSelectedElementId(null);
                                }}
                                className="p-0.5 rounded text-[#9eb0a9] hover:text-rose-300 cursor-pointer"
                                title="Eliminar capa"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="order-4 p-2.5 border-t border-[#d9c078]/14 bg-[#0e1412] shrink-0">
            <button
              type="button"
              onClick={() => setInspectorTab('theme')}
              className={`w-full h-9 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                inspectorTab === 'theme'
                  ? 'border-[#d9c078] bg-[#d9c078]/18 text-[#ebd798]'
                  : 'border-[#d9c078]/25 bg-[#141d1a] text-[#d6cbb0] hover:border-[#d9c078]/50 hover:text-[#ebd798]'
              }`}
            >
              Invitación
            </button>
          </div>
        </aside>

        {/* Center Canvas Viewport */}
        <EditorCanvas
          canvas={invitation.canvas}
          theme={invitation.theme}
          scene={activeScene}
          selectedElementId={selectedElementId}
          onSelectElement={(id) => {
            setSelectedElementId(id);
            if (id) setInspectorTab('element');
          }}
          onMoveElement={(id, x, y) => updateElement(id, { x, y })}
          transitionTrigger={transitionTrigger}
          onPreviewTransition={() => setTransitionTrigger((t) => t + 1)}
          simulatedTilt={simulatedTilt}
        />

        {/* Right Inspector */}
        <InspectorPanel
          invitation={invitation}
          scene={activeScene}
          selectedElement={selectedElement}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          onUpdateElement={updateElement}
          onDeleteElement={deleteElement}
          onFocusElement={(el) => {
            window.dispatchEvent(new CustomEvent('editor-focus-element', { detail: { id: el.id } }));
          }}
          onUpdateCamera={updateCamera}
          onUpdateAllCameras={updateAllCameras}
          onUpdateSceneHoldMs={updateSceneHoldMs}
          onUpdateSceneAudio={updateSceneAudio}
          onUpdateSceneBackground={updateSceneBackground}
          onApplyColorsToElements={applyColorsToElements}
          onToggleSceneVisibility={() => toggleSceneVisibility(safeSceneIdx)}
          onUpdateTheme={updateTheme}
          onUpdateMeta={(patch) => {
            const { slug, ...rest } = patch;
            onChangeInvitation((prev) => ({
              ...prev,
              ...(slug !== undefined ? { slug } : {}),
              meta: { ...prev.meta, ...rest },
            }));
          }}
          onImportSchema={(schema) => {
            onChangeInvitation(() => schema);
            onSelectScene(0);
            setSelectedElementId(null);
          }}
          onPreviewTransition={() => setTransitionTrigger((t) => t + 1)}
          simulatedTilt={simulatedTilt}
          onSimulatedTiltChange={setSimulatedTilt}
        />
      </div>

      {scenePickerOpen && (
        <SceneTemplateModal
          insertHint={
            hasSelectedScene
              ? `Se insertará después de ${String(activeSceneIndex + 1).padStart(2, '0')} · ${invitation.scenes[activeSceneIndex].name}`
              : 'Se agregará al final de la lista'
          }
          onClose={() => setScenePickerOpen(false)}
          onSelectTemplate={handleInsertSceneTemplate}
        />
      )}
    </div>
  );
}
