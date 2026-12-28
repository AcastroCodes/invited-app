import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Play,
  RotateCcw,
  X,
  Type,
  Image as ImageIcon,
  Film,
  Trash2,
  Shapes,
  Layers,
  ChevronDown,
  ChevronRight,
  Plus,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  Eye,
  EyeOff,
  Copy,
} from 'lucide-react';
import { ColorPickerPopover } from '../../../ColorPickerPopover';
import { CtrlPixelPorcentage } from '../../../events/PhotoManager';
import { invitationApi } from '../lib/apiClient';
import { getTextureOverlayStyle, resolveBackgroundStyles } from '../lib/themeStyle';
import { BackgroundVideoLayer } from './BackgroundVideoLayer';
import { ParticleCanvas } from './ParticleCanvas';
import { SceneElementView } from './SceneElementView';
import type { InvitationTheme, SceneConfig } from '../types/invitation';

export interface CardElement {
  id: string;
  name: string;
  kind: 'text' | 'image' | 'video' | 'shape';
  content?: string;
  mediaUrl?: string;
  shapeType?: 'rect' | 'circle' | 'diamond' | 'line';
  x: number;
  y: number;
  width: number;
  heightPct?: number;
  preserveAspectRatio?: boolean;
  flipX?: boolean;
  flipY?: boolean;
  pivotX?: number;
  pivotY?: number;
  fontSize?: number;
  color: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  opacity?: number;
  rotation?: number;
  chromaEnabled?: boolean;
  chromaColor?: string;
  chromaTolerance?: number;
  cropTop?: number;
  cropRight?: number;
  cropBottom?: number;
  cropLeft?: number;
  cropRadius?: number;
  visible?: boolean;
}

export type JitterEasing = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'spring';

export interface CardAction {
  id: string;
  name: string;
  kind: 'move' | 'scale' | 'rotate' | 'opacity';
  startMs: number;
  durationMs: number;
  easing: JitterEasing;
  toX?: number;
  toY?: number;
  toScale?: number;
  toRotation?: number;
  toOpacity?: number;
}

export interface CardKeyframe {
  timePct: number; // 0..100
  x: number;
  y: number;
  rotation?: number;
  opacity?: number;
  scale?: number;
}

export interface CardLayer {
  id: string;
  name: string;
  kind: 'frame' | 'flap' | 'seal' | 'container';
  x: number;
  y: number;
  width: number;
  heightPct?: number;
  color: string;
  anim: 'none' | 'slide-left' | 'slide-right' | 'slide-up' | 'fade' | 'scale';
  durationMs: number;
  visible?: boolean;
  cropTop?: number;
  cropRight?: number;
  cropBottom?: number;
  cropLeft?: number;
  cropRadius?: number;
  pivotX?: number;
  pivotY?: number;
  rotation?: number;
  keyframes?: CardKeyframe[];
  actions?: CardAction[];
  elements: CardElement[];
}

export interface CardConfigData {
  layers: CardLayer[];
  invitationAnim?: 'none' | 'fade-in' | 'scale-in' | 'slide-up';
  invitationDurationMs?: number;
}

interface CardBuilderModalProps {
  initialTheme: InvitationTheme;
  firstScene?: SceneConfig;
  initialName?: string;
  initialConfig?: CardConfigData;
  embedded?: boolean;
  onClose: () => void;
  onSave: (name: string, config: CardConfigData) => Promise<void> | void;
}

const buildDefaultLayers = (theme: InvitationTheme): CardLayer[] => [
  {
    id: 'layer-flap-left',
    name: 'Solapa izquierda',
    kind: 'flap',
    x: 25,
    y: 50,
    width: 50,
    heightPct: 100,
    color: theme.backgroundGlowColor || theme.secondaryAccent || '#8e9c79',
    anim: 'slide-left',
    durationMs: 2000,
    elements: [],
  },
  {
    id: 'layer-flap-right',
    name: 'Solapa derecha',
    kind: 'flap',
    x: 75,
    y: 50,
    width: 50,
    heightPct: 100,
    color: theme.backgroundColor || '#7d8c69',
    anim: 'slide-right',
    durationMs: 2000,
    elements: [],
  },
  {
    id: 'layer-seal',
    name: 'Sello de lacre',
    kind: 'seal',
    x: 50,
    y: 50,
    width: 24,
    color: theme.accentColor || '#d9c078',
    anim: 'slide-left',
    durationMs: 2000,
    elements: [],
  },
  {
    id: 'layer-guest',
    name: 'Nombre del invitado',
    kind: 'container',
    x: 50,
    y: 72,
    width: 84,
    heightPct: 16,
    color: 'transparent',
    anim: 'fade',
    durationMs: 1200,
    elements: [
      {
        id: 'el-guest-name',
        name: 'Invitado',
        kind: 'text',
        content: 'Para: Nombre del Invitado',
        x: 50,
        y: 50,
        width: 90,
        fontSize: 16,
        color: theme.textPrimary || '#f4efe2',
        opacity: 1,
      },
    ],
  },
];

function normalizeLayers(rawLayers: any[] | undefined, theme: InvitationTheme): CardLayer[] {
  if (!rawLayers || rawLayers.length === 0) return buildDefaultLayers(theme);
  const containers: CardLayer[] = [];
  const orphanElements: CardElement[] = [];

  for (const item of rawLayers) {
    if (Array.isArray(item.elements)) {
      containers.push(item as CardLayer);
    } else if (item.kind === 'frame' || item.kind === 'flap' || item.kind === 'seal' || item.kind === 'container') {
      containers.push({ ...item, elements: [] });
    } else {
      orphanElements.push({
        id: item.id || `el-${Date.now()}`,
        name: item.name || 'Elemento',
        kind: item.kind === 'image' || item.kind === 'video' ? item.kind : 'text',
        content: item.content,
        mediaUrl: item.mediaUrl,
        x: item.x ?? 50,
        y: item.y ?? 50,
        width: item.width ?? 60,
        heightPct: item.heightPct,
        fontSize: item.fontSize,
        color: item.color || '#ffffff',
        opacity: 1,
      });
    }
  }

  if (orphanElements.length > 0) {
    if (containers.length > 0) {
      containers[0] = {
        ...containers[0],
        elements: [...containers[0].elements, ...orphanElements],
      };
    } else {
      containers.push({
        id: 'layer-container-1',
        name: 'Capa principal',
        kind: 'container',
        x: 50,
        y: 50,
        width: 100,
        heightPct: 100,
        color: 'transparent',
        anim: 'none',
        durationMs: 1200,
        elements: orphanElements,
      });
    }
  }

  return containers;
}

export function CardBuilderModal({
  initialTheme,
  firstScene,
  initialName = '',
  initialConfig,
  embedded = false,
  onClose,
  onSave,
}: CardBuilderModalProps) {
  const [name, setName] = useState(initialName);
  const [layers, setLayers] = useState<CardLayer[]>(() =>
    normalizeLayers(initialConfig?.layers, initialTheme),
  );
  const [selectedLayerId, setSelectedLayerId] = useState<string>(layers[0]?.id || '');
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [expandedLayers, setExpandedLayers] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    layers.forEach((l) => {
      map[l.id] = true;
    });
    return map;
  });
  const [isOpenAnim, setIsOpenAnim] = useState(false);
  const [timelinePct, setTimelinePct] = useState<number>(0);
  const [isPlayingTimeline, setIsPlayingTimeline] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [openAcc, setOpenAcc] = useState<{
    size: boolean;
    pivot: boolean;
    crop: boolean;
    props: boolean;
  }>({
    size: true,
    pivot: false,
    crop: false,
    props: true,
  });
  const [invitationAnim, setInvitationAnim] = useState<
    'none' | 'fade-in' | 'scale-in' | 'slide-up'
  >(initialConfig?.invitationAnim || 'fade-in');
  const [invitationDurationMs, setInvitationDurationMs] = useState<number>(
    initialConfig?.invitationDurationMs || 1200,
  );
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify({
      name: initialName,
      layers: normalizeLayers(initialConfig?.layers, initialTheme),
      invitationAnim: initialConfig?.invitationAnim || 'fade-in',
      invitationDurationMs: initialConfig?.invitationDurationMs || 1200,
    }),
  );
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [showUnsavedPrompt, setShowUnsavedPrompt] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  useEffect(() => {
    const targetId = selectedElementId || selectedLayerId;
    if (!targetId) {
      setHighlightId(null);
      return;
    }
    setHighlightId(targetId);
    const timer = setTimeout(() => {
      setHighlightId(null);
    }, 1500);
    return () => clearTimeout(timer);
  }, [selectedLayerId, selectedElementId]);

  const currentSnapshot = JSON.stringify({
    name,
    layers,
    invitationAnim,
    invitationDurationMs,
  });
  const isDirty = currentSnapshot !== savedSnapshot;

  const handleSaveOnly = async () => {
    setSaving(true);
    try {
      const finalName = name.trim() || 'Mi Tarjeta';
      await onSave(finalName, { layers, invitationAnim, invitationDurationMs });
      setSavedSnapshot(
        JSON.stringify({
          name: finalName,
          layers,
          invitationAnim,
          invitationDurationMs,
        }),
      );
      setJustSaved(true);
      setShowUnsavedPrompt(false);
      setTimeout(() => setJustSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleContinue = () => {
    if (!isDirty) {
      onClose();
    } else {
      setShowUnsavedPrompt(true);
    }
  };
  const previewRef = useRef<HTMLDivElement>(null);
  const previewWrapperRef = useRef<HTMLDivElement>(null);
  const [previewSize, setPreviewSize] = useState<{ w: number; h: number }>({ w: 270, h: 480 });

  useEffect(() => {
    const el = previewWrapperRef.current;
    if (!el) return;
    const updateSize = () => {
      const h = el.clientHeight;
      if (h > 0) {
        setPreviewSize({ w: Math.round((h * 9) / 16), h });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const dragStateRef = useRef<{
    type: 'layer' | 'element';
    layerId: string;
    elementId?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const applyEasing = (t: number, easing: JitterEasing): number => {
    const x = Math.max(0, Math.min(1, t));
    switch (easing) {
      case 'easeIn':
        return x * x * x;
      case 'easeOut':
        return 1 - Math.pow(1 - x, 3);
      case 'easeInOut':
        return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      case 'spring': {
        const c4 = (2 * Math.PI) / 3;
        return x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1;
      }
      default:
        return x;
    }
  };

  const totalTimelineMs = Math.max(
    2000,
    ...layers.flatMap((l) => (l.actions || []).map((a) => a.startMs + a.durationMs)),
  );

  const getJitterLayerState = (layer: CardLayer, currentMs: number) => {
    const actions = layer.actions;
    if (!actions || actions.length === 0) return null;
    let x = layer.x;
    let y = layer.y;
    let rotation = layer.rotation || 0;
    let opacity = 1;
    let scale = 1;

    const sorted = [...actions].sort((a, b) => a.startMs - b.startMs);
    for (const act of sorted) {
      if (currentMs < act.startMs) continue;
      const rawT = act.durationMs <= 0 ? 1 : Math.min(1, (currentMs - act.startMs) / act.durationMs);
      const t = applyEasing(rawT, act.easing);
      if (act.kind === 'move') {
        if (act.toX !== undefined) x = x + (act.toX - x) * t;
        if (act.toY !== undefined) y = y + (act.toY - y) * t;
      } else if (act.kind === 'rotate' && act.toRotation !== undefined) {
        rotation = rotation + (act.toRotation - rotation) * t;
      } else if (act.kind === 'scale' && act.toScale !== undefined) {
        scale = scale + (act.toScale - scale) * t;
      } else if (act.kind === 'opacity' && act.toOpacity !== undefined) {
        opacity = opacity + (act.toOpacity - opacity) * t;
      }
    }
    return { x, y, rotation, opacity, scale };
  };

  const getInterpolatedLayerState = (layer: CardLayer, pct: number) => {
    const kfs = layer.keyframes;
    if (!kfs || kfs.length === 0) return null;
    let sorted = [...kfs].sort((a, b) => a.timePct - b.timePct);
    if (sorted.length === 1 && sorted[0].timePct > 0) {
      sorted = [
        {
          timePct: 0,
          x: layer.x,
          y: layer.y,
          rotation: layer.rotation || 0,
          opacity: 1,
          scale: 1,
        },
        sorted[0],
      ];
    }
    if (pct <= sorted[0].timePct) return sorted[0];
    if (pct >= sorted[sorted.length - 1].timePct) return sorted[sorted.length - 1];
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (pct >= a.timePct && pct <= b.timePct) {
        const t = b.timePct === a.timePct ? 0 : (pct - a.timePct) / (b.timePct - a.timePct);
        const lerp = (v1: number, v2: number) => v1 + (v2 - v1) * t;
        return {
          timePct: pct,
          x: lerp(a.x, b.x),
          y: lerp(a.y, b.y),
          rotation: lerp(a.rotation ?? 0, b.rotation ?? 0),
          opacity: lerp(a.opacity ?? 1, b.opacity ?? 1),
          scale: lerp(a.scale ?? 1, b.scale ?? 1),
        };
      }
    }
    return null;
  };

  const activeLayer = layers.find((l) => l.id === selectedLayerId) || layers[0];

  useEffect(() => {
    if (!isPlayingTimeline) return;
    const duration = activeLayer?.durationMs || 1500;
    const start = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setTimelinePct(pct);
      if (pct < 100) {
        rafId = requestAnimationFrame(tick);
      } else {
        setIsPlayingTimeline(false);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlayingTimeline, activeLayer?.durationMs]);
  const activeElement =
    selectedElementId && activeLayer
      ? activeLayer.elements.find((e) => e.id === selectedElementId) || null
      : null;

  const updateLayer = (id: string, patch: Partial<CardLayer>) => {
    setLayers((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        const next = { ...l, ...patch };
        // Si la capa ya usa keyframes y se edita x, y o rotation (y no se está pasando keyframes explícitamente),
        // actualizar o crear automáticamente el keyframe en timelinePct
        if (
          !patch.keyframes &&
          l.keyframes &&
          l.keyframes.length > 0 &&
          (patch.x !== undefined || patch.y !== undefined || patch.rotation !== undefined)
        ) {
          const filtered = l.keyframes.filter((k) => k.timePct !== timelinePct);
          const currentInterp = getInterpolatedLayerState(l, timelinePct);
          const nextKf: CardKeyframe = {
            timePct: timelinePct,
            x: patch.x ?? currentInterp?.x ?? l.x,
            y: patch.y ?? currentInterp?.y ?? l.y,
            rotation: patch.rotation ?? currentInterp?.rotation ?? l.rotation ?? 0,
            opacity: 1,
            scale: 1,
          };
          return {
            ...l,
            keyframes: [...filtered, nextKf].sort((a, b) => a.timePct - b.timePct),
          };
        }
        return next;
      }),
    );
  };

  const updateElement = (layerId: string, elementId: string, patch: Partial<CardElement>) => {
    setLayers((prev) =>
      prev.map((l) =>
        l.id === layerId
          ? {
              ...l,
              elements: l.elements.map((el) => (el.id === elementId ? { ...el, ...patch } : el)),
            }
          : l,
      ),
    );
  };

  const addContainerLayer = () => {
    const id = `layer-${Date.now().toString(36)}`;
    const next: CardLayer = {
      id,
      name: `Capa ${layers.length + 1}`,
      kind: 'container',
      x: 50,
      y: 50,
      width: 100,
      heightPct: 100,
      color: 'transparent',
      anim: 'none',
      durationMs: 1200,
      elements: [],
    };
    setLayers((prev) => [...prev, next]);
    setExpandedLayers((prev) => ({ ...prev, [id]: true }));
    setSelectedLayerId(id);
    setSelectedElementId(null);
  };

  const appendElementToLayer = (layerId: string, el: CardElement) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === layerId ? { ...l, elements: [...l.elements, el] } : l)),
    );
    setExpandedLayers((prev) => ({ ...prev, [layerId]: true }));
    setSelectedLayerId(layerId);
    setSelectedElementId(el.id);
  };

  const addTextElementToLayer = (layerId: string) => {
    appendElementToLayer(layerId, {
      id: `el-txt-${Date.now().toString(36)}`,
      name: 'Texto',
      kind: 'text',
      content: 'Nuevo texto',
      x: 50,
      y: 50,
      width: 75,
      fontSize: 16,
      color: initialTheme.textPrimary || '#f4efe2',
      opacity: 1,
      rotation: 0,
    });
  };

  const addShapeElementToLayer = (layerId: string) => {
    appendElementToLayer(layerId, {
      id: `el-shp-${Date.now().toString(36)}`,
      name: 'Forma',
      kind: 'shape',
      shapeType: 'rect',
      x: 50,
      y: 50,
      width: 40,
      heightPct: 20,
      color: initialTheme.accentColor || '#d9c078',
      borderColor: '#ffffff',
      borderWidth: 0,
      borderRadius: 8,
      opacity: 1,
      rotation: 0,
    });
  };

  const handleUploadElementMediaToLayer = async (
    layerId: string,
    file: File,
    kind: 'image' | 'video',
  ) => {
    setUploadingMedia(true);
    try {
      const uploaded = await invitationApi.uploadMedia(file);
      appendElementToLayer(layerId, {
        id: `el-${kind}-${Date.now().toString(36)}`,
        name: file.name.slice(0, 20),
        kind,
        mediaUrl: uploaded.url,
        x: 50,
        y: 50,
        width: 55,
        color: initialTheme.accentColor || '#d9c078',
        opacity: 1,
        rotation: 0,
      });
    } catch {
      // ignore
    } finally {
      setUploadingMedia(false);
    }
  };

  const moveLayer = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= layers.length) return;
    setLayers((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const duplicateLayer = (layer: CardLayer) => {
    const newId = `layer-${Date.now().toString(36)}`;
    const copy: CardLayer = {
      ...layer,
      id: newId,
      name: `${layer.name} (copia)`,
      elements: layer.elements.map((el, idx) => ({
        ...el,
        id: `el-${Date.now().toString(36)}-${idx}`,
      })),
    };
    setLayers((prev) => [...prev, copy]);
    setExpandedLayers((prev) => ({ ...prev, [newId]: true }));
    setSelectedLayerId(newId);
    setSelectedElementId(null);
  };

  const moveElement = (layerId: string, index: number, dir: -1 | 1) => {
    setLayers((prev) =>
      prev.map((l) => {
        if (l.id !== layerId) return l;
        const target = index + dir;
        if (target < 0 || target >= l.elements.length) return l;
        const nextEls = [...l.elements];
        const [item] = nextEls.splice(index, 1);
        nextEls.splice(target, 0, item);
        return { ...l, elements: nextEls };
      }),
    );
  };

  const removeElement = (layerId: string, elementId: string) => {
    setLayers((prev) =>
      prev.map((l) =>
        l.id === layerId ? { ...l, elements: l.elements.filter((e) => e.id !== elementId) } : l,
      ),
    );
    if (selectedElementId === elementId) setSelectedElementId(null);
  };

  const getLayerTransform = (layer: CardLayer) => {
    const px = layer.pivotX ?? 50;
    const py = layer.pivotY ?? 50;
    const rot = layer.rotation ? ` rotate(${layer.rotation}deg)` : '';
    if (!isOpenAnim || layer.anim === 'none') return `translate(-${px}%, -${py}%)${rot}`;
    switch (layer.anim) {
      case 'slide-left':
        return layer.kind === 'seal'
          ? `translate(-320%, -${py}%)${rot}`
          : `translate(-155%, -${py}%)${rot}`;
      case 'slide-right':
        return `translate(55%, -${py}%)${rot}`;
      case 'slide-up':
        return `translate(-${px}%, -155%)${rot}`;
      case 'scale':
        return `translate(-${px}%, -${py}%)${rot} scale(1.06)`;
      default:
        return `translate(-${px}%, -${py}%)${rot}`;
    }
  };

  const content = (
    <div
      className={
        embedded
          ? 'flex flex-col gap-4 w-full flex-1 min-h-0'
          : 'w-full max-w-6xl rounded-xl border overflow-hidden flex flex-col max-h-[92vh]'
      }
      style={
        embedded
          ? undefined
          : { backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }
      }
      onClick={(e) => e.stopPropagation()}
    >
        <div
          className={
            embedded
              ? 'flex flex-col gap-3 rounded-lg px-4 py-2 sm:flex-row sm:items-center sm:justify-between w-full shrink-0'
              : 'px-4 py-3 border-b flex items-center justify-between'
          }
          style={
            embedded
              ? {
                  borderLeft: '3px solid var(--primary-accent)',
                  backgroundColor: 'var(--primary-accent-light)',
                }
              : { borderColor: 'var(--border-color)' }
          }
        >
        <div className="flex items-center gap-3">
          {embedded && (
            <button
              type="button"
              onClick={handleContinue}
              className="p-1.5 rounded-lg border hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer flex items-center justify-center shrink-0 shadow-2xs"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                color: 'var(--primary-accent)',
              }}
              title="Volver a Tarjetas"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <h1
              className={
                embedded
                  ? 'text-2xl font-bold leading-tight flex items-center gap-2'
                  : 'text-sm font-bold'
              }
              style={{ color: embedded ? 'var(--text-main)' : 'var(--primary-accent)' }}
            >
              <span>{embedded ? 'Tarjetas' : 'Diseñador de Tarjeta de Apertura'}</span>
              {embedded && (
                <span
                  className="text-xs px-2.5 py-0.5 rounded-full font-extrabold uppercase tracking-wider shrink-0"
                  style={{
                    backgroundColor: 'var(--primary-accent)',
                    color: '#ffffff',
                  }}
                >
                  {name || 'Nueva Tarjeta'}
                </span>
              )}
            </h1>
            {embedded && (
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Diseñador de Tarjeta de Apertura
              </p>
            )}
          </div>
        </div>
          {embedded ? (
            <div className="flex items-center">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveOnly()}
                className="py-1.5 px-4 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm text-white hover:opacity-95 active:scale-95 disabled:opacity-50"
                style={{
                  backgroundColor: justSaved ? '#10B981' : 'var(--primary-accent)',
                }}
              >
                <Check className="w-3.5 h-3.5" />
                <span>{saving ? 'Guardando...' : justSaved ? '¡Guardado!' : 'Guardar'}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded hover:bg-white/5 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-col lg:flex-row gap-5 items-stretch flex-1 min-h-0 w-full overflow-hidden">
          {/* Columna 2 (Izquierda completa): Preview 9:16 */}
          <div
            className={
              embedded
                ? 'flex flex-col items-center justify-center gap-2 shrink-0 h-full md:w-auto'
                : 'p-3 flex flex-col items-center justify-center gap-2 rounded-xl border shrink-0 h-full md:w-auto'
            }
            style={
              embedded
                ? undefined
                : { borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }
            }
          >
            <div
              ref={previewWrapperRef}
              className="flex-1 min-h-0 w-full flex items-center justify-center"
            >
            <div
              className="rounded-[22px] p-1.5 border-[4px] shadow-2xl relative flex flex-col justify-center shrink-0 overflow-hidden"
              style={{
                backgroundColor: '#000000',
                borderColor: '#1f2937',
                width: `${previewSize.w}px`,
                height: `${previewSize.h}px`,
              }}
            >
              {/* Isla Dinámica / Notch del teléfono */}
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-16 h-3.5 bg-black rounded-full z-40 pointer-events-none border border-white/10" />
            <div
              ref={previewRef}
              onPointerMove={(e) => {
                const drag = dragStateRef.current;
                const box = previewRef.current?.getBoundingClientRect();
                if (!drag || !box) return;
                const dxPct = ((e.clientX - drag.startX) / box.width) * 100;
                const dyPct = ((e.clientY - drag.startY) / box.height) * 100;
                const nx = Math.max(0, Math.min(100, Math.round(drag.origX + dxPct)));
                const ny = Math.max(0, Math.min(100, Math.round(drag.origY + dyPct)));
                if (drag.type === 'element' && drag.elementId) {
                  updateElement(drag.layerId, drag.elementId, { x: nx, y: ny });
                } else if (drag.type === 'layer') {
                  updateLayer(drag.layerId, { x: nx, y: ny });
                }
              }}
              onPointerUp={() => {
                dragStateRef.current = null;
              }}
              onPointerLeave={() => {
                dragStateRef.current = null;
              }}
              className="w-full h-full rounded-[18px] relative overflow-hidden select-none"
              style={{
                backgroundColor: initialTheme.backgroundColor,
              }}
            >
              {/* Capa de fondo: Primera escena del diseñador de la invitación (renderizado exacto) */}
              {firstScene && (
                <div
                  className="absolute inset-0 pointer-events-none overflow-hidden"
                  style={{
                    zIndex: 0,
                    ...resolveBackgroundStyles(initialTheme),
                    transition: `transform ${invitationDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${invitationDurationMs}ms ease`,
                    opacity: !isOpenAnim && invitationAnim === 'fade-in' ? 0.35 : 1,
                    transform:
                      !isOpenAnim && invitationAnim === 'scale-in'
                        ? 'scale(0.92)'
                        : !isOpenAnim && invitationAnim === 'slide-up'
                          ? 'translateY(16px)'
                          : 'none',
                  }}
                >
                  {initialTheme.backgroundVideoEnabled !== false && initialTheme.backgroundVideo && (
                    <BackgroundVideoLayer
                      src={initialTheme.backgroundVideo}
                      poster={initialTheme.backgroundVideoPoster}
                      opacity={(initialTheme.backgroundVideoOpacity ?? 100) / 100}
                      blurPx={initialTheme.backgroundVideoBlur ?? 0}
                      speed={initialTheme.backgroundVideoSpeed ?? 1}
                      loop={initialTheme.backgroundVideoLoop ?? true}
                    />
                  )}
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={getTextureOverlayStyle(initialTheme.texture)}
                  />
                  <ParticleCanvas
                    preset={initialTheme.particles || 'none'}
                    density={initialTheme.particleDensity ?? 35}
                    speed={initialTheme.particleSpeed ?? 1}
                    color={initialTheme.particleColor || initialTheme.accentColor || '#d9c078'}
                    secondaryColor={initialTheme.particleSecondaryColor}
                    sizeMultiplier={initialTheme.particleSize ?? 1}
                    opacityPercent={initialTheme.particleOpacity ?? 75}
                    direction={initialTheme.particleDirection}
                    layer={initialTheme.particleLayer}
                    interactive={false}
                  />
                  <div className="relative w-full h-full">
                    {(firstScene.elements || []).map((el) => (
                      <SceneElementView
                        key={el.id}
                        element={el}
                        theme={initialTheme}
                        selected={false}
                        interactive={false}
                      />
                    ))}
                  </div>
                </div>
              )}
              {layers
                .map((layer, idx) => ({ layer, zIndex: idx + 1 }))
                .filter(({ layer }) => layer.visible !== false)
                .map(({ layer, zIndex }) => {
                const isLayerSelected = layer.id === activeLayer?.id && !activeElement;
                const currentMs = ((isOpenAnim ? 100 : timelinePct) / 100) * totalTimelineMs;
                const jitterState = getJitterLayerState(layer, currentMs);
                const kfState =
                  jitterState ||
                  getInterpolatedLayerState(layer, isOpenAnim ? 100 : timelinePct);
                const opacity =
                  kfState?.opacity !== undefined
                    ? kfState.opacity
                    : isOpenAnim && layer.anim === 'fade'
                      ? 0.15
                      : 1;
                const layerX = kfState ? kfState.x : layer.x;
                const layerY = kfState ? kfState.y : layer.y;
                const layerRot = kfState ? kfState.rotation : layer.rotation;
                const layerScale = kfState?.scale ?? 1;
                const px = layer.pivotX ?? 50;
                const py = layer.pivotY ?? 50;
                const layerTransform = kfState
                  ? `translate(-${px}%, -${py}%) rotate(${layerRot || 0}deg) scale(${layerScale})`
                  : getLayerTransform(layer);
                return (
                  <div
                    key={layer.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedLayerId(layer.id);
                      setSelectedElementId(null);
                      dragStateRef.current = {
                        type: 'layer',
                        layerId: layer.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: layerX,
                        origY: layerY,
                      };
                    }}
                    style={{
                      position: 'absolute',
                      left: `${layer.x}%`,
                      top: `${layer.y}%`,
                      width: `${layer.width}%`,
                      height: layer.heightPct ? `${layer.heightPct}%` : undefined,
                      transformOrigin: `${layer.pivotX ?? 50}% ${layer.pivotY ?? 50}%`,
                      transform: getLayerTransform(layer),
                      transition: dragStateRef.current
                        ? 'none'
                        : `transform ${layer.durationMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${layer.durationMs}ms ease`,
                      opacity,
                      overflow: 'hidden',
                      cursor: 'move',
                      zIndex,
                      backgroundColor:
                        layer.kind === 'flap' || layer.kind === 'container'
                          ? layer.color
                          : undefined,
                      border:
                        layer.kind === 'frame'
                          ? `1px solid ${layer.color}`
                          : isLayerSelected && highlightId === layer.id
                            ? '1.5px dashed rgba(217,192,120,0.95)'
                            : undefined,
                      clipPath:
                        layer.cropTop ||
                        layer.cropRight ||
                        layer.cropBottom ||
                        layer.cropLeft ||
                        layer.cropRadius
                          ? `inset(${layer.cropTop || 0}% ${layer.cropRight || 0}% ${layer.cropBottom || 0}% ${layer.cropLeft || 0}% round ${layer.cropRadius || 0}px)`
                          : undefined,
                    }}
                  >
                    {layer.kind === 'seal' && (
                      <div
                        className="w-full aspect-square rounded-full shadow-lg flex items-center justify-center border-2 border-white/30"
                        style={{ backgroundColor: layer.color }}
                      >
                        {layer.elements.length === 0 && (
                          <span className="text-[10px] font-bold text-black/60">SELLO</span>
                        )}
                      </div>
                    )}

                    {/* Elementos hijos dentro de esta capa */}
                    {layer.elements
                      .filter((el) => el.visible !== false)
                      .map((el, elIdx) => {
                      const isElSelected =
                        layer.id === activeLayer?.id && el.id === activeElement?.id;
                      const elZIndex = layer.elements.length - elIdx;
                      return (
                        <div
                          key={el.id}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setSelectedLayerId(layer.id);
                            setSelectedElementId(el.id);
                            dragStateRef.current = {
                              type: 'element',
                              layerId: layer.id,
                              elementId: el.id,
                              startX: e.clientX,
                              startY: e.clientY,
                              origX: el.x,
                              origY: el.y,
                            };
                          }}
                          style={{
                            position: 'absolute',
                            left: `${el.x}%`,
                            top: `${el.y}%`,
                            zIndex: elZIndex,
                            width: `${el.width}%`,
                            height: el.heightPct ? `${el.heightPct}%` : undefined,
                            transformOrigin: `${el.pivotX ?? 50}% ${el.pivotY ?? 50}%`,
                            transform: `translate(-${el.pivotX ?? 50}%, -${el.pivotY ?? 50}%) rotate(${el.rotation || 0}deg) scaleX(${el.flipX ? -1 : 1}) scaleY(${el.flipY ? -1 : 1})`,
                            opacity: el.opacity ?? 1,
                            mixBlendMode: el.chromaEnabled ? 'screen' : undefined,
                            clipPath:
                              el.cropTop || el.cropRight || el.cropBottom || el.cropLeft || el.cropRadius
                                ? `inset(${el.cropTop || 0}% ${el.cropRight || 0}% ${el.cropBottom || 0}% ${el.cropLeft || 0}% round ${el.cropRadius || 0}px)`
                                : undefined,
                            cursor: 'move',
                            border:
                              isElSelected && highlightId === el.id
                                ? '1.5px dashed rgba(217,192,120,0.95)'
                                : undefined,
                          }}
                        >
                          {el.kind === 'text' && (
                            <p
                              className="text-center font-serif leading-tight break-words"
                              style={{
                                color: el.color,
                                fontSize: `${el.fontSize || 14}px`,
                              }}
                            >
                              {el.content}
                            </p>
                          )}
                          {el.kind === 'image' && el.mediaUrl && (
                            <img
                              src={el.mediaUrl}
                              alt={el.name}
                              className={`w-full pointer-events-none ${
                                el.heightPct
                                  ? el.preserveAspectRatio === false
                                    ? 'h-full object-fill'
                                    : 'h-full object-contain'
                                  : 'h-auto object-contain'
                              }`}
                            />
                          )}
                          {el.kind === 'video' && el.mediaUrl && (
                            <video
                              src={el.mediaUrl}
                              autoPlay
                              loop
                              muted
                              playsInline
                              className={`w-full rounded pointer-events-none ${
                                el.heightPct
                                  ? el.preserveAspectRatio === false
                                    ? 'h-full object-fill'
                                    : 'h-full object-cover'
                                  : 'h-auto object-cover'
                              }`}
                            />
                          )}
                          {el.kind === 'shape' && (
                            <div
                              className="w-full h-full pointer-events-none"
                              style={{
                                backgroundColor: el.color,
                                borderColor: el.borderColor || 'transparent',
                                borderWidth: `${el.borderWidth || 0}px`,
                                borderStyle: el.borderWidth ? 'solid' : 'none',
                                borderRadius:
                                  el.shapeType === 'circle'
                                    ? '9999px'
                                    : `${el.borderRadius ?? 0}px`,
                                clipPath:
                                  el.shapeType === 'diamond'
                                    ? 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)'
                                    : undefined,
                                height: el.shapeType === 'line' ? '2px' : '100%',
                                minHeight: el.shapeType === 'line' ? '2px' : '24px',
                              }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpenAnim((v) => !v)}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              style={{
                borderColor: 'var(--border-color)',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--primary-accent)',
              }}
            >
              {isOpenAnim ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isOpenAnim ? 'Cerrar sobre' : 'Probar apertura'}
            </button>
          </div>

          <div className="flex-1 min-w-0 flex flex-col gap-3 min-h-0 overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-[2fr_3fr] gap-3 flex-1 min-h-0 overflow-hidden">
          {/* Columna 1 (Derecha arriba-izq): Nombre, Capas y sus Elementos */}
          <div
            className="p-3 flex flex-col gap-3 border-b md:border-b-0 md:border-r overflow-y-auto studio-scroll "
            style={{ borderColor: 'var(--border-color)' }}
          >
            <label className="space-y-1">
              <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Nombre de la tarjeta
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Sobre Verde Salvia"
                className="w-full h-8 px-2.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--bg-app)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-main)',
                }}
              />
            </label>

            <div className="flex-1 min-h-0 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Capas (Contenedores)
                </span>
                <button
                  type="button"
                  onClick={addContainerLayer}
                  className="px-1.5 py-0.5 rounded border text-[10px] font-semibold flex items-center gap-0.5 cursor-pointer"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                >
                  <Plus className="w-3 h-3" /> Capa
                </button>
              </div>

              <div className="space-y-1.5 flex-1 overflow-y-auto studio-scroll pr-0.5">
                {layers.map((layer, layerIdx) => {
                  const isLayerSelected = layer.id === activeLayer?.id && !activeElement;
                  const isExpanded = expandedLayers[layer.id] ?? true;
                  return (
                    <div
                      key={layer.id}
                      className="rounded-lg border overflow-hidden"
                      style={{
                        borderColor: isLayerSelected ? 'var(--primary-accent)' : 'var(--border-color)',
                        backgroundColor: 'var(--bg-app)',
                      }}
                    >
                      <div
                        onClick={() => {
                          setSelectedLayerId(layer.id);
                          setSelectedElementId(null);
                        }}
                        className="px-2 py-1.5 text-[11px] flex items-center gap-1 cursor-pointer"
                        style={{
                          backgroundColor: isLayerSelected ? 'rgba(217,192,120,0.14)' : undefined,
                          color: 'var(--text-main)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedLayers((prev) => ({ ...prev, [layer.id]: !isExpanded }));
                          }}
                          className="p-0.5 rounded hover:bg-white/10 cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-3 h-3" />
                          ) : (
                            <ChevronRight className="w-3 h-3" />
                          )}
                        </button>
                        <Layers className="w-3 h-3 shrink-0 opacity-70" />
                        <span className="truncate font-semibold flex-1 min-w-0">{layer.name}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveLayer(layerIdx, -1);
                          }}
                          disabled={layerIdx === 0}
                          className="p-0.5 rounded hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                          title="Subir capa"
                        >
                          <ArrowUp className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveLayer(layerIdx, 1);
                          }}
                          disabled={layerIdx === layers.length - 1}
                          className="p-0.5 rounded hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                          title="Bajar capa"
                        >
                          <ArrowDown className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateLayer(layer.id, { visible: layer.visible === false });
                          }}
                          className="p-0.5 rounded hover:bg-white/10 shrink-0 cursor-pointer"
                          title={layer.visible === false ? 'Mostrar capa' : 'Ocultar capa'}
                        >
                          {layer.visible === false ? (
                            <EyeOff className="w-3 h-3 opacity-45" />
                          ) : (
                            <Eye className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateLayer(layer);
                          }}
                          className="p-0.5 rounded hover:bg-white/10 shrink-0 cursor-pointer"
                          title="Duplicar capa"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        {layers.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setLayers((prev) => prev.filter((l) => l.id !== layer.id));
                              if (selectedLayerId === layer.id) {
                                setSelectedLayerId(layers.find((l) => l.id !== layer.id)?.id || '');
                                setSelectedElementId(null);
                              }
                            }}
                            className="p-0.5 rounded hover:text-rose-400 shrink-0 cursor-pointer"
                            title="Eliminar capa"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {isExpanded && (
                        <div
                          className="border-t px-1.5 py-1.5 space-y-1.5"
                          style={{ borderColor: 'var(--border-color)' }}
                        >
                          <div className="grid grid-cols-4 gap-1">
                            <button
                              type="button"
                              onClick={() => addTextElementToLayer(layer.id)}
                              className="py-1 px-1 rounded border text-[9px] font-medium flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                              style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                              title="Agregar texto a esta capa"
                            >
                              <Type className="w-3.5 h-3.5" />
                              <span>Texto</span>
                            </button>
                            <label
                              className="py-1 px-1 rounded border text-[9px] font-medium flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                              style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                              title="Agregar imagen o SVG a esta capa"
                            >
                              <ImageIcon className="w-3.5 h-3.5" />
                              <span>Img</span>
                              <input
                                type="file"
                                accept="image/*,.svg"
                                className="hidden"
                                disabled={uploadingMedia}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleUploadElementMediaToLayer(layer.id, f, 'image');
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            <label
                              className="py-1 px-1 rounded border text-[9px] font-medium flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                              style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                              title="Agregar video a esta capa"
                            >
                              <Film className="w-3.5 h-3.5" />
                              <span>Video</span>
                              <input
                                type="file"
                                accept="video/mp4,video/webm,video/*"
                                className="hidden"
                                disabled={uploadingMedia}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleUploadElementMediaToLayer(layer.id, f, 'video');
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => addShapeElementToLayer(layer.id)}
                              className="py-1 px-1 rounded border text-[9px] font-medium flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                              style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                              title="Agregar forma (shape) a esta capa"
                            >
                              <Shapes className="w-3.5 h-3.5" />
                              <span>Shape</span>
                            </button>
                          </div>

                          {layer.elements.length > 0 && (
                            <div className="space-y-1">
                              {layer.elements.map((el, elIdx) => {
                                const isElSelected =
                                  layer.id === activeLayer?.id && el.id === activeElement?.id;
                                return (
                                  <div
                                    key={el.id}
                                    onClick={() => {
                                      setSelectedLayerId(layer.id);
                                      setSelectedElementId(el.id);
                                    }}
                                    className="pl-2 pr-1 py-1 rounded text-[10px] flex items-center gap-1 cursor-pointer"
                                    style={{
                                      backgroundColor: isElSelected
                                        ? 'rgba(217,192,120,0.18)'
                                        : 'transparent',
                                      color: isElSelected ? 'var(--primary-accent)' : 'var(--text-muted)',
                                    }}
                                  >
                                    <span className="truncate flex-1 min-w-0">• {el.name}</span>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        moveElement(layer.id, elIdx, -1);
                                      }}
                                      disabled={elIdx === 0}
                                      className="p-0.5 rounded hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                                      title="Subir elemento"
                                    >
                                      <ArrowUp className="w-2.5 h-2.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        moveElement(layer.id, elIdx, 1);
                                      }}
                                      disabled={elIdx === layer.elements.length - 1}
                                      className="p-0.5 rounded hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                                      title="Bajar elemento"
                                    >
                                      <ArrowDown className="w-2.5 h-2.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        removeElement(layer.id, el.id);
                                      }}
                                      className="p-0.5 rounded hover:text-rose-400 shrink-0 cursor-pointer"
                                      title="Eliminar elemento"
                                    >
                                      <Trash2 className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Capa fija siempre abajo: Primera escena de la invitación */}
                <div
                  onClick={() => {
                    setSelectedLayerId('__invitation__');
                    setSelectedElementId(null);
                  }}
                  className="rounded-lg border px-2 py-1.5 text-[11px] flex items-center gap-1.5 cursor-pointer"
                  style={{
                    borderColor:
                      selectedLayerId === '__invitation__'
                        ? 'var(--primary-accent)'
                        : 'var(--border-color)',
                    backgroundColor:
                      selectedLayerId === '__invitation__'
                        ? 'rgba(217,192,120,0.14)'
                        : 'var(--bg-app)',
                    color:
                      selectedLayerId === '__invitation__'
                        ? 'var(--primary-accent)'
                        : 'var(--text-muted)',
                  }}
                  title="Capa base con la primera escena de la invitación"
                >
                  <Layers className="w-3 h-3 shrink-0" />
                  <span className="truncate font-medium flex-1 min-w-0">
                    Invitación (1ª Escena)
                  </span>
                  <span className="text-[9px] px-1 py-0.5 rounded bg-white/5">Base</span>
                </div>
              </div>
            </div>
          </div>

          {/* Columna 3 (Derecha arriba-der): Propiedades de la capa o del elemento seleccionado */}
          <div
            className="p-3 flex flex-col gap-3 overflow-y-auto studio-scroll "
            style={{ borderColor: 'var(--border-color)' }}
          >
            {selectedLayerId === '__invitation__' ? (
              <div
                className="p-3 rounded-lg border space-y-2.5"
                style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
              >
                <p className="text-[11px] font-semibold" style={{ color: 'var(--primary-accent)' }}>
                  Capa Base: Invitación (1ª Escena)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      Animación al abrir
                    </span>
                    <select
                      value={invitationAnim}
                      onChange={(e) =>
                        setInvitationAnim(
                          e.target.value as 'none' | 'fade-in' | 'scale-in' | 'slide-up',
                        )
                      }
                      className="w-full h-7 px-2 rounded border text-[11px]"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-main)',
                      }}
                    >
                      <option value="none">Ninguna</option>
                      <option value="fade-in">Aparecer (Fade)</option>
                      <option value="scale-in">Escalar</option>
                      <option value="slide-up">Subir</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      Duración (ms)
                    </span>
                    <input
                      type="number"
                      min={200}
                      max={5000}
                      step={100}
                      value={invitationDurationMs}
                      onChange={(e) =>
                        setInvitationDurationMs(Number(e.target.value) || 1200)
                      }
                      className="w-full h-7 px-2 rounded border text-[11px] font-mono"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-main)',
                      }}
                    />
                  </label>
                </div>
              </div>
            ) : activeElement && activeLayer ? (
              <div
                className="p-3 rounded-lg border space-y-2.5"
                style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold truncate" style={{ color: 'var(--primary-accent)' }}>
                    Elemento: {activeElement.name}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      updateElement(activeLayer.id, activeElement.id, {
                        visible: activeElement.visible === false,
                      })
                    }
                    className="p-1 rounded hover:bg-white/10 shrink-0 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                    title={activeElement.visible === false ? 'Mostrar elemento' : 'Ocultar elemento'}
                  >
                    {activeElement.visible === false ? (
                      <EyeOff className="w-3.5 h-3.5 opacity-50" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <label className="block space-y-1">
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    Nombre
                  </span>
                  <input
                    type="text"
                    value={activeElement.name}
                    onChange={(e) =>
                      updateElement(activeLayer.id, activeElement.id, { name: e.target.value })
                    }
                    className="w-full h-7 px-2 rounded border text-xs"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-main)',
                    }}
                  />
                </label>

                {activeElement.kind === 'text' && (
                  <>
                    <label className="block space-y-1">
                      <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        Texto
                      </span>
                      <input
                        type="text"
                        value={activeElement.content || ''}
                        onChange={(e) =>
                          updateElement(activeLayer.id, activeElement.id, {
                            content: e.target.value,
                          })
                        }
                        className="w-full h-7 px-2 rounded border text-xs"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-main)',
                        }}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        Tamaño fuente (px)
                      </span>
                      <input
                        type="number"
                        min={8}
                        max={72}
                        value={activeElement.fontSize || 14}
                        onChange={(e) =>
                          updateElement(activeLayer.id, activeElement.id, {
                            fontSize: Number(e.target.value) || 14,
                          })
                        }
                        className="w-full h-7 px-2 rounded border text-xs font-mono"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-main)',
                        }}
                      />
                    </label>
                  </>
                )}

                {activeElement.kind === 'shape' && (
                  <label className="block space-y-1">
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      Tipo de forma
                    </span>
                    <select
                      value={activeElement.shapeType || 'rect'}
                      onChange={(e) =>
                        updateElement(activeLayer.id, activeElement.id, {
                          shapeType: e.target.value as CardElement['shapeType'],
                        })
                      }
                      className="w-full h-7 px-2 rounded border text-xs"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-main)',
                      }}
                    >
                      <option value="rect">Rectángulo</option>
                      <option value="circle">Círculo</option>
                      <option value="diamond">Rombo</option>
                      <option value="line">Línea</option>
                    </select>
                  </label>
                )}

                {/* Acordeón 1: Tamaño y Posición */}
                <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
                  <button
                    type="button"
                    onClick={() => setOpenAcc((p) => ({ ...p, size: !p.size }))}
                    className="w-full px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between cursor-pointer"
                    style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
                  >
                    <span>Tamaño y Posición</span>
                    {openAcc.size ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                  {openAcc.size && (
                    <div className="p-2.5 space-y-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                      {(activeElement.kind === 'image' || activeElement.kind === 'video') && (
                        <div className="flex items-center justify-between gap-2">
                          <label className="flex items-center gap-1.5 text-[11px] font-medium cursor-pointer">
                            <input
                              type="checkbox"
                              checked={activeElement.preserveAspectRatio !== false}
                              onChange={(e) =>
                                updateElement(activeLayer.id, activeElement.id, {
                                  preserveAspectRatio: e.target.checked,
                                })
                              }
                              className="accent-[var(--primary-accent)] rounded cursor-pointer"
                            />
                            <span style={{ color: 'var(--text-main)' }}>AspectRatio</span>
                          </label>
                          <div className="flex items-center gap-2.5">
                            <label className="flex items-center gap-1 text-[11px] font-medium cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(activeElement.flipX)}
                                onChange={(e) =>
                                  updateElement(activeLayer.id, activeElement.id, {
                                    flipX: e.target.checked,
                                  })
                                }
                                className="accent-[var(--primary-accent)] rounded cursor-pointer"
                              />
                              <span style={{ color: 'var(--text-main)' }}>Flip H</span>
                            </label>
                            <label className="flex items-center gap-1 text-[11px] font-medium cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(activeElement.flipY)}
                                onChange={(e) =>
                                  updateElement(activeLayer.id, activeElement.id, {
                                    flipY: e.target.checked,
                                  })
                                }
                                className="accent-[var(--primary-accent)] rounded cursor-pointer"
                              />
                              <span style={{ color: 'var(--text-main)' }}>Flip V</span>
                            </label>
                          </div>
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex flex-col gap-1">
                          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                            Posición X
                          </span>
                          <CtrlPixelPorcentage
                            value={activeElement.x}
                            unit="%"
                            onChangeValue={(v) =>
                              updateElement(activeLayer.id, activeElement.id, { x: v })
                            }
                            onChangeUnit={() => {}}
                            min={0}
                            max={100}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                            Posición Y
                          </span>
                          <CtrlPixelPorcentage
                            value={activeElement.y}
                            unit="%"
                            onChangeValue={(v) =>
                              updateElement(activeLayer.id, activeElement.id, { y: v })
                            }
                            onChangeUnit={() => {}}
                            min={0}
                            max={100}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                            Ancho
                          </span>
                          <CtrlPixelPorcentage
                            value={activeElement.width}
                            unit="%"
                            onChangeValue={(v) =>
                              updateElement(activeLayer.id, activeElement.id, { width: v })
                            }
                            onChangeUnit={() => {}}
                            min={5}
                            max={120}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                            Alto
                          </span>
                          <CtrlPixelPorcentage
                            value={activeElement.heightPct ?? 0}
                            unit="%"
                            onChangeValue={(v) =>
                              updateElement(activeLayer.id, activeElement.id, {
                                heightPct: v > 0 ? v : undefined,
                              })
                            }
                            onChangeUnit={() => {}}
                            min={0}
                            max={100}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Acordeón 2: Pivote */}
                <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
                  <button
                    type="button"
                    onClick={() => setOpenAcc((p) => ({ ...p, pivot: !p.pivot }))}
                    className="w-full px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between cursor-pointer"
                    style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
                  >
                    <span>Pivote y Rotación</span>
                    {openAcc.pivot ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                  {openAcc.pivot && (
                    <div className="p-2.5 space-y-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex flex-col gap-1">
                          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                            Pivote X
                          </span>
                          <CtrlPixelPorcentage
                            value={activeElement.pivotX ?? 50}
                            unit="%"
                            onChangeValue={(v) =>
                              updateElement(activeLayer.id, activeElement.id, { pivotX: v })
                            }
                            onChangeUnit={() => {}}
                            min={0}
                            max={100}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                            Pivote Y
                          </span>
                          <CtrlPixelPorcentage
                            value={activeElement.pivotY ?? 50}
                            unit="%"
                            onChangeValue={(v) =>
                              updateElement(activeLayer.id, activeElement.id, { pivotY: v })
                            }
                            onChangeUnit={() => {}}
                            min={0}
                            max={100}
                          />
                        </div>
                        <div className="flex flex-col gap-1 col-span-2">
                          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                            Rotación
                          </span>
                          <CtrlPixelPorcentage
                            value={activeElement.rotation || 0}
                            unit="°"
                            onChangeValue={(v) =>
                              updateElement(activeLayer.id, activeElement.id, { rotation: v })
                            }
                            onChangeUnit={() => {}}
                            min={-180}
                            max={180}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Acordeón 3: Crop / Máscara (solo imagen o video) */}
                {(activeElement.kind === 'image' || activeElement.kind === 'video') && (
                  <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
                    <button
                      type="button"
                      onClick={() => setOpenAcc((p) => ({ ...p, crop: !p.crop }))}
                      className="w-full px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
                    >
                      <span>Crop / Máscara</span>
                      {openAcc.crop ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {openAcc.crop && (
                      <div className="p-2.5 border-t" style={{ borderColor: 'var(--border-color)' }}>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Arriba
                            </span>
                            <CtrlPixelPorcentage
                              value={activeElement.cropTop || 0}
                              unit="%"
                              onChangeValue={(v) =>
                                updateElement(activeLayer.id, activeElement.id, { cropTop: v })
                              }
                              onChangeUnit={() => {}}
                              min={0}
                              max={48}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Abajo
                            </span>
                            <CtrlPixelPorcentage
                              value={activeElement.cropBottom || 0}
                              unit="%"
                              onChangeValue={(v) =>
                                updateElement(activeLayer.id, activeElement.id, { cropBottom: v })
                              }
                              onChangeUnit={() => {}}
                              min={0}
                              max={48}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Izquierda
                            </span>
                            <CtrlPixelPorcentage
                              value={activeElement.cropLeft || 0}
                              unit="%"
                              onChangeValue={(v) =>
                                updateElement(activeLayer.id, activeElement.id, { cropLeft: v })
                              }
                              onChangeUnit={() => {}}
                              min={0}
                              max={48}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Derecha
                            </span>
                            <CtrlPixelPorcentage
                              value={activeElement.cropRight || 0}
                              unit="%"
                              onChangeValue={(v) =>
                                updateElement(activeLayer.id, activeElement.id, { cropRight: v })
                              }
                              onChangeUnit={() => {}}
                              min={0}
                              max={48}
                            />
                          </div>
                          <div className="flex flex-col gap-1 col-span-2">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Redondeo de máscara
                            </span>
                            <CtrlPixelPorcentage
                              value={activeElement.cropRadius || 0}
                              unit="px"
                              onChangeValue={(v) =>
                                updateElement(activeLayer.id, activeElement.id, { cropRadius: v })
                              }
                              onChangeUnit={() => {}}
                              min={0}
                              max={200}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Acordeón 4: Propiedades */}
                <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
                  <button
                    type="button"
                    onClick={() => setOpenAcc((p) => ({ ...p, props: !p.props }))}
                    className="w-full px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between cursor-pointer"
                    style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
                  >
                    <span>Propiedades</span>
                    {openAcc.props ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                  {openAcc.props && (
                    <div className="p-2.5 space-y-2.5 border-t" style={{ borderColor: 'var(--border-color)' }}>
                      <label className="block space-y-0.5">
                        <div className="flex justify-between text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          <span>Transparencia (Alfa)</span>
                          <span className="font-mono">{Math.round((activeElement.opacity ?? 1) * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round((activeElement.opacity ?? 1) * 100)}
                          onChange={(e) =>
                            updateElement(activeLayer.id, activeElement.id, {
                              opacity: Number(e.target.value) / 100,
                            })
                          }
                          className="w-full accent-[var(--primary-accent)]"
                        />
                      </label>

                      <ColorPickerPopover
                        label="Color"
                        value={activeElement.color}
                        onChange={(v) => updateElement(activeLayer.id, activeElement.id, { color: v })}
                        allowGradient={false}
                      />

                      <div
                        className="p-2 rounded border space-y-2"
                        style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                      >
                        <label className="flex items-center gap-2 text-[11px] font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(activeElement.chromaEnabled)}
                            onChange={(e) =>
                              updateElement(activeLayer.id, activeElement.id, {
                                chromaEnabled: e.target.checked,
                                chromaColor: activeElement.chromaColor || '#00ff00',
                                chromaTolerance: activeElement.chromaTolerance ?? 35,
                              })
                            }
                          />
                          <span style={{ color: 'var(--text-main)' }}>Chroma Key</span>
                        </label>
                        {activeElement.chromaEnabled && (
                          <div className="space-y-2">
                            <ColorPickerPopover
                              label="Color Chroma"
                              value={activeElement.chromaColor || '#00ff00'}
                              onChange={(v) =>
                                updateElement(activeLayer.id, activeElement.id, { chromaColor: v })
                              }
                              allowGradient={false}
                            />
                            <label className="block space-y-0.5">
                              <div className="flex justify-between text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                <span>Tolerancia</span>
                                <span className="font-mono">{activeElement.chromaTolerance ?? 35}%</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={activeElement.chromaTolerance ?? 35}
                                onChange={(e) =>
                                  updateElement(activeLayer.id, activeElement.id, {
                                    chromaTolerance: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-[var(--primary-accent)]"
                              />
                            </label>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              activeLayer && (
                <div
                  className="p-3 rounded-lg border space-y-2.5"
                  style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
                >
                  <p className="text-[11px] font-semibold" style={{ color: 'var(--primary-accent)' }}>
                    Capa: {activeLayer.name}
                  </p>
                  <label className="block space-y-1">
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      Nombre
                    </span>
                    <input
                      type="text"
                      value={activeLayer.name}
                      onChange={(e) => updateLayer(activeLayer.id, { name: e.target.value })}
                      className="w-full h-7 px-2 rounded border text-xs"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-main)',
                      }}
                    />
                  </label>
                  <ColorPickerPopover
                    label="Color de fondo / borde"
                    value={activeLayer.color}
                    onChange={(v) => updateLayer(activeLayer.id, { color: v })}
                    allowGradient={false}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        Animación al abrir
                      </span>
                      <select
                        value={activeLayer.anim}
                        onChange={(e) =>
                          updateLayer(activeLayer.id, {
                            anim: e.target.value as CardLayer['anim'],
                          })
                        }
                        className="w-full h-7 px-2 rounded border text-[11px]"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-main)',
                        }}
                      >
                        <option value="none">Ninguna</option>
                        <option value="slide-left">Deslizar izquierda</option>
                        <option value="slide-right">Deslizar derecha</option>
                        <option value="slide-up">Deslizar arriba</option>
                        <option value="fade">Desvanecer</option>
                        <option value="scale">Escalar</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        Duración (ms)
                      </span>
                      <input
                        type="number"
                        min={200}
                        max={5000}
                        step={100}
                        value={activeLayer.durationMs}
                        onChange={(e) =>
                          updateLayer(activeLayer.id, {
                            durationMs: Number(e.target.value) || 1200,
                          })
                        }
                        className="w-full h-7 px-2 rounded border text-[11px] font-mono"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-main)',
                        }}
                      />
                    </label>
                  </div>

                  {/* Acordeón Capa: Tamaño y Posición */}
                  <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
                    <button
                      type="button"
                      onClick={() => setOpenAcc((p) => ({ ...p, size: !p.size }))}
                      className="w-full px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
                    >
                      <span>Tamaño y Posición</span>
                      {openAcc.size ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {openAcc.size && (
                      <div className="p-2.5 border-t" style={{ borderColor: 'var(--border-color)' }}>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                                Posición X
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const existing = activeLayer.keyframes || [];
                                  const hasKf = existing.some((k) => k.timePct === timelinePct);
                                  updateLayer(activeLayer.id, {
                                    keyframes: hasKf
                                      ? existing.filter((k) => k.timePct !== timelinePct)
                                      : [
                                          ...existing,
                                          {
                                            timePct: timelinePct,
                                            x: activeLayer.x,
                                            y: activeLayer.y,
                                            rotation: activeLayer.rotation || 0,
                                            opacity: 1,
                                            scale: 1,
                                          },
                                        ].sort((a, b) => a.timePct - b.timePct),
                                  });
                                }}
                                title="Alternar keyframe en este frame"
                                className="w-2.5 h-2.5 rounded-full border cursor-pointer transition-colors"
                                style={{
                                  borderColor: 'var(--primary-accent)',
                                  backgroundColor: (activeLayer.keyframes || []).some(
                                    (k) => k.timePct === timelinePct,
                                  )
                                    ? 'var(--primary-accent)'
                                    : 'transparent',
                                }}
                              />
                            </div>
                            <CtrlPixelPorcentage
                              value={
                                getInterpolatedLayerState(activeLayer, timelinePct)?.x !== undefined
                                  ? Math.round(getInterpolatedLayerState(activeLayer, timelinePct)!.x)
                                  : activeLayer.x
                              }
                              unit="%"
                              onChangeValue={(v) => updateLayer(activeLayer.id, { x: v })}
                              onChangeUnit={() => {}}
                              min={0}
                              max={100}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                                Posición Y
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const existing = activeLayer.keyframes || [];
                                  const hasKf = existing.some((k) => k.timePct === timelinePct);
                                  updateLayer(activeLayer.id, {
                                    keyframes: hasKf
                                      ? existing.filter((k) => k.timePct !== timelinePct)
                                      : [
                                          ...existing,
                                          {
                                            timePct: timelinePct,
                                            x: activeLayer.x,
                                            y: activeLayer.y,
                                            rotation: activeLayer.rotation || 0,
                                            opacity: 1,
                                            scale: 1,
                                          },
                                        ].sort((a, b) => a.timePct - b.timePct),
                                  });
                                }}
                                title="Alternar keyframe en este frame"
                                className="w-2.5 h-2.5 rounded-full border cursor-pointer transition-colors"
                                style={{
                                  borderColor: 'var(--primary-accent)',
                                  backgroundColor: (activeLayer.keyframes || []).some(
                                    (k) => k.timePct === timelinePct,
                                  )
                                    ? 'var(--primary-accent)'
                                    : 'transparent',
                                }}
                              />
                            </div>
                            <CtrlPixelPorcentage
                              value={
                                getInterpolatedLayerState(activeLayer, timelinePct)?.y !== undefined
                                  ? Math.round(getInterpolatedLayerState(activeLayer, timelinePct)!.y)
                                  : activeLayer.y
                              }
                              unit="%"
                              onChangeValue={(v) => updateLayer(activeLayer.id, { y: v })}
                              onChangeUnit={() => {}}
                              min={0}
                              max={100}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Ancho
                            </span>
                            <CtrlPixelPorcentage
                              value={activeLayer.width}
                              unit="%"
                              onChangeValue={(v) => updateLayer(activeLayer.id, { width: v })}
                              onChangeUnit={() => {}}
                              min={5}
                              max={120}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Alto
                            </span>
                            <CtrlPixelPorcentage
                              value={activeLayer.heightPct ?? 0}
                              unit="%"
                              onChangeValue={(v) =>
                                updateLayer(activeLayer.id, {
                                  heightPct: v > 0 ? v : undefined,
                                })
                              }
                              onChangeUnit={() => {}}
                              min={0}
                              max={100}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Acordeón Capa: Crop / Máscara */}
                  <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
                    <button
                      type="button"
                      onClick={() => setOpenAcc((p) => ({ ...p, crop: !p.crop }))}
                      className="w-full px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
                    >
                      <span>Crop / Máscara</span>
                      {openAcc.crop ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {openAcc.crop && (
                      <div className="p-2.5 border-t" style={{ borderColor: 'var(--border-color)' }}>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Arriba
                            </span>
                            <CtrlPixelPorcentage
                              value={activeLayer.cropTop || 0}
                              unit="%"
                              onChangeValue={(v) => updateLayer(activeLayer.id, { cropTop: v })}
                              onChangeUnit={() => {}}
                              min={0}
                              max={48}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Abajo
                            </span>
                            <CtrlPixelPorcentage
                              value={activeLayer.cropBottom || 0}
                              unit="%"
                              onChangeValue={(v) => updateLayer(activeLayer.id, { cropBottom: v })}
                              onChangeUnit={() => {}}
                              min={0}
                              max={48}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Izquierda
                            </span>
                            <CtrlPixelPorcentage
                              value={activeLayer.cropLeft || 0}
                              unit="%"
                              onChangeValue={(v) => updateLayer(activeLayer.id, { cropLeft: v })}
                              onChangeUnit={() => {}}
                              min={0}
                              max={48}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Derecha
                            </span>
                            <CtrlPixelPorcentage
                              value={activeLayer.cropRight || 0}
                              unit="%"
                              onChangeValue={(v) => updateLayer(activeLayer.id, { cropRight: v })}
                              onChangeUnit={() => {}}
                              min={0}
                              max={48}
                            />
                          </div>
                          <div className="flex flex-col gap-1 col-span-2">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Redondeo de máscara
                            </span>
                            <CtrlPixelPorcentage
                              value={activeLayer.cropRadius || 0}
                              unit="px"
                              onChangeValue={(v) => updateLayer(activeLayer.id, { cropRadius: v })}
                              onChangeUnit={() => {}}
                              min={0}
                              max={200}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Acordeón Capa: Pivote y Rotación */}
                  <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
                    <button
                      type="button"
                      onClick={() => setOpenAcc((p) => ({ ...p, pivot: !p.pivot }))}
                      className="w-full px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
                    >
                      <span>Pivote y Rotación</span>
                      {openAcc.pivot ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {openAcc.pivot && (
                      <div className="p-2.5 border-t" style={{ borderColor: 'var(--border-color)' }}>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Pivote X
                            </span>
                            <CtrlPixelPorcentage
                              value={activeLayer.pivotX ?? 50}
                              unit="%"
                              onChangeValue={(v) => updateLayer(activeLayer.id, { pivotX: v })}
                              onChangeUnit={() => {}}
                              min={0}
                              max={100}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Pivote Y
                            </span>
                            <CtrlPixelPorcentage
                              value={activeLayer.pivotY ?? 50}
                              unit="%"
                              onChangeValue={(v) => updateLayer(activeLayer.id, { pivotY: v })}
                              onChangeUnit={() => {}}
                              min={0}
                              max={100}
                            />
                          </div>
                          <div className="flex flex-col gap-1 col-span-2">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Rotación
                            </span>
                            <CtrlPixelPorcentage
                              value={activeLayer.rotation || 0}
                              unit="°"
                              onChangeValue={(v) => updateLayer(activeLayer.id, { rotation: v })}
                              onChangeUnit={() => {}}
                              min={-180}
                              max={180}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
            </div>
        {/* Línea de tiempo global debajo de Capas y Propiedades */}
        {activeLayer && (
          <div
            className="p-3 space-y-2 rounded-xl border w-full md:col-span-2 shrink-0"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
          >
            <div
              className="p-2.5 rounded-lg border space-y-2 w-full"
              style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
            >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--primary-accent)' }}>
                    Línea de Tiempo ({timelinePct}%)
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (isPlayingTimeline) {
                          setIsPlayingTimeline(false);
                        } else {
                          setIsOpenAnim(false);
                          setTimelinePct(0);
                          setIsPlayingTimeline(true);
                        }
                      }}
                      className="px-2 py-0.5 rounded border text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                      style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                    >
                      <Play className="w-2.5 h-2.5" /> {isPlayingTimeline ? 'Detener' : 'Play'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const existing = activeLayer.actions || [];
                        const nextAct: CardAction = {
                          id: `act-${Date.now().toString(36)}`,
                          name: 'Mover',
                          kind: 'move',
                          startMs: Math.round((timelinePct / 100) * totalTimelineMs),
                          durationMs: 800,
                          easing: 'easeOut',
                          toX: Math.min(100, activeLayer.x + 20),
                          toY: activeLayer.y,
                        };
                        updateLayer(activeLayer.id, { actions: [...existing, nextAct] });
                      }}
                      className="px-2 py-0.5 rounded text-[10px] font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--primary-accent)' }}
                    >
                      + Acción
                    </button>
                  </div>
                </div>

                {/* Presets rápidos estilo Jitter */}
                <div className="flex flex-wrap gap-1">
                  {[
                    { label: 'Slide Izq', kind: 'move' as const, toX: -40, easing: 'easeOut' as const },
                    { label: 'Slide Der', kind: 'move' as const, toX: 140, easing: 'easeOut' as const },
                    { label: 'Fade Out', kind: 'opacity' as const, toOpacity: 0, easing: 'easeInOut' as const },
                    { label: 'Scale Up', kind: 'scale' as const, toScale: 1.15, easing: 'spring' as const },
                    { label: 'Rotar 90°', kind: 'rotate' as const, toRotation: 90, easing: 'easeOut' as const },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        const existing = activeLayer.actions || [];
                        const nextAct: CardAction = {
                          id: `act-${Date.now().toString(36)}`,
                          name: preset.label,
                          kind: preset.kind,
                          startMs: Math.round((timelinePct / 100) * totalTimelineMs),
                          durationMs: 900,
                          easing: preset.easing,
                          toX: preset.toX,
                          toOpacity: preset.toOpacity,
                          toScale: preset.toScale,
                          toRotation: preset.toRotation,
                        };
                        updateLayer(activeLayer.id, { actions: [...existing, nextAct] });
                      }}
                      className="px-1.5 py-0.5 rounded border text-[9px] font-medium cursor-pointer hover:bg-white/5"
                      style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>

                {/* Pistas globales de todas las capas estilo Jitter */}
                <div className="space-y-1.5 pt-1 max-h-44 overflow-y-auto studio-scroll pr-0.5">
                  {layers.map((layerRow) => {
                    const isRowActive = layerRow.id === activeLayer?.id;
                    const rowActions = layerRow.actions || [];
                    return (
                      <div
                        key={layerRow.id}
                        onClick={() => {
                          setSelectedLayerId(layerRow.id);
                          setSelectedElementId(null);
                        }}
                        className="p-1.5 rounded border space-y-1 cursor-pointer"
                        style={{
                          borderColor: isRowActive ? 'var(--primary-accent)' : 'var(--border-color)',
                          backgroundColor: isRowActive ? 'rgba(217,192,120,0.08)' : 'var(--bg-card)',
                        }}
                      >
                        <div className="flex items-center justify-between text-[10px]">
                          <span
                            className="font-semibold truncate"
                            style={{ color: isRowActive ? 'var(--primary-accent)' : 'var(--text-main)' }}
                          >
                            {layerRow.name}
                          </span>
                          <span className="text-[9px] opacity-60">
                            {rowActions.length} {rowActions.length === 1 ? 'acción' : 'acciones'}
                          </span>
                        </div>

                        {rowActions.length > 0 && (
                          <div className="space-y-1">
                            {rowActions.map((act) => {
                              const leftPct = Math.min(100, (act.startMs / totalTimelineMs) * 100);
                              const widthPct = Math.max(
                                8,
                                Math.min(100 - leftPct, (act.durationMs / totalTimelineMs) * 100),
                              );
                              return (
                                <div key={act.id} className="space-y-1">
                                  <div className="relative h-4 rounded bg-black/30 overflow-hidden">
                                    <div
                                      className="absolute top-0.5 bottom-0.5 rounded px-1.5 flex items-center text-[9px] font-semibold text-black truncate"
                                      style={{
                                        left: `${leftPct}%`,
                                        width: `${widthPct}%`,
                                        backgroundColor: 'var(--primary-accent)',
                                      }}
                                    >
                                      {act.name}
                                    </div>
                                  </div>
                                  {isRowActive && (
                                    <div
                                      className="grid grid-cols-3 gap-1 text-[9px]"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <input
                                        type="number"
                                        min={0}
                                        step={100}
                                        value={act.startMs}
                                        onChange={(e) =>
                                          updateLayer(layerRow.id, {
                                            actions: rowActions.map((a) =>
                                              a.id === act.id
                                                ? { ...a, startMs: Number(e.target.value) || 0 }
                                                : a,
                                            ),
                                          })
                                        }
                                        title="Inicio (ms)"
                                        className="h-5 px-1 rounded border font-mono"
                                        style={{
                                          backgroundColor: 'var(--bg-app)',
                                          borderColor: 'var(--border-color)',
                                          color: 'var(--text-main)',
                                        }}
                                      />
                                      <input
                                        type="number"
                                        min={100}
                                        step={100}
                                        value={act.durationMs}
                                        onChange={(e) =>
                                          updateLayer(layerRow.id, {
                                            actions: rowActions.map((a) =>
                                              a.id === act.id
                                                ? {
                                                    ...a,
                                                    durationMs: Math.max(
                                                      100,
                                                      Number(e.target.value) || 500,
                                                    ),
                                                  }
                                                : a,
                                            ),
                                          })
                                        }
                                        title="Duración (ms)"
                                        className="h-5 px-1 rounded border font-mono"
                                        style={{
                                          backgroundColor: 'var(--bg-app)',
                                          borderColor: 'var(--border-color)',
                                          color: 'var(--text-main)',
                                        }}
                                      />
                                      <div className="flex items-center gap-1">
                                        <select
                                          value={act.easing}
                                          onChange={(e) =>
                                            updateLayer(layerRow.id, {
                                              actions: rowActions.map((a) =>
                                                a.id === act.id
                                                  ? { ...a, easing: e.target.value as JitterEasing }
                                                  : a,
                                              ),
                                            })
                                          }
                                          className="h-5 px-0.5 rounded border flex-1 min-w-0"
                                          style={{
                                            backgroundColor: 'var(--bg-app)',
                                            borderColor: 'var(--border-color)',
                                            color: 'var(--text-main)',
                                          }}
                                        >
                                          <option value="linear">Linear</option>
                                          <option value="easeIn">EaseIn</option>
                                          <option value="easeOut">EaseOut</option>
                                          <option value="easeInOut">InOut</option>
                                          <option value="spring">Spring</option>
                                        </select>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateLayer(layerRow.id, {
                                              actions: rowActions.filter((a) => a.id !== act.id),
                                            })
                                          }
                                          className="text-rose-400 hover:text-rose-300 px-1 cursor-pointer"
                                          title="Eliminar acción"
                                        >
                                          ×
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2 pt-1">
                  {/* Regla de tiempo */}
                  <div className="flex justify-between text-[9px] font-mono opacity-50 px-0.5">
                    <span>0%</span>
                    <span>25%</span>
                    <span>50%</span>
                    <span>75%</span>
                    <span>100%</span>
                  </div>

                  {/* Pista con rombos de keyframes */}
                  <div className="relative h-6 flex items-center">
                    <div
                      className="absolute inset-x-0 h-1.5 rounded-full"
                      style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
                    />
                    {/* Rombos (keyframes) sobre la pista */}
                    {(activeLayer.keyframes || []).map((kf) => {
                      const isCurrent = timelinePct === kf.timePct;
                      return (
                        <button
                          key={kf.timePct}
                          type="button"
                          onClick={() => {
                            setIsPlayingTimeline(false);
                            setTimelinePct(kf.timePct);
                          }}
                          title={`Frame ${kf.timePct}% (clic para ir)`}
                          className="absolute w-2.5 h-2.5 rotate-45 -translate-x-1/2 cursor-pointer z-10 transition-transform hover:scale-125"
                          style={{
                            left: `${kf.timePct}%`,
                            backgroundColor: isCurrent ? 'var(--primary-accent)' : '#e2e8f0',
                            border: '1px solid #0f172a',
                          }}
                        />
                      );
                    })}
                    {/* Slider invisible encima para scrub suave */}
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={timelinePct}
                      onChange={(e) => {
                        setIsPlayingTimeline(false);
                        setTimelinePct(Number(e.target.value));
                      }}
                      className="relative w-full opacity-0 cursor-pointer z-20 h-6"
                    />
                    {/* Cabezal (Playhead) */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 pointer-events-none z-10"
                      style={{
                        left: `${timelinePct}%`,
                        backgroundColor: 'var(--primary-accent)',
                      }}
                    />
                  </div>
                  {(activeLayer.keyframes || []).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {(activeLayer.keyframes || []).map((kf) => (
                        <button
                          key={kf.timePct}
                          type="button"
                          onClick={() => setTimelinePct(kf.timePct)}
                          className="px-1.5 py-0.5 rounded border text-[9px] font-mono flex items-center gap-1 cursor-pointer"
                          style={{
                            borderColor:
                              timelinePct === kf.timePct
                                ? 'var(--primary-accent)'
                                : 'var(--border-color)',
                            color:
                              timelinePct === kf.timePct
                                ? 'var(--primary-accent)'
                                : 'var(--text-muted)',
                          }}
                        >
                          <span>{kf.timePct}%</span>
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              updateLayer(activeLayer.id, {
                                keyframes: (activeLayer.keyframes || []).filter(
                                  (k) => k.timePct !== kf.timePct,
                                ),
                              });
                            }}
                            className="hover:text-rose-400"
                            title="Eliminar frame"
                          >
                            ×
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
        )}
          </div>
        </div>
        </div>

        {/* Barra inferior fija: solo en modo modal */}
        {!embedded && (
        <div
          className="px-4 py-2.5 border-t flex flex-wrap items-center justify-between gap-2"
          style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
        >
          <div className="text-[11px] flex items-center gap-2">
            {justSaved && (
              <span className="text-emerald-400 font-semibold">✓ Cambios guardados</span>
            )}
            {showUnsavedPrompt && (
              <div className="flex flex-wrap items-center gap-2 text-amber-300 font-medium">
                <span>Tienes cambios sin guardar.</span>
                <button
                  type="button"
                  onClick={async () => {
                    await handleSaveOnly();
                    onClose();
                  }}
                  className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Guardar y volver
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-2 py-0.5 rounded border border-white/20 text-[11px] cursor-pointer"
                >
                  Salir sin guardar
                </button>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 ml-auto">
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
              disabled={saving}
              onClick={() => void handleSaveOnly()}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: 'var(--primary-accent)' }}
            >
              <Check className="w-3.5 h-3.5" />
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
            <button
              type="button"
              onClick={handleContinue}
              className="px-4 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
              style={{
                borderColor: 'var(--primary-accent)',
                color: 'var(--primary-accent)',
              }}
            >
              Continuar
            </button>
          </div>
        </div>
        )}
      </div>
  );

  if (embedded) return content;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      {content}
    </div>
  );
}
