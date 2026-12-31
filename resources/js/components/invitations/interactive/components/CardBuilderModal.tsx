import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import FontPicker from '../../../FontPicker';
import { StylePickerPopover, type ElementStyleConfig } from '../../../StylePickerPopover';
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
  fontFamily?: string;
  fontWeight?: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  textStyle?: ElementStyleConfig;
  color: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  opacity?: number;
  blur?: number;
  backdropBlur?: number;
  brightness?: number;
  contrast?: number;
  saturate?: number;
  blendMode?: 'normal' | 'multiply' | 'screen' | 'overlay' | 'soft-light';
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
  propKeyframes?: Record<string, Array<{ timePct: number; value: number }>>;
  phaseTimelines?: {
    idle?: {
      propKeyframes?: Record<string, Array<{ timePct: number; value: number }>>;
    };
    close?: {
      propKeyframes?: Record<string, Array<{ timePct: number; value: number }>>;
    };
  };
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
  scale?: number;
  opacity?: number;
  blur?: number;
  backdropBlur?: number;
  brightness?: number;
  contrast?: number;
  saturate?: number;
  blendMode?: 'normal' | 'multiply' | 'screen' | 'overlay' | 'soft-light';
  scale?: number;
  easing?: 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';
}

export interface CardLayer {
  id: string;
  name: string;
  kind: 'frame' | 'flap' | 'seal' | 'container' | 'invitation';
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
  cropEnabled?: boolean;
  pivotX?: number;
  pivotY?: number;
  rotation?: number;
  scale?: number;
  opacity?: number;
  blur?: number;
  backdropBlur?: number;
  brightness?: number;
  contrast?: number;
  saturate?: number;
  blendMode?: 'normal' | 'multiply' | 'screen' | 'overlay' | 'soft-light';
  blur?: number;
  backdropBlur?: number;
  brightness?: number;
  contrast?: number;
  saturate?: number;
  blendMode?: 'normal' | 'multiply' | 'screen' | 'overlay' | 'soft-light';
  shadowColor?: string;
  shadowBlur?: number;
  triggerAction?: 'none' | 'open-card' | 'close-card';
  layerStyle?: ElementStyleConfig;
  propKeyframes?: Record<string, Array<{ timePct: number; value: number }>>;
  phaseTimelines?: {
    idle?: {
      keyframes?: CardKeyframe[];
      propKeyframes?: Record<string, Array<{ timePct: number; value: number }>>;
    };
    close?: {
      keyframes?: CardKeyframe[];
      propKeyframes?: Record<string, Array<{ timePct: number; value: number }>>;
    };
  };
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
  const [layers, setLayers] = useState<CardLayer[]>(() => {
    const base = normalizeLayers(initialConfig?.layers, initialTheme);
    if (base.some((l) => l.kind === 'invitation')) return base;
    return [
      ...base,
      {
        id: 'layer-invitation',
        name: 'Invitación Genérica',
        kind: 'invitation',
        x: 50,
        y: 50,
        width: 100,
        heightPct: 100,
        color: initialTheme.backgroundColor || '#1e293b',
        anim: 'fade',
        durationMs: 1200,
        elements: [],
      },
    ];
  });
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
  const [timelineLoop, setTimelineLoop] = useState<boolean>(false);
  const [timelineSpeed, setTimelineSpeed] = useState<number>(1);
  const [layerWidthUnit, setLayerWidthUnit] = useState<'%' | 'px'>('%');
  const [layerHeightUnit, setLayerHeightUnit] = useState<'%' | 'px'>('%');
  const [expandedTimelineLayers, setExpandedTimelineLayers] = useState<Record<string, boolean>>({});
  const [kfContextMenu, setKfContextMenu] = useState<{
    x: number;
    y: number;
    layerId: string;
    timePct: number;
  } | null>(null);
  const [timelinePhase, setTimelinePhase] = useState<'idle' | 'open' | 'close'>('open');
  const [phaseDurations, setPhaseDurations] = useState<{ idle: number; open: number; close: number }>({
    idle: 3,
    open: 2,
    close: 2,
  });
  const gsapTlRef = useRef<gsap.core.Timeline | null>(null);
  const [layersWidth, setLayersWidth] = useState<number>(270);
  const [propsWidth, setPropsWidth] = useState<number>(320);
  const [timelineHeight, setTimelineHeight] = useState<number>(210);
  const [previewZoom, setPreviewZoom] = useState<number>(1);

  const startPanelResize = (
    e: React.MouseEvent,
    axis: 'x' | 'y',
    initialSize: number,
    min: number,
    max: number,
    direction: 1 | -1,
    onUpdate: (next: number) => void,
  ) => {
    e.preventDefault();
    const startPos = axis === 'x' ? e.clientX : e.clientY;
    const onMove = (ev: MouseEvent) => {
      const currentPos = axis === 'x' ? ev.clientX : ev.clientY;
      const delta = (currentPos - startPos) * direction;
      onUpdate(Math.max(min, Math.min(max, Math.round(initialSize + delta))));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    document.body.style.cursor = axis === 'x' ? 'col-resize' : 'row-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [openAcc, setOpenAcc] = useState<{
    size: boolean;
    text: boolean;
    pivot: boolean;
    crop: boolean;
    props: boolean;
    effects: boolean;
    action: boolean;
  }>({
    size: true,
    text: true,
    pivot: false,
    crop: false,
    props: true,
    effects: false,
    action: false,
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
      const availH = el.clientHeight - 28;
      const availW = el.clientWidth - 28;
      if (availH > 0 && availW > 0) {
        const hByWidth = Math.round((availW * 16) / 9);
        const finalH = Math.max(120, Math.min(availH, hByWidth));
        setPreviewSize({ w: Math.round((finalH * 9) / 16), h: finalH });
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
    500,
    Math.round((phaseDurations[timelinePhase] || 2) * 1000),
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
    const kfs =
      timelinePhase === 'idle'
        ? layer.phaseTimelines?.idle?.keyframes
        : timelinePhase === 'close'
          ? layer.phaseTimelines?.close?.keyframes
          : layer.keyframes;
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

  const getPhaseKeyframes = (layer: CardLayer, phase: 'idle' | 'open' | 'close' = timelinePhase): CardKeyframe[] => {
    if (phase === 'idle') return layer.phaseTimelines?.idle?.keyframes || [];
    if (phase === 'close') return layer.phaseTimelines?.close?.keyframes || [];
    return layer.keyframes || [];
  };

  const getPhasePropKeyframes = (
    layer: CardLayer,
    phase: 'idle' | 'open' | 'close' = timelinePhase,
  ): Record<string, Array<{ timePct: number; value: number }>> => {
    if (phase === 'idle') return layer.phaseTimelines?.idle?.propKeyframes || {};
    if (phase === 'close') return layer.phaseTimelines?.close?.propKeyframes || {};
    return layer.propKeyframes || {};
  };

  const getElPhasePropKeyframes = (
    el: CardElement,
    phase: 'idle' | 'open' | 'close' = timelinePhase,
  ): Record<string, Array<{ timePct: number; value: number }>> => {
    if (phase === 'idle') return el.phaseTimelines?.idle?.propKeyframes || {};
    if (phase === 'close') return el.phaseTimelines?.close?.propKeyframes || {};
    return el.propKeyframes || {};
  };

  const getElPropValueAtPct = (
    el: CardElement,
    prop: string,
    fallback: number,
    pct: number,
  ): number => {
    const list = getElPhasePropKeyframes(el)?.[prop];
    if (!list || list.length === 0) return fallback;
    const sorted = [...list].sort((a, b) => a.timePct - b.timePct);
    if (pct <= sorted[0].timePct) return sorted[0].value;
    if (pct >= sorted[sorted.length - 1].timePct) return sorted[sorted.length - 1].value;
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (pct >= a.timePct && pct <= b.timePct) {
        const span = Math.max(0.0001, b.timePct - a.timePct);
        const t = (pct - a.timePct) / span;
        return a.value + (b.value - a.value) * t;
      }
    }
    return fallback;
  };

  const getPropValueAtPct = (
    layer: CardLayer,
    prop: string,
    fallback: number,
    pct: number,
  ): number => {
    const list = getPhasePropKeyframes(layer)?.[prop];
    if (!list || list.length === 0) return fallback;
    const sorted = [...list].sort((a, b) => a.timePct - b.timePct);
    if (pct <= sorted[0].timePct) return sorted[0].value;
    if (pct >= sorted[sorted.length - 1].timePct) return sorted[sorted.length - 1].value;
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (pct >= a.timePct && pct <= b.timePct) {
        const span = Math.max(0.0001, b.timePct - a.timePct);
        const t = (pct - a.timePct) / span;
        return a.value + (b.value - a.value) * t;
      }
    }
    return fallback;
  };

  const startKfDrag = (
    e: React.MouseEvent,
    layerId: string,
    trackEl: HTMLElement | null,
    origPct: number,
    prop?: string,
  ) => {
    if (e.button !== 0 || !trackEl) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedLayerId(layerId);
    setSelectedElementId(null);
    setIsPlayingTimeline(false);

    const rect = trackEl.getBoundingClientRect();
    let currentPct = origPct;

    const onMove = (ev: MouseEvent) => {
      const pct = Math.max(0, Math.min(100, Math.round(((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100)));
      if (pct === currentPct) return;
      const prevPct = currentPct;
      currentPct = pct;
      setTimelinePct(pct);

      setLayers((prev) =>
        prev.map((l) => {
          if (l.id !== layerId) return l;
          if (prop) {
            const list = l.propKeyframes?.[prop] || [];
            const nextList = list
              .map((k) => (k.timePct === prevPct ? { ...k, timePct: pct } : k))
              .sort((a, b) => a.timePct - b.timePct);
            return {
              ...l,
              propKeyframes: {
                ...(l.propKeyframes || {}),
                [prop]: nextList,
              },
            };
          } else {
            const list = l.keyframes || [];
            const nextList = list
              .map((k) => (k.timePct === prevPct ? { ...k, timePct: pct } : k))
              .sort((a, b) => a.timePct - b.timePct);
            return { ...l, keyframes: nextList };
          }
        }),
      );
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const activeLayer = layers.find((l) => l.id === selectedLayerId) || layers[0];

  useEffect(() => {
    if (gsapTlRef.current) {
      gsapTlRef.current.kill();
      gsapTlRef.current = null;
    }
    if (!isPlayingTimeline) return;

    const totalSec = Math.max(0.2, (totalTimelineMs || activeLayer?.durationMs || 1500) / 1000);
    const startPct = timelinePct >= 100 ? 0 : timelinePct;
    const proxy = { pct: startPct };

    const tl = gsap.timeline({
      repeat: timelineLoop ? -1 : 0,
      onUpdate: () => {
        setTimelinePct(Math.round(proxy.pct));
      },
      onComplete: () => {
        setTimelinePct(100);
        setIsPlayingTimeline(false);
      },
    });

    tl.to(proxy, {
      pct: 100,
      duration: totalSec * ((100 - startPct) / 100),
      ease: 'none',
    });

    if (timelineLoop) {
      tl.set(proxy, { pct: 0 });
    }

    tl.timeScale(timelineSpeed);
    gsapTlRef.current = tl;

    return () => {
      tl.kill();
      gsapTlRef.current = null;
    };
  }, [isPlayingTimeline, totalTimelineMs, timelineLoop, timelineSpeed]);

  useEffect(() => {
    if (gsapTlRef.current) {
      gsapTlRef.current.timeScale(timelineSpeed);
    }
  }, [timelineSpeed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsOpenAnim(false);
        setIsPlayingTimeline((prev) => {
          if (!prev && timelinePct >= 100) {
            setTimelinePct(0);
          }
          return !prev;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [timelinePct]);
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
          (patch.x !== undefined ||
            patch.y !== undefined ||
            patch.rotation !== undefined ||
            patch.width !== undefined ||
            patch.heightPct !== undefined ||
            patch.cropTop !== undefined ||
            patch.cropRight !== undefined ||
            patch.cropBottom !== undefined ||
            patch.cropLeft !== undefined ||
            patch.cropRadius !== undefined ||
            patch.color !== undefined ||
            patch.opacity !== undefined ||
            patch.blur !== undefined ||
            patch.backdropBlur !== undefined ||
            patch.brightness !== undefined ||
            patch.contrast !== undefined ||
            patch.saturate !== undefined ||
            patch.shadowBlur !== undefined ||
            patch.shadowColor !== undefined ||
            patch.blendMode !== undefined)
        ) {
          const filtered = l.keyframes.filter((k) => k.timePct !== timelinePct);
          const currentInterp = getInterpolatedLayerState(l, timelinePct);
          const nextKf: CardKeyframe = {
            timePct: timelinePct,
            x: patch.x ?? currentInterp?.x ?? l.x,
            y: patch.y ?? currentInterp?.y ?? l.y,
            rotation: patch.rotation ?? currentInterp?.rotation ?? l.rotation ?? 0,
            opacity: patch.opacity !== undefined ? patch.opacity / 100 : (currentInterp?.opacity ?? 1),
            scale: currentInterp?.scale ?? 1,
          };
          return {
            ...next,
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

        <div className="flex flex-col lg:flex-row gap-0 items-stretch flex-1 min-h-0 w-full overflow-hidden">
          {/* Izquierda: Capas */}
          <div
            className="w-full lg:shrink-0 flex flex-col min-h-0 overflow-hidden rounded-xl border"
            style={{
              width: typeof window !== 'undefined' && window.innerWidth >= 1024 ? `${layersWidth}px` : undefined,
              borderColor: 'var(--border-color)',
              backgroundColor: 'var(--bg-card)',
            }}
          >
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
                              className="py-1 px-1 rounded border text-[9px] font-medium flex items-center justify-center gap-1 cursor-pointer hover:bg-white/5 whitespace-nowrap"
                              style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                              title="Agregar texto a esta capa"
                            >
                              <Type className="w-3 h-3 shrink-0" />
                              <span>Texto</span>
                            </button>
                            <label
                              className="py-1 px-1 rounded border text-[9px] font-medium flex items-center justify-center gap-1 cursor-pointer hover:bg-white/5 whitespace-nowrap"
                              style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                              title="Agregar imagen o SVG a esta capa"
                            >
                              <ImageIcon className="w-3 h-3 shrink-0" />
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
                              className="py-1 px-1 rounded border text-[9px] font-medium flex items-center justify-center gap-1 cursor-pointer hover:bg-white/5 whitespace-nowrap"
                              style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                              title="Agregar video a esta capa"
                            >
                              <Film className="w-3 h-3 shrink-0" />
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
                              className="py-1 px-1 rounded border text-[9px] font-medium flex items-center justify-center gap-1 cursor-pointer hover:bg-white/5 whitespace-nowrap"
                              style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                              title="Agregar forma (shape) a esta capa"
                            >
                              <Shapes className="w-3 h-3 shrink-0" />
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
                                    {el.kind === 'text' ? (
                                      <Type className="w-3 h-3 shrink-0 opacity-80" />
                                    ) : el.kind === 'image' ? (
                                      <ImageIcon className="w-3 h-3 shrink-0 opacity-80" />
                                    ) : el.kind === 'video' ? (
                                      <Film className="w-3 h-3 shrink-0 opacity-80" />
                                    ) : (
                                      <Shapes className="w-3 h-3 shrink-0 opacity-80" />
                                    )}
                                    <span className="truncate flex-1 min-w-0">{el.name}</span>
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
              </div>
            </div>
          </div>
          </div>

          {/* Divisor vertical izquierdo (Capas ↔ Centro) */}
          <div
            onMouseDown={(e) => startPanelResize(e, 'x', layersWidth, 200, 480, 1, setLayersWidth)}
            title="Arrastra para redimensionar Capas"
            className="hidden lg:flex items-center justify-center w-2.5 shrink-0 cursor-col-resize group"
          >
            <div className="w-0.5 h-12 rounded-full bg-white/15 group-hover:bg-[var(--primary-accent)] transition-colors" />
          </div>

          {/* Centro: Preview (arriba, más alto) + Línea de Tiempo (abajo, compacta) */}
          <div className="flex-1 min-w-0 flex flex-col gap-0 min-h-0 overflow-hidden">
            <div className="flex-1 min-h-[220px] flex flex-col items-center justify-center overflow-hidden">
          {/* Columna 2 (Izquierda completa): Preview 9:16 */}
          <div
            className={
              embedded
                ? 'flex flex-col items-center justify-between gap-2 w-full h-full relative px-2 pt-1'
                : 'p-3 flex flex-col items-center justify-between gap-2 rounded-xl border w-full h-full relative'
            }
            style={
              embedded
                ? undefined
                : { borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }
            }
          >
            {/* Barra superior del Preview: Zoom + Fit (izquierda) | Probar apertura (derecha) */}
            <div className="w-full flex items-center justify-between gap-2 shrink-0 z-30">
              <div
                className="flex items-center gap-1 p-1 rounded-lg border text-[11px]"
                style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
              >
                <button
                  type="button"
                  onClick={() => setPreviewZoom((z) => Math.max(0.4, Math.round((z - 0.1) * 10) / 10))}
                  className="px-1.5 py-0.5 rounded hover:bg-white/10 font-bold cursor-pointer"
                  style={{ color: 'var(--text-main)' }}
                  title="Alejar zoom"
                >
                  −
                </button>
                <span className="px-1 font-mono min-w-[38px] text-center" style={{ color: 'var(--text-muted)' }}>
                  {Math.round(previewZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewZoom((z) => Math.min(2, Math.round((z + 0.1) * 10) / 10))}
                  className="px-1.5 py-0.5 rounded hover:bg-white/10 font-bold cursor-pointer"
                  style={{ color: 'var(--text-main)' }}
                  title="Acercar zoom"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewZoom(1)}
                  className="px-2 py-0.5 rounded border-l hover:bg-white/10 font-semibold cursor-pointer"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                  title="Ajustar al contenedor (Fit)"
                >
                  Fit
                </button>
              </div>
            </div>
            <div
              ref={previewWrapperRef}
              className={`flex-1 min-h-0 w-full flex p-3 ${
                previewZoom > 1 ? 'overflow-auto studio-scroll' : 'overflow-hidden'
              }`}
            >
            <div
              className="m-auto shrink-0 relative flex items-center justify-center"
              style={{
                width: `${Math.round(previewSize.w * previewZoom)}px`,
                height: `${Math.round(previewSize.h * previewZoom)}px`,
              }}
            >
            <div
              className="rounded-[22px] p-1.5 border-[4px] shadow-2xl relative flex flex-col justify-center shrink-0 overflow-hidden transition-transform"
              style={{
                backgroundColor: '#000000',
                borderColor: '#1f2937',
                width: `${previewSize.w}px`,
                height: `${previewSize.h}px`,
                transform: `scale(${previewZoom})`,
                transformOrigin: 'center center',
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
              {(firstScene || embedded) && !layers.some((l) => l.kind === 'invitation') && (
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
                    {!embedded && (firstScene?.elements || []).length > 0 ? (
                      (firstScene?.elements || []).map((el) => (
                        <SceneElementView
                          key={el.id}
                          element={el}
                          theme={initialTheme}
                          selected={false}
                          interactive={false}
                        />
                      ))
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-5">
                        <div
                          className="w-full h-full rounded-xl border flex flex-col items-center justify-center text-center px-4 py-6 gap-3 relative"
                          style={{
                            borderColor: 'rgba(217, 192, 120, 0.55)',
                            background: 'linear-gradient(180deg, rgba(255,252,245,0.14) 0%, rgba(15,23,42,0.22) 100%)',
                          }}
                        >
                          <div
                            className="absolute inset-2 rounded-lg border pointer-events-none"
                            style={{ borderColor: 'rgba(217, 192, 120, 0.25)' }}
                          />
                          <span className="text-[9px] tracking-[0.28em] uppercase font-semibold" style={{ color: 'rgba(248, 244, 232, 0.85)' }}>
                            Estás invitado
                          </span>
                          <h2
                            className="text-xl leading-tight font-serif font-bold"
                            style={{ color: '#f8f0d8' }}
                          >
                            Nombre del Evento
                          </h2>
                          <div className="flex items-center gap-2 w-24">
                            <span className="h-px flex-1" style={{ backgroundColor: 'rgba(217, 192, 120, 0.55)' }} />
                            <span className="text-[10px]" style={{ color: '#d9c078' }}>✦</span>
                            <span className="h-px flex-1" style={{ backgroundColor: 'rgba(217, 192, 120, 0.55)' }} />
                          </div>
                          <div className="space-y-0.5 text-[10px]" style={{ color: 'rgba(248, 244, 232, 0.9)' }}>
                            <p className="font-semibold">Sábado, 15 de Mayo</p>
                            <p className="opacity-80">7:00 PM</p>
                          </div>
                          <p className="text-[9px] opacity-75" style={{ color: '#f8f4e8' }}>
                            Salón Principal • Ciudad
                          </p>
                          <div
                            className="mt-2 px-3.5 py-1 rounded-full border text-[9px] font-semibold tracking-wider uppercase"
                            style={{
                              borderColor: 'rgba(217, 192, 120, 0.7)',
                              color: '#f8f0d8',
                              backgroundColor: 'rgba(217, 192, 120, 0.16)',
                            }}
                          >
                            Confirmar asistencia
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
              {layers
                .map((layer, idx) => ({ layer, zIndex: layers.length - idx }))
                .filter(({ layer }) => layer.visible !== false)
                .map(({ layer, zIndex }) => {
                const isLayerSelected = layer.id === activeLayer?.id && !activeElement;
                const currentMs = ((isOpenAnim ? 100 : timelinePct) / 100) * totalTimelineMs;
                const jitterState = getJitterLayerState(layer, currentMs);
                const kfState =
                  jitterState ||
                  getInterpolatedLayerState(layer, isOpenAnim ? 100 : timelinePct);
                const evalPct = isOpenAnim ? 100 : timelinePct;
                const dynOpacity = getPropValueAtPct(layer, 'opacity', layer.opacity ?? 100, evalPct);
                const dynBlur = getPropValueAtPct(layer, 'blur', layer.blur ?? 0, evalPct);
                const dynBackdropBlur = getPropValueAtPct(layer, 'backdropBlur', layer.backdropBlur ?? 0, evalPct);
                const dynBrightness = getPropValueAtPct(layer, 'brightness', layer.brightness ?? 100, evalPct);
                const dynContrast = getPropValueAtPct(layer, 'contrast', layer.contrast ?? 100, evalPct);
                const dynSaturate = getPropValueAtPct(layer, 'saturate', layer.saturate ?? 100, evalPct);
                const dynShadowBlur = getPropValueAtPct(layer, 'shadowBlur', layer.shadowBlur ?? 0, evalPct);

                const baseOpacity = dynOpacity / 100;
                const opacity =
                  layer.propKeyframes?.opacity?.length
                    ? baseOpacity
                    : kfState?.opacity !== undefined
                      ? kfState.opacity * baseOpacity
                      : isOpenAnim && layer.anim === 'fade'
                        ? 0.15
                        : baseOpacity;
                const layerFilter = [
                  dynBlur ? `blur(${dynBlur}px)` : '',
                  dynBrightness !== 100 ? `brightness(${dynBrightness}%)` : '',
                  dynContrast !== 100 ? `contrast(${dynContrast}%)` : '',
                  dynSaturate !== 100 ? `saturate(${dynSaturate}%)` : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                const layerBackdropFilter = dynBackdropBlur
                  ? `blur(${dynBackdropBlur}px)`
                  : undefined;
                const layerBoxShadow = dynShadowBlur
                  ? `0 4px ${dynShadowBlur}px ${layer.shadowColor || 'rgba(0,0,0,0.45)'}`
                  : undefined;
                const layerX = kfState ? kfState.x : layer.x;
                const layerY = kfState ? kfState.y : layer.y;
                const layerRot = kfState ? kfState.rotation : layer.rotation;
                const dynScalePct = getPropValueAtPct(layer, 'scale', layer.scale ?? 100, evalPct);
                const layerScale = (kfState?.scale ?? 1) * (dynScalePct / 100);
                const px = layer.pivotX ?? 50;
                const py = layer.pivotY ?? 50;
                const layerTransform = kfState || dynScalePct !== 100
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
                      left: `${layerX}%`,
                      top: `${layerY}%`,
                      width: layer.width > 0 ? `${layer.width}%` : 'auto',
                      height: layer.heightPct && layer.heightPct > 0 ? `${layer.heightPct}%` : 'auto',
                      transformOrigin: `${layer.pivotX ?? 50}% ${layer.pivotY ?? 50}%`,
                      transform: layerTransform,
                      transition: dragStateRef.current || isPlayingTimeline
                        ? 'none'
                        : `transform ${layer.durationMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${layer.durationMs}ms ease`,
                      opacity,
                      filter: layerFilter || undefined,
                      backdropFilter: layerBackdropFilter,
                      mixBlendMode: layer.blendMode || 'normal',
                      overflow: layer.cropEnabled === false ? 'visible' : 'hidden',
                      cursor: 'move',
                      zIndex,
                      backgroundColor:
                        layer.layerStyle?.backgroundColor ??
                        (layer.kind === 'flap' || layer.kind === 'container'
                          ? layer.color
                          : undefined),
                      borderRadius: layer.layerStyle?.borderRadius
                        ? `${layer.layerStyle.borderRadius}px`
                        : undefined,
                      border:
                        layer.layerStyle?.borderWidth && layer.layerStyle.borderWidth > 0
                          ? `${layer.layerStyle.borderWidth}px ${layer.layerStyle.borderStyle || 'solid'} ${layer.layerStyle.borderColor || '#000000'}`
                          : layer.kind === 'frame'
                            ? `1px solid ${layer.color}`
                            : isLayerSelected
                              ? '1.5px dashed #374151'
                              : undefined,
                      boxShadow:
                        layer.layerStyle?.shadowBlur ||
                        layer.layerStyle?.shadowOffsetX ||
                        layer.layerStyle?.shadowOffsetY
                          ? `${layer.layerStyle.shadowOffsetX || 0}px ${layer.layerStyle.shadowOffsetY || 0}px ${layer.layerStyle.shadowBlur || 0}px ${layer.layerStyle.shadowColor || 'rgba(0,0,0,0.45)'}`
                          : layerBoxShadow,
                      clipPath:
                        layer.cropEnabled !== false &&
                        (layer.cropTop ||
                          layer.cropRight ||
                          layer.cropBottom ||
                          layer.cropLeft ||
                          layer.cropRadius)
                          ? `inset(${layer.cropTop || 0}% ${layer.cropRight || 0}% ${layer.cropBottom || 0}% ${layer.cropLeft || 0}% round ${layer.cropRadius || 0}px)`
                          : undefined,
                    }}
                  >
                    {layer.kind === 'invitation' && (
                      <div className="w-full h-full flex items-center justify-center p-5" style={resolveBackgroundStyles(initialTheme)}>
                        <div
                          className="w-full h-full rounded-xl border flex flex-col items-center justify-center text-center px-4 py-6 gap-3 relative"
                          style={{
                            borderColor: 'rgba(217, 192, 120, 0.55)',
                            background: 'linear-gradient(180deg, rgba(255,252,245,0.14) 0%, rgba(15,23,42,0.22) 100%)',
                          }}
                        >
                          <div
                            className="absolute inset-2 rounded-lg border pointer-events-none"
                            style={{ borderColor: 'rgba(217, 192, 120, 0.25)' }}
                          />
                          <span className="text-[9px] tracking-[0.28em] uppercase font-semibold" style={{ color: 'rgba(248, 244, 232, 0.85)' }}>
                            Estás invitado
                          </span>
                          <h2 className="text-xl leading-tight font-serif font-bold" style={{ color: '#f8f0d8' }}>
                            Nombre del Evento
                          </h2>
                          <div className="flex items-center gap-2 w-24">
                            <span className="h-px flex-1" style={{ backgroundColor: 'rgba(217, 192, 120, 0.55)' }} />
                            <span className="text-[10px]" style={{ color: '#d9c078' }}>✦</span>
                            <span className="h-px flex-1" style={{ backgroundColor: 'rgba(217, 192, 120, 0.55)' }} />
                          </div>
                          <div className="space-y-0.5 text-[10px]" style={{ color: 'rgba(248, 244, 232, 0.9)' }}>
                            <p className="font-semibold">Sábado, 15 de Mayo</p>
                            <p className="opacity-80">7:00 PM</p>
                          </div>
                          <p className="text-[9px] opacity-75" style={{ color: '#f8f4e8' }}>
                            Salón Principal • Ciudad
                          </p>
                          <div
                            className="mt-2 px-3.5 py-1 rounded-full border text-[9px] font-semibold tracking-wider uppercase"
                            style={{
                              borderColor: 'rgba(217, 192, 120, 0.7)',
                              color: '#f8f0d8',
                              backgroundColor: 'rgba(217, 192, 120, 0.16)',
                            }}
                          >
                            Confirmar asistencia
                          </div>
                        </div>
                      </div>
                    )}
                    {layer.kind === 'seal' && (
                      <div
                        className="w-full h-full flex items-center justify-center"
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
                      const elOpacity = getElPropValueAtPct(el, 'opacity', Math.round((el.opacity ?? 1) * 100), evalPct) / 100;
                      const elBlur = getElPropValueAtPct(el, 'blur', el.blur ?? 0, evalPct);
                      const elBackdrop = getElPropValueAtPct(el, 'backdropBlur', el.backdropBlur ?? 0, evalPct);
                      const elBrightness = getElPropValueAtPct(el, 'brightness', el.brightness ?? 100, evalPct);
                      const elContrast = getElPropValueAtPct(el, 'contrast', el.contrast ?? 100, evalPct);
                      const elSaturate = getElPropValueAtPct(el, 'saturate', el.saturate ?? 100, evalPct);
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
                            width: el.width > 0 ? `${el.width}%` : 'auto',
                            height: el.heightPct && el.heightPct > 0 ? `${el.heightPct}%` : 'auto',
                            transformOrigin: `${el.pivotX ?? 50}% ${el.pivotY ?? 50}%`,
                            transform: `translate(-${el.pivotX ?? 50}%, -${el.pivotY ?? 50}%) rotate(${el.rotation || 0}deg) scaleX(${el.flipX ? -1 : 1}) scaleY(${el.flipY ? -1 : 1})`,
                            opacity: elOpacity,
                            filter:
                              [
                                elBlur ? `blur(${elBlur}px)` : '',
                                elBrightness !== 100 ? `brightness(${elBrightness}%)` : '',
                                elContrast !== 100 ? `contrast(${elContrast}%)` : '',
                                elSaturate !== 100 ? `saturate(${elSaturate}%)` : '',
                              ]
                                .filter(Boolean)
                                .join(' ') || undefined,
                            backdropFilter: elBackdrop ? `blur(${elBackdrop}px)` : undefined,
                            mixBlendMode: el.chromaEnabled ? 'screen' : (el.blendMode || 'normal'),
                            clipPath:
                              el.cropTop || el.cropRight || el.cropBottom || el.cropLeft || el.cropRadius
                                ? `inset(${el.cropTop || 0}% ${el.cropRight || 0}% ${el.cropBottom || 0}% ${el.cropLeft || 0}% round ${el.cropRadius || 0}px)`
                                : undefined,
                            cursor: 'move',
                            border: isElSelected
                              ? '1.5px dashed #cbd5e1'
                              : undefined,
                          }}
                        >
                          {el.kind === 'text' && (
                            <p
                              className="leading-tight break-words w-full"
                              style={{
                                color: el.textStyle?.color || el.color,
                                backgroundColor: el.textStyle?.backgroundColor || undefined,
                                borderRadius: el.textStyle?.borderRadius ? `${el.textStyle.borderRadius}px` : undefined,
                                WebkitTextStroke:
                                  el.textStyle?.borderWidth && el.textStyle.borderWidth > 0
                                    ? `${el.textStyle.borderWidth}px ${el.textStyle.borderColor || '#000000'}`
                                    : undefined,
                                paintOrder: el.textStyle?.textAboveBorder ? 'stroke fill' : 'fill stroke',
                                textShadow:
                                  el.textStyle?.shadowBlur || el.textStyle?.shadowOffsetX || el.textStyle?.shadowOffsetY
                                    ? `${el.textStyle.shadowOffsetX || 0}px ${el.textStyle.shadowOffsetY || 0}px ${el.textStyle.shadowBlur || 0}px ${el.textStyle.shadowColor || 'rgba(0,0,0,0.65)'}`
                                    : undefined,
                                fontSize: `${el.fontSize || 14}px`,
                                fontFamily: el.fontFamily || 'Georgia, serif',
                                fontWeight: el.fontWeight || 'normal',
                                fontStyle: el.fontStyle || 'normal',
                                textAlign: el.textAlign || 'center',
                              }}
                            >
                              {el.content}
                            </p>
                          )}
                          {el.kind === 'image' && el.mediaUrl && (
                            <img
                              src={el.mediaUrl}
                              alt={el.name}
                              className={`pointer-events-none ${
                                el.width === 0 && el.heightPct
                                  ? 'h-full w-auto max-w-none'
                                  : el.heightPct
                                    ? el.preserveAspectRatio === false
                                      ? 'w-full h-full object-fill'
                                      : 'w-full h-full object-contain'
                                    : 'w-full h-auto object-contain'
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
            </div>
          </div>
            </div>
            {/* Divisor horizontal (Preview ↔ Línea de tiempo) */}
            <div
              onMouseDown={(e) => startPanelResize(e, 'y', timelineHeight, 110, 420, -1, setTimelineHeight)}
              title="Arrastra para redimensionar la Línea de tiempo"
              className="flex items-center justify-center h-2.5 shrink-0 cursor-row-resize group"
            >
              <div className="h-0.5 w-16 rounded-full bg-white/15 group-hover:bg-[var(--primary-accent)] transition-colors" />
            </div>
            <div
              className="shrink-0 flex flex-col overflow-hidden"
              style={{ height: `${timelineHeight}px` }}
            >
        {/* Línea de tiempo global debajo de Capas y Propiedades */}
        {activeLayer && (
          <div
            className="p-2.5 flex flex-col flex-1 min-h-0 rounded-xl border w-full overflow-hidden"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
          >
            <div
              className="p-2 rounded-lg border flex flex-col gap-1.5 flex-1 min-h-0 w-full overflow-hidden"
              style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
            >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold" style={{ color: 'var(--primary-accent)' }}>
                      Línea de Tiempo (GSAP)
                    </span>
                    <div
                      className="flex items-center p-0.5 rounded-md border text-[10px] font-semibold"
                      style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                    >
                      {([
                        { id: 'idle', label: 'Idle' },
                        { id: 'open', label: 'Apertura' },
                        { id: 'close', label: 'Clausura' },
                      ] as const).map((tab) => {
                        const active = timelinePhase === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setTimelinePhase(tab.id);
                              setIsPlayingTimeline(false);
                              setTimelinePct(0);
                              setTimelineLoop(tab.id === 'idle');
                              if (tab.id === 'idle') setIsOpenAnim(false);
                            }}
                            className="px-2 py-0.5 rounded cursor-pointer transition-colors"
                            style={{
                              backgroundColor: active ? 'var(--primary-accent)' : 'transparent',
                              color: active ? '#ffffff' : 'var(--text-muted)',
                            }}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                    {timelinePhase === 'idle' &&
                      !layers.some(
                        (l) =>
                          (l.phaseTimelines?.idle?.keyframes || []).length > 0 ||
                          Object.values(l.phaseTimelines?.idle?.propKeyframes || {}).some(
                            (arr) => (arr || []).length > 0,
                          ),
                      ) && (
                        <button
                          type="button"
                          onClick={() => {
                            setLayers((prev) =>
                              prev.map((l) => {
                                const openKfs = [...(l.keyframes || [])].sort((a, b) => a.timePct - b.timePct);
                                const kf0 = openKfs[0];
                                const pkf = l.propKeyframes || {};
                                const valAt0 = (prop: string, fallback?: number) => {
                                  const list = pkf[prop];
                                  if (!list || list.length === 0) return fallback;
                                  const sorted = [...list].sort((a, b) => a.timePct - b.timePct);
                                  return sorted[0].value;
                                };
                                return {
                                  ...l,
                                  x: kf0?.x ?? l.x,
                                  y: kf0?.y ?? l.y,
                                  rotation: kf0?.rotation ?? l.rotation,
                                  scale: valAt0('scale', kf0?.scale !== undefined ? Math.round(kf0.scale * 100) : l.scale),
                                  opacity: valAt0('opacity', kf0?.opacity !== undefined ? Math.round(kf0.opacity * 100) : l.opacity),
                                  blur: valAt0('blur', l.blur),
                                  backdropBlur: valAt0('backdropBlur', l.backdropBlur),
                                  brightness: valAt0('brightness', l.brightness),
                                  contrast: valAt0('contrast', l.contrast),
                                  saturate: valAt0('saturate', l.saturate),
                                };
                              }),
                            );
                            setTimelinePct(0);
                          }}
                          title="Aplicar los valores del frame 0% de Apertura sin crear keyframes en Idle"
                          className="px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer hover:bg-white/10"
                          style={{
                            borderColor: 'var(--primary-accent)',
                            color: 'var(--primary-accent)',
                            backgroundColor: 'var(--bg-card)',
                          }}
                        >
                          Posición 0
                        </button>
                      )}
                    {timelinePhase === 'close' &&
                      !layers.some(
                        (l) =>
                          (l.phaseTimelines?.close?.keyframes || []).length > 0 ||
                          Object.values(l.phaseTimelines?.close?.propKeyframes || {}).some(
                            (arr) => (arr || []).length > 0,
                          ),
                      ) && (
                        <button
                          type="button"
                          onClick={() => {
                            setLayers((prev) =>
                              prev.map((l) => {
                                const revKfs = (l.keyframes || [])
                                  .map((k) => ({ ...k, timePct: 100 - k.timePct }))
                                  .sort((a, b) => a.timePct - b.timePct);
                                const revPropKfs: Record<string, Array<{ timePct: number; value: number }>> = {};
                                Object.entries(l.propKeyframes || {}).forEach(([prop, list]) => {
                                  if (Array.isArray(list) && list.length > 0) {
                                    revPropKfs[prop] = list
                                      .map((k) => ({ ...k, timePct: 100 - k.timePct }))
                                      .sort((a, b) => a.timePct - b.timePct);
                                  }
                                });
                                return {
                                  ...l,
                                  phaseTimelines: {
                                    ...(l.phaseTimelines || {}),
                                    close: {
                                      keyframes: revKfs,
                                      propKeyframes: revPropKfs,
                                    },
                                  },
                                };
                              }),
                            );
                            setTimelinePct(0);
                          }}
                          title="Copiar todos los keyframes de Apertura en orden inverso (100% → 0%)"
                          className="px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer hover:bg-white/10"
                          style={{
                            borderColor: 'var(--primary-accent)',
                            color: 'var(--primary-accent)',
                            backgroundColor: 'var(--bg-card)',
                          }}
                        >
                          ↺ Copiar Apertura
                        </button>
                      )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlayingTimeline(false);
                        setTimelinePct(0);
                      }}
                      title="Ir al inicio"
                      className="px-1.5 py-0.5 rounded border text-[10px] font-semibold cursor-pointer hover:bg-white/10"
                      style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                    >
                      |◀
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isPlayingTimeline) {
                          setIsPlayingTimeline(false);
                        } else {
                          setIsOpenAnim(false);
                          if (timelinePct >= 100) setTimelinePct(0);
                          setIsPlayingTimeline(true);
                        }
                      }}
                      title="Play / Pausa (Espacio)"
                      className="px-2 py-0.5 rounded border text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                      style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                    >
                      <Play className="w-2.5 h-2.5" /> {isPlayingTimeline ? 'Pausa' : 'Play'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimelineLoop((v) => !v)}
                      title="Repetir en bucle (Loop)"
                      className="px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer"
                      style={{
                        borderColor: timelineLoop ? 'var(--primary-accent)' : 'var(--border-color)',
                        backgroundColor: timelineLoop ? 'rgba(233,30,99,0.18)' : 'transparent',
                        color: timelineLoop ? 'var(--primary-accent)' : 'var(--text-muted)',
                      }}
                    >
                      Loop
                    </button>
                    <select
                      value={timelineSpeed}
                      onChange={(e) => setTimelineSpeed(Number(e.target.value) || 1)}
                      title="Velocidad de reproducción"
                      className="h-[22px] px-1 rounded border text-[10px] font-mono cursor-pointer"
                      style={{
                        borderColor: 'var(--border-color)',
                        backgroundColor: 'var(--bg-card)',
                        color: 'var(--text-main)',
                      }}
                    >
                      <option value={0.5}>0.5x</option>
                      <option value={1}>1x</option>
                      <option value={1.5}>1.5x</option>
                      <option value={2}>2x</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const existing = activeLayer.keyframes || [];
                        const hasKf = existing.some((k) => k.timePct === timelinePct);
                        if (hasKf) {
                          updateLayer(activeLayer.id, {
                            keyframes: existing.filter((k) => k.timePct !== timelinePct),
                          });
                        } else {
                          const interp = getInterpolatedLayerState(activeLayer, timelinePct);
                          const nextKf: CardKeyframe = {
                            timePct: timelinePct,
                            x: interp?.x ?? activeLayer.x,
                            y: interp?.y ?? activeLayer.y,
                            rotation: interp?.rotation ?? activeLayer.rotation ?? 0,
                            opacity: interp?.opacity ?? 1,
                            scale: interp?.scale ?? 1,
                            easing: 'easeInOut',
                          };
                          updateLayer(activeLayer.id, {
                            keyframes: [...existing, nextKf].sort((a, b) => a.timePct - b.timePct),
                          });
                        }
                      }}
                      title="Agregar o quitar Keyframe (◆) en el fotograma actual"
                      className="px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer flex items-center gap-1"
                      style={{
                        borderColor: (activeLayer.keyframes || []).some((k) => k.timePct === timelinePct)
                          ? '#f59e0b'
                          : 'var(--border-color)',
                        backgroundColor: (activeLayer.keyframes || []).some((k) => k.timePct === timelinePct)
                          ? 'rgba(245,158,11,0.18)'
                          : 'transparent',
                        color: (activeLayer.keyframes || []).some((k) => k.timePct === timelinePct)
                          ? '#fbbf24'
                          : 'var(--text-main)',
                      }}
                    >
                      <span>◆</span>
                      <span>Keyframe</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const phaseLabel =
                          timelinePhase === 'idle' ? 'Idle' : timelinePhase === 'close' ? 'Clausura' : 'Apertura';
                        if (!confirm(`¿Resetear los keyframes de la pestaña ${phaseLabel} en todas las capas?`)) return;
                        setIsPlayingTimeline(false);
                        setIsOpenAnim(false);
                        setTimelinePct(0);
                        setLayers((prev) =>
                          prev.map((l) => {
                            if (timelinePhase === 'idle' || timelinePhase === 'close') {
                              return {
                                ...l,
                                phaseTimelines: {
                                  ...(l.phaseTimelines || {}),
                                  [timelinePhase]: { keyframes: [], propKeyframes: {} },
                                },
                              };
                            }
                            return {
                              ...l,
                              anim: 'none',
                              actions: [],
                              keyframes: [],
                              propKeyframes: {},
                            };
                          }),
                        );
                      }}
                      title="Resetear keyframes de la pestaña activa"
                      className="px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer hover:bg-rose-500/15 hover:text-rose-400"
                      style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
                    >
                      Resetear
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

                {/* Regla + scrubber alineada sobre las pistas de las capas */}
                <div className="flex items-center shrink-0">
                  <div className="w-[140px] shrink-0 px-2 text-[9px] font-mono uppercase tracking-wider opacity-50">
                    Capas
                  </div>
                  <div className="flex-1 min-w-0 px-1 space-y-0.5">
                    <div className="flex justify-between text-[9px] font-mono opacity-50 px-0.5">
                      <span>0%</span>
                      <span>25%</span>
                      <span>50%</span>
                      <span>75%</span>
                      <span>100%</span>
                    </div>
                    <div className="relative h-5 flex items-center">
                      <div
                        className="absolute inset-x-0 h-1.5 rounded-full"
                        style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
                      />
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={timelinePct}
                        onChange={(e) => {
                          setIsPlayingTimeline(false);
                          setTimelinePct(Number(e.target.value));
                        }}
                        className="relative w-full opacity-0 cursor-pointer z-20 h-5"
                      />
                      <div
                        className="absolute top-0 bottom-0 w-0.5 pointer-events-none z-10"
                        style={{
                          left: `${timelinePct}%`,
                          backgroundColor: 'var(--primary-accent)',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Pistas estilo After Effects: nombre a la izquierda | línea de tiempo y keyframes ◆ a la derecha */}
                <div className="space-y-1 pt-1 flex-1 min-h-0 overflow-y-auto studio-scroll pr-0.5">
                  {layers.map((layerRow) => {
                    const isRowActive = layerRow.id === activeLayer?.id;
                    const rowActions = layerRow.actions || [];
                    const rowKeyframes = getPhaseKeyframes(layerRow);
                    const rowPropKeyframes = getPhasePropKeyframes(layerRow);
                    const propKfMap: Record<number, string[]> = {};
                    Object.entries(rowPropKeyframes).forEach(([prop, list]) => {
                      (list || []).forEach((k) => {
                        if (!propKfMap[k.timePct]) propKfMap[k.timePct] = [];
                        propKfMap[k.timePct].push(prop);
                      });
                    });
                    const propKfPcts = Object.keys(propKfMap).map(Number);
                    const totalKfCount = new Set([
                      ...rowKeyframes.map((k) => k.timePct),
                      ...propKfPcts,
                    ]).size;
                    const isTlExpanded = Boolean(expandedTimelineLayers[layerRow.id]);
                    const propLabels: Record<string, string> = {
                      scale: 'Escala',
                      opacity: 'Opacidad',
                      blur: 'Blur',
                      backdropBlur: 'Cristal',
                      brightness: 'Brillo',
                      contrast: 'Contraste',
                      saturate: 'Saturación',
                      shadowBlur: 'Sombra',
                    };
                    const propEntries = Object.entries(rowPropKeyframes).filter(
                      ([, list]) => Array.isArray(list) && list.length > 0,
                    );
                    const hasSubTracks = rowKeyframes.length > 0 || propEntries.length > 0;
                    return (
                      <div
                        key={layerRow.id}
                        className="rounded border overflow-hidden"
                        style={{
                          borderColor: isRowActive ? 'var(--primary-accent)' : 'var(--border-color)',
                          backgroundColor: isRowActive ? 'rgba(217,192,120,0.08)' : 'var(--bg-card)',
                        }}
                      >
                      <div
                        onClick={() => {
                          setSelectedLayerId(layerRow.id);
                          setSelectedElementId(null);
                        }}
                        className="cursor-pointer flex items-stretch overflow-hidden"
                      >
                        {/* Columna izquierda: nombre de la capa con flecha de acordeón */}
                        <div
                          className="w-[140px] shrink-0 px-2 py-1.5 border-r flex items-center justify-between gap-1 text-[10px]"
                          style={{ borderColor: 'var(--border-color)' }}
                        >
                          <div className="flex items-center gap-1 min-w-0">
                            {hasSubTracks ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedTimelineLayers((prev) => ({
                                    ...prev,
                                    [layerRow.id]: !prev[layerRow.id],
                                  }));
                                }}
                                className="text-[9px] w-3.5 h-3.5 flex items-center justify-center rounded hover:bg-white/10 cursor-pointer shrink-0"
                                title={isTlExpanded ? 'Contraer propiedades' : 'Desplegar propiedades con keyframes'}
                              >
                                {isTlExpanded ? '▾' : '▸'}
                              </button>
                            ) : (
                              <span className="w-3.5 shrink-0" />
                            )}
                            <span
                              className="font-semibold truncate"
                              style={{ color: isRowActive ? 'var(--primary-accent)' : 'var(--text-main)' }}
                            >
                              {layerRow.name}
                            </span>
                          </div>
                          <span className="text-[9px] opacity-60 shrink-0 font-mono">
                            {totalKfCount > 0 ? `◆${totalKfCount}` : rowActions.length > 0 ? rowActions.length : ''}
                          </span>
                        </div>

                        {/* Columna derecha: pista horizontal con cabezal, barras y keyframes ◆ */}
                        <div className="flex-1 min-w-0 relative flex flex-col justify-center px-1 py-1 bg-black/20">
                          {/* Playhead vertical */}
                          <div
                            className="absolute top-0 bottom-0 w-px pointer-events-none z-10"
                            style={{ left: `${timelinePct}%`, backgroundColor: 'var(--primary-accent)' }}
                          />

                          {/* Keyframes ◆ de propiedades independientes (propKeyframes) */}
                          {propKfPcts.map((pct) => (
                            <button
                              key={`${layerRow.id}-pkf-${pct}`}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedLayerId(layerRow.id);
                                setSelectedElementId(null);
                                setIsPlayingTimeline(false);
                                setTimelinePct(pct);
                              }}
                              title={`${pct}% • ${(propKfMap[pct] || []).join(', ')}`}
                              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 border cursor-pointer z-20 transition-transform hover:scale-125"
                              style={{
                                left: `${pct}%`,
                                backgroundColor: pct === timelinePct && isRowActive ? '#fbbf24' : '#f59e0b',
                                borderColor: '#000000',
                              }}
                            />
                          ))}

                          {/* Keyframes ◆ */}
                          {rowKeyframes.map((kf) => (
                            <button
                              key={`${layerRow.id}-kf-${kf.timePct}`}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedLayerId(layerRow.id);
                                setSelectedElementId(null);
                                setIsPlayingTimeline(false);
                                setTimelinePct(kf.timePct);
                              }}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setSelectedLayerId(layerRow.id);
                                setSelectedElementId(null);
                                setKfContextMenu({
                                  x: e.clientX,
                                  y: e.clientY,
                                  layerId: layerRow.id,
                                  timePct: kf.timePct,
                                });
                              }}
                              title={`Keyframe ${kf.timePct}% • Clic derecho para borrar`}
                              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 border cursor-pointer z-20 transition-transform hover:scale-125"
                              style={{
                                left: `${kf.timePct}%`,
                                backgroundColor: kf.timePct === timelinePct && isRowActive ? '#fbbf24' : '#f59e0b',
                                borderColor: '#000000',
                              }}
                            />
                          ))}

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
                      </div>

                      {/* Sub-pistas desplegables por propiedad con keyframes */}
                      {isTlExpanded && hasSubTracks && (
                        <div className="border-t" style={{ borderColor: 'var(--border-color)' }}>
                          {rowKeyframes.length > 0 && (
                            <div className="flex items-stretch text-[9px] bg-black/10 border-b last:border-b-0" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                              <div className="w-[140px] shrink-0 pl-6 pr-2 py-1 border-r truncate" style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                                Transform / Posición
                              </div>
                              <div className="flex-1 min-w-0 relative px-1 py-1">
                                <div className="absolute top-0 bottom-0 w-px pointer-events-none z-10" style={{ left: `${timelinePct}%`, backgroundColor: 'var(--primary-accent)' }} />
                                {rowKeyframes.map((kf) => (
                                  <button
                                    key={`${layerRow.id}-sub-tf-${kf.timePct}`}
                                    type="button"
                                    onMouseDown={(e) =>
                                      startKfDrag(e, layerRow.id, e.currentTarget.parentElement, kf.timePct)
                                    }
                                    onClick={() => {
                                      setSelectedLayerId(layerRow.id);
                                      setSelectedElementId(null);
                                      setIsPlayingTimeline(false);
                                      setTimelinePct(kf.timePct);
                                    }}
                                    title={`Transform ${kf.timePct}% • Arrastra para mover`}
                                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rotate-45 border cursor-ew-resize z-20 hover:scale-125"
                                    style={{
                                      left: `${kf.timePct}%`,
                                      backgroundColor: kf.timePct === timelinePct && isRowActive ? '#fbbf24' : '#f59e0b',
                                      borderColor: '#000000',
                                    }}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                          {propEntries.map(([prop, list]) => (
                            <div
                              key={`${layerRow.id}-sub-${prop}`}
                              className="flex items-stretch text-[9px] bg-black/10 border-b last:border-b-0"
                              style={{ borderColor: 'rgba(255,255,255,0.06)' }}
                            >
                              <div className="w-[140px] shrink-0 pl-6 pr-2 py-1 border-r truncate" style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                                {propLabels[prop] || prop}
                              </div>
                              <div className="flex-1 min-w-0 relative px-1 py-1">
                                <div className="absolute top-0 bottom-0 w-px pointer-events-none z-10" style={{ left: `${timelinePct}%`, backgroundColor: 'var(--primary-accent)' }} />
                                {(list || []).map((k) => (
                                  <button
                                    key={`${layerRow.id}-sub-${prop}-${k.timePct}`}
                                    type="button"
                                    onMouseDown={(e) =>
                                      startKfDrag(e, layerRow.id, e.currentTarget.parentElement, k.timePct, prop)
                                    }
                                    onClick={() => {
                                      setSelectedLayerId(layerRow.id);
                                      setSelectedElementId(null);
                                      setIsPlayingTimeline(false);
                                      setTimelinePct(k.timePct);
                                    }}
                                    title={`${propLabels[prop] || prop}: ${k.value} (${k.timePct}%) • Arrastra para mover`}
                                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rotate-45 border cursor-ew-resize z-20 hover:scale-125"
                                    style={{
                                      left: `${k.timePct}%`,
                                      backgroundColor: k.timePct === timelinePct && isRowActive ? '#fbbf24' : '#f59e0b',
                                      borderColor: '#000000',
                                    }}
                                  />
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
        )}
            </div>
          </div>

          {/* Divisor vertical derecho (Centro ↔ Propiedades) */}
          <div
            onMouseDown={(e) => startPanelResize(e, 'x', propsWidth, 240, 520, -1, setPropsWidth)}
            title="Arrastra para redimensionar Propiedades"
            className="hidden lg:flex items-center justify-center w-2.5 shrink-0 cursor-col-resize group"
          >
            <div className="w-0.5 h-12 rounded-full bg-white/15 group-hover:bg-[var(--primary-accent)] transition-colors" />
          </div>

          {/* Derecha: Propiedades */}
          <div
            className="w-full lg:shrink-0 flex flex-col min-h-0 overflow-hidden rounded-xl border"
            style={{
              width: typeof window !== 'undefined' && window.innerWidth >= 1024 ? `${propsWidth}px` : undefined,
              borderColor: 'var(--border-color)',
              backgroundColor: 'var(--bg-card)',
            }}
          >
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
                  Capa Base: Invitación Genérica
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
                    <span>Tamaño</span>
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
                            value={
                              layerWidthUnit === 'px'
                                ? Math.round((activeElement.width / 100) * previewSize.w * ((activeLayer.width || 100) / 100))
                                : activeElement.width
                            }
                            unit={layerWidthUnit}
                            onChangeValue={(v) => {
                              const parentW = Math.max(1, previewSize.w * ((activeLayer.width || 100) / 100));
                              const pct =
                                layerWidthUnit === 'px'
                                  ? Math.max(0, Math.min(200, Math.round((v / parentW) * 100)))
                                  : v;
                              updateElement(activeLayer.id, activeElement.id, { width: pct });
                            }}
                            onChangeUnit={(u) => setLayerWidthUnit(u)}
                            min={0}
                            max={layerWidthUnit === 'px' ? Math.round(previewSize.w * 1.5) : 200}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                            Alto
                          </span>
                          <CtrlPixelPorcentage
                            value={
                              layerHeightUnit === 'px'
                                ? Math.round(((activeElement.heightPct ?? 0) / 100) * previewSize.h * ((activeLayer.heightPct || 100) / 100))
                                : (activeElement.heightPct ?? 0)
                            }
                            unit={layerHeightUnit}
                            onChangeValue={(v) => {
                              const parentH = Math.max(1, previewSize.h * ((activeLayer.heightPct || 100) / 100));
                              const pct =
                                layerHeightUnit === 'px'
                                  ? Math.max(0, Math.min(200, Math.round((v / parentH) * 100)))
                                  : v;
                              updateElement(activeLayer.id, activeElement.id, {
                                heightPct: pct > 0 ? pct : undefined,
                              });
                            }}
                            onChangeUnit={(u) => setLayerHeightUnit(u)}
                            min={0}
                            max={layerHeightUnit === 'px' ? Math.round(previewSize.h * 1.5) : 200}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Acordeón Texto (solo cuando el elemento seleccionado es texto) */}
                {activeElement.kind === 'text' && (
                  <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
                    <button
                      type="button"
                      onClick={() => setOpenAcc((p) => ({ ...p, text: !p.text }))}
                      className="w-full px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
                    >
                      <span>Texto</span>
                      {openAcc.text ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    </button>
                    {openAcc.text && (
                      <div className="p-2.5 space-y-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                        <label className="block space-y-1">
                          <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            Contenido
                          </span>
                          <input
                            type="text"
                            value={activeElement.content || ''}
                            onChange={(e) =>
                              updateElement(activeLayer.id, activeElement.id, { content: e.target.value })
                            }
                            className="w-full h-7 px-2 rounded border text-xs"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--border-color)',
                              color: 'var(--text-main)',
                            }}
                          />
                        </label>
                        <FontPicker
                          label="Fuente"
                          value={activeElement.fontFamily || 'Playfair Display'}
                          onChange={(fontName) =>
                            updateElement(activeLayer.id, activeElement.id, { fontFamily: fontName })
                          }
                        />
                        <div className="grid grid-cols-2 gap-2 items-end">
                          <label className="block space-y-1">
                            <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              Tamaño (px)
                            </span>
                            <input
                              type="number"
                              min={8}
                              max={96}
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
                          <StylePickerPopover
                            label="Estilo"
                            elementType="text"
                            styleConfig={{
                              color: activeElement.color || '#ffffff',
                              ...(activeElement.textStyle || {}),
                            }}
                            onChange={(updated) =>
                              updateElement(activeLayer.id, activeElement.id, {
                                ...(updated.color ? { color: updated.color } : {}),
                                textStyle: {
                                  ...(activeElement.textStyle || {}),
                                  ...updated,
                                },
                              })
                            }
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2 items-end">
                          <div className="space-y-1">
                            <span className="text-[10px] block" style={{ color: 'var(--text-muted)' }}>
                              Estilo
                            </span>
                            <div className="grid grid-cols-2 gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateElement(activeLayer.id, activeElement.id, {
                                    fontWeight: activeElement.fontWeight === 'bold' ? 'normal' : 'bold',
                                  })
                                }
                                title="Negrita"
                                className="h-7 rounded border text-[11px] font-bold cursor-pointer"
                                style={{
                                  borderColor:
                                    activeElement.fontWeight === 'bold'
                                      ? 'var(--primary-accent)'
                                      : 'var(--border-color)',
                                  backgroundColor:
                                    activeElement.fontWeight === 'bold'
                                      ? 'var(--primary-accent)'
                                      : 'var(--bg-card)',
                                  color:
                                    activeElement.fontWeight === 'bold'
                                      ? '#ffffff'
                                      : 'var(--text-muted)',
                                }}
                              >
                                B
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateElement(activeLayer.id, activeElement.id, {
                                    fontStyle: activeElement.fontStyle === 'italic' ? 'normal' : 'italic',
                                  })
                                }
                                title="Cursiva"
                                className="h-7 rounded border text-[11px] italic font-serif cursor-pointer"
                                style={{
                                  borderColor:
                                    activeElement.fontStyle === 'italic'
                                      ? 'var(--primary-accent)'
                                      : 'var(--border-color)',
                                  backgroundColor:
                                    activeElement.fontStyle === 'italic'
                                      ? 'var(--primary-accent)'
                                      : 'var(--bg-card)',
                                  color:
                                    activeElement.fontStyle === 'italic'
                                      ? '#ffffff'
                                      : 'var(--text-muted)',
                                }}
                              >
                                I
                              </button>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px] block" style={{ color: 'var(--text-muted)' }}>
                              Alineación
                            </span>
                            <div className="grid grid-cols-4 gap-1">
                              {(['left', 'center', 'right', 'justify'] as const).map((al) => (
                                <button
                                  key={al}
                                  type="button"
                                  onClick={() =>
                                    updateElement(activeLayer.id, activeElement.id, { textAlign: al })
                                  }
                                  title={
                                    al === 'left'
                                      ? 'Izquierda'
                                      : al === 'center'
                                        ? 'Centro'
                                        : al === 'right'
                                          ? 'Derecha'
                                          : 'Justificado'
                                  }
                                  className="h-7 rounded border text-[10px] font-semibold uppercase cursor-pointer"
                                  style={{
                                    borderColor:
                                      (activeElement.textAlign || 'center') === al
                                        ? 'var(--primary-accent)'
                                        : 'var(--border-color)',
                                    backgroundColor:
                                      (activeElement.textAlign || 'center') === al
                                        ? 'var(--primary-accent)'
                                        : 'var(--bg-card)',
                                    color:
                                      (activeElement.textAlign || 'center') === al
                                        ? '#ffffff'
                                        : 'var(--text-muted)',
                                  }}
                                >
                                  {al === 'left' ? 'I' : al === 'center' ? 'C' : al === 'right' ? 'D' : 'J'}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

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
                    <span>Efectos</span>
                    {openAcc.props ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                  {openAcc.props && (() => {
                    const activeElPropKfs = getElPhasePropKeyframes(activeElement);
                    const setElPropVal = (prop: keyof CardElement, val: number) => {
                      const existingList = activeElPropKfs?.[prop as string] || [];
                      if (existingList.length > 0) {
                        const nextList = [
                          ...existingList.filter((k) => k.timePct !== timelinePct),
                          { timePct: timelinePct, value: val },
                        ].sort((a, b) => a.timePct - b.timePct);
                        if (timelinePhase === 'idle' || timelinePhase === 'close') {
                          updateElement(activeLayer.id, activeElement.id, {
                            [prop]: val,
                            phaseTimelines: {
                              ...(activeElement.phaseTimelines || {}),
                              [timelinePhase]: {
                                ...(activeElement.phaseTimelines?.[timelinePhase] || {}),
                                propKeyframes: {
                                  ...activeElPropKfs,
                                  [prop]: nextList,
                                },
                              },
                            },
                          } as Partial<CardElement>);
                        } else {
                          updateElement(activeLayer.id, activeElement.id, {
                            [prop]: val,
                            propKeyframes: {
                              ...activeElPropKfs,
                              [prop]: nextList,
                            },
                          } as Partial<CardElement>);
                        }
                      } else {
                        updateElement(activeLayer.id, activeElement.id, { [prop]: val } as Partial<CardElement>);
                      }
                    };
                    const toggleElPropKf = (prop: string, currentVal: number) => {
                      const existingList = activeElPropKfs?.[prop] || [];
                      const hasHere = existingList.some((k) => k.timePct === timelinePct);
                      const nextList = hasHere
                        ? existingList.filter((k) => k.timePct !== timelinePct)
                        : [...existingList, { timePct: timelinePct, value: currentVal }].sort(
                            (a, b) => a.timePct - b.timePct,
                          );
                      if (timelinePhase === 'idle' || timelinePhase === 'close') {
                        updateElement(activeLayer.id, activeElement.id, {
                          phaseTimelines: {
                            ...(activeElement.phaseTimelines || {}),
                            [timelinePhase]: {
                              ...(activeElement.phaseTimelines?.[timelinePhase] || {}),
                              propKeyframes: {
                                ...activeElPropKfs,
                                [prop]: nextList,
                              },
                            },
                          },
                        });
                      } else {
                        updateElement(activeLayer.id, activeElement.id, {
                          propKeyframes: {
                            ...activeElPropKfs,
                            [prop]: nextList,
                          },
                        });
                      }
                    };
                    const renderElPropKfBtn = (prop: string, currentVal: number) => {
                      const hasHere = (activeElPropKfs?.[prop] || []).some(
                        (k) => k.timePct === timelinePct,
                      );
                      return (
                        <button
                          type="button"
                          onClick={() => toggleElPropKf(prop, currentVal)}
                          title={`Keyframe independiente para ${prop}`}
                          className="text-[10px] leading-none cursor-pointer transition-colors"
                          style={{ color: hasHere ? '#fbbf24' : 'var(--text-muted)' }}
                        >
                          {hasHere ? '◆' : '◇'}
                        </button>
                      );
                    };
                    const vElOpacity = getElPropValueAtPct(activeElement, 'opacity', activeElement.opacity ?? 1, timelinePct);
                    const vElOpacityPct = Math.round(vElOpacity * 100);
                    const vElBlur = Math.round(getElPropValueAtPct(activeElement, 'blur', activeElement.blur ?? 0, timelinePct));
                    const vElBackdrop = Math.round(getElPropValueAtPct(activeElement, 'backdropBlur', activeElement.backdropBlur ?? 0, timelinePct));
                    const vElBrightness = Math.round(getElPropValueAtPct(activeElement, 'brightness', activeElement.brightness ?? 100, timelinePct));
                    const vElContrast = Math.round(getElPropValueAtPct(activeElement, 'contrast', activeElement.contrast ?? 100, timelinePct));
                    const vElSaturate = Math.round(getElPropValueAtPct(activeElement, 'saturate', activeElement.saturate ?? 100, timelinePct));
                    return (
                    <div className="p-2.5 space-y-2.5 border-t" style={{ borderColor: 'var(--border-color)' }}>
                      <label className="block space-y-1">
                        <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                          Modo de fusión (Blend)
                        </span>
                        <select
                          value={activeElement.blendMode || 'normal'}
                          onChange={(e) =>
                            updateElement(activeLayer.id, activeElement.id, {
                              blendMode: e.target.value as CardElement['blendMode'],
                            })
                          }
                          className="w-full h-7 px-2 rounded border text-[11px]"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--border-color)',
                            color: 'var(--text-main)',
                          }}
                        >
                          <option value="normal">Normal</option>
                          <option value="multiply">Multiply</option>
                          <option value="screen">Screen</option>
                          <option value="overlay">Overlay</option>
                          <option value="soft-light">Soft Light</option>
                        </select>
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-1">
                          <span className="text-[10px] font-semibold text-[var(--text-muted)] flex items-center justify-between gap-1">
                            <span>Opacidad ({vElOpacityPct}%)</span>
                            {renderElPropKfBtn('opacity', vElOpacity)}
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={vElOpacityPct}
                            onChange={(e) => setElPropVal('opacity', Number(e.target.value) / 100)}
                            className="w-full accent-[var(--primary-accent)] cursor-pointer"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[10px] font-semibold text-[var(--text-muted)] flex items-center justify-between gap-1">
                            <span>Blur ({vElBlur}px)</span>
                            {renderElPropKfBtn('blur', vElBlur)}
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={24}
                            value={vElBlur}
                            onChange={(e) => setElPropVal('blur', Number(e.target.value))}
                            className="w-full accent-[var(--primary-accent)] cursor-pointer"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[10px] font-semibold text-[var(--text-muted)] flex items-center justify-between gap-1">
                            <span>Cristal ({vElBackdrop}px)</span>
                            {renderElPropKfBtn('backdropBlur', vElBackdrop)}
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={24}
                            value={vElBackdrop}
                            onChange={(e) => setElPropVal('backdropBlur', Number(e.target.value))}
                            className="w-full accent-[var(--primary-accent)] cursor-pointer"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[10px] font-semibold text-[var(--text-muted)] flex items-center justify-between gap-1">
                            <span>Brillo ({vElBrightness}%)</span>
                            {renderElPropKfBtn('brightness', vElBrightness)}
                          </span>
                          <input
                            type="range"
                            min={50}
                            max={150}
                            value={vElBrightness}
                            onChange={(e) => setElPropVal('brightness', Number(e.target.value))}
                            className="w-full accent-[var(--primary-accent)] cursor-pointer"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[10px] font-semibold text-[var(--text-muted)] flex items-center justify-between gap-1">
                            <span>Contraste ({vElContrast}%)</span>
                            {renderElPropKfBtn('contrast', vElContrast)}
                          </span>
                          <input
                            type="range"
                            min={50}
                            max={150}
                            value={vElContrast}
                            onChange={(e) => setElPropVal('contrast', Number(e.target.value))}
                            className="w-full accent-[var(--primary-accent)] cursor-pointer"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[10px] font-semibold text-[var(--text-muted)] flex items-center justify-between gap-1">
                            <span>Saturación ({vElSaturate}%)</span>
                            {renderElPropKfBtn('saturate', vElSaturate)}
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={200}
                            value={vElSaturate}
                            onChange={(e) => setElPropVal('saturate', Number(e.target.value))}
                            className="w-full accent-[var(--primary-accent)] cursor-pointer"
                          />
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateElement(activeLayer.id, activeElement.id, {
                            opacity: 1,
                            blur: 0,
                            backdropBlur: 0,
                            brightness: 100,
                            contrast: 100,
                            saturate: 100,
                            blendMode: 'normal',
                            propKeyframes: {},
                          })
                        }
                        className="w-full py-1 rounded border text-[10px] font-semibold cursor-pointer hover:bg-white/5"
                        style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
                      >
                        Restablecer efectos
                      </button>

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
                    );
                  })()}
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
                  <StylePickerPopover
                    label="Estilo de capa (fondo / borde / sombra)"
                    elementType="container"
                    styleConfig={{
                      backgroundColor: activeLayer.color,
                      ...(activeLayer.layerStyle || {}),
                    }}
                    onChange={(updated) =>
                      updateLayer(activeLayer.id, {
                        ...(updated.backgroundColor ? { color: updated.backgroundColor } : {}),
                        layerStyle: {
                          ...(activeLayer.layerStyle || {}),
                          ...updated,
                        },
                      })
                    }
                  />

                  {/* Acordeón Capa: Tamaño y Posición */}
                  <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
                    <button
                      type="button"
                      onClick={() => setOpenAcc((p) => ({ ...p, size: !p.size }))}
                      className="w-full px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
                    >
                      <span>Tamaño</span>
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
                              value={
                                layerWidthUnit === 'px'
                                  ? Math.round((activeLayer.width / 100) * previewSize.w)
                                  : activeLayer.width
                              }
                              unit={layerWidthUnit}
                              onChangeValue={(v) => {
                                const pct =
                                  layerWidthUnit === 'px'
                                    ? Math.max(0, Math.min(120, Math.round((v / Math.max(1, previewSize.w)) * 100)))
                                    : v;
                                updateLayer(activeLayer.id, { width: pct });
                              }}
                              onChangeUnit={(u) => setLayerWidthUnit(u)}
                              min={0}
                              max={layerWidthUnit === 'px' ? Math.round(previewSize.w * 1.2) : 120}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              Alto
                            </span>
                            <CtrlPixelPorcentage
                              value={
                                layerHeightUnit === 'px'
                                  ? Math.round(((activeLayer.heightPct ?? 0) / 100) * previewSize.h)
                                  : (activeLayer.heightPct ?? 0)
                              }
                              unit={layerHeightUnit}
                              onChangeValue={(v) => {
                                const pct =
                                  layerHeightUnit === 'px'
                                    ? Math.max(0, Math.min(100, Math.round((v / Math.max(1, previewSize.h)) * 100)))
                                    : v;
                                updateLayer(activeLayer.id, {
                                  heightPct: pct > 0 ? pct : undefined,
                                });
                              }}
                              onChangeUnit={(u) => setLayerHeightUnit(u)}
                              min={0}
                              max={layerHeightUnit === 'px' ? Math.round(previewSize.h) : 100}
                            />
                          </div>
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

                  {/* Acordeón Capa: Crop / Máscara */}
                  <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
                    <div
                      className="w-full px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between gap-2"
                      style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenAcc((p) => ({ ...p, crop: !p.crop }))}
                        className="flex items-center gap-1.5 flex-1 text-left cursor-pointer"
                      >
                        <span>Crop / Máscara</span>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="checkbox"
                          checked={activeLayer.cropEnabled !== false}
                          onChange={(e) =>
                            updateLayer(activeLayer.id, { cropEnabled: e.target.checked })
                          }
                          title="Activar/desactivar recorte y máscara (si está desmarcado, muestra fuera de los límites)"
                          className="accent-[var(--primary-accent)] rounded cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => setOpenAcc((p) => ({ ...p, crop: !p.crop }))}
                          className="cursor-pointer"
                        >
                          {openAcc.crop ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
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
                          <div className="flex flex-col gap-1">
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
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-[var(--text-muted)] flex items-center justify-between gap-1">
                              <span>Escala</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const activePropKfs = getPhasePropKeyframes(activeLayer);
                                  const existingList = activePropKfs?.scale || [];
                                  const curVal = Math.round(getPropValueAtPct(activeLayer, 'scale', activeLayer.scale ?? 100, timelinePct));
                                  const hasHere = existingList.some((k) => k.timePct === timelinePct);
                                  const nextList = hasHere
                                    ? existingList.filter((k) => k.timePct !== timelinePct)
                                    : [...existingList, { timePct: timelinePct, value: curVal }].sort((a, b) => a.timePct - b.timePct);
                                  if (timelinePhase === 'idle' || timelinePhase === 'close') {
                                    updateLayer(activeLayer.id, {
                                      phaseTimelines: {
                                        ...(activeLayer.phaseTimelines || {}),
                                        [timelinePhase]: {
                                          ...(activeLayer.phaseTimelines?.[timelinePhase] || {}),
                                          propKeyframes: { ...activePropKfs, scale: nextList },
                                        },
                                      },
                                    });
                                  } else {
                                    updateLayer(activeLayer.id, {
                                      propKeyframes: { ...activePropKfs, scale: nextList },
                                    });
                                  }
                                }}
                                title="Keyframe independiente para escala"
                                className="text-[10px] leading-none cursor-pointer transition-colors"
                                style={{
                                  color: (getPhasePropKeyframes(activeLayer)?.scale || []).some((k) => k.timePct === timelinePct)
                                    ? '#fbbf24'
                                    : 'var(--text-muted)',
                                }}
                              >
                                {(getPhasePropKeyframes(activeLayer)?.scale || []).some((k) => k.timePct === timelinePct) ? '◆' : '◇'}
                              </button>
                            </span>
                            <CtrlPixelPorcentage
                              value={Math.round(getPropValueAtPct(activeLayer, 'scale', activeLayer.scale ?? 100, timelinePct))}
                              unit="%"
                              onChangeValue={(v) => {
                                const activePropKfs = getPhasePropKeyframes(activeLayer);
                                const existingList = activePropKfs?.scale || [];
                                if (existingList.length > 0) {
                                  const nextList = [
                                    ...existingList.filter((k) => k.timePct !== timelinePct),
                                    { timePct: timelinePct, value: v },
                                  ].sort((a, b) => a.timePct - b.timePct);
                                  if (timelinePhase === 'idle' || timelinePhase === 'close') {
                                    updateLayer(activeLayer.id, {
                                      scale: v,
                                      phaseTimelines: {
                                        ...(activeLayer.phaseTimelines || {}),
                                        [timelinePhase]: {
                                          ...(activeLayer.phaseTimelines?.[timelinePhase] || {}),
                                          propKeyframes: { ...activePropKfs, scale: nextList },
                                        },
                                      },
                                    });
                                  } else {
                                    updateLayer(activeLayer.id, {
                                      scale: v,
                                      propKeyframes: { ...activePropKfs, scale: nextList },
                                    });
                                  }
                                } else {
                                  updateLayer(activeLayer.id, { scale: v });
                                }
                              }}
                              onChangeUnit={() => {}}
                              min={10}
                              max={300}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Acordeón Capa: Efectos */}
                  <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
                    <button
                      type="button"
                      onClick={() => setOpenAcc((p) => ({ ...p, effects: !p.effects }))}
                      className="w-full px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
                    >
                      <span>Efectos</span>
                      {openAcc.effects ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {openAcc.effects && (() => {
                      const activePropKfs = getPhasePropKeyframes(activeLayer);
                      const setPropVal = (prop: keyof CardLayer, val: number) => {
                        const existingList = activePropKfs?.[prop as string] || [];
                        if (existingList.length > 0) {
                          const nextList = [
                            ...existingList.filter((k) => k.timePct !== timelinePct),
                            { timePct: timelinePct, value: val },
                          ].sort((a, b) => a.timePct - b.timePct);
                          if (timelinePhase === 'idle' || timelinePhase === 'close') {
                            updateLayer(activeLayer.id, {
                              [prop]: val,
                              phaseTimelines: {
                                ...(activeLayer.phaseTimelines || {}),
                                [timelinePhase]: {
                                  ...(activeLayer.phaseTimelines?.[timelinePhase] || {}),
                                  propKeyframes: {
                                    ...activePropKfs,
                                    [prop]: nextList,
                                  },
                                },
                              },
                            } as Partial<CardLayer>);
                          } else {
                            updateLayer(activeLayer.id, {
                              [prop]: val,
                              propKeyframes: {
                                ...activePropKfs,
                                [prop]: nextList,
                              },
                            } as Partial<CardLayer>);
                          }
                        } else {
                          updateLayer(activeLayer.id, { [prop]: val } as Partial<CardLayer>);
                        }
                      };
                      const togglePropKf = (prop: string, currentVal: number) => {
                        const existingList = activePropKfs?.[prop] || [];
                        const hasHere = existingList.some((k) => k.timePct === timelinePct);
                        const nextList = hasHere
                          ? existingList.filter((k) => k.timePct !== timelinePct)
                          : [...existingList, { timePct: timelinePct, value: currentVal }].sort(
                              (a, b) => a.timePct - b.timePct,
                            );
                        if (timelinePhase === 'idle' || timelinePhase === 'close') {
                          updateLayer(activeLayer.id, {
                            phaseTimelines: {
                              ...(activeLayer.phaseTimelines || {}),
                              [timelinePhase]: {
                                ...(activeLayer.phaseTimelines?.[timelinePhase] || {}),
                                propKeyframes: {
                                  ...activePropKfs,
                                  [prop]: nextList,
                                },
                              },
                            },
                          });
                        } else {
                          updateLayer(activeLayer.id, {
                            propKeyframes: {
                              ...activePropKfs,
                              [prop]: nextList,
                            },
                          });
                        }
                      };
                      const renderPropKfBtn = (prop: string, currentVal: number) => {
                        const hasHere = (activePropKfs?.[prop] || []).some(
                          (k) => k.timePct === timelinePct,
                        );
                        return (
                          <button
                            type="button"
                            onClick={() => togglePropKf(prop, currentVal)}
                            title={`Keyframe independiente para ${prop}`}
                            className="text-[10px] leading-none cursor-pointer transition-colors"
                            style={{ color: hasHere ? '#fbbf24' : 'var(--text-muted)' }}
                          >
                            {hasHere ? '◆' : '◇'}
                          </button>
                        );
                      };
                      const vOpacity = Math.round(getPropValueAtPct(activeLayer, 'opacity', activeLayer.opacity ?? 100, timelinePct));
                      const vBlur = Math.round(getPropValueAtPct(activeLayer, 'blur', activeLayer.blur ?? 0, timelinePct));
                      const vBackdrop = Math.round(getPropValueAtPct(activeLayer, 'backdropBlur', activeLayer.backdropBlur ?? 0, timelinePct));
                      const vBrightness = Math.round(getPropValueAtPct(activeLayer, 'brightness', activeLayer.brightness ?? 100, timelinePct));
                      const vContrast = Math.round(getPropValueAtPct(activeLayer, 'contrast', activeLayer.contrast ?? 100, timelinePct));
                      const vSaturate = Math.round(getPropValueAtPct(activeLayer, 'saturate', activeLayer.saturate ?? 100, timelinePct));
                      const vShadow = Math.round(getPropValueAtPct(activeLayer, 'shadowBlur', activeLayer.shadowBlur ?? 0, timelinePct));
                      return (
                      <div className="p-2.5 space-y-2.5 border-t" style={{ borderColor: 'var(--border-color)' }}>
                        <label className="block space-y-1">
                          <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                            Modo de fusión (Blend)
                          </span>
                          <select
                            value={activeLayer.blendMode || 'normal'}
                            onChange={(e) =>
                              updateLayer(activeLayer.id, {
                                blendMode: e.target.value as CardLayer['blendMode'],
                              })
                            }
                            className="w-full h-7 px-2 rounded border text-[11px]"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--border-color)',
                              color: 'var(--text-main)',
                            }}
                          >
                            <option value="normal">Normal</option>
                            <option value="multiply">Multiply</option>
                            <option value="screen">Screen</option>
                            <option value="overlay">Overlay</option>
                            <option value="soft-light">Soft Light</option>
                          </select>
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="space-y-1">
                            <span className="text-[10px] font-semibold text-[var(--text-muted)] flex items-center justify-between gap-1">
                              <span>Opacidad ({vOpacity}%)</span>
                              {renderPropKfBtn('opacity', vOpacity)}
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={vOpacity}
                              onChange={(e) => setPropVal('opacity', Number(e.target.value))}
                              className="w-full accent-[var(--primary-accent)] cursor-pointer"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-[10px] font-semibold text-[var(--text-muted)] flex items-center justify-between gap-1">
                              <span>Blur ({vBlur}px)</span>
                              {renderPropKfBtn('blur', vBlur)}
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={24}
                              value={vBlur}
                              onChange={(e) => setPropVal('blur', Number(e.target.value))}
                              className="w-full accent-[var(--primary-accent)] cursor-pointer"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-[10px] font-semibold text-[var(--text-muted)] flex items-center justify-between gap-1">
                              <span>Cristal ({vBackdrop}px)</span>
                              {renderPropKfBtn('backdropBlur', vBackdrop)}
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={24}
                              value={vBackdrop}
                              onChange={(e) => setPropVal('backdropBlur', Number(e.target.value))}
                              className="w-full accent-[var(--primary-accent)] cursor-pointer"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-[10px] font-semibold text-[var(--text-muted)] flex items-center justify-between gap-1">
                              <span>Brillo ({vBrightness}%)</span>
                              {renderPropKfBtn('brightness', vBrightness)}
                            </span>
                            <input
                              type="range"
                              min={50}
                              max={150}
                              value={vBrightness}
                              onChange={(e) => setPropVal('brightness', Number(e.target.value))}
                              className="w-full accent-[var(--primary-accent)] cursor-pointer"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-[10px] font-semibold text-[var(--text-muted)] flex items-center justify-between gap-1">
                              <span>Contraste ({vContrast}%)</span>
                              {renderPropKfBtn('contrast', vContrast)}
                            </span>
                            <input
                              type="range"
                              min={50}
                              max={150}
                              value={vContrast}
                              onChange={(e) => setPropVal('contrast', Number(e.target.value))}
                              className="w-full accent-[var(--primary-accent)] cursor-pointer"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-[10px] font-semibold text-[var(--text-muted)] flex items-center justify-between gap-1">
                              <span>Saturación ({vSaturate}%)</span>
                              {renderPropKfBtn('saturate', vSaturate)}
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={200}
                              value={vSaturate}
                              onChange={(e) => setPropVal('saturate', Number(e.target.value))}
                              className="w-full accent-[var(--primary-accent)] cursor-pointer"
                            />
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateLayer(activeLayer.id, {
                              opacity: 100,
                              blur: 0,
                              backdropBlur: 0,
                              brightness: 100,
                              contrast: 100,
                              saturate: 100,
                              blendMode: 'normal',
                              shadowBlur: 0,
                              propKeyframes: {},
                            })
                          }
                          className="w-full py-1 rounded border text-[10px] font-semibold cursor-pointer hover:bg-white/5"
                          style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
                        >
                          Restablecer efectos
                        </button>
                      </div>
                      );
                    })()}
                  </div>

                  {/* Acordeón Capa: Acción (Trigger de clic en el visor) */}
                  <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
                    <button
                      type="button"
                      onClick={() => setOpenAcc((p) => ({ ...p, action: !p.action }))}
                      className="w-full px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
                    >
                      <span>Acción (Al hacer clic)</span>
                      {openAcc.action ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {openAcc.action && (
                      <div className="p-2.5 space-y-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                        <label className="block space-y-1">
                          <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                            Qué ocurre al tocar esta capa
                          </span>
                          <select
                            value={activeLayer.triggerAction || 'none'}
                            onChange={(e) =>
                              updateLayer(activeLayer.id, {
                                triggerAction: e.target.value as CardLayer['triggerAction'],
                              })
                            }
                            className="w-full h-7 px-2 rounded border text-[11px]"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--border-color)',
                              color: 'var(--text-main)',
                            }}
                          >
                            <option value="none">Ninguna (solo visual)</option>
                            <option value="open-card">Abrir tarjeta (Idle → Apertura)</option>
                            <option value="close-card">Cerrar tarjeta (reproducir Clausura)</option>
                          </select>
                        </label>
                        <p className="text-[10px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                          {activeLayer.triggerAction === 'open-card'
                            ? 'En el visor, el usuario tocará esta capa para pasar del bucle Idle a la animación de Apertura.'
                            : activeLayer.triggerAction === 'close-card'
                              ? 'Al tocar esta capa se reproducirá la animación de Clausura.'
                              : 'Asigna una acción si quieres que esta capa sea un botón o sello interactivo.'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )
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

  if (embedded) return (
    <>
      {content}
      {kfContextMenu && (
        <div
          className="fixed inset-0 z-[100]"
          onClick={() => setKfContextMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            setKfContextMenu(null);
          }}
        >
          <div
            className="fixed rounded-lg border shadow-xl py-1 min-w-[140px] z-[101]"
            style={{
              left: `${kfContextMenu.x}px`,
              top: `${kfContextMenu.y}px`,
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                updateLayer(kfContextMenu.layerId, {
                  keyframes: (
                    layers.find((l) => l.id === kfContextMenu.layerId)?.keyframes || []
                  ).filter((k) => k.timePct !== kfContextMenu.timePct),
                });
                setKfContextMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/15 cursor-pointer"
            >
              Borrar
            </button>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      {content}
    </div>
  );
}
