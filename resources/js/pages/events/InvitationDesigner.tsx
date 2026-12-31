import React, { useState, useEffect, useRef } from 'react';
import InteractiveInvitationWrapper from '../../components/invitations/InteractiveInvitationWrapper';
import {
  interpolateKeyframes,
  toggleKeyframeAtPct,
  type ScenePhaseKey,
  type PropKeyframeMap,
} from '../../components/invitations/shared/timelineEngine';
import { flushSync } from 'react-dom';
import { useParams, useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';
import {
  ArrowLeft,
  Save,
  Type,
  Image as ImageIcon,
  Video,
  Square,
  Box,
  Music,
  Sparkles,
  MapPin,
  Layers,
  Sliders,
  Play,
  Pause,
  Trash2,
  Check,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  Smartphone,
  AlertTriangle,
  Maximize,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Database,
  Brackets,
  Palette,
  Zap,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  FlipHorizontal,
  FlipVertical,
  Move,
  MoveHorizontal,
  MoveVertical,
  ArrowLeftRight,
  ArrowUpDown,
  RotateCw,
  Plus,
  Upload,
  Search,
  X,
  Globe,
  FileText,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  Copy,
  Clock,
  Compass,
  Ratio,
  Minus,
  Sun,
  Contrast,
  Droplet,
  Wand2,
  Circle,
  Waves,
  Spline,
  Grid,
  Heart,
  Star,
  Flower2,
  Mountain,
  Undo,
  Redo,
  LoaderCircle,
  Folder,
  Group,
  Ungroup,
  Link,
  Unlink,
  Layout,
  Mail,
  Settings,
  Target,
  Volume2,
  VolumeX,
  Film,
  Puzzle,
  UserCheck,
  Utensils,
  Gift,
  Repeat,
  Calendar,
} from 'lucide-react';
import api from '../../lib/api';
import { useAuth } from '../../hooks/useAuth';
import type { Invitation, Event } from '../../types';
import { StylePickerPopover } from '../../components/StylePickerPopover';
import { ColorPickerPopover } from '../../components/ColorPickerPopover';
import { AssetPickerPopover } from '../../components/AssetPickerPopover';
import { VideoEditorModal } from '../../components/VideoEditorModal';
import AppSelect from '../../components/AppSelect';
import AppDatePicker from '../../components/AppDatePicker';
import AppTimePicker from '../../components/AppTimePicker';
import { ImageElementItem, VideoElementItem, ShapeElementItem, ButtonElementItem, AudioElementItem, ThreeDElementItem, ComplementElementItem } from '../../components/designer/DesignerMediaElements';
import { TextElementItem } from '../../components/designer/TextElementItem';
import { ThreeDViewportCanvas } from '../../components/ThreeDViewportCanvas';
import { DesignerTimelineBar } from '../../components/designer/DesignerTimelineBar';

interface NumberInputProps {
  value: number;
  onChange: (val: number, unit?: 'px' | '%') => void;
  min?: number;
  max?: number;
  step?: number;
  prefix?: string;
  unit?: string;
  isFloat?: boolean;
  canvasDimension?: number;
}

const InspectorNumberInput: React.FC<NumberInputProps> = ({
  value,
  onChange,
  min,
  max,
  step = 1,
  prefix,
  unit,
  isFloat = false,
  canvasDimension,
}) => {
  const safeValue = value ?? (min !== undefined ? min : 0);
  const [inputValue, setInputValue] = useState<string>(safeValue.toString());

  useEffect(() => {
    const safe = value ?? (min !== undefined ? min : 0);
    setInputValue(safe.toString());
  }, [value, min]);

  const handleDecrement = () => {
    const nextVal = value - step;
    const clamped = min !== undefined ? Math.max(min, nextVal) : nextVal;
    onChange(isFloat || unit === '%' ? parseFloat(clamped.toFixed(1)) : Math.round(clamped));
  };

  const handleIncrement = () => {
    const nextVal = value + step;
    const clamped = max !== undefined ? Math.min(max, nextVal) : nextVal;
    onChange(isFloat || unit === '%' ? parseFloat(clamped.toFixed(1)) : Math.round(clamped));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const evaluate = () => {
    let raw = inputValue.trim();
    if (raw === '') {
      onChange(min !== undefined ? min : 0);
      return;
    }

    // Si el usuario escribe un %, se extrae el número y se indica la unidad '%'
    if (raw.endsWith('%')) {
      const percentage = parseFloat(raw.replace('%', ''));
      if (!isNaN(percentage)) {
        let parsed = percentage;
        if (min !== undefined) parsed = Math.max(min, parsed);
        if (max !== undefined) parsed = Math.min(max, parsed);
        onChange(parseFloat(parsed.toFixed(1)), '%');
        return;
      }
    }

    // Si la unidad actual del campo es %, guardamos el número como porcentaje directamente (ej: 50 -> 50%)
    if (unit === '%') {
      const percentage = parseFloat(raw);
      if (!isNaN(percentage)) {
        let parsed = percentage;
        if (min !== undefined) parsed = Math.max(min, parsed);
        if (max !== undefined) parsed = Math.min(max, parsed);
        onChange(parseFloat(parsed.toFixed(1)), '%');
        return;
      }
    }

    let parsed = isFloat || unit === '%' ? parseFloat(raw) : parseInt(raw, 10);
    if (isNaN(parsed)) {
      setInputValue(value.toString());
      return;
    }
    if (min !== undefined) parsed = Math.max(min, parsed);
    if (max !== undefined) parsed = Math.min(max, parsed);
    onChange(isFloat || unit === '%' ? parseFloat(parsed.toFixed(1)) : Math.round(parsed));
  };

  const handleBlur = () => evaluate();
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.currentTarget.blur();
  };


  return (
    <div
      className="flex items-center h-7 rounded-lg border overflow-hidden transition-all focus-within:ring-1 focus-within:ring-[var(--primary-accent)] w-full"
      style={{
        backgroundColor: 'var(--bg-app)',
        borderColor: 'var(--border-color)',
      }}
    >
      <button
        type="button"
        onClick={handleDecrement}
        className="w-5 h-full flex items-center justify-center border-r hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          color: 'var(--primary-accent)',
        }}
        title="Disminuir"
      >
        <Minus size={10} />
      </button>
      {prefix && (
        <span className="text-[10px] font-bold pl-1.5 opacity-50 shrink-0 select-none">
          {prefix}
        </span>
      )}
      <input
        type="text"
        value={inputValue}
        onChange={handleChange}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="w-full h-full text-center bg-transparent outline-none font-mono text-xs font-semibold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none px-1"
        style={{ color: 'var(--text-main)' }}
      />
      <button
        type="button"
        onClick={handleIncrement}
        className="w-5 h-full flex items-center justify-center border-l hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          color: 'var(--primary-accent)',
        }}
        title="Aumentar"
      >
        <Plus size={10} />
      </button>
    </div>
  );
};

interface SelectOption {
  value: string;
  label: string;
}

const ANIM_EFFECT_TYPE_OPTIONS: SelectOption[] = [
  { value: 'none', label: 'Ninguno' },
  { value: 'fade', label: 'Fade (Disolución)' },
  { value: 'slide', label: 'Slide (Deslizar)' },
  { value: 'zoom', label: 'Zoom (Escalar)' },
  { value: 'bounce', label: 'Bounce (Rebote)' },
  { value: 'spin', label: 'Spin (Rotación)' },
];

const ANIM_DIRECTION_OPTIONS: SelectOption[] = [
  { value: 'up', label: 'Abajo → Arriba' },
  { value: 'down', label: 'Arriba → Abajo' },
  { value: 'left', label: 'Derecha → Izquierda' },
  { value: 'right', label: 'Izquierda → Derecha' },
  { value: 'center', label: 'Centro / Neutro' },
];

const ANIM_IN_OPTIONS: SelectOption[] = [
  { value: 'none', label: 'Sin animación' },
  { value: 'fadeIn', label: 'Fade In' },
  { value: 'slideInUp', label: 'Slide Arriba' },
  { value: 'slideInDown', label: 'Slide Abajo' },
  { value: 'slideInLeft', label: 'Slide Izquierda' },
  { value: 'slideInRight', label: 'Slide Derecha' },
  { value: 'zoomIn', label: 'Zoom In' },
  { value: 'bounceIn', label: 'Bounce In' },
  { value: 'spinIn', label: 'Spin In' },
];

const ANIM_IDLE_OPTIONS: SelectOption[] = [
  { value: 'none', label: 'Sin efecto' },
  { value: 'show', label: 'Mostrar (Show)' },
  { value: 'float', label: 'Flotar (Float)' },
  { value: 'pulse', label: 'Pulso (Pulse)' },
  { value: 'shimmer', label: 'Destello (Shimmer)' },
  { value: 'bounceLoop', label: 'Rebote (Bounce)' },
  { value: 'spinLoop', label: 'Girar (Spin)' },
  { value: 'heartbeat', label: 'Latido (Heartbeat)' },
];

const ANIM_OUT_OPTIONS: SelectOption[] = [
  { value: 'none', label: 'Sin animación' },
  { value: 'fadeOut', label: 'Fade Out' },
  { value: 'slideOutDown', label: 'Slide Abajo' },
  { value: 'slideOutUp', label: 'Slide Arriba' },
  { value: 'slideOutRight', label: 'Slide Derecha' },
  { value: 'slideOutLeft', label: 'Slide Izquierda' },
  { value: 'zoomOut', label: 'Zoom Out' },
];

const ANIM_EASING_OPTIONS: SelectOption[] = [
  { value: 'ease', label: 'Ease (Estándar)' },
  { value: 'ease-in', label: 'Ease In (Acelerado)' },
  { value: 'ease-out', label: 'Ease Out (Frenado)' },
  { value: 'ease-in-out', label: 'Ease In Out (Suave)' },
  { value: 'cubic-bezier(0.68, -0.55, 0.27, 1.55)', label: 'Elastic (Rebote)' },
  { value: 'linear', label: 'Linear (Constante)' },
];

interface InspectorSelectProps {
  value: string;
  onChange: (val: string) => void;
  options: SelectOption[];
  className?: string;
  buttonClassName?: string;
  disabled?: boolean;
}

const InspectorSelect: React.FC<InspectorSelectProps> = ({
  value,
  onChange,
  options,
  className = '',
  buttonClassName = 'h-7 px-2 text-[10px]',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOpt = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className={`relative select-none ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full rounded-lg border font-bold outline-none flex items-center justify-between transition-all ${
          disabled ? 'opacity-40 cursor-not-allowed bg-black/5 dark:bg-white/5' : 'cursor-pointer'
        } ${buttonClassName}`}
        style={{
          backgroundColor: disabled ? 'var(--bg-card)' : 'var(--bg-app)',
          borderColor: isOpen && !disabled ? 'var(--primary-accent)' : 'var(--border-color)',
          color: disabled ? 'var(--text-muted)' : 'var(--text-main)',
        }}
      >
        <span className="truncate text-[10px] leading-tight">{disabled ? 'N/A' : selectedOpt?.label}</span>
        <ChevronDown size={11} className={`transition-transform duration-200 shrink-0 ml-1 ${isOpen ? 'rotate-180' : ''}`} style={{ color: 'var(--text-muted)' }} />
      </button>

      {isOpen && (
        <div
          className="absolute left-0 top-full mt-1 z-50 min-w-full w-max max-w-[220px] rounded-lg border shadow-xl overflow-hidden py-1 max-h-56 overflow-y-auto"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className="w-full text-left px-2 py-1 text-[10px] font-semibold leading-tight transition-colors cursor-pointer flex items-center justify-between"
                style={{
                  backgroundColor: isSelected ? 'var(--primary-accent-light)' : 'transparent',
                  color: isSelected ? 'var(--primary-accent)' : 'var(--text-main)',
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.backgroundColor = 'var(--primary-accent-light)';
                    e.currentTarget.style.color = 'var(--primary-accent)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = 'var(--text-main)';
                  }
                }}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check size={12} style={{ color: 'var(--primary-accent)' }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* Componente de Badge Numérico Editable */
interface EditableNumberBadgeProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  disabled?: boolean;
  onChange: (val: number) => void;
}

const EditableNumberBadge: React.FC<EditableNumberBadgeProps> = ({
  value,
  min,
  max,
  step = 0.1,
  suffix = 's',
  disabled = false,
  onChange,
}) => {
  const [inputText, setInputText] = useState(value.toFixed(1));

  useEffect(() => {
    setInputText(value.toFixed(1));
  }, [value]);

  const handleCommit = () => {
    let parsed = parseFloat(inputText);
    if (isNaN(parsed)) parsed = value;
    parsed = Math.max(min, Math.min(max, parsed));
    const rounded = Math.round(parsed * 10) / 10;
    setInputText(rounded.toFixed(1));
    onChange(rounded);
  };

  const handleDecrement = () => {
    if (disabled) return;
    const next = Math.max(min, Math.round((value - step) * 10) / 10);
    onChange(next);
  };

  const handleIncrement = () => {
    if (disabled) return;
    const next = Math.min(max, Math.round((value + step) * 10) / 10);
    onChange(next);
  };

  return (
    <div
      className={`flex items-center h-6 rounded border overflow-hidden transition-all shrink-0 select-none ${
        disabled ? 'opacity-40 cursor-not-allowed' : 'focus-within:ring-1 focus-within:ring-[var(--primary-accent)]'
      }`}
      style={{
        backgroundColor: 'var(--bg-app)',
        borderColor: 'var(--border-color)',
        width: '58px',
      }}
    >
      <button
        type="button"
        disabled={disabled || value <= min}
        onClick={handleDecrement}
        className="w-4 h-full flex items-center justify-center border-r hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0 disabled:opacity-30 disabled:cursor-not-allowed"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          color: 'var(--primary-accent)',
        }}
        title="Disminuir"
      >
        <Minus size={8} />
      </button>

      <input
        type="text"
        disabled={disabled}
        value={inputText}
        onChange={(e) => setInputText(e.target.value)}
        onBlur={handleCommit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            handleCommit();
            e.currentTarget.blur();
          }
        }}
        className="w-full h-full text-center bg-transparent outline-none font-mono text-[9px] font-bold p-0 disabled:cursor-not-allowed"
        style={{ color: 'var(--text-main)' }}
      />

      <button
        type="button"
        disabled={disabled || value >= max}
        onClick={handleIncrement}
        className="w-4 h-full flex items-center justify-center border-l hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0 disabled:opacity-30 disabled:cursor-not-allowed"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          color: 'var(--primary-accent)',
        }}
        title="Aumentar"
      >
        <Plus size={8} />
      </button>
    </div>
  );
};

export interface ElementPermissions {
  transform?: boolean;  // Posición, Tamaño, Rotación, Opacidad
  typography?: boolean; // Fuente, Tamaño de texto, Alineación, Estilo
  appearance?: boolean; // Colores, Fondo, Filtros de imagen/video
  container?: boolean;  // Bordes, Sombras, Fondo de contenedor
  animation?: boolean;  // Animaciones de entrada/salida
  content?: boolean;    // Editar texto o cambiar medio/recurso
}

interface CanvasElement {
  id: string;
  type: 'text' | 'image' | 'video' | 'shape' | '3d' | 'audio' | 'button' | 'widget_rsvp' | 'widget_map' | 'widget_countdown';
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  flipH?: boolean;
  flipV?: boolean;
  keepAspectRatio?: boolean;
  opacity?: number;
  fontSize?: number;
  fontWeight?: string;
  fontFamily?: string;
  // Permisos de Edición por Rol (Superadmin Lock)
  lockedSections?: ElementPermissions;
  // Estilo de Texto & WordArt
  color?: string;
  textBorderWidth?: number;
  textBorderColor?: string;
  textShadowColor?: string;
  textShadowBlur?: number;
  textShadowOffsetX?: number;
  textShadowOffsetY?: number;
  textAboveBorder?: boolean;
  wordArtShape?: 'none' | 'arc' | 'arcUp' | 'arcDown' | 'circle' | 'wave' | 'bulge' | 'skew' | 'semicircle';
  wordArtCurve?: number;
  letterSpacing?: number;
  skewX?: number;
  skewY?: number;

  // Estilo del Contenedor (Marco / Fondo)
  backgroundColor?: string;
  borderRadius?: number;
  borderWidth?: number;
  borderColor?: string;
  borderStyle?: 'solid' | 'dashed' | 'dotted' | 'double' | 'none';
  containerBorderWidth?: number;
  containerBorderColor?: string;
  containerBorderStyle?: 'solid' | 'dashed' | 'dotted' | 'double' | 'none';
  containerBorderRadius?: number;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  containerShadowColor?: string;
  containerShadowBlur?: number;
  containerShadowOffsetX?: number;
  containerShadowOffsetY?: number;
  boxShadow?: string;
  textAlign?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  animation?: 'fade' | 'slideUp' | 'zoomIn' | 'bounce';
  animStartTime?: number;
  animIn?: 'none' | 'fadeIn' | 'slideInUp' | 'slideInLeft' | 'slideInDown' | 'slideInRight' | 'zoomIn' | 'bounceIn' | 'spinIn';
  animIdle?: 'none' | 'show' | 'float' | 'pulse' | 'shimmer' | 'bounceLoop' | 'spinLoop' | 'heartbeat';
  animIdleDuration?: number;
  animOut?: 'none' | 'fadeOut' | 'slideOutDown' | 'slideOutUp' | 'slideOutRight' | 'slideOutLeft' | 'zoomOut' | 'fadeScale';
  animDuration?: number;
  animDelay?: number;
  animEasing?: string;
  previewKey?: number;
  locked?: boolean;
  visible?: boolean;
  objectFit?: string;
  imgScale?: number;
  initialWidth?: number;
  initialHeight?: number;
  naturalWidth?: number;
  naturalHeight?: number;
  repeatTileSize?: number;
  imgBrightness?: number;
  imgContrast?: number;
  imgSaturate?: number;
  imgBlur?: number;
  imgGrayscale?: boolean;
  imgSepia?: boolean;
  groupId?: string;
  groupName?: string;
  preFitState?: { x: number; y: number; width: number; height: number; objectFit?: string };
  // Propiedades 3D & Patrones
  modelAutoPlay?: boolean;
  modelAutoRotate?: boolean;
  modelShadowIntensity?: number;
  modelAnimation?: string;
  rotationX?: number;
  rotationY?: number;
  rotationZ?: number;
  modelScaleX?: number;
  modelScaleY?: number;
  modelScaleZ?: number;
  patternType?: string;
  patternUrl?: string;
  patternScale?: number;
  patternColor?: string;
  patternOpacity?: number;
}

import { EnvelopeSettings } from '../../types/designerTypes';
import { EnvelopeView, EnvelopeInspector, DEFAULT_ENVELOPE_SETTINGS } from '../../components/designer/EnvelopeCustomizer';

export interface Scene {
  id: string;
  name: string;
  isEnvelope?: boolean;
  envelopeSettings?: EnvelopeSettings;
  elements: CanvasElement[];
  transition?: 'none' | 'fade' | 'slideLeft' | 'slideRight' | 'slideUp' | 'slideDown' | 'zoomIn' | 'zoomOut';
  transitionDuration?: number;
  autoAdvance?: boolean;
}

function calculateElementPlaybackStyle(
  el: CanvasElement,
  currentTime: number,
  isPlaying: boolean,
  totalDuration: number
): { opacity: number; transform: string } {
  const baseOpacity = el.opacity !== undefined ? el.opacity / 100 : 1;
  const baseTransformParts = [
    el.rotation ? `rotate(${el.rotation}deg)` : '',
    el.flipH ? 'scaleX(-1)' : '',
    el.flipV ? 'scaleY(-1)' : '',
  ].filter(Boolean);

  const hasIn = !!((el.animInType && el.animInType !== 'none') || (el.animIn && el.animIn !== 'none'));
  const hasIdle = !!((el.animIdleType && el.animIdleType !== 'none') || (el.animIdle && el.animIdle !== 'none'));
  const hasOut = !!((el.animOutType && el.animOutType !== 'none') || (el.animOut && el.animOut !== 'none'));

  // Capas que no tengan NINGÚN efecto se muestran siempre visibles en todo momento
  if (!hasIn && !hasIdle && !hasOut) {
    return {
      opacity: baseOpacity,
      transform: baseTransformParts.join(' '),
    };
  }

  // Si no se está reproduciendo y la línea de tiempo está en 0s (modo edición estática en el lienzo)
  if (!isPlaying && currentTime === 0) {
    return {
      opacity: baseOpacity,
      transform: baseTransformParts.join(' '),
    };
  }

  const t = currentTime;
  const inStart = el.animStartTime ?? 0;
  const inDur = hasIn ? (el.animDuration ?? 0.8) : 0;
  const inEnd = inStart + inDur;

  const idleDur = hasIdle ? (el.animIdleDuration ?? 3.0) : 0;
  const idleEnd = inEnd + idleDur;

  const outDur = hasOut ? (el.animOutDuration ?? 0.8) : 0;
  const outStart = el.animOutStartTime !== undefined ? el.animOutStartTime : idleEnd;
  const outEnd = outStart + outDur;

  // El final absoluto de la secuencia animada de este elemento
  const animSequenceEnd = hasOut ? outEnd : (hasIdle ? idleEnd : inEnd);

  let computedOpacity = baseOpacity;
  let animTransforms: string[] = [];

  const inType = el.animInType || (el.animIn === 'fadeIn' ? 'fade' : el.animIn === 'zoomIn' ? 'zoom' : el.animIn === 'bounceIn' ? 'bounce' : el.animIn === 'spinIn' ? 'spin' : el.animIn && el.animIn !== 'none' ? 'slide' : 'none');
  const inDir = el.animInDir || (el.animIn === 'slideInDown' ? 'down' : el.animIn === 'slideInLeft' ? 'left' : el.animIn === 'slideInRight' ? 'right' : 'up');

  const idleType = el.animIdleType || (el.animIdle && el.animIdle !== 'none' ? el.animIdle : 'none');

  const outType = el.animOutType || (el.animOut === 'fadeOut' ? 'fade' : el.animOut === 'zoomOut' ? 'zoom' : el.animOut && el.animOut !== 'none' ? 'slide' : 'none');
  const outDir = el.animOutDir || (el.animOut === 'slideOutUp' ? 'up' : el.animOut === 'slideOutLeft' ? 'left' : el.animOut === 'slideOutRight' ? 'right' : 'down');

  // Si el tiempo está antes del inicio de la animación O después de que terminó toda su animación -> OCULTAR CAPA
  if (t < inStart || t >= animSequenceEnd) {
    return {
      opacity: 0,
      transform: [...baseTransformParts, 'scale(0)'].join(' '),
    };
  }

  // 1. FASE DE ENTRADA (Inicio) - [inStart, inEnd]
  if (hasIn && t >= inStart && t < inEnd) {
    const p = Math.min(1, Math.max(0, (t - inStart) / inDur));
    const easeP = 1 - (1 - p) * (1 - p); // easeOut

    if (inType === 'fade') {
      computedOpacity = baseOpacity * easeP;
    } else if (inType === 'slide') {
      computedOpacity = baseOpacity * easeP;
      const offset = (1 - easeP) * 80;
      if (inDir === 'up') animTransforms.push(`translateY(${offset}px)`);
      else if (inDir === 'down') animTransforms.push(`translateY(${-offset}px)`);
      else if (inDir === 'left') animTransforms.push(`translateX(${offset}px)`);
      else if (inDir === 'right') animTransforms.push(`translateX(${-offset}px)`);
      else animTransforms.push(`translateY(${offset}px)`);
    } else if (inType === 'zoom') {
      computedOpacity = baseOpacity * easeP;
      const scaleVal = 0.2 + 0.8 * easeP;
      animTransforms.push(`scale(${scaleVal})`);
    } else if (inType === 'bounce') {
      computedOpacity = baseOpacity * Math.min(1, p * 2);
      const bounceOffset = -Math.sin(p * Math.PI) * 50 * (1 - p);
      animTransforms.push(`translateY(${bounceOffset}px)`);
    } else if (inType === 'spin') {
      computedOpacity = baseOpacity * easeP;
      const rotDeg = (1 - easeP) * 360;
      animTransforms.push(`rotate(${rotDeg}deg)`);
    }
  }

  // 2. FASE DURANTE (Idle / Loop) - [inEnd, idleEnd]
  else if (hasIdle && t >= inEnd && t < idleEnd) {
    computedOpacity = baseOpacity;
    const loopProgress = (t - inEnd) / idleDur;

    if (idleType === 'float') {
      const translateY = Math.sin(loopProgress * Math.PI * 2) * 12;
      animTransforms.push(`translateY(${translateY}px)`);
    } else if (idleType === 'pulse') {
      const scaleVal = 1 + Math.sin(loopProgress * Math.PI * 2) * 0.08;
      animTransforms.push(`scale(${scaleVal})`);
    } else if (idleType === 'bounceLoop') {
      const translateY = -Math.abs(Math.sin(loopProgress * Math.PI * 2)) * 16;
      animTransforms.push(`translateY(${translateY}px)`);
    } else if (idleType === 'spinLoop') {
      const rotDeg = loopProgress * 360;
      animTransforms.push(`rotate(${rotDeg}deg)`);
    } else if (idleType === 'heartbeat') {
      const pulse = loopProgress < 0.3 ? Math.sin((loopProgress / 0.3) * Math.PI) * 0.15 : 0;
      animTransforms.push(`scale(${1 + pulse})`);
    } else if (idleType === 'shimmer') {
      computedOpacity = baseOpacity * (0.6 + 0.4 * Math.sin(loopProgress * Math.PI * 2));
    }
  }

  // 3. FASE DE SALIDA (Final) - [outStart, outEnd]
  else if (hasOut && t >= outStart && t < outEnd) {
    const p = Math.min(1, Math.max(0, (t - outStart) / outDur));
    const easeP = p * p; // easeIn

    if (outType === 'fade') {
      computedOpacity = baseOpacity * (1 - easeP);
    } else if (outType === 'slide') {
      computedOpacity = baseOpacity * (1 - easeP);
      const offset = easeP * 80;
      if (outDir === 'down') animTransforms.push(`translateY(${offset}px)`);
      else if (outDir === 'up') animTransforms.push(`translateY(${-offset}px)`);
      else if (outDir === 'left') animTransforms.push(`translateX(${-offset}px)`);
      else if (outDir === 'right') animTransforms.push(`translateX(${offset}px)`);
      else animTransforms.push(`translateY(${offset}px)`);
    } else if (outType === 'zoom') {
      computedOpacity = baseOpacity * (1 - easeP);
      const scaleVal = Math.max(0, 1 - easeP * 0.8);
      animTransforms.push(`scale(${scaleVal})`);
    }
  }

  const finalTransform = [...baseTransformParts, ...animTransforms].filter(Boolean).join(' ');

  return {
    opacity: computedOpacity,
    transform: finalTransform || 'none',
  };
}

export const DEFAULT_ENVELOPE_ELEMENTS: any[] = [
  {
    id: 'comp-env-background',
    isComponentParent: true,
    componentName: 'Componente Fondo Base (Sobre)',
    x: 0,
    y: 0,
    width: 1080,
    height: 1920,
    locked: true,
    visible: true,
    clipContent: true,
    children: [],
  },
  {
    id: 'comp-env-left-strip',
    isComponentParent: true,
    componentName: 'Componente Franja Izquierda',
    x: 0,
    y: 0,
    width: 308,
    height: 1920,
    locked: true,
    visible: true,
    clipContent: true,
    children: [],
  },
  {
    id: 'comp-env-right-strip',
    isComponentParent: true,
    componentName: 'Componente Franja Derecha',
    x: 308,
    y: 0,
    width: 772,
    height: 1920,
    locked: true,
    visible: true,
    clipContent: true,
    children: [],
  },
  {
    id: 'comp-env-middle-strip',
    isComponentParent: true,
    componentName: 'Componente Cintura Central',
    x: 0,
    y: 1100,
    width: 1080,
    height: 90,
    locked: true,
    visible: true,
    clipContent: true,
    children: [],
  },
  {
    id: 'comp-env-seal',
    isComponentParent: true,
    componentName: 'Componente Sello de Cera',
    x: 228,
    y: 1065,
    width: 160,
    height: 160,
    locked: true,
    visible: true,
    clipContent: true,
    children: [],
  },
  {
    id: 'env-open-button',
    type: 'button',
    content: 'Toca para abrir 💌',
    x: 400,
    y: 1125,
    width: 250,
    height: 40,
    fontSize: 18,
    fontFamily: 'Inter',
    fontWeight: 'bold',
    color: '#333333',
    backgroundColor: 'transparent',
    textAlign: 'left',
    locked: false,
    visible: true,
  },
  {
    id: 'env-title-1',
    type: 'text',
    content: '¡ESTÁS INVITADO!',
    x: 140,
    y: 300,
    width: 800,
    height: 120,
    fontSize: 54,
    fontFamily: 'Playfair Display',
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    shadowBlur: 10,
    shadowColor: 'rgba(0,0,0,0.4)',
    shadowOffsetY: 4,
    visible: true,
    locked: false,
  },
  {
    id: 'env-subtitle-1',
    type: 'text',
    content: 'Tenemos algo especial para ti',
    x: 140,
    y: 430,
    width: 800,
    height: 60,
    fontSize: 22,
    color: '#F8F8F8',
    textAlign: 'center',
    shadowBlur: 5,
    shadowColor: 'rgba(0,0,0,0.4)',
    visible: true,
    locked: false,
  },
  {
    id: 'env-to-label',
    type: 'text',
    content: 'ENTREGAR A:',
    x: 140,
    y: 1350,
    width: 800,
    height: 60,
    fontSize: 22,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: 'bold',
    textAlign: 'center',
    visible: true,
    locked: false,
  },
  {
    id: 'env-recipient',
    type: 'text',
    content: 'Invitado Especial',
    x: 140,
    y: 1420,
    width: 800,
    height: 100,
    fontSize: 48,
    fontFamily: 'Playfair Display',
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    shadowBlur: 8,
    shadowColor: 'rgba(0,0,0,0.4)',
    shadowOffsetY: 2,
    visible: true,
    locked: false,
  }
];

const ensureEnvelopeScene = (rawScenes: Scene[]): Scene[] => {
  const defaultEnv: Scene = {
    id: 'scene-envelope',
    name: 'Sobre ✉️',
    isEnvelope: true,
    envelopeSettings: DEFAULT_ENVELOPE_SETTINGS,
    elements: [...DEFAULT_ENVELOPE_ELEMENTS],
  };

  if (!rawScenes || rawScenes.length === 0) {
    return [
      defaultEnv,
      { id: 'scene-1', name: 'Escena 01', elements: [] }
    ];
  }

  if (rawScenes[0].isEnvelope || rawScenes[0].id === 'scene-envelope') {
    const scene = { 
      ...rawScenes[0], 
      isEnvelope: true, 
      name: 'Sobre ✉️', 
      envelopeSettings: { ...DEFAULT_ENVELOPE_SETTINGS, ...(rawScenes[0].envelopeSettings || {}) },
      elements: rawScenes[0].elements || []
    };
    if (!scene.elements.find(el => el.id === 'comp-env-background' || el.isComponentParent)) {
       // Reemplazar o fusionar los componentes estructurales actualizados
       const structural = DEFAULT_ENVELOPE_ELEMENTS.filter(e => e.isComponentParent);
       const otherElements = scene.elements.filter(e => !e.id.startsWith('env-') && !e.id.startsWith('comp-env-'));
       scene.elements = [...structural, ...otherElements];
    }
    return [scene, ...rawScenes.slice(1)];
  }

  const existingEnv = rawScenes.find(s => s.isEnvelope || s.id === 'scene-envelope');
  const rest = rawScenes.filter(s => s !== existingEnv);

  let envScene = defaultEnv;
  if (existingEnv) {
    envScene = { 
      ...existingEnv, 
      isEnvelope: true, 
      name: 'Sobre ✉️', 
      envelopeSettings: { ...DEFAULT_ENVELOPE_SETTINGS, ...(existingEnv.envelopeSettings || {}) },
      elements: existingEnv.elements || []
    };
    if (!envScene.elements.find(el => el.id === 'comp-env-background' || el.isComponentParent)) {
       const structural = DEFAULT_ENVELOPE_ELEMENTS.filter(e => e.isComponentParent);
       const otherElements = envScene.elements.filter(e => !e.id.startsWith('env-') && !e.id.startsWith('comp-env-'));
       envScene.elements = [...structural, ...otherElements];
    }
  }

  return [envScene, ...rest];
};

interface FontOption {
  name: string;
  category: string;
  type: 'standard' | 'google' | 'custom';
  url?: string;
}

const INITIAL_FONTS: FontOption[] = [
  { name: 'Inter', category: 'Sans-Serif', type: 'standard' },
  { name: 'Roboto', category: 'Sans-Serif', type: 'standard' },
  { name: 'Montserrat', category: 'Modern Sans', type: 'google' },
  { name: 'Outfit', category: 'Modern Sans', type: 'google' },
  { name: 'Poppins', category: 'Clean Sans', type: 'google' },
  { name: 'Playfair Display', category: 'Elegante Serif', type: 'google' },
  { name: 'Cormorant Garamond', category: 'Lujosa Serif', type: 'google' },
  { name: 'Cinzel', category: 'Románica Serif', type: 'google' },
  { name: 'Dancing Script', category: 'Caligrafía', type: 'google' },
  { name: 'Great Vibes', category: 'Boda Script', type: 'google' },
  { name: 'Alex Brush', category: 'Caligrafía Fina', type: 'google' },
  { name: 'Pacifico', category: 'Script Divertida', type: 'google' },
];

const GOOGLE_FONTS_CATALOG: FontOption[] = [
  { name: 'Alex Brush', category: 'Boda & Evento', type: 'google' },
  { name: 'Allura', category: 'Caligrafía Elegante', type: 'google' },
  { name: 'Bodoni Moda', category: 'Lujo & Moda', type: 'google' },
  { name: 'Caveat', category: 'Manuscrita', type: 'google' },
  { name: 'Cinzel', category: 'Serif Clásica', type: 'google' },
  { name: 'Cormorant Garamond', category: 'Editorial Serif', type: 'google' },
  { name: 'Dancing Script', category: 'Script Romántica', type: 'google' },
  { name: 'Great Vibes', category: 'Script Ceremonia', type: 'google' },
  { name: 'Inter', category: 'Sans Moderna', type: 'google' },
  { name: 'Lora', category: 'Serif Editorial', type: 'google' },
  { name: 'Marcellus', category: 'Románica Titulares', type: 'google' },
  { name: 'Montserrat', category: 'Sans Geométrica', type: 'google' },
  { name: 'Outfit', category: 'Sans Minimalista', type: 'google' },
  { name: 'Parisienne', category: 'Vintage Script', type: 'google' },
  { name: 'Playfair Display', category: 'Serif Alta Costura', type: 'google' },
  { name: 'Poppins', category: 'Sans Redondeada', type: 'google' },
  { name: 'Prata', category: 'Serif Contraste', type: 'google' },
  { name: 'Sacramento', category: 'Retro Script', type: 'google' },
  { name: 'Satisfy', category: 'Caligrafía Manual', type: 'google' },
  { name: 'Tangerine', category: 'Caligrafía Formal', type: 'google' },
];

const loadFontIntoDOM = (fontName: string, isCustom = false, fontUrl?: string) => {
  if (!fontName || fontName === 'Inter' || fontName === 'Roboto' || fontName === 'sans-serif') return;

  if (isCustom && fontUrl) {
    const styleId = `custom-font-${fontName.replace(/\s+/g, '-').toLowerCase()}`;
    if (!document.getElementById(styleId)) {
      const styleEl = document.createElement('style');
      styleEl.id = styleId;
      styleEl.textContent = `@font-face { font-family: "${fontName}"; src: url("${fontUrl}"); font-display: swap; }`;
      document.head.appendChild(styleEl);
    }
  } else {
    const linkId = `google-font-${fontName.replace(/\s+/g, '-').toLowerCase()}`;
    if (!document.getElementById(linkId)) {
      const linkEl = document.createElement('link');
      linkEl.id = linkId;
      linkEl.rel = 'stylesheet';
      linkEl.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontName)}:ital,wght@0,300;0,400;0,600;0,700;1,400&display=swap`;
      document.head.appendChild(linkEl);
    }
  }
};

export default function InvitationDesigner() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'superadmin';

  const { id: eventId, invitationId } = useParams<{ id: string; invitationId: string }>();
  const navigate = useNavigate();

  if (eventId && invitationId) {
    return <InteractiveInvitationWrapper eventId={eventId} invitationId={invitationId} />;
  }

  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);

  // Scenes State
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [activeSceneId, setActiveSceneId] = useState<string | null>(null);

  // Timeline State (Escena: Entrada/Salida | Elemento: Animación dentro de la escena)
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [timelinePhase, setTimelinePhase] = useState<ScenePhaseKey>('enter');
  const [timelinePct, setTimelinePct] = useState(0);
  const [timelinePlaying, setTimelinePlaying] = useState(false);
  const [timelineDurationMs, setTimelineDurationMs] = useState(2000);

  useEffect(() => {
    if (!timelinePlaying) return;
    let rafId = 0;
    const start = performance.now() - (timelinePct / 100) * timelineDurationMs;
    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = ((elapsed % timelineDurationMs) / timelineDurationMs) * 100;
      setTimelinePct(Math.round(pct));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [timelinePlaying, timelineDurationMs]);
  
  // UI Panels State
  const [activeLeftSection, setActiveLeftSection] = useState<'layers' | 'scenes' | 'envelope'>('layers');
  const [scenesPanelHeight, setScenesPanelHeight] = useState(250);
  const [isResizingScenes, setIsResizingScenes] = useState(false);
  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);
  const [editingSceneName, setEditingSceneName] = useState('');
  // Fonts state
  const [availableFonts, setAvailableFonts] = useState<FontOption[]>(INITIAL_FONTS);
  const [showFontModal, setShowFontModal] = useState(false);
  const [showThreeDModal, setShowThreeDModal] = useState(false);
  const [showVideoEditorModal, setShowVideoEditorModal] = useState(false);
  const [threeDModalTab, setThreeDModalTab] = useState<'object' | 'pivot'>('object');
  const [fontModalTab, setFontModalTab] = useState<'google' | 'upload'>('google');
  const [googleFontSearch, setGoogleFontSearch] = useState('');
  const [fontPreviewText, setFontPreviewText] = useState('');

  const handleSelectGoogleFont = (fontName: string) => {
    loadFontIntoDOM(fontName);
    setAvailableFonts((prev) => {
      if (prev.some((f) => f.name === fontName)) return prev;
      return [{ name: fontName, category: 'Google Font', type: 'google' }, ...prev];
    });
    if (selectedElementId) {
      updateSelectedElement('fontFamily', fontName);
    }
    setShowFontModal(false);
  };

  const handleFileUploadFont = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fontName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
    const blobUrl = URL.createObjectURL(file);

    loadFontIntoDOM(fontName, true, blobUrl);

    const newFont: FontOption = {
      name: fontName,
      category: 'Cargada desde Archivo',
      type: 'custom',
      url: blobUrl,
    };

    setAvailableFonts((prev) => {
      if (prev.some((f) => f.name === fontName)) return prev;
      return [newFont, ...prev];
    });

    if (selectedElementId) {
      updateSelectedElement('fontFamily', fontName);
    }

    setShowFontModal(false);
  };

const DB_FIELDS = [
  // Cuenta Regresiva / Countdown
  { key: 'dias_restantes', label: 'Días Restantes', icon: '⏳', description: 'Días faltantes para el evento', category: 'countdown' },
  { key: 'horas_restantes', label: 'Horas Restantes', icon: '⏰', description: 'Horas faltantes para el evento', category: 'countdown' },
  { key: 'minutos_restantes', label: 'Minutos Restantes', icon: '⏱️', description: 'Minutos faltantes para el evento', category: 'countdown' },
  { key: 'segundos_restantes', label: 'Segundos Restantes', icon: '⚡', description: 'Segundos faltantes en tiempo real', category: 'countdown' },
  { key: 'fecha_evento', label: 'Fecha del Evento', icon: '📅', description: 'Fecha objetivo del contador / evento', category: 'countdown' },
  { key: 'hora_evento', label: 'Hora del Evento', icon: '🕒', description: 'Hora de inicio programada', category: 'countdown' },

  // RSVP / Confirmación
  { key: 'nombre_invitado', label: 'Nombre del Invitado', icon: '👤', description: 'Nombre completo o de familia', category: 'rsvp' },
  { key: 'pases_asignados', label: 'Pases Asignados', icon: '🎟️', description: 'Número de pases autorizados', category: 'rsvp' },
  { key: 'confirmacion_status', label: 'Estado RSVP', icon: '✅', description: 'Estado actual (Confirmado / Pendiente)', category: 'rsvp' },
  { key: 'adultos_confirmados', label: 'Adultos Confirmados', icon: '👥', description: 'Cantidad de adultos confirmados', category: 'rsvp' },
  { key: 'ninos_confirmados', label: 'Niños Confirmados', icon: '🧒', description: 'Cantidad de niños confirmados', category: 'rsvp' },

  // Mesa de Regalos / Datos Bancarios
  { key: 'banco_nombre', label: 'Nombre del Banco', icon: '🏦', description: 'Banco para transferencia (ej: BBVA)', category: 'gift' },
  { key: 'clabe_interbancaria', label: 'CLABE Interbancaria', icon: '💳', description: 'CLABE a 18 dígitos', category: 'gift' },
  { key: 'titular_cuenta', label: 'Titular de Cuenta', icon: '✒️', description: 'Nombre del titular bancario', category: 'gift' },
  { key: 'tienda_regalos_url', label: 'Enlace Mesa de Regalos', icon: '🎁', description: 'URL de tiendas en línea', category: 'gift' },

  // Ubicación / Mapa
  { key: 'lugar_evento', label: 'Lugar del Evento', icon: '📍', description: 'Salón o recinto de recepción', category: 'map' },
  { key: 'direccion_evento', label: 'Dirección Física', icon: '🗺️', description: 'Dirección completa del evento', category: 'map' },
  { key: 'mapa_url', label: 'Enlace GPS Maps/Waze', icon: '🧭', description: 'Enlace de navegación GPS', category: 'map' },

  // General / Evento
  { key: 'nombre_evento', label: 'Nombre del Evento', icon: '🎉', description: 'Título principal del evento', category: 'general' },
  { key: 'mesa', label: 'Mesa de Recepción', icon: '🍽️', description: 'Número o nombre de mesa', category: 'general' },
  { key: 'anfitriones', label: 'Anfitriones', icon: '👑', description: 'Nombres de los anfitriones', category: 'general' },
  { key: 'codigo_qr', label: 'Código QR del Pase', icon: '📱', description: 'Código QR de acceso', category: 'general' },
];

  // Studio UI states
  const [showDbInspectorPopover, setShowDbInspectorPopover] = useState(false);
  const [dbSearchQuery, setDbSearchQuery] = useState('');
  const [isWidgetModalOpen, setIsWidgetModalOpen] = useState(false);
  const [widgetModalType, setWidgetModalType] = useState<'map' | 'rsvp' | 'menu' | 'countdown' | 'gift' | 'custom'>('map');
  const [widgetModalTitle, setWidgetModalTitle] = useState('');
  const [activeLeftTab, setActiveLeftTab] = useState<'layers' | 'text' | 'media' | 'widgets'>('layers');
  const [widgetSavedId, setWidgetSavedId] = useState<string | null>(null);
  const [savedWidgets, setSavedWidgets] = useState<any[]>([]);
  const [loadingWidgets, setLoadingWidgets] = useState(false);
  const [isSavingWidgetTemplate, setIsSavingWidgetTemplate] = useState(false);
  const [widgetOverwriteModal, setWidgetOverwriteModal] = useState<{
    isOpen: boolean;
    targetEl: CanvasElement;
    targetType: string;
    targetTitle: string;
    existingWidget: any;
  } | null>(null);

  const [inspectorTab, setInspectorTab] = useState<'design' | 'animation'>('design');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    content: true,
    threeD: true,
    transform: false,
    imageFit: false,
    mask: false,
    typography: false,
    wordart: false,
    container: false,
  });

  const toggleSection = (section: string) => {
    setOpenSections((prev: Record<string, boolean>) => {
      const isAlreadyOpen = !!prev[section];
      return {
        content: false,
        transform: false,
        imageFit: false,
        mask: false,
        typography: false,
        wordart: false,
        container: false,
        [section]: !isAlreadyOpen,
      };
    });
  };
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [selectedElementIds, setSelectedElementIds] = useState<string[]>([]);

  // Función para manejar selección (sencilla o múltiple con Shift/Ctrl)
  const handleSelectElement = (id: string | null, isMulti = false) => {
    if (!id) {
      setSelectedElementId(null);
      setSelectedElementIds([]);
      return;
    }

    if (isMulti) {
      setSelectedElementIds((prev) => {
        const exists = prev.includes(id);
        let updated: string[];
        if (exists) {
          updated = prev.filter((i) => i !== id);
        } else {
          updated = [...prev, id];
        }
        setSelectedElementId(updated.length > 0 ? updated[updated.length - 1] : null);
        return updated;
      });
    } else {
      setSelectedElementId(id);
      setSelectedElementIds([id]);
    }
  };

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroupCollapse = (groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  // Función para Agrupar capas seleccionadas
  const handleGroupSelected = () => {
    if (selectedElementIds.length < 2) return;
    const newGroupId = `group-${Date.now()}`;
    const groupName = `Grupo (${selectedElementIds.length} capas)`;
    pushHistorySnapshot(
      elements.map((el) =>
        selectedElementIds.includes(el.id)
          ? { ...el, groupId: newGroupId, groupName }
          : el
      )
    );
  };

  // Función para Desagrupar
  const handleUngroupSelected = (groupIdToUngroup?: string) => {
    const targetGroupId =
      groupIdToUngroup ||
      (selectedElementId
        ? elements.find((el) => el.id === selectedElementId)?.groupId
        : undefined);

    if (!targetGroupId) return;

    pushHistorySnapshot(
      elements.map((el) =>
        el.groupId === targetGroupId ? { ...el, groupId: undefined, groupName: undefined } : el
      )
    );
  };
  const [zoom, setZoom] = useState(30);
  const [zoomInputText, setZoomInputText] = useState('30');
  const [isPlaying, setIsPlaying] = useState(false);
  const [timelineTime, setTimelineTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(10);
  const [isTimelineExpanded, setIsTimelineExpanded] = useState(false);
  const [showStyleMenu, setShowStyleMenu] = useState(false);

  useEffect(() => {
    setZoomInputText(String(zoom));
  }, [zoom]);

  const handleZoomInputCommit = (valStr: string) => {
    const parsed = parseInt(valStr.replace(/\D/g, ''), 10);
    if (!isNaN(parsed)) {
      const clamped = Math.min(200, Math.max(10, parsed));
      setZoom(clamped);
      setZoomInputText(String(clamped));
    } else {
      setZoomInputText(String(zoom));
    }
  };

  const mainContainerRef = useRef<HTMLDivElement>(null);
  const stageCanvasRef = useRef<HTMLDivElement>(null);

  const handleFitToScreen = () => {
    if (!mainContainerRef.current) {
      setZoom(30);
      return;
    }
    const paddingX = 64;
    const paddingY = 64;
    const availWidth = Math.max(100, mainContainerRef.current.clientWidth - paddingX);
    const availHeight = Math.max(100, mainContainerRef.current.clientHeight - paddingY);

    const scaleX = availWidth / 1080;
    const scaleY = availHeight / 1920;
    const fitScale = Math.min(scaleX, scaleY);

    const calculatedZoom = Math.floor(fitScale * 100);
    const finalZoom = Math.min(200, Math.max(10, calculatedZoom));
    setZoom(finalZoom);

    // Resetear posición de scroll al encajar en pantalla
    if (mainContainerRef.current) {
      mainContainerRef.current.scrollTop = 0;
      mainContainerRef.current.scrollLeft = 0;
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      handleFitToScreen();
    }, 100);
    window.addEventListener('resize', handleFitToScreen);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleFitToScreen);
    };
  }, []);

  // Initial Elements State
  const [elements, setElements] = useState<CanvasElement[]>([
    {
      id: 'el-title-1',
      type: 'text',
      content: '¡Nos Casamos!',
      x: 90,
      y: 240,
      width: 900,
      height: 150,
      fontSize: 84,
      fontWeight: 'bold',
      color: '#2B2D42',
      textAlign: 'center',
      animation: 'slideUp',
      visible: true,
      locked: false,
    },
    {
      id: 'el-sub-1',
      type: 'text',
      content: 'Acompañanos a celebrar nuestro gran día',
      x: 60,
      y: 420,
      width: 960,
      height: 120,
      fontSize: 42,
      color: '#8D99AE',
      textAlign: 'center',
      animation: 'fade',
      visible: true,
      locked: false,
    },
    {
      id: 'el-widget-rsvp',
      type: 'button',
      content: 'Confirmar Asistencia (RSVP)',
      x: 140,
      y: 1500,
      width: 800,
      height: 140,
      fontSize: 42,
      fontWeight: 'bold',
      color: '#FFFFFF',
      backgroundColor: '#E07A5F',
      borderRadius: 36,
      textAlign: 'center',
      animation: 'zoomIn',
      visible: true,
      locked: false,
    },
  ]);

  // Historial de cambios para función Deshacer (Undo) y Rehacer (Redo) - Máximo 15 acciones
  const [historyStack, setHistoryStack] = useState<CanvasElement[][]>([]);
  const [redoStack, setRedoStack] = useState<CanvasElement[][]>([]);

  // Función para guardar snapshot en el historial antes de modificar
  const pushHistorySnapshot = (newElements: CanvasElement[]) => {
    setHistoryStack((prev) => {
      const updated = [...prev, elements];
      // Limitar historial a los últimos 15 pasos
      if (updated.length > 15) return updated.slice(updated.length - 15);
      return updated;
    });
    setRedoStack([]); // Al realizar una nueva acción se limpia la pila de rehacer
    setElements(newElements);
    setHasUnsavedChanges(true);
  };

  // Función Deshacer (Undo)
  const handleUndo = () => {
    if (historyStack.length === 0) return;
    const lastSnapshot = historyStack[historyStack.length - 1];
    setRedoStack((prev) => {
      const updated = [...prev, elements];
      if (updated.length > 15) return updated.slice(updated.length - 15);
      return updated;
    });
    setElements(lastSnapshot);
    setHistoryStack((prev) => prev.slice(0, prev.length - 1));
    setHasUnsavedChanges(true);
  };

  // Función Rehacer (Redo)
  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    setHistoryStack((prev) => {
      const updated = [...prev, elements];
      if (updated.length > 15) return updated.slice(updated.length - 15);
      return updated;
    });
    setElements(nextSnapshot);
    setRedoStack((prev) => prev.slice(0, prev.length - 1));
    setHasUnsavedChanges(true);
  };

  // Listener para atajos de teclado globales (Ctrl+Z: Deshacer, Ctrl+Y / Ctrl+Shift+Z: Rehacer, Ctrl+G: Agrupar, Ctrl+Shift+G: Desagrupar)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignorar si se está escribiendo dentro de un input o textarea editable
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      const isCmdOrCtrl = e.ctrlKey || e.metaKey;
      const keyLower = e.key.toLowerCase();

      // Ctrl + Shift + Z / Cmd + Shift + Z o Ctrl + Y (Rehacer)
      if ((isCmdOrCtrl && e.shiftKey && keyLower === 'z') || (isCmdOrCtrl && keyLower === 'y')) {
        e.preventDefault();
        handleRedo();
      }
      // Ctrl + Z / Cmd + Z (Deshacer)
      else if (isCmdOrCtrl && keyLower === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }

      // Ctrl + Shift + G / Cmd + Shift + G (Desagrupar)
      if (isCmdOrCtrl && e.shiftKey && keyLower === 'g') {
        e.preventDefault();
        handleUngroupSelected();
      }
      // Ctrl + G / Cmd + G (Agrupar)
      else if (isCmdOrCtrl && !e.shiftKey && keyLower === 'g') {
        e.preventDefault();
        handleGroupSelected();
      }

      // Flechas de dirección: Mover elementos (1px por defecto, 10px con Shift)
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(keyLower)) {
        const targetIds = selectedElementIds.length > 0 ? selectedElementIds : selectedElementId ? [selectedElementId] : [];
        if (targetIds.length > 0) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          let deltaX = 0;
          let deltaY = 0;

          if (keyLower === 'arrowup') deltaY = -step;
          if (keyLower === 'arrowdown') deltaY = step;
          if (keyLower === 'arrowleft') deltaX = -step;
          if (keyLower === 'arrowright') deltaX = step;

          setElements((prev) => {
            let updated = [...prev];
            targetIds.forEach((id) => {
              const targetEl = getSelectedElementRecursive(updated, id);
              if (targetEl && !isElementTransformLocked(targetEl)) {
                updated = updateElementRecursive(updated, id, {
                  x: Math.round(targetEl.x + deltaX),
                  y: Math.round(targetEl.y + deltaY),
                });
              }
            });
            return updated;
          });
          setHasUnsavedChanges(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [elements, historyStack, redoStack, selectedElementIds, selectedElementId]);

  // Handle Scenes Resizer
  useEffect(() => {
    if (!isResizingScenes) return;

    const handlePointerMove = (e: PointerEvent) => {
      // Calcular nueva altura basada en la distancia del ratón a la parte inferior de la ventana
      const newHeight = window.innerHeight - e.clientY - 90;
      setScenesPanelHeight(Math.max(100, Math.min(newHeight, 500)));
    };

    const handlePointerUp = () => {
      setIsResizingScenes(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizingScenes]);

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  useEffect(() => {
    if (!eventId || !invitationId) return;
    setLoading(true);

    Promise.all([
      api.get(`/events/${eventId}`),
      api.get(`/invitations/${invitationId}`).catch(() => null),
    ])
      .then(([evRes, invRes]) => {
        setEvent(evRes.data.data || evRes.data);
        if (invRes) {
          const invData = invRes.data.data || invRes.data;
          setInvitation(invData);
          if (invData.content) {
            const raw = invData.content.scenes && invData.content.scenes.length > 0
              ? invData.content.scenes
              : invData.content.elements
              ? [{ id: 'scene-1', name: 'Escena 01', elements: invData.content.elements }]
              : [];
            
            const processedScenes = ensureEnvelopeScene(raw);
            setScenes(processedScenes);

            const activeId = invData.content.activeSceneId && processedScenes.some((s: Scene) => s.id === invData.content.activeSceneId)
              ? invData.content.activeSceneId
              : processedScenes[0].id;
            
            setActiveSceneId(activeId);
            setElements(processedScenes.find((s: Scene) => s.id === activeId)?.elements || []);
          }
        }
      })
      .finally(() => {
        setLoading(false);
        setHasUnsavedChanges(false);
      });
  }, [eventId, invitationId]);

  const handleBackClick = () => {
    if (hasUnsavedChanges) {
      setShowUnsavedModal(true);
    } else {
      navigate(`/events/${eventId}/config?tab=INVITACION`);
    }
  };

  const handleConfirmExit = () => {
    setShowUnsavedModal(false);
    navigate(`/events/${eventId}/config?tab=INVITACION`);
  };

  const handleSave = async () => {
    if (!invitationId) return;
    setSaving(true);

    setSelectedElementId(null);
    setSelectedElementIds([]);

    // Sync current elements to the active scene before saving
    let updatedScenes = scenes;
    if (activeSceneId) {
      updatedScenes = scenes.map((s) => (s.id === activeSceneId ? { ...s, elements } : s));
    }

    let previewUrl: string | undefined = invitation?.content?.preview;
    
    const originalSceneId = activeSceneId;
    const sceneToPreview = updatedScenes.find((s) => !s.isEnvelope) || updatedScenes[0];
    const needsSwitchForPreview = sceneToPreview && sceneToPreview.id !== originalSceneId;

    if (needsSwitchForPreview) {
      flushSync(() => {
        setScenes(updatedScenes);
        setActiveSceneId(sceneToPreview.id);
        setElements(sceneToPreview.elements);
        setZoom(100);
      });
    } else {
      flushSync(() => {
        setScenes(updatedScenes);
        setZoom(100);
      });
    }

    if (stageCanvasRef.current) {
      try {
        const stageNode = stageCanvasRef.current;

        // Wait long enough for React to render Escena 1 and the browser to reflow the zoom.
        await new Promise((r) => setTimeout(r, 600));

        const canvas = await html2canvas(stageNode, {
          scale: 0.2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#FFFFFF',
          logging: false,
          ignoreElements: (element) => element.classList.contains('outline-pink-500'),
        });

        previewUrl = canvas.toDataURL('image/jpeg', 0.5);

      } catch (err) {
        console.error('Error generando vista previa:', err);
      } finally {
        // Restaurar SIEMPRE la escena activa original (ej. Sobre) y sus elementos
        if (needsSwitchForPreview) {
          const origSceneObj = updatedScenes.find((s) => s.id === originalSceneId);
          const origElements = origSceneObj ? origSceneObj.elements : elements;
          flushSync(() => {
            setScenes(updatedScenes);
            setActiveSceneId(originalSceneId);
            setElements(origElements);
          });
        }
        setTimeout(() => {
          handleFitToScreen();
        }, 100);
      }
    }

    try {
      // Ensure CSRF token is fresh before saving to avoid CSRF token mismatch on long sessions
      await api.get('/sanctum/csrf-cookie').catch(() => {});

      const activeSceneObj = updatedScenes.find((s) => s.id === originalSceneId);

      await api.put(`/invitations/${invitationId}`, {
        content: {
          scenes: updatedScenes,
          activeSceneId: originalSceneId,
          elements: activeSceneObj ? activeSceneObj.elements : elements,
          preview: previewUrl,
        },
      });
      setSavedSuccess(true);
      setHasUnsavedChanges(false);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (err: any) {
      alert('Error al guardar los cambios del diseñador: ' + (err.response?.data?.message || err.message));
      console.error('Save error details:', err.response || err);
    } finally {
      setSaving(false);
    }
  };

  // Scene Management Functions
  const handleSwitchScene = (sceneId: string) => {
    if (sceneId === activeSceneId) return;

    // Sync current elements to current active scene
    setScenes((prev) => prev.map((s) => (s.id === activeSceneId ? { ...s, elements } : s)));

    // Load new scene
    setScenes((currentScenes) => {
      const newScene = currentScenes.find((s) => s.id === sceneId);
      if (newScene) {
        setActiveSceneId(sceneId);
        setElements(newScene.elements);
        setHistoryStack([]);
        setRedoStack([]);
        setSelectedElementId(null);
        setSelectedElementIds([]);
      }
      return currentScenes;
    });
  };

  const handleAddScene = () => {
    // Sync current first
    setScenes((prev) => prev.map((s) => (s.id === activeSceneId ? { ...s, elements } : s)));
    
    setScenes((currentScenes) => {
      const sceneCount = currentScenes.length;
      const newSceneId = `scene-${Date.now()}`;
      const newScene: Scene = {
        id: newSceneId,
        name: `Escena ${String(sceneCount + 1).padStart(2, '0')}`,
        elements: [],
      };
      
      const newScenesList = [...currentScenes, newScene];
      
      // Auto-switch to new scene
      setActiveSceneId(newSceneId);
      setElements([]);
      setHistoryStack([]);
      setRedoStack([]);
      setSelectedElementId(null);
      setSelectedElementIds([]);
      
      return newScenesList;
    });
  };

  const handleDeleteScene = (sceneId: string) => {
    const targetScene = scenes.find((s) => s.id === sceneId);
    if (targetScene?.isEnvelope || sceneId === scenes[0]?.id) {
      alert("La escena 'Sobre ✉️' es obligatoria para la portada y no se puede eliminar.");
      return;
    }

    if (scenes.length <= 2) {
      alert("Debes conservar al menos una escena de contenido además del Sobre.");
      return;
    }
    
    const confirmDelete = window.confirm("¿Estás seguro de que deseas eliminar esta escena?");
    if (!confirmDelete) return;

    setScenes((prev) => {
      const filtered = prev.filter((s) => s.id !== sceneId);
      if (activeSceneId === sceneId) {
        const fallback = filtered[0];
        setActiveSceneId(fallback.id);
        setElements(fallback.elements);
        setHistoryStack([]);
        setRedoStack([]);
        setSelectedElementId(null);
        setSelectedElementIds([]);
      }
      return filtered;
    });
  };

  const handleMoveSceneUp = (index: number) => {
    // La escena 0 (Sobre) no se puede mover, ni otra escena puede subirse a la posición 0
    if (index <= 1) return;
    setScenes((prev) => {
      const next = [...prev];
      const temp = next[index - 1];
      next[index - 1] = next[index];
      next[index] = temp;
      return next;
    });
  };

  const handleMoveSceneDown = (index: number) => {
    // La escena 0 (Sobre) no se puede mover hacia abajo
    if (index === 0 || index === scenes.length - 1) return;
    setScenes((prev) => {
      const next = [...prev];
      const temp = next[index + 1];
      next[index + 1] = next[index];
      next[index] = temp;
      return next;
    });
  };

  const handleRenameScene = (sceneId: string, newName: string) => {
    setScenes((prev) => prev.map((s) => (s.id === sceneId ? { ...s, name: newName || s.name } : s)));
    setEditingSceneId(null);
  };

  const handleAddText = (type: 'title' | 'subtitle' | 'paragraph') => {
    const selectedComp = elements.find(el => el.id === selectedElementId && el.isComponentParent);

    const newChild: CanvasElement = {
      id: `el-text-${Date.now()}`,
      type: 'text',
      content: type === 'title' ? 'Título Principal' : type === 'subtitle' ? 'Subtítulo Elegante' : 'Párrafo de Texto',
      x: 20,
      y: 20,
      width: selectedComp ? Math.max(100, selectedComp.width - 40) : 750,
      height: type === 'title' ? 120 : type === 'subtitle' ? 60 : 40,
      fontSize: type === 'title' ? 48 : type === 'subtitle' ? 24 : 18,
      fontWeight: type === 'title' ? 'bold' : 'normal',
      color: 'var(--text-main)',
      textAlign: 'center',
      parentComponentId: selectedComp?.id,
    };

    if (selectedComp && activeScene?.isEnvelope) {
      const updatedElements = elements.map(el => {
        if (el.id === selectedComp.id) {
          return {
            ...el,
            children: [...(el.children || []), newChild]
          };
        }
        return el;
      });
      pushHistorySnapshot(updatedElements);
      setSelectedElementId(newChild.id);
      setSelectedElementIds([newChild.id]);
      return;
    }

    const newEl: CanvasElement = {
      ...newChild,
      x: 150,
      y: 400 + elements.length * 70,
    };
    pushHistorySnapshot([newEl, ...elements]);
    setSelectedElementId(newEl.id);
    setSelectedElementIds([newEl.id]);
  };

  const handleAddElementType = (elementType: 'component' | 'text' | 'image' | 'video' | 'shape' | '3d' | 'button' | 'audio' | 'complement') => {
    const defaultLabels: Record<string, string> = {
      component: 'Nuevo Componente',
      text: 'Nuevo Texto',
      image: '',
      video: '',
      shape: 'Figura geométrica',
      '3d': 'Modelo 3D Interactivo',
      button: 'Botón Interactivo',
      audio: 'Música de Fondo',
      complement: 'Widget Universal',
    };

    const selectedComp = elements.find(el => el.id === selectedElementId && el.isComponentParent);

    if (elementType === 'component') {
      const newComponent: CanvasElement = {
        id: `el-component-${Date.now()}`,
        type: 'component',
        content: 'Nuevo Componente',
        componentName: 'Nuevo Componente',
        isComponentParent: true,
        children: [],
        clipContent: true,
        x: 180,
        y: 200 + elements.length * 50,
        width: 400,
        height: 300,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        borderStyle: 'dashed',
        borderRadius: 8,
        visible: true,
        locked: false,
        animIn: 'none',
        animInType: 'none',
        animIdle: 'none',
        animOut: 'none',
        animOutType: 'none',
      };

      pushHistorySnapshot([newComponent, ...elements]);
      setSelectedElementId(newComponent.id);
      setSelectedElementIds([newComponent.id]);
      return;
    }

    const defaultWidth = elementType === 'image'
      ? (selectedComp ? Math.min(250, selectedComp.width - 20) : 350)
      : elementType === 'shape' || elementType === 'video'
      ? 200
      : elementType === '3d'
      ? 350
      : elementType === 'complement'
      ? 350
      : elementType === 'text'
      ? (selectedComp ? Math.min(250, selectedComp.width - 20) : 400)
      : 250;

    const defaultHeight = elementType === 'image'
      ? 200
      : elementType === 'shape' || elementType === 'video'
      ? 200
      : elementType === '3d'
      ? 350
      : elementType === 'complement'
      ? 140
      : elementType === 'text'
      ? 60
      : 80;

    const newChild: CanvasElement = {
      id: `el-${elementType}-${Date.now()}`,
      type: elementType,
      content: defaultLabels[elementType] || 'Nuevo Elemento',
      x: 10,
      y: 10,
      width: defaultWidth,
      height: defaultHeight,
      keepAspectRatio: elementType === 'image' ? true : undefined,
      fontSize: elementType === 'text' ? 32 : undefined,
      color: 'var(--text-main)',
      backgroundColor: elementType === 'shape' ? 'var(--primary-accent-light)' : undefined,
      borderRadius: elementType === 'shape' ? 16 : undefined,
      textAlign: 'center',
      visible: true,
      locked: false,
      parentComponentId: selectedComp?.id,
      animIn: 'none',
      animInType: 'none',
      animIdle: 'none',
      animOut: 'none',
      animOutType: 'none',
    };

    if (selectedComp) {
      const updatedElements = elements.map(el => {
        if (el.id === selectedComp.id) {
          return {
            ...el,
            children: [...(el.children || []), newChild]
          };
        }
        return el;
      });
      pushHistorySnapshot(updatedElements);
      setSelectedElementId(newChild.id);
      setSelectedElementIds([newChild.id]);
      return;
    }

    const newEl: CanvasElement = {
      ...newChild,
      x: 180,
      y: 350 + elements.length * 80,
    };

    pushHistorySnapshot([newEl, ...elements]);
    setSelectedElementId(newEl.id);
    setSelectedElementIds([newEl.id]);
  };

  const toggleElementVisibility = (id: string) => {
    setElements(
      elements.map((el) => (el.id === id ? { ...el, visible: el.visible === false ? true : false } : el))
    );
    setHasUnsavedChanges(true);
  };

  const toggleElementLock = (id: string) => {
    setElements(
      elements.map((el) => (el.id === id ? { ...el, locked: !el.locked } : el))
    );
    setHasUnsavedChanges(true);
  };

  const handleMoveComponentChildUp = (parentId: string, childId: string) => {
    setElements((prev) =>
      prev.map((el) => {
        if (el.id === parentId && el.children) {
          const idx = el.children.findIndex((c) => c.id === childId);
          if (idx <= 0) return el;
          const nextChildren = [...el.children];
          const temp = nextChildren[idx];
          nextChildren[idx] = nextChildren[idx - 1];
          nextChildren[idx - 1] = temp;
          return { ...el, children: nextChildren };
        }
        return el;
      })
    );
    setHasUnsavedChanges(true);
  };

  const handleMoveComponentChildDown = (parentId: string, childId: string) => {
    setElements((prev) =>
      prev.map((el) => {
        if (el.id === parentId && el.children) {
          const idx = el.children.findIndex((c) => c.id === childId);
          if (idx < 0 || idx >= el.children.length - 1) return el;
          const nextChildren = [...el.children];
          const temp = nextChildren[idx];
          nextChildren[idx] = nextChildren[idx + 1];
          nextChildren[idx + 1] = temp;
          return { ...el, children: nextChildren };
        }
        return el;
      })
    );
    setHasUnsavedChanges(true);
  };

  const toggleComponentChildVisibility = (parentId: string, childId: string) => {
    setElements((prev) =>
      prev.map((el) => {
        if (el.id === parentId && el.children) {
          return {
            ...el,
            children: el.children.map((c) =>
              c.id === childId ? { ...c, visible: c.visible === false ? true : false } : c
            ),
          };
        }
        return el;
      })
    );
    setHasUnsavedChanges(true);
  };

  const handleAddWidget = (widgetType: string, label: string) => {
    const parentId = `widget-group-${Date.now()}`;
    const childId = `el-widget-${Date.now()}`;

    const childEl: CanvasElement = {
      id: childId,
      type: 'complement',
      widgetType: widgetType,
      isWidget: true,
      content: label,
      componentName: label,
      x: 0,
      y: 0,
      width: 300,
      height: 220,
      fontSize: 14,
      fontWeight: 'bold',
      color: '#FFFFFF',
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
      borderRadius: 16,
      textAlign: 'center',
      visible: true,
      locked: false,
    };

    const parentEl: CanvasElement = {
      id: parentId,
      isComponentParent: true,
      isWidget: true,
      widgetType: widgetType,
      componentName: `Widget ${label}`,
      content: label,
      x: 40,
      y: 360,
      width: 300,
      height: 220,
      visible: true,
      locked: false,
      clipContent: true,
      children: [childEl],
    };

    pushHistorySnapshot([parentEl, ...elements]);
    setSelectedElementId(childEl.id);
    setSelectedElementIds([childEl.id]);
  };

  const handleDuplicateElement = (id: string) => {
    let duplicatedNewId: string | null = null;

    const cloneWithNewId = (el: CanvasElement): CanvasElement => {
      const newId = `el-${el.type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      if (!duplicatedNewId) duplicatedNewId = newId;

      return {
        ...el,
        id: newId,
        x: el.x + 20,
        y: el.y + 20,
        children: el.children ? el.children.map((child) => cloneWithNewId(child)) : undefined,
      };
    };

    const duplicateRecursive = (elList: CanvasElement[]): CanvasElement[] => {
      const result: CanvasElement[] = [];
      for (const el of elList) {
        result.push(el);
        if (el.id === id) {
          result.push(cloneWithNewId(el));
        } else if (el.children && el.children.length > 0) {
          const updatedChildren = duplicateRecursive(el.children);
          result[result.length - 1] = { ...el, children: updatedChildren };
        }
      }
      return result;
    };

    const nextElements = duplicateRecursive(elements);
    pushHistorySnapshot(nextElements);

    if (duplicatedNewId) {
      setSelectedElementId(duplicatedNewId);
      setSelectedElementIds([duplicatedNewId]);
    }
  };

  const handleDeleteElement = (id: string) => {
    const deleteRecursive = (elList: CanvasElement[]): CanvasElement[] => {
      return elList
        .filter((el) => el.id !== id)
        .map((el) => {
          if (el.children && el.children.length > 0) {
            return { ...el, children: deleteRecursive(el.children) };
          }
          return el;
        });
    };

    pushHistorySnapshot(deleteRecursive(elements));
    if (selectedElementId === id) setSelectedElementId(null);
  };

  const handleDeleteGroup = (groupId: string) => {
    pushHistorySnapshot(elements.filter((el) => el.groupId !== groupId));
    setSelectedElementId(null);
    setSelectedElementIds([]);
  };

  const toggleGroupVisibility = (groupId: string) => {
    const groupItems = elements.filter((el) => el.groupId === groupId);
    const areAllHidden = groupItems.every((el) => el.visible === false);

    setElements((prev) =>
      prev.map((el) => (el.groupId === groupId ? { ...el, visible: areAllHidden ? true : false } : el))
    );
    setHasUnsavedChanges(true);
  };

  const handleMoveGroupUp = (groupId: string) => {
    // Encuentra el primer índice de un elemento del grupo
    const firstIdx = elements.findIndex((el) => el.groupId === groupId);
    if (firstIdx <= 0) return;

    // Elementos del grupo y elementos fuera
    const groupItems = elements.filter((el) => el.groupId === groupId);
    const otherItems = elements.filter((el) => el.groupId !== groupId);

    // Insertar el bloque del grupo una posición más arriba en el orden general
    const prevItemIdx = firstIdx - 1;
    const targetIdx = Math.max(0, prevItemIdx);

    const newElements = [...elements.filter((el) => el.groupId !== groupId)];
    newElements.splice(targetIdx, 0, ...groupItems);

    setElements(newElements);
    setHasUnsavedChanges(true);
  };

  const handleMoveGroupDown = (groupId: string) => {
    const groupIndices = elements
      .map((el, idx) => (el.groupId === groupId ? idx : -1))
      .filter((idx) => idx !== -1);

    if (groupIndices.length === 0) return;
    const lastIdx = groupIndices[groupIndices.length - 1];
    if (lastIdx >= elements.length - 1) return;

    const groupItems = elements.filter((el) => el.groupId === groupId);
    const nextItemIdx = lastIdx + 1;

    const newElements = [...elements.filter((el) => el.groupId !== groupId)];
    const insertPosition = Math.min(newElements.length, nextItemIdx - groupItems.length + 1);
    newElements.splice(insertPosition, 0, ...groupItems);

    setElements(newElements);
    setHasUnsavedChanges(true);
  };

  const handleMoveLayerUp = (index: number) => {
    if (index <= 0) return;
    const targetEl = elements[index];
    if (targetEl && targetEl.groupId) {
      handleMoveGroupUp(targetEl.groupId);
      return;
    }
    // Si el elemento inmediatamente superior pertenece a un grupo, saltar todo el grupo
    const prevEl = elements[index - 1];
    if (prevEl && prevEl.groupId) {
      const prevGroupId = prevEl.groupId;
      const groupFirstIdx = elements.findIndex((el) => el.groupId === prevGroupId);
      const targetPos = Math.max(0, groupFirstIdx);
      
      const newElements = elements.filter((_, i) => i !== index);
      newElements.splice(targetPos, 0, targetEl);
      setElements(newElements);
      setHasUnsavedChanges(true);
      return;
    }

    const newElements = [...elements];
    const temp = newElements[index];
    newElements[index] = newElements[index - 1];
    newElements[index - 1] = temp;
    setElements(newElements);
    setHasUnsavedChanges(true);
  };

  const handleMoveLayerDown = (index: number) => {
    if (index >= elements.length - 1) return;
    const targetEl = elements[index];
    if (targetEl && targetEl.groupId) {
      handleMoveGroupDown(targetEl.groupId);
      return;
    }
    // Si el elemento inmediatamente inferior pertenece a un grupo, saltar todo el grupo
    const nextEl = elements[index + 1];
    if (nextEl && nextEl.groupId) {
      const nextGroupId = nextEl.groupId;
      const groupIndices = elements
        .map((el, i) => (el.groupId === nextGroupId ? i : -1))
        .filter((i) => i !== -1);
      const groupLastIdx = groupIndices[groupIndices.length - 1];
      const targetPos = Math.min(elements.length - 1, groupLastIdx);

      const newElements = elements.filter((_, i) => i !== index);
      newElements.splice(targetPos, 0, targetEl);
      setElements(newElements);
      setHasUnsavedChanges(true);
      return;
    }

    const newElements = [...elements];
    const temp = newElements[index];
    newElements[index] = newElements[index + 1];
    newElements[index + 1] = temp;
    setElements(newElements);
    setHasUnsavedChanges(true);
  };

  // Drag & Transform interactive state
  const [dragState, setDragState] = useState<{
    mode: 'move' | 'resize' | 'rotate' | null;
    handle?: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
    startX: number;
    startY: number;
    elementInitial: { x: number; y: number; width: number; height: number; rotation: number };
  } | null>(null);

  const handlePointerDown = (
    e: React.PointerEvent,
    id: string,
    mode: 'move' | 'resize' | 'rotate',
    handle?: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'
  ) => {
    e.stopPropagation();
    const el = getSelectedElementRecursive(elements, id);
    if (!el || isElementTransformLocked(el)) return;

    setSelectedElementId(id);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    setDragState({
      mode,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      elementInitial: {
        x: el.x,
        y: el.y,
        width: el.width,
        height: el.height,
        rotation: el.rotation || 0,
      },
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragState || !selectedElementId) return;

    const scaleFactor = zoom / 100;
    const deltaX = (e.clientX - dragState.startX) / scaleFactor;
    const deltaY = (e.clientY - dragState.startY) / scaleFactor;

    const { x, y, width, height, rotation } = dragState.elementInitial;

    if (dragState.mode === 'move') {
      const activeEl = getSelectedElementRecursive(elements, selectedElementId);
      const activeGroupId = activeEl?.groupId;
      const parentComp = activeEl?.parentComponentId ? getSelectedElementRecursive(elements, activeEl.parentComponentId) : null;
      const pW = parentComp ? parentComp.width : (activeScene?.resolutionWidth || 1080);
      const pH = parentComp ? parentComp.height : (activeScene?.resolutionHeight || 1920);

      setElements((prev) => {
        if (activeGroupId) {
          return prev.map((el) => {
            if (el.groupId === activeGroupId) {
              const nextX = el.xUnit === '%' ? parseFloat((el.x + (deltaX / pW) * 100).toFixed(1)) : Math.round(el.x + (deltaX - ((dragState as any).lastDeltaX || 0)));
              const nextY = el.yUnit === '%' ? parseFloat((el.y + (deltaY / pH) * 100).toFixed(1)) : Math.round(el.y + (deltaY - ((dragState as any).lastDeltaY || 0)));
              return {
                ...el,
                x: nextX,
                y: nextY,
              };
            }
            return el;
          });
        }

        const nextX = activeEl?.xUnit === '%' ? parseFloat((x + (deltaX / pW) * 100).toFixed(1)) : Math.round(x + deltaX);
        const nextY = activeEl?.yUnit === '%' ? parseFloat((y + (deltaY / pH) * 100).toFixed(1)) : Math.round(y + deltaY);

        return updateElementRecursive(prev, selectedElementId, {
          x: nextX,
          y: nextY,
        });
      });
      setDragState((prev) => (prev ? { ...prev, lastDeltaX: deltaX, lastDeltaY: deltaY } as any : null));
      setHasUnsavedChanges(true);
    } else if (dragState.mode === 'resize' && dragState.handle) {
      const currentEl = getSelectedElementRecursive(elements, selectedElementId);
      const keepRatio = currentEl?.keepAspectRatio;
      const h = dragState.handle;

      const parentComp = currentEl?.parentComponentId ? getSelectedElementRecursive(elements, currentEl.parentComponentId) : null;
      const pW = parentComp ? parentComp.width : (activeScene?.resolutionWidth || 1080);
      const pH = parentComp ? parentComp.height : (activeScene?.resolutionHeight || 1920);

      // Convertir dimensiones iniciales a píxeles exactos para la geometría de redimensionado
      const initPixX = currentEl?.xUnit === '%' ? (x / 100) * pW : x;
      const initPixY = currentEl?.yUnit === '%' ? (y / 100) * pH : y;
      const initPixW = currentEl?.widthUnit === '%' ? (width / 100) * pW : width;
      const initPixH = currentEl?.heightUnit === '%' ? (height / 100) * pH : height;

      // Ángulo de rotación en radianes
      const rad = ((rotation || 0) * Math.PI) / 180;
      const cosRot = Math.cos(rad);
      const sinRot = Math.sin(rad);

      const localDx = deltaX * cosRot + deltaY * sinRot;
      const localDy = -deltaX * sinRot + deltaY * cosRot;

      let newWidth = initPixW;
      let newHeight = initPixH;

      if (h.includes('e')) newWidth = initPixW + localDx;
      if (h.includes('w')) newWidth = initPixW - localDx;
      if (h.includes('s')) newHeight = initPixH + localDy;
      if (h.includes('n')) newHeight = initPixH - localDy;

      newWidth = Math.max(30, newWidth);
      newHeight = Math.max(20, newHeight);

      if (keepRatio && initPixW > 0 && initPixH > 0) {
        const aspect = initPixW / initPixH;
        if (h === 'se' || h === 'nw') {
          const deltaSize = h === 'se' ? Math.max(localDx, localDy * aspect) : Math.max(-localDx, -localDy * aspect);
          newWidth = Math.max(30, Math.round(initPixW + deltaSize));
          newHeight = Math.round(newWidth / aspect);
        } else if (h === 'ne' || h === 'sw') {
          const deltaSize = h === 'ne' ? Math.max(localDx, -localDy * aspect) : Math.max(-localDx, localDy * aspect);
          newWidth = Math.max(30, Math.round(initPixW + deltaSize));
          newHeight = Math.round(newWidth / aspect);
        } else if (h.includes('e') || h.includes('w')) {
          newHeight = Math.round(newWidth / aspect);
        } else if (h.includes('n') || h.includes('s')) {
          newWidth = Math.round(newHeight * aspect);
        }
      }

      let anchorLocalX = 0;
      let anchorLocalY = 0;

      if (h.includes('w')) anchorLocalX = 0.5;
      else if (h.includes('e')) anchorLocalX = -0.5;

      if (h.includes('n')) anchorLocalY = 0.5;
      else if (h.includes('s')) anchorLocalY = -0.5;

      const initAnchorX = initPixX + (initPixW / 2 + anchorLocalX * initPixW) * cosRot - (initPixH / 2 + anchorLocalY * initPixH) * sinRot;
      const initAnchorY = initPixY + (initPixW / 2 + anchorLocalX * initPixW) * sinRot + (initPixH / 2 + anchorLocalY * initPixH) * cosRot;

      const newX = initAnchorX - (newWidth / 2 + anchorLocalX * newWidth) * cosRot + (newHeight / 2 + anchorLocalY * newHeight) * sinRot;
      const newY = initAnchorY - (newWidth / 2 + anchorLocalX * newWidth) * sinRot - (newHeight / 2 + anchorLocalY * newHeight) * cosRot;

      const finalX = currentEl?.xUnit === '%' ? parseFloat(((newX / pW) * 100).toFixed(1)) : Math.round(newX);
      const finalY = currentEl?.yUnit === '%' ? parseFloat(((newY / pH) * 100).toFixed(1)) : Math.round(newY);
      const finalW = currentEl?.widthUnit === '%' ? parseFloat(((newWidth / pW) * 100).toFixed(1)) : Math.round(newWidth);
      const finalH = currentEl?.heightUnit === '%' ? parseFloat(((newHeight / pH) * 100).toFixed(1)) : Math.round(newHeight);

      setElements((prev) =>
        updateElementRecursive(prev, selectedElementId, {
          x: finalX,
          y: finalY,
          width: finalW,
          height: finalH,
        })
      );
      setHasUnsavedChanges(true);
    } else if (dragState.mode === 'rotate') {
      const currentEl = getSelectedElementRecursive(elements, selectedElementId);
      if (!currentEl) return;

      const centerX = x + width / 2;
      const centerY = y + height / 2;

      // Calculate angle from center to mouse cursor
      const rad = Math.atan2(e.clientY - (dragState.startY - (y - centerY) * scaleFactor), e.clientX - (dragState.startX - (x - centerX) * scaleFactor));
      const deg = Math.round((deltaX + deltaY) % 360);
      const newRot = (rotation + deg + 360) % 360;

      setElements((prev) =>
        updateElementRecursive(prev, selectedElementId, { rotation: newRot })
      );
      setHasUnsavedChanges(true);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragState) {
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
      setDragState(null);
    }
  };

  // Búsqueda recursiva del elemento seleccionado (Soporta elementos hijos dentro de Componentes Padres)
  const getSelectedElementRecursive = (elList: CanvasElement[], targetId: string | null): CanvasElement | undefined => {
    if (!targetId) return undefined;
    for (const el of elList) {
      if (el.id === targetId) return el;
      if (el.children && el.children.length > 0) {
        const foundChild = getSelectedElementRecursive(el.children, targetId);
        if (foundChild) return foundChild;
      }
    }
    return undefined;
  };

  const selectedElement = getSelectedElementRecursive(elements, selectedElementId);
  const activeScene = scenes.find((s) => s.id === activeSceneId);

  useEffect(() => {
    const typeToFetch = selectedElement?.type === 'complement' ? (selectedElement.widgetType || 'map') : null;

    if (typeToFetch) {
      setLoadingWidgets(true);
      api.get(`/widgets?type=${typeToFetch}`)
        .then(res => setSavedWidgets(res.data || []))
        .catch(err => console.error("Error fetching widgets:", err))
        .finally(() => setLoadingWidgets(false));
    }
  }, [selectedElement?.type, selectedElement?.widgetType]);

  const updateActiveScene = (key: keyof Scene, val: any) => {
    if (!activeSceneId) return;
    setScenes((prev) =>
      prev.map((s) => (s.id === activeSceneId ? { ...s, [key]: val } : s))
    );
    setHasUnsavedChanges(true);
  };

  // Actualización recursiva de un elemento (nivel superior o hijo dentro de componente)
  const updateElementRecursive = (
    elList: CanvasElement[],
    targetId: string,
    updates: Partial<CanvasElement>
  ): CanvasElement[] => {
    return elList.map((el) => {
      if (el.id === targetId) {
        return { ...el, ...updates };
      }
      if (el.children && el.children.length > 0) {
        return {
          ...el,
          children: updateElementRecursive(el.children, targetId, updates),
        };
      }
      return el;
    });
  };

  const updateSelectedElement = (key: keyof CanvasElement, val: any) => {
    if (!selectedElementId) return;
    setElements((prev) => updateElementRecursive(prev, selectedElementId, { [key]: val }));
    setHasUnsavedChanges(true);
  };

  const updateSelectedElementBatch = (updates: Partial<CanvasElement>) => {
    if (!selectedElementId) return;
    setElements((prev) => updateElementRecursive(prev, selectedElementId, updates));
    setHasUnsavedChanges(true);
  };

  const isElementTransformLocked = (el?: CanvasElement) => {
    if (!el) return false;
    if (el.locked || el.lockTransform || el.isEditableInWidget === false) return true;
    if (el.lockedSections?.transform) return true;
    return false;
  };

  const isElementContentLocked = (el?: CanvasElement) => {
    if (!el) return false;
    if (el.locked || el.isEditableInWidget === false) return true;
    if (el.lockedSections?.content) return true;
    return false;
  };

  const isElementSectionLocked = (el?: CanvasElement, sectionKey?: keyof ElementPermissions) => {
    if (!el) return false;
    if (el.locked || el.isEditableInWidget === false) return true;
    if (sectionKey && el.lockedSections?.[sectionKey]) return true;
    return false;
  };

  const handleSaveWidgetToDatabase = async (
    targetEl?: CanvasElement,
    targetType?: string,
    targetTitle?: string,
    action: 'check' | 'overwrite' | 'copy' = 'check'
  ) => {
    const el = targetEl || selectedElement;
    if (!el) return;
    const type = targetType || el.widgetType || 'map';
    let title = targetTitle || widgetModalTitle || el.componentName || el.content || 'Widget';

    try {
      setIsSavingWidgetTemplate(true);

      // Check for duplicate widget by name and type
      const existingRes = await api.get(`/widgets?type=${type}`);
      const list: any[] = existingRes.data || [];

      const duplicate = list.find((w: any) => w.name.trim().toLowerCase() === title.trim().toLowerCase());

      if (duplicate && action === 'check') {
        setWidgetOverwriteModal({
          isOpen: true,
          targetEl: el,
          targetType: type,
          targetTitle: title,
          existingWidget: duplicate,
        });
        setIsSavingWidgetTemplate(false);
        return;
      }

      let targetUrl = '/widgets';
      let httpMethod = 'post';

      if (duplicate && action === 'overwrite') {
        targetUrl = `/widgets/${duplicate.id}`;
        httpMethod = 'put';
      } else if (duplicate && action === 'copy') {
        title = `${title} (Copia)`;
      }

      const batchUpdates: any = {
        isWidget: true,
        widgetType: type,
        componentName: title,
        content: title,
      };

      updateSelectedElementBatch(batchUpdates);
      const finalElement = { ...el, ...batchUpdates };
      const targetId = el.id;
      let base64Image = "";

      // Desmarcar selección temporalmente para que html2canvas no dibuje bordes amarillos/rosados ni tiradores
      const previousSelectedId = selectedElementId;
      setSelectedElementId(null);

      // Esperar 120ms a que React despinte los marcos de selección
      await new Promise(r => setTimeout(r, 120));

      let domNode: HTMLElement | null = document.getElementById(`element-${targetId}`);
      if (!domNode) {
        domNode = document.querySelector(`[id="element-${targetId}"]`);
      }

      if (domNode) {
        try {
          const canvas = await html2canvas(domNode, {
            backgroundColor: null,
            scale: 2, // Calidad HD para la vista previa
            logging: false,
            useCORS: true,
            allowTaint: true,
          });
          base64Image = canvas.toDataURL("image/png");
          console.log("[WIDGET PREVIEW CAPTURED CLEAN] Length:", base64Image.length);
        } catch (err) {
          console.error("Error al capturar vista previa limpia del widget:", err);
        }
      } else {
        console.warn(`[WIDGET PREVIEW] No DOM node found for element-${targetId}`);
      }

      // Restaurar selección original
      if (previousSelectedId) {
        setSelectedElementId(previousSelectedId);
      }
      const payload = {
        name: title,
        type: type,
        preview_image: base64Image,
        content: finalElement,
      };
      if (httpMethod === "put") {
        await api.put(targetUrl, payload);
      } else {
        await api.post(targetUrl, payload);
      }
      // Re-fetch widgets to instantly populate the inspector carousel
      const res = await api.get(`/widgets?type=${type}`);
      setSavedWidgets(res.data || []);
      setWidgetSavedId(el.id);
      setTimeout(() => setWidgetSavedId(null), 2500);
      setWidgetOverwriteModal(null);

    } catch (error) {
      console.error("Error al guardar el widget en la base de datos:", error);
    } finally {
      setIsSavingWidgetTemplate(false);
    }
  };

  const toggleSectionLock = (sectionKey: keyof ElementPermissions) => {
    if (!selectedElementId || !selectedElement) return;
    const currentLocks = selectedElement.lockedSections || {};
    const updatedLocks = {
      ...currentLocks,
      [sectionKey]: !currentLocks[sectionKey],
    };
    updateSelectedElement('lockedSections', updatedLocks);
  };

  const handleImageContentChange = (newVal: string) => {
    if (!newVal) {
      updateSelectedElement('content', '');
      return;
    }

    const img = new window.Image();
    img.onload = () => {
      const parentComp = selectedElement?.parentComponentId
        ? elements.find((el) => el.id === selectedElement?.parentComponentId)
        : undefined;

      const maxLimitW = parentComp ? Math.min(350, parentComp.width - 20) : 550;
      let newW = img.naturalWidth || 300;
      let newH = img.naturalHeight || 200;

      if (newW > maxLimitW) {
        const ratio = maxLimitW / newW;
        newW = Math.round(maxLimitW);
        newH = Math.round(newH * ratio);
      }

      updateSelectedElementBatch({
        content: newVal,
        width: newW,
        height: newH,
        initialWidth: newW,
        initialHeight: newH,
        naturalWidth: img.naturalWidth || newW,
        naturalHeight: img.naturalHeight || newH,
        keepAspectRatio: true,
        imgScale: 100,
      });
    };
    img.onerror = () => {
      updateSelectedElement('content', newVal);
    };
    img.src = newVal;
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center" style={{ backgroundColor: 'var(--bg-app)' }}>
        <div
          className="h-10 w-10 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"
          style={{ color: 'var(--primary-accent)' }}
        />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden select-none" style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-main)' }}>
      {/* 1. Header Studio Bar (Con borde inferior del color del evento) */}
      <header
        className="flex h-14 shrink-0 items-center justify-between border-b-2 px-4 z-40"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderBottomColor: 'var(--primary-accent)',
        }}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={handleBackClick}
            className="flex items-center justify-center rounded-lg p-2 transition-colors hover:opacity-80 border"
            style={{
              backgroundColor: 'var(--bg-app)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-main)',
            }}
            title="Volver"
          >
            <ArrowLeft size={18} style={{ color: 'var(--primary-accent)' }} />
          </button>
          <div className="h-4 w-[1px]" style={{ backgroundColor: 'var(--border-color)' }} />
          <div className="flex items-center gap-2">
            {(() => {
              const rawEvName = event?.name || (event as any)?.title || 'EVENTO';
              const evNameUpper = rawEvName.toUpperCase();
              
              const rawInvName = invitation?.title || (invitation as any)?.name || 'Invitación';
              const invNameCapitalized = rawInvName.charAt(0).toUpperCase() + rawInvName.slice(1).toLowerCase();

              return (
                <h1 className="text-sm font-extrabold tracking-wide" style={{ color: 'var(--text-main)' }}>
                  <span>{evNameUpper}</span>
                  <span className="font-normal opacity-70 ml-2">
                    | {invNameCapitalized}
                  </span>
                </h1>
              );
            })()}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {/* Botón de Preview */}
          <a
            href={`/v/${invitationId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer shadow-sm"
            style={{ 
              backgroundColor: 'var(--bg-card)', 
              borderColor: 'var(--border-color)',
              color: 'var(--primary-accent)'
            }}
            title="Ver en móvil (Preview)"
          >
            <Smartphone size={16} />
            <span className="text-xs font-bold">Preview</span>
          </a>

          {/* Botones de Deshacer (Undo) y Rehacer (Redo) con Historial de 15 acciones */}
          <div className="flex items-center rounded-lg border p-0.5" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyStack.length === 0}
              className="p-1.5 rounded-md transition-colors hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center"
              style={{ color: 'var(--text-main)' }}
              title={historyStack.length > 0 ? `Deshacer (${historyStack.length}) - Ctrl+Z` : 'Nada que deshacer'}
            >
              <Undo size={15} />
            </button>
            <div className="h-4 w-[1px] my-auto opacity-40" style={{ backgroundColor: 'var(--border-color)' }} />
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="p-1.5 rounded-md transition-colors hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center"
              style={{ color: 'var(--text-main)' }}
              title={redoStack.length > 0 ? `Rehacer (${redoStack.length}) - Ctrl+Y` : 'Nada que rehacer'}
            >
              <Redo size={15} />
            </button>
          </div>

          {hasUnsavedChanges ? (
            <span
              className="text-xs font-extrabold flex items-center gap-1.5 px-2.5 py-1 rounded-full border animate-pulse"
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                borderColor: 'rgba(239, 68, 68, 0.3)',
                color: '#EF4444',
              }}
            >
              <span className="h-2 w-2 rounded-full bg-red-500 inline-block" />
              Sin guardar
            </span>
          ) : savedSuccess ? (
            <span className="text-xs font-bold flex items-center gap-1" style={{ color: 'var(--success)' }}>
              <Check size={14} /> Cambios guardados
            </span>
          ) : (
            <span className="text-xs font-medium opacity-60 flex items-center gap-1">
              <Check size={13} /> Guardado
            </span>
          )}

          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-extrabold text-white transition-opacity hover:opacity-90 shadow-xs"
            style={{ backgroundColor: 'var(--primary-accent)' }}
          >
            <Save size={15} /> {saving ? 'Guardando...' : 'Guardar Diseño'}
          </button>
        </div>
      </header>

      {/* 2. Main Studio Workspace */}
      <div className="flex flex-1 min-h-0 overflow-hidden p-3 gap-3">
        {/* Left Panel: Tools & Layers (Capas y Elementos estilo Floating Deck) */}
        <aside
          className="w-72 shrink-0 border rounded-2xl shadow-xl backdrop-blur-md flex flex-col z-30 overflow-hidden transition-all"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          {/* 1. SECCIÓN SUPERIOR: Icon-only Tool Bar con Tooltips (Texto, Imagen, Video, Shape, 3D, Audio) */}
          <div
            className="p-2 border-b"
            style={{
              backgroundColor: 'var(--bg-app)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div className="flex items-center gap-2">
              {/* Columna Izquierda: Componente */}
              <div className="flex items-center shrink-0 pr-2 border-r" style={{ borderColor: 'var(--border-color)' }}>
                <button
                  onClick={() => handleAddElementType('component')}
                  className="group relative flex h-10 w-10 items-center justify-center rounded-lg border transition-all hover:scale-105 active:scale-95 shadow-xs"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-main)',
                  }}
                >
                  <Folder size={20} className="text-amber-400 fill-amber-400/20" />
                  {/* Tooltip */}
                  <span className="pointer-events-none absolute left-1/2 -bottom-8 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-[9px] font-bold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 z-50">
                    Componente
                  </span>
                </button>
              </div>

              {/* Columna Derecha: Título + Elementos más pequeños y compactos */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[9px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    ELEMENTOS
                  </span>
                </div>

                <div className="flex items-center gap-0.5 flex-wrap">
                  {/* Texto */}
                  <button
                    onClick={() => handleAddElementType('text')}
                    className="group relative flex h-6 w-6 items-center justify-center rounded-md border transition-all hover:scale-105 active:scale-95"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-main)',
                    }}
                  >
                    <Type size={11} style={{ color: 'var(--primary-accent)' }} />
                    <span className="pointer-events-none absolute left-1/2 -bottom-6 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-1 py-0.5 text-[9px] font-bold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 z-50">
                      Texto
                    </span>
                  </button>

                  {/* Imagen */}
                  <button
                    onClick={() => handleAddElementType('image')}
                    className="group relative flex h-6 w-6 items-center justify-center rounded-md border transition-all hover:scale-105 active:scale-95"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-main)',
                    }}
                  >
                    <ImageIcon size={11} className="text-blue-500" />
                    <span className="pointer-events-none absolute left-1/2 -bottom-6 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-1 py-0.5 text-[9px] font-bold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 z-50">
                      Imagen
                    </span>
                  </button>

                  {/* Video */}
                  <button
                    onClick={() => handleAddElementType('video')}
                    className="group relative flex h-6 w-6 items-center justify-center rounded-md border transition-all hover:scale-105 active:scale-95"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-main)',
                    }}
                  >
                    <Video size={11} className="text-purple-500" />
                    <span className="pointer-events-none absolute left-1/2 -bottom-6 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-1 py-0.5 text-[9px] font-bold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 z-50">
                      Video
                    </span>
                  </button>

                  {/* Shape / Figuras */}
                  <button
                    onClick={() => handleAddElementType('shape')}
                    className="group relative flex h-6 w-6 items-center justify-center rounded-md border transition-all hover:scale-105 active:scale-95"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-main)',
                    }}
                  >
                    <Square size={11} className="text-emerald-500" />
                    <span className="pointer-events-none absolute left-1/2 -bottom-6 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-1 py-0.5 text-[9px] font-bold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 z-50">
                      Shape
                    </span>
                  </button>

                  {/* 3D */}
                  <button
                    onClick={() => handleAddElementType('3d')}
                    className="group relative flex h-6 w-6 items-center justify-center rounded-md border transition-all hover:scale-105 active:scale-95"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-main)',
                    }}
                  >
                    <Box size={11} className="text-amber-500" />
                    <span className="pointer-events-none absolute left-1/2 -bottom-6 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-1 py-0.5 text-[9px] font-bold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 z-50">
                      3D
                    </span>
                  </button>

                  {/* Botón */}
                  <button
                    onClick={() => handleAddElementType('button')}
                    className="group relative flex h-6 w-6 items-center justify-center rounded-md border transition-all hover:scale-105 active:scale-95"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-main)',
                    }}
                  >
                    <Smartphone size={11} className="text-teal-500" />
                    <span className="pointer-events-none absolute left-1/2 -bottom-6 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-1 py-0.5 text-[9px] font-bold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 z-50">
                      Botón
                    </span>
                  </button>

                  {/* Audio */}
                  <button
                    onClick={() => handleAddElementType('audio')}
                    className="group relative flex h-6 w-6 items-center justify-center rounded-md border transition-all hover:scale-105 active:scale-95"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-main)',
                    }}
                  >
                    <Music size={11} className="text-rose-500" />
                    <span className="pointer-events-none absolute left-1/2 -bottom-6 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-1 py-0.5 text-[9px] font-bold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 z-50">
                      Audio
                    </span>
                  </button>

                  {/* Widget */}
                  <button
                    onClick={() => handleAddElementType('complement')}
                    className="group relative flex h-6 w-6 items-center justify-center rounded-md border transition-all hover:scale-105 active:scale-95"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-main)',
                    }}
                  >
                    <Puzzle size={11} className="text-cyan-400" />
                    <span className="pointer-events-none absolute left-1/2 -bottom-6 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-1 py-0.5 text-[9px] font-bold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 z-50">
                      Widget
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 2. SECCIÓN ACORDEÓN IZQUIERDA: Capas, Escenas, Sobre */}
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {/* ITEM ACORDEÓN 1: Capas */}
            <div className={`flex flex-col min-h-0 ${activeLeftSection === 'layers' ? 'flex-1 overflow-hidden' : 'shrink-0'}`}>
              <div
                onClick={() => setActiveLeftSection('layers')}
                className="flex items-center justify-between p-3 cursor-pointer select-none border-b transition-colors hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
                style={{
                  backgroundColor: activeLeftSection === 'layers' ? 'rgba(245, 158, 11, 0.08)' : 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div className="flex items-center gap-2">
                  <Layers size={15} style={{ color: activeLeftSection === 'layers' ? 'var(--primary-accent)' : 'var(--text-muted)' }} />
                  <h3 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-main)' }}>
                    Capas
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border"
                    style={{
                      backgroundColor: 'var(--bg-app)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {elements.length}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-200 ${activeLeftSection === 'layers' ? 'rotate-0' : '-rotate-90'}`}
                    style={{ color: 'var(--text-muted)' }}
                  />
                </div>
              </div>

              {activeLeftSection === 'layers' && (
                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                  {elements.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <Layers size={28} className="opacity-40 mb-2" style={{ color: 'var(--text-muted)' }} />
                      <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                        No hay capas en el lienzo
                      </p>
                      <p className="text-[10px] mt-1 opacity-75" style={{ color: 'var(--text-muted)' }}>
                        Usa la barra superior para agregar elementos.
                      </p>
                    </div>
                  ) : (
                    (() => {
                      const renderedGroupIds = new Set<string>();
                      return elements.map((el, idx) => {
                        const isSelected = selectedElementIds.includes(el.id) || selectedElementId === el.id;
                        const isGrouped = !!el.groupId;

                        // Renderizado de Grupo Padre si es el primer elemento encontrado de ese groupId
                        if (isGrouped && el.groupId) {
                          const gId = el.groupId;
                          if (renderedGroupIds.has(gId)) {
                            return null; // Ya se renderizó dentro de la carpeta del grupo
                          }
                          renderedGroupIds.add(gId);

                          const groupChildren = elements.filter((item) => item.groupId === gId);
                          const isCollapsed = collapsedGroups[gId];
                          const isAnyChildSelected = groupChildren.some(
                            (item) => selectedElementIds.includes(item.id) || selectedElementId === item.id
                          );

                          return (
                            <div
                              key={gId}
                              className="rounded-lg border overflow-hidden transition-all shadow-2xs"
                              style={{
                                backgroundColor: 'rgba(245, 158, 11, 0.05)',
                                borderColor: isAnyChildSelected ? '#F59E0B' : 'rgba(245, 158, 11, 0.4)',
                              }}
                            >
                              {/* Cabecera del Grupo (Capa Padre 'Grupo') */}
                              <div
                                onClick={() => {
                                  const childIds = groupChildren.map((c) => c.id);
                                  setSelectedElementIds(childIds);
                                  setSelectedElementId(childIds[0] || null);
                                }}
                                className="flex items-center justify-between p-1.5 cursor-pointer bg-amber-500/10 hover:bg-amber-500/15 transition-colors border-b select-none"
                                style={{ borderColor: 'rgba(245, 158, 11, 0.2)' }}
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleGroupCollapse(gId);
                                    }}
                                    className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                                  >
                                    {isCollapsed ? (
                                      <ChevronRight size={12} className="text-amber-500" />
                                    ) : (
                                      <ChevronDown size={12} className="text-amber-500" />
                                    )}
                                  </button>
                                  <Folder size={13} className="shrink-0 text-amber-500" />
                                  <span className="font-extrabold text-[11px] text-amber-600 dark:text-amber-400 truncate">
                                    {el.groupName || `Grupo (${groupChildren.length} capas)`}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1 shrink-0 ml-1">
                                  <div className="flex items-center rounded-md border p-0.5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleMoveGroupUp(gId);
                                      }}
                                      className="p-0.5 rounded transition-colors hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                      style={{ color: 'var(--text-main)' }}
                                      title="Subir grupo de capas"
                                    >
                                      <ChevronUp size={10} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleMoveGroupDown(gId);
                                      }}
                                      className="p-0.5 rounded transition-colors hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                      style={{ color: 'var(--text-main)' }}
                                      title="Bajar grupo de capas"
                                    >
                                      <ChevronDown size={10} />
                                    </button>
                                  </div>

                                  <div className="flex items-center rounded-md border p-0.5 gap-0.5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleGroupVisibility(gId);
                                      }}
                                      className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                      style={{
                                        color: groupChildren.every((c) => c.visible === false)
                                          ? 'var(--text-muted)'
                                          : 'var(--text-main)',
                                      }}
                                      title="Mostrar/Ocultar capas del grupo"
                                    >
                                      {groupChildren.every((c) => c.visible === false) ? (
                                        <EyeOff size={10} />
                                      ) : (
                                        <Eye size={10} />
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleUngroupSelected(gId);
                                      }}
                                      className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-amber-500 cursor-pointer"
                                      title="Desagrupar estas capas"
                                    >
                                      <Unlink size={10} />
                                    </button>
                                  </div>

                                  <div className="flex items-center rounded-md border p-0.5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteGroup(gId);
                                      }}
                                      className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                      style={{ color: 'var(--danger)' }}
                                      title="Eliminar grupo completo"
                                    >
                                      <Trash2 size={10} />
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {!isCollapsed && (
                                <div className="p-1 space-y-1 bg-black/5 dark:bg-white/5">
                                  {groupChildren.map((childEl) => {
                                    const childIdx = elements.findIndex((item) => item.id === childEl.id);

                                    return (
                                      <div
                                        key={childEl.id}
                                        onClick={(e) =>
                                          handleSelectElement(childEl.id, e.shiftKey || e.ctrlKey || e.metaKey)
                                        }
                                        className="flex items-center justify-between p-1.5 rounded-md border text-[11px] cursor-pointer transition-all ml-1.5 hover:opacity-90 shadow-2xs"
                                        style={{
                                          backgroundColor: 'var(--bg-card)',
                                          borderColor: 'var(--border-color)',
                                          color: 'var(--text-main)',
                                        }}
                                      >
                                        <div className="flex items-center gap-1.5 min-w-0">
                                          {childEl.type === 'text' && <Type size={13} className="shrink-0" style={{ color: 'var(--primary-accent)' }} />}
                                          {childEl.type === 'image' && <ImageIcon size={13} className="shrink-0 text-blue-500" />}
                                          {childEl.type === 'video' && <Video size={13} className="shrink-0 text-purple-500" />}
                                          {childEl.type === 'shape' && <Square size={13} className="shrink-0 text-emerald-500" />}
                                          {childEl.type === '3d' && <Box size={13} className="shrink-0 text-amber-500" />}
                                          {childEl.type === 'audio' && <Music size={13} className="shrink-0 text-rose-500" />}
                                          {childEl.type === 'button' && <Smartphone size={13} className="shrink-0" style={{ color: 'var(--success)' }} />}
                                          {childEl.type === 'complement' && <Puzzle size={13} className="shrink-0 text-cyan-400" />}

                                          <span className="truncate text-[11px] font-medium">
                                            {childEl.content}
                                          </span>
                                        </div>

                                        <div className="flex items-center gap-0.5 shrink-0 ml-1">
                                          <div className="flex items-center rounded-md border p-0.5" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleMoveLayerUp(childIdx);
                                              }}
                                              disabled={childIdx === 0}
                                              className="p-0.5 rounded transition-colors hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-20 cursor-pointer"
                                            >
                                              <ChevronUp size={10} />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleMoveLayerDown(childIdx);
                                              }}
                                              disabled={childIdx === elements.length - 1}
                                              className="p-0.5 rounded transition-colors hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-20 cursor-pointer"
                                            >
                                              <ChevronDown size={10} />
                                            </button>
                                          </div>

                                          <div className="flex items-center rounded-md border p-0.5 gap-0.5" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                toggleElementVisibility(childEl.id);
                                              }}
                                              className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                            >
                                              {childEl.visible === false ? <EyeOff size={10} /> : <Eye size={10} />}
                                            </button>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                toggleElementLock(childEl.id);
                                              }}
                                              className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                            >
                                              {childEl.locked ? <Lock size={10} /> : <Unlock size={10} />}
                                            </button>
                                          </div>

                                          <div className="flex items-center rounded-md border p-0.5 gap-0.5" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleDuplicateElement(childEl.id);
                                              }}
                                              className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-blue-500 cursor-pointer"
                                              title="Duplicar elemento"
                                            >
                                              <Copy size={10} />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteElement(childEl.id);
                                              }}
                                              className="p-0.5 rounded text-red-500 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                              title="Eliminar elemento"
                                            >
                                              <Trash2 size={10} />
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        }

                        // Renderizado de Componente Padre (Exclusivo del Sobre) con Elementos Hijos Anidados
                        if (el.isComponentParent) {
                          const childElements = el.children || [];
                          return (
                            <div
                              key={el.id}
                              className="flex flex-col rounded-lg border overflow-hidden transition-all shadow-2xs"
                              style={{
                                backgroundColor: isSelected ? 'rgba(245, 158, 11, 0.08)' : 'var(--bg-app)',
                                borderColor: isSelected ? 'var(--primary-accent)' : 'var(--border-color)',
                              }}
                            >
                              <div
                                onClick={(e) => handleSelectElement(el.id, e.shiftKey || e.ctrlKey || e.metaKey)}
                                className="flex items-center justify-between p-2 cursor-pointer border-b"
                                style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleGroupCollapse(el.id);
                                    }}
                                    className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                                  >
                                    {collapsedGroups[el.id] ? (
                                      <ChevronRight size={12} className="text-amber-500" />
                                    ) : (
                                      <ChevronDown size={12} className="text-amber-500" />
                                    )}
                                  </button>
                                  <Box size={13} className="shrink-0 text-amber-500" />
                                  <span className="truncate text-[11px] font-extrabold text-amber-500">
                                    {el.componentName || 'Componente'}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <div className="flex items-center rounded-md border p-0.5" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleMoveLayerUp(idx);
                                      }}
                                      disabled={idx === 0}
                                      className="p-0.5 rounded transition-colors hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-20 cursor-pointer"
                                      title="Subir posición de la capa"
                                    >
                                      <ChevronUp size={11} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleMoveLayerDown(idx);
                                      }}
                                      disabled={idx === elements.length - 1}
                                      className="p-0.5 rounded transition-colors hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-20 cursor-pointer"
                                      title="Bajar posición de la capa"
                                    >
                                      <ChevronDown size={11} />
                                    </button>
                                  </div>

                                  <div className="flex items-center rounded-md border p-0.5 gap-0.5" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleElementVisibility(el.id);
                                      }}
                                      className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                      title="Mostrar/Ocultar Componente"
                                    >
                                      {el.visible === false ? <EyeOff size={11} /> : <Eye size={11} />}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDuplicateElement(el.id);
                                      }}
                                      className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-blue-500 cursor-pointer"
                                      title="Duplicar Componente"
                                    >
                                      <Copy size={11} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteElement(el.id);
                                      }}
                                      className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                      style={{ color: 'var(--danger)' }}
                                      title="Eliminar Componente"
                                    >
                                      <Trash2 size={11} />
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {!collapsedGroups[el.id] && (
                                <div className="p-1.5 space-y-1 bg-black/5 dark:bg-white/5">
                                  {childElements.map((childEl: CanvasElement, childIdx: number) => {
                                  const isChildSelected = selectedElementId === childEl.id;
                                  return (
                                    <div
                                      key={childEl.id}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleSelectElement(childEl.id, e.shiftKey || e.ctrlKey || e.metaKey);
                                      }}
                                      className={`flex items-center justify-between p-1.5 rounded-md border text-[11px] cursor-pointer transition-all ${
                                        isChildSelected ? 'shadow-xs border-amber-500 bg-amber-500/15 text-amber-600 font-bold' : 'hover:bg-black/5 dark:hover:bg-white/5 border-transparent opacity-90'
                                      }`}
                                    >
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        {childEl.type === 'image' && <ImageIcon size={12} className="shrink-0 text-blue-500" />}
                                        {childEl.type === 'video' && <Video size={12} className="shrink-0 text-purple-500" />}
                                        {childEl.type === 'text' && <Type size={12} className="shrink-0 text-emerald-500" />}
                                        {childEl.type === 'shape' && <Square size={12} className="shrink-0 text-amber-500" />}

                                        <span className="truncate text-[10.5px]">
                                          {childEl.content ? childEl.content.substring(0, 20) : `Elemento ${childEl.type}`}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-0.5 shrink-0 ml-1">
                                        <div className="flex items-center rounded-md border p-0.5" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleMoveComponentChildUp(el.id, childEl.id);
                                            }}
                                            disabled={childIdx === 0}
                                            className="p-0.5 rounded transition-colors hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-20 cursor-pointer"
                                            title="Subir posición dentro del componente"
                                          >
                                            <ChevronUp size={10} />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleMoveComponentChildDown(el.id, childEl.id);
                                            }}
                                            disabled={childIdx === childElements.length - 1}
                                            className="p-0.5 rounded transition-colors hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-20 cursor-pointer"
                                            title="Bajar posición dentro del componente"
                                          >
                                            <ChevronDown size={10} />
                                          </button>
                                        </div>

                                        <div className="flex items-center rounded-md border p-0.5 gap-0.5" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              toggleComponentChildVisibility(el.id, childEl.id);
                                            }}
                                            className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                            title="Mostrar/Ocultar elemento"
                                          >
                                            {childEl.visible === false ? <EyeOff size={10} /> : <Eye size={10} />}
                                          </button>
                                        </div>

                                        <div className="flex items-center rounded-md border p-0.5 gap-0.5" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleDuplicateElement(childEl.id);
                                            }}
                                            className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-blue-500 cursor-pointer"
                                            title="Duplicar elemento del componente"
                                          >
                                            <Copy size={10} />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleDeleteElement(childEl.id);
                                            }}
                                            className="p-0.5 rounded text-red-500 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                            title="Eliminar elemento del componente"
                                          >
                                            <Trash2 size={10} />
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                              )}
                            </div>
                          );
                        }

                        // Renderizado de Elemento Independiente (Sin Grupo)
                        return (
                          <div
                            key={el.id}
                            onClick={(e) => handleSelectElement(el.id, e.shiftKey || e.ctrlKey || e.metaKey)}
                            className={`flex items-center justify-between p-1.5 rounded-md border text-[11px] cursor-pointer transition-all ${
                              isSelected ? 'shadow-xs' : 'hover:opacity-90'
                            }`}
                            style={{
                              backgroundColor: isSelected ? 'var(--primary-accent-light)' : 'var(--bg-app)',
                              borderColor: isSelected ? 'var(--primary-accent)' : 'var(--border-color)',
                              color: isSelected ? 'var(--primary-accent)' : 'var(--text-main)',
                            }}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              {el.type === 'text' && <Type size={13} className="shrink-0" style={{ color: 'var(--primary-accent)' }} />}
                              {el.type === 'image' && <ImageIcon size={13} className="shrink-0 text-blue-500" />}
                              {el.type === 'video' && <Video size={13} className="shrink-0 text-purple-500" />}
                              {el.type === 'shape' && <Square size={13} className="shrink-0 text-emerald-500" />}
                              {el.type === '3d' && <Box size={13} className="shrink-0 text-amber-500" />}
                              {el.type === 'audio' && <Music size={13} className="shrink-0 text-rose-500" />}
                              {el.type === 'button' && <Smartphone size={13} className="shrink-0" style={{ color: 'var(--success)' }} />}
                              {el.type === 'complement' && <Puzzle size={13} className="shrink-0 text-cyan-400" />}

                              <span className={`truncate text-[11px] ${isSelected ? 'font-black' : 'font-medium'}`}>
                                {el.componentName || el.content || (el.type === 'image' ? 'Imagen' : el.type)}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0 ml-1">
                              <div className="flex items-center rounded-md border p-0.5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveLayerUp(idx);
                                  }}
                                  disabled={idx === 0}
                                  className="p-0.5 rounded transition-colors hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-20 cursor-pointer"
                                  style={{ color: 'var(--text-main)' }}
                                >
                                  <ChevronUp size={11} />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveLayerDown(idx);
                                  }}
                                  disabled={idx === elements.length - 1}
                                  className="p-0.5 rounded transition-colors hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-20 cursor-pointer"
                                  style={{ color: 'var(--text-main)' }}
                                >
                                  <ChevronDown size={11} />
                                </button>
                              </div>

                              <div className="flex items-center rounded-md border p-0.5 gap-0.5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleElementVisibility(el.id);
                                  }}
                                  className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                  style={{ color: el.visible === false ? 'var(--text-muted)' : 'var(--text-main)' }}
                                >
                                  {el.visible === false ? <EyeOff size={11} /> : <Eye size={11} />}
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (selectedElementIds.length >= 2) {
                                      handleGroupSelected();
                                    } else {
                                      handleSelectElement(el.id, true);
                                    }
                                  }}
                                  className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                  style={{
                                    color: selectedElementIds.length >= 2 ? 'var(--primary-accent)' : 'var(--text-muted)',
                                  }}
                                  title={
                                    selectedElementIds.length >= 2
                                      ? `Agrupar ${selectedElementIds.length} capas seleccionadas`
                                      : 'Selecciona más capas para agrupar con la cadena'
                                  }
                                >
                                  <Unlink size={11} className="opacity-60 shrink-0" />
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleElementLock(el.id);
                                  }}
                                  className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                  style={{ color: el.locked ? 'var(--warning)' : 'var(--text-muted)' }}
                                >
                                  {el.locked ? <Lock size={11} /> : <Unlock size={11} />}
                                </button>
                              </div>

                              <div className="flex items-center rounded-md border p-0.5 gap-0.5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDuplicateElement(el.id);
                                  }}
                                  className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-blue-500 cursor-pointer"
                                  title="Duplicar elemento"
                                >
                                  <Copy size={11} />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteElement(el.id);
                                  }}
                                  className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                  style={{ color: 'var(--danger)' }}
                                  title="Eliminar elemento"
                                >
                                  <Trash2 size={11} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      });
                    })()
                  )}
                </div>
              )}
            </div>

            {/* ITEM ACORDEÓN 2: Escenas */}
            <div className={`flex flex-col min-h-0 ${activeLeftSection === 'scenes' ? 'flex-1 overflow-hidden' : 'shrink-0'}`}>
              <div
                onClick={() => setActiveLeftSection('scenes')}
                className="flex items-center justify-between p-3 cursor-pointer select-none border-b transition-colors hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
                style={{
                  backgroundColor: activeLeftSection === 'scenes' ? 'rgba(245, 158, 11, 0.08)' : 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div className="flex items-center gap-2">
                  <Layout size={15} style={{ color: activeLeftSection === 'scenes' ? 'var(--primary-accent)' : 'var(--text-muted)' }} />
                  <h3 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-main)' }}>
                    Escenas
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border"
                    style={{
                      backgroundColor: 'var(--bg-app)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {scenes.filter((s) => !s.isEnvelope).length}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddScene();
                      setActiveLeftSection('scenes');
                    }}
                    className="p-1 rounded-md transition-colors hover:bg-black/10 dark:hover:bg-white/10"
                    style={{ color: 'var(--primary-accent)' }}
                    title="Añadir Escena"
                  >
                    <Plus size={13} />
                  </button>
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-200 ${activeLeftSection === 'scenes' ? 'rotate-0' : '-rotate-90'}`}
                    style={{ color: 'var(--text-muted)' }}
                  />
                </div>
              </div>

              {activeLeftSection === 'scenes' && (
                <div className="flex-1 overflow-y-auto p-3 flex flex-col">
                  <div className="space-y-2">
                    {scenes.map((scene, idx) => {
                      if (scene.isEnvelope) return null;

                      const isActive = activeSceneId === scene.id;
                      const isEditing = editingSceneId === scene.id;

                      return (
                        <div
                          key={scene.id}
                          onClick={() => handleSwitchScene(scene.id)}
                          className="flex flex-col p-2 rounded-lg border transition-all hover:shadow-xs cursor-pointer"
                          style={{
                            backgroundColor: isActive ? 'rgba(245, 158, 11, 0.1)' : 'var(--bg-card)',
                            borderColor: isActive ? 'var(--primary-accent)' : 'var(--border-color)',
                          }}
                        >
                          <div className="flex items-center justify-between">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editingSceneName}
                                onChange={(e) => setEditingSceneName(e.target.value)}
                                onBlur={() => handleRenameScene(scene.id, editingSceneName)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleRenameScene(scene.id, editingSceneName);
                                  if (e.key === 'Escape') setEditingSceneId(null);
                                }}
                                autoFocus
                                className="flex-1 text-xs font-bold bg-transparent outline-none border-b mr-2"
                                style={{ borderColor: 'var(--primary-accent)', color: 'var(--text-main)' }}
                                onClick={(e) => e.stopPropagation()}
                              />
                            ) : (
                              <span
                                onDoubleClick={(e) => {
                                  e.stopPropagation();
                                  setEditingSceneId(scene.id);
                                  setEditingSceneName(scene.name);
                                }}
                                className="text-xs font-bold truncate flex-1"
                                style={{ color: isActive ? 'var(--primary-accent)' : 'var(--text-main)' }}
                                title="Doble clic para renombrar"
                              >
                                {scene.name}
                              </span>
                            )}

                            <div className="flex items-center gap-0.5 shrink-0 ml-2 border rounded-md p-0.5" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }} onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveSceneUp(idx);
                                }}
                                disabled={idx === 0 || (idx === 1 && scenes[0].isEnvelope)}
                                className="p-0.5 rounded transition-colors hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-20"
                                style={{ color: 'var(--text-main)' }}
                                title="Subir"
                              >
                                <ChevronUp size={11} />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveSceneDown(idx);
                                }}
                                disabled={idx === scenes.length - 1}
                                className="p-0.5 rounded transition-colors hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-20"
                                style={{ color: 'var(--text-main)' }}
                                title="Bajar"
                              >
                                <ChevronDown size={11} />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteScene(scene.id);
                                }}
                                className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 ml-0.5"
                                style={{ color: 'var(--danger)' }}
                                title="Eliminar Escena"
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* ITEM ACORDEÓN 3: Sobre */}
            <div className={`flex flex-col min-h-0 ${activeLeftSection === 'envelope' ? 'flex-1 overflow-hidden' : 'shrink-0'}`}>
              <div
                onClick={() => setActiveLeftSection('envelope')}
                className="flex items-center justify-between p-3 cursor-pointer select-none border-b transition-colors hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
                style={{
                  backgroundColor: activeLeftSection === 'envelope' ? 'rgba(245, 158, 11, 0.08)' : 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div className="flex items-center gap-2">
                  <Mail size={15} style={{ color: activeLeftSection === 'envelope' ? 'var(--primary-accent)' : 'var(--text-muted)' }} />
                  <h3 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-main)' }}>
                    Sobre
                  </h3>
                </div>

                <ChevronDown
                  size={14}
                  className={`transition-transform duration-200 ${activeLeftSection === 'envelope' ? 'rotate-0' : '-rotate-90'}`}
                  style={{ color: 'var(--text-muted)' }}
                />
              </div>

              {activeLeftSection === 'envelope' && (
                <div className="flex-1 overflow-y-auto p-3 flex flex-col">
                  {(() => {
                    const envelopeScene = scenes.find((s) => s.isEnvelope);
                    if (!envelopeScene) return null;
                    const isActive = activeSceneId === envelopeScene.id;

                    return (
                      <div
                        key={envelopeScene.id}
                        onClick={() => handleSwitchScene(envelopeScene.id)}
                        className="flex flex-col p-2 rounded-lg border transition-all hover:shadow-xs cursor-pointer"
                        style={{
                          backgroundColor: isActive ? 'rgba(245, 158, 11, 0.1)' : 'var(--bg-card)',
                          borderColor: isActive ? 'var(--primary-accent)' : 'var(--border-color)',
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="text-xs font-bold truncate flex-1"
                            style={{ color: isActive ? 'var(--primary-accent)' : 'var(--text-main)' }}
                          >
                            {envelopeScene.name}
                          </span>

                          <div className="flex bg-black/10 dark:bg-white/5 rounded-md border border-black/10 dark:border-white/10 p-0.5" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => {
                                const newScenes = [...scenes];
                                const envIdx = newScenes.findIndex((s) => s.isEnvelope);
                                newScenes[envIdx] = {
                                  ...newScenes[envIdx],
                                  envelopeSettings: { ...newScenes[envIdx].envelopeSettings, orientation: 'vertical' },
                                };
                                setScenes(newScenes);
                              }}
                              className="px-2 py-0.5 text-[9px] font-bold rounded-sm transition-all"
                              style={{
                                backgroundColor:
                                  !envelopeScene.envelopeSettings?.orientation ||
                                  envelopeScene.envelopeSettings.orientation === 'vertical'
                                    ? 'var(--primary-accent)'
                                    : 'transparent',
                                color:
                                  !envelopeScene.envelopeSettings?.orientation ||
                                  envelopeScene.envelopeSettings.orientation === 'vertical'
                                    ? '#ffffff'
                                    : 'var(--text-muted)',
                                boxShadow:
                                  !envelopeScene.envelopeSettings?.orientation ||
                                  envelopeScene.envelopeSettings.orientation === 'vertical'
                                    ? '0 1px 2px rgba(0,0,0,0.1)'
                                    : 'none',
                              }}
                            >
                              VERT
                            </button>
                            <button
                              onClick={() => {
                                const newScenes = [...scenes];
                                const envIdx = newScenes.findIndex((s) => s.isEnvelope);
                                newScenes[envIdx] = {
                                  ...newScenes[envIdx],
                                  envelopeSettings: { ...newScenes[envIdx].envelopeSettings, orientation: 'horizontal' },
                                };
                                setScenes(newScenes);
                              }}
                              className="px-2 py-0.5 text-[9px] font-bold rounded-sm transition-all"
                              style={{
                                backgroundColor:
                                  envelopeScene.envelopeSettings?.orientation === 'horizontal'
                                    ? 'var(--primary-accent)'
                                    : 'transparent',
                                color:
                                  envelopeScene.envelopeSettings?.orientation === 'horizontal'
                                    ? '#ffffff'
                                    : 'var(--text-muted)',
                                boxShadow:
                                  envelopeScene.envelopeSettings?.orientation === 'horizontal'
                                    ? '0 1px 2px rgba(0,0,0,0.1)'
                                    : 'none',
                              }}
                            >
                              HORIZ
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Center Column: Canvas Stage + Timeline Bar (Organizados verticalmente) */}
        <div className="flex-1 flex flex-col gap-3 min-h-0 min-w-0">
          {/* Canvas Stage (Escenario Móvil 9:16 adaptable al tema estilo Floating Deck) */}
          <main
            ref={mainContainerRef}
            className="flex-1 relative overflow-auto p-6 flex border rounded-2xl shadow-xl backdrop-blur-md transition-all min-h-0"
            style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
          {/* Controls Zoom flotantes (Esquina superior izquierda del área del diseñador) */}
          <div
            className="absolute top-4 left-4 z-30 flex items-center gap-1.5 rounded-xl p-1.5 border shadow-sm backdrop-blur-xs text-xs font-bold pointer-events-auto"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-main)',
            }}
          >
            <button
              onClick={() => setZoom(Math.max(10, zoom - 10))}
              className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors hover:opacity-75 border"
              style={{
                backgroundColor: 'var(--bg-app)',
                borderColor: 'var(--border-color)',
              }}
              title="Reducir zoom (-10%)"
            >
              <ZoomOut size={14} />
            </button>

            {/* Input para escribir el porcentaje directamente */}
            <div className="relative flex items-center">
              <input
                type="text"
                value={zoomInputText}
                onChange={(e) => setZoomInputText(e.target.value)}
                onBlur={(e) => handleZoomInputCommit(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleZoomInputCommit(zoomInputText);
                    (e.target as HTMLInputElement).blur();
                  }
                }}
                className="w-12 rounded-md py-0.5 text-center font-mono text-xs border bg-transparent focus:outline-hidden"
                style={{
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-main)',
                }}
                title="Escribe un porcentaje (10-200%)"
              />
              <span className="text-[10px] font-mono opacity-60 ml-0.5">%</span>
            </div>

            <button
              onClick={() => setZoom(Math.min(200, zoom + 10))}
              className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors hover:opacity-75 border"
              style={{
                backgroundColor: 'var(--bg-app)',
                borderColor: 'var(--border-color)',
              }}
              title="Aumentar zoom (+10%)"
            >
              <ZoomIn size={14} />
            </button>

            <div className="h-4 w-[1px] mx-0.5" style={{ backgroundColor: 'var(--border-color)' }} />

            {/* Botón Ajustar a Pantalla (Fit) */}
            <button
              onClick={handleFitToScreen}
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-extrabold transition-colors hover:opacity-80 border"
              style={{
                backgroundColor: 'var(--bg-app)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-main)',
              }}
              title="Ajustar diseño a la pantalla"
            >
              <Maximize size={13} style={{ color: 'var(--primary-accent)' }} />
              Ajustar
            </button>
          </div>

          {/* Tamaño de Lienzo flotante (Esquina superior derecha del área del diseñador) */}
          <div
            className="absolute top-4 right-4 z-30 flex items-center gap-1.5 rounded-xl px-3 py-1.5 border shadow-sm backdrop-blur-xs text-xs font-bold pointer-events-auto"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-main)',
            }}
          >
            <Smartphone size={14} style={{ color: 'var(--primary-accent)' }} />
            <span>Lienzo Vertical</span>
            <span className="text-[10px] font-mono opacity-60">1080 × 1920 px (9:16)</span>
          </div>

          {/* Wrapper flexible m-auto sin padding excesivo */}
          <div className="m-auto flex items-center justify-center relative">
            {/* Canvas stage outer layout container (Dimensiones físicas exactas según el zoom) */}
            <div
              className="flex items-center justify-center shrink-0 transition-all duration-150 m-auto"
              style={{
                width: `${1080 * (zoom / 100)}px`,
                height: `${1920 * (zoom / 100)}px`,
              }}
            >
            {/* Canvas stage transform container */}
            <div
              className="transition-transform duration-150 relative shrink-0 origin-center"
              style={{
                width: '1080px',
                height: '1920px',
                transform: `scale(${zoom / 100})`,
              }}
            >
              {/* Canvas Stage 1080px x 1920px (Lienzo Pro con soporte para elementos fuera del lienzo con opacidad) */}
              <div
                ref={stageCanvasRef}
                data-stage-canvas="true"
                className="w-[1080px] h-[1920px] relative overflow-visible shadow-2xl border"
                style={{
                  backgroundColor: '#FFFFFF',
                  borderColor: 'var(--border-color)',
                }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    setSelectedElementId(null);
                  }
                }}
              >
                {/* Siempre renderizamos la máscara y los elementos */}
                <>
                  {/* Mascara de atenuación/opacidad para elementos fuera de los bordes (1080x1920) */}
                  <div
                    className="absolute inset-0 pointer-events-none z-[80] border-2 border-pink-500/50"
                    style={{
                      boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.72)',
                    }}
                  />

              {/* Canvas Elements */}
              {elements.map((el, index) => {
                if (el.visible === false) return null;

                // Soporte para Componente Padre con Elementos Hijos anidados
                if (el.isComponentParent && el.children) {
                  const isParentSelected = selectedElementId === el.id;
                  const isAnyChildSelected = el.children.some((child) => child.id === selectedElementId);
                  const isComponentActive = isParentSelected || isAnyChildSelected;
                  const componentZIndex = elements.length - index;

                  return (
                    <div
                      id={`element-${el.id}`}
                      key={el.id}
                      onPointerDown={(e) => handlePointerDown(e, el.id, 'move')}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedElementId(el.id);
                      }}
                      className={`absolute select-none pointer-events-auto transition-all ${
                        el.locked ? 'cursor-not-allowed opacity-80' : 'cursor-move'
                      } ${
                        isParentSelected
                          ? 'ring-4 ring-amber-400 border-2 border-amber-500 bg-amber-400/20 shadow-[0_0_20px_rgba(245,158,11,0.5)]'
                          : isAnyChildSelected
                          ? 'ring-2 ring-amber-400/80 border-2 border-dashed border-amber-400 bg-amber-400/10 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                          : ''
                      }`}
                      style={{
                        left: el.xUnit === '%' ? `${el.x}%` : `${el.x}px`,
                        top: el.yUnit === '%' ? `${el.y}%` : `${el.y}px`,
                        width: el.widthUnit === '%' ? `${el.width}%` : `${el.width}px`,
                        height: el.heightUnit === '%' ? `${el.height}%` : `${el.height}px`,
                        transform: [
                          el.rotation ? `rotate(${el.rotation}deg)` : '',
                          el.flipH ? 'scaleX(-1)' : '',
                          el.flipV ? 'scaleY(-1)' : '',
                        ].filter(Boolean).join(' ') || undefined,
                        backgroundColor: el.backdropBlurEnabled
                          ? (el.backdropColor || el.backgroundColor) && (el.backdropColor || el.backgroundColor) !== 'transparent'
                              ? `color-mix(in srgb, ${el.backdropColor || el.backgroundColor} ${el.backdropOpacity ?? 30}%, transparent)`
                              : `rgba(255, 255, 255, ${(el.backdropOpacity ?? 30) / 100})`
                          : (isComponentActive
                              ? (el.backgroundColor || 'rgba(245, 158, 11, 0.12)')
                              : el.backgroundColor),
                        backdropFilter: el.backdropBlurEnabled ? `blur(${el.backdropBlurAmount ?? 10}px)` : undefined,
                        WebkitBackdropFilter: el.backdropBlurEnabled ? `blur(${el.backdropBlurAmount ?? 10}px)` : undefined,
                        borderRadius: (el.containerBorderRadius ?? el.borderRadius) ? `${el.containerBorderRadius ?? el.borderRadius}px` : undefined,
                        borderWidth: (el.containerBorderWidth ?? el.borderWidth) ? `${el.containerBorderWidth ?? el.borderWidth}px` : undefined,
                        borderColor: (el.containerBorderWidth ?? el.borderWidth) ? (el.containerBorderColor || el.borderColor || 'transparent') : undefined,
                        borderStyle: (el.containerBorderWidth ?? el.borderWidth) ? (el.containerBorderStyle || el.borderStyle || 'solid') : undefined,
                        overflow: el.clipContent ? 'hidden' : 'visible',
                        zIndex: componentZIndex,
                      }}
                    >
                      {/* Renderizado de los Elementos Hijos anidados (Modificables) */}
                      {el.children.map((childEl, childIdx) => {
                        const isChildSelected = selectedElementId === childEl.id;
                        const childZIndex = el.children!.length - childIdx;
                        const childPlaybackStyle = calculateElementPlaybackStyle(childEl, timelineTime, isPlaying, totalDuration);

                        return (
                          <div
                            key={childEl.id}
                            onPointerDown={(e) => handlePointerDown(e, childEl.id, 'move')}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedElementId(childEl.id);
                            }}
                            className={`absolute transition-shadow select-none ${
                              isElementTransformLocked(childEl) ? 'cursor-not-allowed' : 'cursor-move'
                            } ${
                              isChildSelected ? 'outline-4 outline-dashed outline-pink-500' : ''
                            }`}
                            style={{
                              left: childEl.xUnit === '%' ? `${childEl.x}%` : `${childEl.x}px`,
                              top: childEl.yUnit === '%' ? `${childEl.y}%` : `${childEl.y}px`,
                              width: childEl.widthUnit === '%' ? `${childEl.width}%` : `${childEl.width}px`,
                              height: childEl.heightUnit === '%' ? `${childEl.height}%` : `${childEl.height}px`,
                              zIndex: childZIndex,
                              transform: childPlaybackStyle.transform !== 'none' ? childPlaybackStyle.transform : ([
                                childEl.rotation ? `rotate(${childEl.rotation}deg)` : '',
                                childEl.flipH ? 'scaleX(-1)' : '',
                                childEl.flipV ? 'scaleY(-1)' : '',
                              ].filter(Boolean).join(' ') || undefined),
                              opacity: childPlaybackStyle.opacity,
                              background: childEl.backgroundColor && childEl.backgroundColor.includes('gradient') ? childEl.backgroundColor : undefined,
                              backgroundColor: childEl.backgroundColor && !childEl.backgroundColor.includes('gradient') ? childEl.backgroundColor : 'transparent',
                              borderRadius: childEl.borderRadius ? `${childEl.borderRadius}px` : undefined,
                              borderWidth: childEl.borderWidth ? `${childEl.borderWidth}px` : undefined,
                              borderColor: childEl.borderColor || undefined,
                              borderStyle: childEl.borderStyle || 'solid',
                              display: 'flex',
                              alignItems: childEl.verticalAlign === 'top' ? 'flex-start' : childEl.verticalAlign === 'bottom' ? 'flex-end' : 'center',
                              justifyContent: childEl.textAlign === 'center' ? 'center' : childEl.textAlign === 'right' ? 'flex-end' : 'flex-start',
                            }}
                          >
                            {childEl.type === 'text' ? (
                              <TextElementItem
                                element={childEl}
                                parentWidth={el.widthUnit === '%' ? (el.width / 100) * (activeScene?.resolutionWidth || 1080) : el.width}
                                parentHeight={el.heightUnit === '%' ? (el.height / 100) * (activeScene?.resolutionHeight || 1920) : el.height}
                              />
                            ) : childEl.type === 'image' ? (
                              <ImageElementItem element={childEl} />
                            ) : childEl.type === 'video' ? (
                              <VideoElementItem element={childEl} />
                            ) : childEl.type === 'button' ? (
                              <ButtonElementItem element={childEl} />
                            ) : childEl.type === 'shape' ? (
                              <ShapeElementItem element={childEl} />
                            ) : (
                              childEl.content
                            )}

                            {/* Handles de transformación para el Elemento Hijo DENTRO del Componente Padre */}
                            {isChildSelected && !isElementTransformLocked(childEl) && (() => {
                              const rot = (childEl.rotation || 0) % 360;
                              return (
                                <>
                                  <div
                                    onPointerDown={(e) => handlePointerDown(e, childEl.id, 'rotate')}
                                    className="absolute -top-10 left-1/2 -translate-x-1/2 h-7 w-7 rounded-full bg-pink-500 border-2 border-white text-white flex items-center justify-center shadow-lg cursor-grab active:cursor-grabbing z-40"
                                    title="Girar elemento dentro del componente"
                                  >
                                    <RotateCw size={13} />
                                  </div>

                                  <div
                                    onPointerDown={(e) => handlePointerDown(e, childEl.id, 'resize', 'se')}
                                    className="absolute -bottom-2 -right-2 h-4 w-4 bg-pink-500 border-2 border-white rounded-full cursor-nwse-resize z-40"
                                  />
                                </>
                              );
                            })()}
                          </div>
                        );
                      })}

                      {/* Handles de transformación para el Componente Padre completo */}
                      {isParentSelected && !isElementTransformLocked(el) && (() => {
                        const getRotatedCursor = (dir: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w') => {
                          const cursors = ['ns-resize', 'nesw-resize', 'ew-resize', 'nwse-resize'];
                          const baseAngles: Record<string, number> = { n: 0, ne: 45, e: 90, se: 135, s: 180, sw: 225, w: 270, nw: 315 };
                          const currentAngle = ((el.rotation || 0) + (baseAngles[dir] || 0)) % 360;
                          const normalized = (currentAngle + 360) % 360;
                          const index = Math.floor((normalized + 22.5) / 45) % 8;
                          return cursors[index % 4];
                        };

                        return (
                          <>
                            {/* Tirador de Rotación */}
                            <div
                              onPointerDown={(e) => handlePointerDown(e, el.id, 'rotate')}
                              className="absolute -top-12 left-1/2 -translate-x-1/2 h-8 w-8 rounded-full bg-amber-500 border-2 border-white text-white flex items-center justify-center shadow-lg cursor-grab active:cursor-grabbing hover:scale-110 z-40"
                              title="Girar componente"
                            >
                              <RotateCw size={16} />
                            </div>
                            <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-[2px] h-4 bg-amber-500 z-30" />

                            {/* 8 Tiradores de Escala */}
                            <div
                              onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'nw')}
                              className="absolute -top-3 -left-3 h-6 w-6 rounded-full bg-white border-3 border-amber-500 shadow-md hover:scale-125 z-40"
                              style={{ cursor: getRotatedCursor('nw') }}
                            />
                            <div
                              onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'n')}
                              className="absolute -top-3 left-1/2 -translate-x-1/2 h-6 w-6 rounded-full bg-white border-3 border-amber-500 shadow-md hover:scale-125 z-40"
                              style={{ cursor: getRotatedCursor('n') }}
                            />
                            <div
                              onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'ne')}
                              className="absolute -top-3 -right-3 h-6 w-6 rounded-full bg-white border-3 border-amber-500 shadow-md hover:scale-125 z-40"
                              style={{ cursor: getRotatedCursor('ne') }}
                            />
                            <div
                              onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'e')}
                              className="absolute top-1/2 -right-3 -translate-y-1/2 h-6 w-6 rounded-full bg-white border-3 border-amber-500 shadow-md hover:scale-125 z-40"
                              style={{ cursor: getRotatedCursor('e') }}
                            />
                            <div
                              onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'se')}
                              className="absolute -bottom-3 -right-3 h-6 w-6 rounded-full bg-white border-3 border-amber-500 shadow-md hover:scale-125 z-40"
                              style={{ cursor: getRotatedCursor('se') }}
                            />
                            <div
                              onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 's')}
                              className="absolute -bottom-3 left-1/2 -translate-x-1/2 h-6 w-6 rounded-full bg-white border-3 border-amber-500 shadow-md hover:scale-125 z-40"
                              style={{ cursor: getRotatedCursor('s') }}
                            />
                            <div
                              onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'sw')}
                              className="absolute -bottom-3 -left-3 h-6 w-6 rounded-full bg-white border-3 border-amber-500 shadow-md hover:scale-125 z-40"
                              style={{ cursor: getRotatedCursor('sw') }}
                            />
                            <div
                              onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'w')}
                              className="absolute top-1/2 -left-3 -translate-y-1/2 h-6 w-6 rounded-full bg-white border-3 border-amber-500 shadow-md hover:scale-125 z-40"
                              style={{ cursor: getRotatedCursor('w') }}
                            />
                          </>
                        );
                      })()}
                    </div>
                  );
                }

                const isSelected = selectedElementId === el.id;
                const playbackStyle = calculateElementPlaybackStyle(el, timelineTime, isPlaying, totalDuration);

                return (
                  <div
                    id={`element-${el.id}`}
                    key={el.id}
                    onPointerDown={(e) => handlePointerDown(e, el.id, 'move')}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElementId(el.id);
                    }}
                    className={`absolute transition-shadow select-none ${
                      el.locked ? 'cursor-not-allowed opacity-80' : 'cursor-move'
                    } ${
                      isSelected ? 'outline-4 outline-dashed outline-pink-500' : ''
                    }`}
                    style={{
                      outlineOffset: isSelected ? '-4px' : undefined,
                      zIndex: activeScene?.isEnvelope && el.type === 'text' 
                                ? (elements.length - index) + 100 
                                : elements.length - index,
                      left: el.xUnit === '%' ? `${el.x}%` : `${el.x}px`,
                      top: el.yUnit === '%' ? `${el.y}%` : `${el.y}px`,
                      width: el.widthUnit === '%' ? `${el.width}%` : `${el.width}px`,
                      height: el.heightUnit === '%' ? `${el.height}%` : `${el.height}px`,
                      transform: playbackStyle.transform !== 'none' ? playbackStyle.transform : ([
                        el.rotation ? `rotate(${el.rotation}deg)` : '',
                        el.flipH ? 'scaleX(-1)' : '',
                        el.flipV ? 'scaleY(-1)' : '',
                      ].filter(Boolean).join(' ') || undefined),
                      opacity: playbackStyle.opacity,
                      fontSize: el.fontSize ? `${el.fontSize}px` : undefined,
                      fontWeight: el.fontWeight || 'normal',
                      fontFamily: el.fontFamily ? `'${el.fontFamily}', sans-serif` : undefined,
                      // Fondo / Relleno del contenedor
                      background: el.backgroundColor && el.backgroundColor.includes('gradient') ? el.backgroundColor : undefined,
                      backgroundColor: el.backdropBlurEnabled
                        ? (el.backdropColor || el.backgroundColor) && (el.backdropColor || el.backgroundColor) !== 'transparent'
                            ? `color-mix(in srgb, ${el.backdropColor || el.backgroundColor} ${el.backdropOpacity ?? 30}%, transparent)`
                            : `rgba(255, 255, 255, ${(el.backdropOpacity ?? 30) / 100})`
                        : (el.backgroundColor && !el.backgroundColor.includes('gradient') ? el.backgroundColor : 'transparent'),
                      // Borde del contenedor
                      borderRadius: (el.containerBorderRadius ?? el.borderRadius) ? `${el.containerBorderRadius ?? el.borderRadius}px` : undefined,
                      borderWidth: (el.containerBorderWidth ?? el.borderWidth) ? `${el.containerBorderWidth ?? el.borderWidth}px` : undefined,
                      borderColor: (el.containerBorderWidth ?? el.borderWidth) ? (el.containerBorderColor || el.borderColor || 'transparent') : undefined,
                      borderStyle: (el.containerBorderWidth ?? el.borderWidth) ? (el.containerBorderStyle || el.borderStyle || 'solid') : undefined,
                      // Sombra del contenedor
                      boxShadow: (el.type !== 'text' && (el.containerShadowBlur || el.containerShadowOffsetX || el.containerShadowOffsetY || el.shadowBlur || el.shadowOffsetX || el.shadowOffsetY)) || (el.type === 'text' && (el.containerShadowBlur || el.containerShadowOffsetX || el.containerShadowOffsetY))
                        ? `${el.containerShadowOffsetX ?? (el.type !== 'text' ? el.shadowOffsetX : 0) ?? 0}px ${el.containerShadowOffsetY ?? (el.type !== 'text' ? el.shadowOffsetY : 0) ?? 0}px ${el.containerShadowBlur ?? (el.type !== 'text' ? el.shadowBlur : 0) ?? 0}px ${el.containerShadowColor || (el.type !== 'text' ? el.shadowColor : undefined) || 'rgba(0,0,0,0.5)'}`
                        : undefined,
                      backdropFilter: el.backdropBlurEnabled ? `blur(${el.backdropBlurAmount ?? 10}px)` : undefined,
                      WebkitBackdropFilter: el.backdropBlurEnabled ? `blur(${el.backdropBlurAmount ?? 10}px)` : undefined,
                      overflow: el.clipContent ? 'hidden' : undefined,
                      display: 'flex',
                      alignItems: el.verticalAlign === 'top' ? 'flex-start' : el.verticalAlign === 'bottom' ? 'flex-end' : 'center',
                      justifyContent: el.textAlign === 'center' ? 'center' : el.textAlign === 'right' ? 'flex-end' : 'flex-start',
                    }}
                  >
                    {el.type === 'text' ? (
                      <TextElementItem element={el} parentWidth={activeScene?.resolutionWidth || 1080} parentHeight={activeScene?.resolutionHeight || 1920} />
                    ) : el.type === 'image' ? (
                      <ImageElementItem element={el} />
                    ) : el.type === 'video' ? (
                      <VideoElementItem element={el} />
                    ) : el.type === 'button' ? (
                      <ButtonElementItem element={el} />
                    ) : el.type === 'audio' ? (
                      <AudioElementItem element={el} />
                    ) : el.type === '3d' ? (
                      <ThreeDElementItem element={el} />
                    ) : el.type === 'shape' ? (
                      <ShapeElementItem element={el} />
                    ) : el.type === 'complement' ? (
                      <ComplementElementItem element={el} event={event} />
                    ) : (
                      el.content
                    )}

                    {/* Transform Handles (Transformar, Escalar, Rotar) */}
                    {isSelected && !isElementTransformLocked(el) && (() => {
                      const rot = (el.rotation || 0) % 360;
                      const getRotatedCursor = (handle: string) => {
                        const baseAngles: Record<string, number> = {
                          n: 0,
                          ne: 45,
                          e: 90,
                          se: 135,
                          s: 180,
                          sw: 225,
                          w: 270,
                          nw: 315,
                        };
                        const baseAngle = baseAngles[handle] ?? 0;
                        const totalAngle = (baseAngle + rot + 360) % 360;
                        if (totalAngle >= 337.5 || totalAngle < 22.5) return 'ns-resize';
                        if (totalAngle >= 22.5 && totalAngle < 67.5) return 'nesw-resize';
                        if (totalAngle >= 67.5 && totalAngle < 112.5) return 'ew-resize';
                        if (totalAngle >= 112.5 && totalAngle < 157.5) return 'nwse-resize';
                        if (totalAngle >= 157.5 && totalAngle < 202.5) return 'ns-resize';
                        if (totalAngle >= 202.5 && totalAngle < 247.5) return 'nesw-resize';
                        if (totalAngle >= 247.5 && totalAngle < 292.5) return 'ew-resize';
                        return 'nwse-resize';
                      };

                      return (
                        <>
                          {/* Control de Rotación Superior */}
                          <div
                            onPointerDown={(e) => handlePointerDown(e, el.id, 'rotate')}
                            className="absolute -top-12 left-1/2 -translate-x-1/2 h-8 w-8 rounded-full bg-pink-500 border-2 border-white text-white flex items-center justify-center shadow-lg cursor-grab active:cursor-grabbing hover:scale-110 z-40"
                            title="Girar / Rotar elemento"
                          >
                            <RotateCw size={16} />
                          </div>
                          <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-[2px] h-4 bg-pink-500 z-30" />

                          {/* 8 Tiradores de Escala (Esquinas y Lados) */}
                          {/* Noroeste NW */}
                          <div
                            onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'nw')}
                            className="absolute -top-3 -left-3 h-6 w-6 rounded-full bg-white border-3 border-pink-500 shadow-md hover:scale-125 z-40"
                            style={{ cursor: getRotatedCursor('nw') }}
                          />
                          {/* Norte N */}
                          <div
                            onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'n')}
                            className="absolute -top-3 left-1/2 -translate-x-1/2 h-6 w-6 rounded-full bg-white border-3 border-pink-500 shadow-md hover:scale-125 z-40"
                            style={{ cursor: getRotatedCursor('n') }}
                          />
                          {/* Noreste NE */}
                          <div
                            onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'ne')}
                            className="absolute -top-3 -right-3 h-6 w-6 rounded-full bg-white border-3 border-pink-500 shadow-md hover:scale-125 z-40"
                            style={{ cursor: getRotatedCursor('ne') }}
                          />
                          {/* Este E */}
                          <div
                            onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'e')}
                            className="absolute top-1/2 -right-3 -translate-y-1/2 h-6 w-6 rounded-full bg-white border-3 border-pink-500 shadow-md hover:scale-125 z-40"
                            style={{ cursor: getRotatedCursor('e') }}
                          />
                          {/* Sureste SE */}
                          <div
                            onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'se')}
                            className="absolute -bottom-3 -right-3 h-6 w-6 rounded-full bg-white border-3 border-pink-500 shadow-md hover:scale-125 z-40"
                            style={{ cursor: getRotatedCursor('se') }}
                          />
                          {/* Sur S */}
                          <div
                            onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 's')}
                            className="absolute -bottom-3 left-1/2 -translate-x-1/2 h-6 w-6 rounded-full bg-white border-3 border-pink-500 shadow-md hover:scale-125 z-40"
                            style={{ cursor: getRotatedCursor('s') }}
                          />
                          {/* Suroeste SW */}
                          <div
                            onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'sw')}
                            className="absolute -bottom-3 -left-3 h-6 w-6 rounded-full bg-white border-3 border-pink-500 shadow-md hover:scale-125 z-40"
                            style={{ cursor: getRotatedCursor('sw') }}
                          />
                          {/* Oeste W */}
                          <div
                            onPointerDown={(e) => handlePointerDown(e, el.id, 'resize', 'w')}
                            className="absolute top-1/2 -left-3 -translate-y-1/2 h-6 w-6 rounded-full bg-white border-3 border-pink-500 shadow-md hover:scale-125 z-40"
                            style={{ cursor: getRotatedCursor('w') }}
                          />
                        </>
                      );
                    })()}
                  </div>
                );
              })}
                </>
              </div>
            </div>
          </div>
        </div>

          </main>

          {/* Timeline Bar Scoped al Diseñador Central */}
          <DesignerTimelineBar
            elements={elements}
            selectedElementId={selectedElementId}
            onSelectElement={(id) => {
              setSelectedElementId(id);
              setSelectedElementIds([id]);
            }}
            onUpdateElement={(id, updates) => {
              setElements((prev) => updateElementRecursive(prev, id, updates));
              setHasUnsavedChanges(true);
            }}
            currentTime={timelineTime}
            setCurrentTime={setTimelineTime}
            isPlaying={isPlaying}
            setIsPlaying={setIsPlaying}
            totalDuration={totalDuration}
            setTotalDuration={setTotalDuration}
            isExpanded={isTimelineExpanded}
            setIsExpanded={setIsTimelineExpanded}
          />
        </div>

        {/* Right Panel: Inspector de Propiedades estilo Floating Deck */}
        <aside
          className="w-72 shrink-0 border rounded-2xl shadow-xl backdrop-blur-md flex flex-col z-30 transition-all"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          {/* Tabs principales del Inspector: Diseño y Animación */}
          {selectedElement && (
            <div
              className="grid grid-cols-2 h-11 border-b text-xs font-bold shrink-0"
              style={{
                backgroundColor: 'var(--bg-app)',
                borderColor: 'var(--border-color)',
              }}
            >
              <button
                onClick={() => setInspectorTab('design')}
                className={`flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                  inspectorTab === 'design' ? 'font-black' : 'hover:opacity-80'
                }`}
                style={{
                  borderColor: inspectorTab === 'design' ? 'var(--primary-accent)' : 'transparent',
                  color: inspectorTab === 'design' ? 'var(--primary-accent)' : 'var(--text-muted)',
                }}
              >
                <Palette size={15} /> Diseño
              </button>
              <button
                onClick={() => {
                  setInspectorTab('animation');
                  setIsTimelineExpanded(true);
                }}
                className={`flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                  inspectorTab === 'animation' ? 'font-black' : 'hover:opacity-80'
                }`}
                style={{
                  borderColor: inspectorTab === 'animation' ? 'var(--primary-accent)' : 'transparent',
                  color: inspectorTab === 'animation' ? 'var(--primary-accent)' : 'var(--text-muted)',
                }}
              >
                <Zap size={15} /> Animación
              </button>
            </div>
          )}

          {/* Body del Inspector */}
          <div className="flex-1 overflow-y-auto">
            {!selectedElement ? (
              <div className="flex flex-col pb-6">
                <div className="p-3 m-3 rounded-xl border flex items-center gap-2" style={{ backgroundColor: 'var(--primary-accent-light)', borderColor: 'var(--primary-accent)' }}>
                  <Layout size={18} style={{ color: 'var(--primary-accent)' }} />
                  <div>
                    <p className="font-extrabold leading-tight" style={{ color: 'var(--primary-accent)' }}>Configuración de Escena</p>
                    <p className="text-[10px] leading-tight mt-0.5" style={{ color: 'var(--text-main)' }}>Ajusta el comportamiento de la escena actual.</p>
                  </div>
                </div>

                <div className="space-y-4 px-4 mt-2">
                  {/* Transición */}
                  <div>
                    <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Transición hacia la siguiente escena</label>
                    <AppSelect
                      value={activeScene?.transition || 'none'}
                      onChange={(val) => updateActiveScene('transition', val)}
                      options={[
                        { value: 'none', label: 'Ninguna' },
                        { value: 'fade', label: 'Desvanecer (Fade)' },
                        { value: 'slideLeft', label: 'Deslizar Izquierda' },
                        { value: 'slideRight', label: 'Deslizar Derecha' },
                        { value: 'slideUp', label: 'Deslizar Arriba' },
                        { value: 'slideDown', label: 'Deslizar Abajo' },
                        { value: 'zoomIn', label: 'Acercar (Zoom In)' },
                        { value: 'zoomOut', label: 'Alejar (Zoom Out)' },
                      ]}
                      buttonClassName="!py-1.5 !px-2.5 !text-xs"
                      itemClassName="!py-1.5 !text-xs"
                    />
                  </div>
                  
                  {/* Duración */}
                  {activeScene?.transition && activeScene.transition !== 'none' && (
                    <div>
                      <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Duración de transición (s)</label>
                      <InspectorNumberInput
                        value={activeScene?.transitionDuration || 0.5}
                        onChange={(val) => updateActiveScene('transitionDuration', val)}
                        step={0.1}
                        min={0.1}
                        max={5}
                        isFloat={true}
                      />
                    </div>
                  )}

                  {/* Separador */}
                  <div className="h-px w-full my-4" style={{ backgroundColor: 'var(--border-color)' }}></div>

                  {/* Auto-Advance */}
                  <div className="flex items-center justify-between gap-3">
                    <label className="text-xs font-bold leading-tight" style={{ color: 'var(--text-muted)' }}>
                      Pasar automáticamente a la siguiente escena
                    </label>
                    <div
                      className="w-9 h-5 rounded-full p-1 cursor-pointer transition-colors relative flex shrink-0"
                      style={{ backgroundColor: activeScene?.autoAdvance ? 'var(--primary-accent)' : 'var(--border-color)' }}
                      onClick={() => updateActiveScene('autoAdvance', !activeScene?.autoAdvance)}
                    >
                      <div
                        className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform duration-200 ${activeScene?.autoAdvance ? 'translate-x-4' : 'translate-x-0'}`}
                      />
                    </div>
                  </div>

                  {/* Auto-Advance Delay */}
                  {activeScene?.autoAdvance && (
                    <div className="pt-2">
                      <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Tiempo de espera (s)</label>
                      <InspectorNumberInput
                        value={activeScene?.autoAdvanceDelay || 3}
                        onChange={(val) => updateActiveScene('autoAdvanceDelay', val)}
                        step={0.5}
                        min={0}
                        max={60}
                        isFloat={true}
                      />
                      <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>
                        Tiempo que la escena permanecerá visible antes de cambiar a la siguiente.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : inspectorTab === 'design' ? (
              /* TAB: DISEÑO (ACORDEÓN EDGE-TO-EDGE SIN ESPACIOS MARGINALES) */
              <div className="text-xs border-b" style={{ borderColor: 'var(--border-color)' }}>
                {/* Header Informativo del Diseñador */}
                <div className="p-3 m-3 rounded-xl border flex items-center gap-2" style={{ backgroundColor: 'var(--primary-accent-light)', borderColor: 'var(--primary-accent)' }}>
                  <Palette size={18} style={{ color: 'var(--primary-accent)' }} />
                  <div>
                    <p className="font-extrabold" style={{ color: 'var(--primary-accent)' }}>Visual Design Engine</p>
                    <p className="text-[10px]" style={{ color: 'var(--text-main)' }}>Configura el contenido, dimensiones y estilos del elemento.</p>
                  </div>
                </div>

                {/* 1. ACORDEÓN: CONTENIDO */}
                <div className="border-t" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                  <div className="w-full flex items-center justify-between px-4 py-3 select-none">
                    <button
                      type="button"
                      onClick={() => toggleSection('content')}
                      className="flex-1 flex items-center justify-between font-extrabold uppercase text-[10px] cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors pr-2"
                      style={{ color: openSections.content ? 'var(--primary-accent)' : 'var(--text-muted)' }}
                    >
                      <span className="flex items-center gap-1.5">
                        <span>Contenido</span>
                        {!isSuperAdmin && selectedElement.lockedSections?.content && (
                          <Lock size={12} className="text-amber-500 shrink-0" title="Propiedad restringida por el diseñador" />
                        )}
                      </span>
                      {openSections.content ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>

                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSectionLock('content');
                        }}
                        className={`p-1 rounded-md border transition-all cursor-pointer shrink-0 ${
                          selectedElement.lockedSections?.content
                            ? 'bg-amber-500/20 text-amber-500 border-amber-500/40 shadow-xs'
                            : 'hover:bg-black/10 dark:hover:bg-white/10 text-gray-400 border-transparent'
                        }`}
                        title={
                          selectedElement.lockedSections?.content
                            ? 'Bloqueado para otros roles (Clic para permitir edición)'
                            : 'Permitido para otros roles (Clic para bloquear edición)'
                        }
                      >
                        {selectedElement.lockedSections?.content ? <Lock size={13} /> : <Unlock size={13} />}
                      </button>
                    )}
                  </div>

                  {openSections.content && (
                    <div
                      className={`px-4 pb-3 pt-0 border-t space-y-3 transition-opacity ${
                        isElementContentLocked(selectedElement)
                          ? 'opacity-60 pointer-events-none select-none'
                          : ''
                      }`}
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      {selectedElement.type === 'image' ? (
                        <div className="pt-2">
                          <AssetPickerPopover
                            partnerId={event?.partner_id}
                            partnerName={
                              event?.partner?.business_name ||
                              event?.partner?.contact_name ||
                              event?.partner?.user?.name ||
                              'ConceptoDigital'
                            }
                            value={selectedElement.content}
                            onChange={handleImageContentChange}
                          />
                        </div>
                      ) : selectedElement.type === 'video' ? (
                        <div className="pt-2 space-y-3">
                          <AssetPickerPopover
                            partnerId={event?.partner_id}
                            partnerName={
                              event?.partner?.business_name ||
                              event?.partner?.contact_name ||
                              event?.partner?.user?.name ||
                              'ConceptoDigital'
                            }
                            type="video"
                            accept="video/*"
                            label="Video del Elemento"
                            value={selectedElement.content}
                            onChange={(val) => updateSelectedElement('content', val)}
                            onConfigureVideo={() => setShowVideoEditorModal(true)}
                          />

                          {/* CONTROLES DE REPRODUCCIÓN EN UNA SOLA FILA: SWITCH BUCLE + BOTONES VELOCIDAD */}
                          <div className="p-3 rounded-xl border flex items-center justify-between gap-3" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                            {/* Switch Bucle */}
                            <div className="flex items-center gap-2 shrink-0">
                              <label className="relative inline-flex items-center cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={(selectedElement.videoLoopMode || 'loop') === 'loop'}
                                  onChange={(e) => updateSelectedElement('videoLoopMode', e.target.checked ? 'loop' : 'once')}
                                  className="sr-only peer"
                                />
                                <div className="w-8 h-4.5 bg-gray-300 dark:bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-[var(--primary-accent)]"></div>
                              </label>
                              <span className="text-[11px] font-extrabold" style={{ color: 'var(--text-main)' }}>
                                Bucle
                              </span>
                            </div>

                            {/* Botones de Velocidad */}
                            <div className="flex items-center gap-1 shrink-0">
                              {[0.5, 1, 1.5, 2].map((s) => {
                                const isActive = (selectedElement.videoSpeed || 1) === s;
                                return (
                                  <button
                                    key={s}
                                    type="button"
                                    onClick={() => updateSelectedElement('videoSpeed', s)}
                                    className="px-2 py-1 rounded-md text-[10px] font-extrabold border transition-all cursor-pointer"
                                    style={{
                                      backgroundColor: isActive ? 'var(--primary-accent-light)' : 'var(--bg-card)',
                                      borderColor: isActive ? 'var(--primary-accent)' : 'var(--border-color)',
                                      color: isActive ? 'var(--primary-accent)' : 'var(--text-main)',
                                    }}
                                  >
                                    {s}x
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      ) : selectedElement.type === '3d' ? (
                        <div className="pt-2 space-y-3">
                          <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                            Archivo 3D (.glb, .gltf, .fbx, .dae)
                          </label>
                          <AssetPickerPopover
                            partnerId={event?.partner_id}
                            partnerName={
                              event?.partner?.business_name ||
                              event?.partner?.contact_name ||
                              event?.partner?.user?.name ||
                              'ConceptoDigital'
                            }
                            type="3d"
                            accept=".glb,.gltf,.fbx,.dae,.obj"
                            label="Seleccionar Modelo 3D"
                            value={selectedElement.content}
                            onChange={(val) => updateSelectedElement('content', val)}
                            onSelectAsset={(asset) => {
                              const settings = asset.settings || {};
                              updateSelectedElementBatch({
                                content: asset.url,
                                modelPivotX: settings.modelPivotX ?? 0,
                                modelPivotY: settings.modelPivotY ?? 0,
                                modelPivotZ: settings.modelPivotZ ?? 0,
                                modelBaseScale: settings.modelBaseScale ?? 1,
                                modelBaseRotX: settings.modelBaseRotX ?? 0,
                                modelBaseRotY: settings.modelBaseRotY ?? 0,
                                modelBaseRotZ: settings.modelBaseRotZ ?? 0,
                              });
                            }}
                            selectedElementSettings={selectedElement}
                            onConfigureAsset={() => {
                              setShowThreeDModal(true);
                            }}
                          />
                          <div className="text-[10px] opacity-70 font-bold italic pt-1">
                            Las configuraciones adicionales (rotación, escala, etc.) se encuentran en "Elemento 3D".
                          </div>
                        </div>
                      ) : selectedElement.type === 'shape' ? (
                        <div className="pt-2 space-y-2">
                          <label className="block font-extrabold uppercase text-[9px] tracking-wider" style={{ color: 'var(--text-muted)' }}>
                            Patrón de Imagen / SVG
                          </label>
                          <AssetPickerPopover
                            partnerId={event?.partner_id}
                            partnerName={
                              event?.partner?.business_name ||
                              event?.partner?.contact_name ||
                              event?.partner?.user?.name ||
                              'ConceptoDigital'
                            }
                            type="image"
                            accept="image/*,.svg"
                            label="Seleccionar Patrón de Imagen / SVG"
                            value={selectedElement.patternUrl || ''}
                            onChange={(val) => {
                              updateSelectedElementBatch({
                                patternType: 'custom',
                                patternUrl: val,
                              });
                            }}
                          />

                          <div className="pt-1">
                            <div className="flex items-center justify-between mb-1">
                              <label className="block font-extrabold uppercase text-[9px] tracking-wider" style={{ color: 'var(--text-muted)' }}>
                                Escala del Patrón (Tamaño)
                              </label>
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min={1}
                                  max={5000}
                                  value={selectedElement.patternScale || 24}
                                  onChange={(e) => updateSelectedElement('patternScale', Math.max(1, parseInt(e.target.value, 10) || 1))}
                                  className="w-16 h-6 text-right px-1 text-[11px] font-mono font-bold rounded border outline-none"
                                  style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--primary-accent)',
                                  }}
                                />
                                <span className="text-[10px] font-mono font-bold" style={{ color: 'var(--text-muted)' }}>px</span>
                              </div>
                            </div>
                            <input
                              type="range"
                              min={4}
                              max={2000}
                              step={2}
                              value={selectedElement.patternScale || 24}
                              onChange={(e) => updateSelectedElement('patternScale', parseInt(e.target.value, 10))}
                              className="w-full h-1.5 rounded-lg appearance-none cursor-pointer"
                              style={{ backgroundColor: 'var(--border-color)', accentColor: 'var(--primary-accent)' }}
                            />
                          </div>
                        </div>
                      ) : selectedElement.type === 'button' ? (
                        <div className="pt-2 space-y-3">
                          <div>
                            <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                              Texto del Botón
                            </label>
                            <input
                              type="text"
                              value={selectedElement.content || ''}
                              onChange={(e) => updateSelectedElement('content', e.target.value)}
                              placeholder="Ej: Confirmar Asistencia"
                              className="w-full rounded-lg px-2.5 py-1.5 border outline-none font-medium text-xs"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-main)',
                              }}
                            />
                          </div>

                          <div>
                            <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                              Ícono del Botón
                            </label>
                            <select
                              value={selectedElement.buttonIcon || 'none'}
                              onChange={(e) => updateSelectedElement('buttonIcon', e.target.value)}
                              className="w-full rounded-lg px-2.5 py-1.5 border outline-none font-medium text-xs"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-main)',
                              }}
                            >
                              <option value="none">Sin ícono</option>
                              <option value="map">Ubicación (Mapa)</option>
                              <option value="calendar">Calendario</option>
                              <option value="gift">Mesa de Regalos</option>
                              <option value="check">Check / Confirmar</option>
                              <option value="phone">Teléfono / WhatsApp</option>
                              <option value="heart">Corazón</option>
                              <option value="send">Enviar</option>
                              <option value="external">Enlace Externo</option>
                            </select>
                          </div>

                          {selectedElement.buttonIcon && selectedElement.buttonIcon !== 'none' && (
                            <div>
                              <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                                Posición del Ícono
                              </label>
                              <div className="grid grid-cols-3 gap-1">
                                {[
                                  { id: 'left', label: 'Izquierda' },
                                  { id: 'right', label: 'Derecha' },
                                  { id: 'only', label: 'Solo Ícono' },
                                ].map((pos) => (
                                  <button
                                    key={pos.id}
                                    type="button"
                                    onClick={() => updateSelectedElement('buttonIconPosition', pos.id)}
                                    className="px-2 py-1 text-[10px] font-bold rounded border transition-colors"
                                    style={{
                                      backgroundColor: selectedElement.buttonIconPosition === pos.id ? 'var(--primary-accent)' : 'var(--bg-card)',
                                      color: selectedElement.buttonIconPosition === pos.id ? '#ffffff' : 'var(--text-main)',
                                      borderColor: 'var(--border-color)',
                                    }}
                                  >
                                    {pos.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          <div>
                            <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                              Enlace Destino (URL)
                            </label>
                            <input
                              type="text"
                              value={selectedElement.buttonUrl || ''}
                              onChange={(e) => updateSelectedElement('buttonUrl', e.target.value)}
                              placeholder="https://maps.google.com/..."
                              className="w-full rounded-lg px-2.5 py-1.5 border outline-none font-medium text-xs font-mono"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-main)',
                              }}
                            />
                          </div>

                          <div>
                            <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                              Efecto de Animación
                            </label>
                            <select
                              value={selectedElement.buttonAnimation || 'none'}
                              onChange={(e) => updateSelectedElement('buttonAnimation', e.target.value)}
                              className="w-full rounded-lg px-2.5 py-1.5 border outline-none font-medium text-xs"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-main)',
                              }}
                            >
                              <option value="none">Sin animación</option>
                              <option value="pulse">Latido (Pulse)</option>
                              <option value="bounce">Rebote (Bounce)</option>
                              <option value="shimmer">Brillo (Shimmer)</option>
                            </select>
                          </div>
                        </div>
                      ) : selectedElement.type === 'audio' ? (
                        <div className="pt-2 space-y-3">
                          <AssetPickerPopover
                            partnerId={event?.partner_id}
                            partnerName={
                              event?.partner?.business_name ||
                              event?.partner?.contact_name ||
                              event?.partner?.user?.name ||
                              'ConceptoDigital'
                            }
                            type="audio"
                            accept="audio/*,.mp3,.wav,.ogg,.m4a"
                            label="Archivo de Audio (MP3/WAV)"
                            value={selectedElement.content}
                            onChange={(val) => updateSelectedElement('content', val)}
                          />

                          <div>
                            <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                              Nombre de la Canción / Título
                            </label>
                            <input
                              type="text"
                              value={selectedElement.audioTitle || ''}
                              onChange={(e) => updateSelectedElement('audioTitle', e.target.value)}
                              placeholder="Ej: Canción Principal de los Novios"
                              className="w-full rounded-lg px-2.5 py-1.5 border outline-none font-medium text-xs"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-main)',
                              }}
                            />
                          </div>

                          <div className="space-y-2 pt-1">
                            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold" style={{ color: 'var(--text-main)' }}>
                              <input
                                type="checkbox"
                                checked={selectedElement.audioAutoplay || false}
                                onChange={(e) => updateSelectedElement('audioAutoplay', e.target.checked)}
                                className="w-4 h-4 rounded"
                                style={{ accentColor: 'var(--primary-accent)' }}
                              />
                              Reproducir automáticamente (Autoplay)
                            </label>

                            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold" style={{ color: 'var(--text-main)' }}>
                              <input
                                type="checkbox"
                                checked={selectedElement.audioLoop !== false}
                                onChange={(e) => updateSelectedElement('audioLoop', e.target.checked)}
                                className="w-4 h-4 rounded"
                                style={{ accentColor: 'var(--primary-accent)' }}
                              />
                              Repetir en bucle (Loop)
                            </label>
                          </div>
                        </div>
                      ) : selectedElement.type === 'complement' || selectedElement.widgetType === 'countdown' ? (
                        <div className="pt-2 space-y-3">
                          {/* Selector de Tipo de Widget con Pestañas / Tabs */}
                          {selectedElement.type === 'complement' && (
                            <div>
                              <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                Tipo de Widget Interactivo
                              </label>
                              <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-xl border shadow-2xs" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                {[
                                  { id: 'map', label: 'Mapa', icon: MapPin },
                                  { id: 'rsvp', label: 'RSVP', icon: UserCheck },
                                  { id: 'menu', label: 'Menú', icon: Utensils },
                                  { id: 'countdown', label: 'Timer', icon: Clock },
                                  { id: 'gift', label: 'Regalos', icon: Gift },
                                  { id: 'custom', label: 'Personalizado', icon: Sparkles },
                                ].map((tab) => {
                                  const IconComp = tab.icon;
                                  const isActive = (selectedElement.widgetType || 'map') === tab.id;
                                  return (
                                    <button
                                      key={tab.id}
                                      type="button"
                                      onClick={() => updateSelectedElement('widgetType', tab.id)}
                                      className="flex flex-col items-center justify-center py-2 px-1 rounded-lg text-[9px] font-bold transition-all cursor-pointer border"
                                      style={{
                                        backgroundColor: isActive ? 'var(--primary-accent-light)' : 'var(--bg-app)',
                                        borderColor: isActive ? 'var(--primary-accent)' : 'var(--border-color)',
                                        color: isActive ? 'var(--primary-accent)' : 'var(--text-main)',
                                      }}
                                      title={tab.label}
                                    >
                                      <IconComp size={14} style={{ color: isActive ? 'var(--primary-accent)' : 'var(--text-muted)' }} />
                                      <span className="mt-1 truncate text-[9px]">{tab.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* LISTA DE PLANTILLAS GUARDADAS EN EL INSPECTOR */}
                          <div>
                            <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                              Plantillas Guardadas
                            </label>
                            {loadingWidgets ? (
                              <div className="text-center text-[10px] py-4 rounded-xl border border-dashed opacity-60" style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                                Cargando plantillas...
                              </div>
                            ) : savedWidgets.length === 0 ? (
                              <div className="text-center text-[10px] py-4 px-2 rounded-xl border border-dashed opacity-70" style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                                No hay plantillas guardadas de este tipo.
                              </div>
                            ) : (
                              <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar snap-x snap-mandatory">
                                {savedWidgets.map(widget => (
                                  <div
                                    key={widget.id}
                                    className="min-w-[105px] w-[105px] shrink-0 snap-start rounded-xl border cursor-pointer hover:border-[var(--primary-accent)] transition-all overflow-hidden relative group shadow-2xs"
                                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                                    onClick={() => {
                                      const content = typeof widget.content === 'string' ? JSON.parse(widget.content) : widget.content;
                                      const adjustIds = (el: any): any => ({
                                        ...el,
                                        id: `el-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                                        children: el.children ? el.children.map(adjustIds) : []
                                      });
                                      
                                      const newWidget = adjustIds(content);
                                      newWidget.id = selectedElement.id; // Keep current ID
                                      newWidget.x = selectedElement.x;
                                      newWidget.y = selectedElement.y;
                                      newWidget.componentName = widget.name;
                                      newWidget.widgetType = selectedElement.widgetType;
                                      newWidget.isWidget = true;

                                      updateSelectedElementBatch(newWidget);
                                    }}
                                  >
                                    <div className="h-16 relative flex items-center justify-center p-1.5" style={{ backgroundColor: 'var(--bg-app)' }}>
                                      {isSuperAdmin && (
                                        <button
                                          type="button"
                                          onClick={async (e) => {
                                            e.stopPropagation();
                                            if (confirm(`¿Eliminar la plantilla de widget "${widget.name}"?`)) {
                                              try {
                                                await api.delete(`/widgets/${widget.id}`);
                                                const res = await api.get(`/widgets?type=${selectedElement.widgetType || 'map'}`);
                                                setSavedWidgets(res.data || []);
                                              } catch (err) {
                                                console.error("Error al eliminar la plantilla de widget:", err);
                                              }
                                            }
                                          }}
                                          className="absolute top-1 right-1 z-20 p-1 rounded-md bg-red-500/80 hover:bg-red-600 text-white shadow-xs transition-transform hover:scale-110 cursor-pointer"
                                          title="Eliminar plantilla de la base de datos (SuperAdmin)"
                                        >
                                          <Trash2 size={11} />
                                        </button>
                                      )}
                                      {widget.preview_image ? (
                                        <img src={widget.preview_image} alt={widget.name} className="max-h-full max-w-full object-contain drop-shadow-sm rounded-sm" />
                                      ) : (
                                        <Puzzle className="opacity-30" size={18} style={{ color: 'var(--text-muted)' }} />
                                      )}
                                      <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <span className="text-white text-[10px] font-bold text-center px-2 py-0.5 rounded-md shadow-xs" style={{ backgroundColor: 'var(--primary-accent)' }}>Aplicar</span>
                                      </div>
                                    </div>
                                    <div className="p-1.5 border-t text-[10px] font-bold truncate text-center" style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)', backgroundColor: 'var(--bg-card)' }}>
                                      {widget.name}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Formulario según el Widget Seleccionado */}
                          {(selectedElement.widgetType || 'map') === 'map' && (
                            <div className="space-y-3 pt-1">
                              <div>
                                <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                  Título / Nombre del Lugar
                                </label>
                                <input
                                  type="text"
                                  value={selectedElement.mapTitle || selectedElement.content || ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateSelectedElementBatch({
                                      mapTitle: val,
                                      content: val,
                                    });
                                  }}
                                  placeholder="Ej: Recepción Hacienda Las Palmas"
                                  className="w-full rounded-xl px-3 py-2 border outline-none font-medium text-xs transition-colors focus:border-[var(--primary-accent)]"
                                  style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-main)',
                                  }}
                                />
                              </div>
                              <div>
                                <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                  Dirección Completa
                                </label>
                                <input
                                  type="text"
                                  value={selectedElement.mapAddress || ''}
                                  onChange={(e) => updateSelectedElement('mapAddress', e.target.value)}
                                  placeholder="Ej: Av. Principal #123, Col. Centro, Ciudad"
                                  className="w-full rounded-xl px-3 py-2 border outline-none font-medium text-xs transition-colors focus:border-[var(--primary-accent)]"
                                  style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-main)',
                                  }}
                                />
                              </div>
                              <div>
                                <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                  Enlace de Google Maps / Waze
                                </label>
                                <input
                                  type="text"
                                  value={selectedElement.mapUrl || ''}
                                  onChange={(e) => updateSelectedElement('mapUrl', e.target.value)}
                                  placeholder="https://maps.google.com/..."
                                  className="w-full rounded-xl px-3 py-2 border outline-none font-medium text-xs font-mono transition-colors focus:border-[var(--primary-accent)]"
                                  style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-main)',
                                  }}
                                />
                              </div>
                            </div>
                          )}

                          {selectedElement.widgetType === 'rsvp' && (
                            <div className="space-y-3 pt-1">
                              <div>
                                <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                  Título del Formulario RSVP
                                </label>
                                <input
                                  type="text"
                                  value={selectedElement.rsvpTitle || selectedElement.content || ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateSelectedElementBatch({
                                      rsvpTitle: val,
                                      content: val,
                                    });
                                  }}
                                  placeholder="Ej: Confirmación de Asistencia"
                                  className="w-full rounded-xl px-3 py-2 border outline-none font-medium text-xs transition-colors focus:border-[var(--primary-accent)]"
                                  style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-main)',
                                  }}
                                />
                              </div>
                              <div>
                                <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                  Fecha Límite de Confirmación
                                </label>
                                <input
                                  type="date"
                                  value={selectedElement.rsvpDeadline || ''}
                                  onChange={(e) => updateSelectedElement('rsvpDeadline', e.target.value)}
                                  className="w-full rounded-xl px-3 py-2 border outline-none font-medium text-xs transition-colors focus:border-[var(--primary-accent)]"
                                  style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-main)',
                                  }}
                                />
                              </div>
                              <div className="space-y-2 pt-1">
                                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold" style={{ color: 'var(--text-main)' }}>
                                  <input
                                    type="checkbox"
                                    checked={selectedElement.rsvpAllowPasses !== false}
                                    onChange={(e) => updateSelectedElement('rsvpAllowPasses', e.target.checked)}
                                    className="w-4 h-4 rounded"
                                    style={{ accentColor: 'var(--primary-accent)' }}
                                  />
                                  Solicitar número de pases / acompañantes
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold" style={{ color: 'var(--text-main)' }}>
                                  <input
                                    type="checkbox"
                                    checked={selectedElement.rsvpAllowMessage || false}
                                    onChange={(e) => updateSelectedElement('rsvpAllowMessage', e.target.checked)}
                                    className="w-4 h-4 rounded"
                                    style={{ accentColor: 'var(--primary-accent)' }}
                                  />
                                  Incluir campo de mensaje para los anfitriones
                                </label>
                              </div>
                            </div>
                          )}

                          {selectedElement.widgetType === 'menu' && (
                            <div className="space-y-3 pt-1">
                              <div>
                                <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                  Título de Selección de Menú
                                </label>
                                <input
                                  type="text"
                                  value={selectedElement.menuTitle || selectedElement.content || ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateSelectedElementBatch({
                                      menuTitle: val,
                                      content: val,
                                    });
                                  }}
                                  placeholder="Ej: Selección de Menú"
                                  className="w-full rounded-xl px-3 py-2 border outline-none font-medium text-xs transition-colors focus:border-[var(--primary-accent)]"
                                  style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-main)',
                                  }}
                                />
                              </div>
                              <div>
                                <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                  Opciones de Platillo (Separadas por comas)
                                </label>
                                <input
                                  type="text"
                                  value={(selectedElement.menuOptions || ['Pollo a las Finas Hierbas', 'Filete de Res', 'Opción Vegetariana']).join(', ')}
                                  onChange={(e) => {
                                    const opts = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                                    updateSelectedElement('menuOptions', opts);
                                  }}
                                  placeholder="Ej: Pollo, Res, Vegetariano, Menú Infantil"
                                  className="w-full rounded-xl px-3 py-2 border outline-none font-medium text-xs transition-colors focus:border-[var(--primary-accent)]"
                                  style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-main)',
                                  }}
                                />
                              </div>
                              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold pt-1" style={{ color: 'var(--text-main)' }}>
                                <input
                                  type="checkbox"
                                  checked={selectedElement.menuAllowDietary || false}
                                  onChange={(e) => updateSelectedElement('menuAllowDietary', e.target.checked)}
                                  className="w-4 h-4 rounded"
                                  style={{ accentColor: 'var(--primary-accent)' }}
                                />
                                Campo para alergias o restricciones alimentarias
                              </label>
                            </div>
                          )}

                          {selectedElement.widgetType === 'countdown' && (
                            <div className="space-y-3 pt-1">
                              <div>
                                <div className="flex items-center justify-between mb-1.5">
                                  <label className="block font-extrabold uppercase text-[9px] tracking-wider" style={{ color: 'var(--text-muted)' }}>
                                    Fecha del Evento
                                  </label>
                                  <div className="flex items-center gap-1 p-0.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                    <button
                                      type="button"
                                      onClick={() => updateSelectedElement('countdownDateMode', 'manual')}
                                      className="px-2 py-0.5 text-[9px] font-bold rounded-md transition-all cursor-pointer"
                                      style={{
                                        backgroundColor: (selectedElement.countdownDateMode || 'manual') === 'manual' ? 'var(--primary-accent)' : 'transparent',
                                        color: (selectedElement.countdownDateMode || 'manual') === 'manual' ? '#ffffff' : 'var(--text-muted)',
                                      }}
                                    >
                                      Manual
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateSelectedElementBatch({ countdownDateMode: 'db', countdownDate: '[fecha_evento]' })}
                                      className="px-2 py-0.5 text-[9px] font-bold rounded-md transition-all cursor-pointer flex items-center gap-1"
                                      style={{
                                        backgroundColor: selectedElement.countdownDateMode === 'db' ? 'var(--primary-accent)' : 'transparent',
                                        color: selectedElement.countdownDateMode === 'db' ? '#ffffff' : 'var(--text-muted)',
                                      }}
                                    >
                                      <Calendar size={10} />
                                      <span>Evento</span>
                                    </button>
                                  </div>
                                </div>

                                {selectedElement.countdownDateMode === 'db' ? (
                                  <div 
                                    className="w-full rounded-xl px-3 py-2 border flex items-center gap-2 text-xs font-semibold shadow-2xs"
                                    style={{
                                      backgroundColor: 'var(--primary-accent-light)',
                                      borderColor: 'var(--primary-accent)',
                                      color: 'var(--primary-accent)',
                                    }}
                                  >
                                    <Calendar size={14} className="shrink-0" />
                                    <span className="capitalize truncate">
                                      {event?.event_date
                                        ? new Date(event.event_date).toLocaleString('es-ES', {
                                            weekday: 'long',
                                            day: 'numeric',
                                            month: 'long',
                                            year: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                          })
                                        : 'Fecha del Evento'}
                                    </span>
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-2 gap-2 pt-1">
                                    <div>
                                      <label className="mb-1 block text-xs font-semibold flex items-center gap-1" style={{ color: 'var(--text-main)' }}>
                                        <Calendar size={12} /> Fecha
                                      </label>
                                      <AppDatePicker
                                        value={selectedElement.countdownDate ? selectedElement.countdownDate.slice(0, 10) : new Date().toISOString().slice(0, 10)}
                                        onChange={(dateVal) => {
                                          const currentFull = selectedElement.countdownDate || '';
                                          const timeVal = currentFull.length >= 16 ? currentFull.slice(11, 16) : '18:00';
                                          updateSelectedElementBatch({
                                            countdownDate: dateVal ? `${dateVal}T${timeVal}` : '',
                                            countdownDateMode: 'manual',
                                          });
                                        }}
                                      />
                                    </div>
                                    <div>
                                      <label className="mb-1 block text-xs font-semibold flex items-center gap-1" style={{ color: 'var(--text-main)' }}>
                                        <Clock size={12} /> Hora
                                      </label>
                                      <AppTimePicker
                                        value={selectedElement.countdownDate && selectedElement.countdownDate.length >= 16 ? selectedElement.countdownDate.slice(11, 16) : '18:00'}
                                        onChange={(timeVal) => {
                                          const currentFull = selectedElement.countdownDate || '';
                                          const dateVal = currentFull.length >= 10 ? currentFull.slice(0, 10) : new Date().toISOString().slice(0, 10);
                                          updateSelectedElementBatch({
                                            countdownDate: `${dateVal}T${timeVal}`,
                                            countdownDateMode: 'manual',
                                          });
                                        }}
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {selectedElement.widgetType === 'gift' && (
                            <div className="space-y-3 pt-1">
                              <div>
                                <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                  Título de la Mesa de Regalos
                                </label>
                                <input
                                  type="text"
                                  value={selectedElement.giftTitle || selectedElement.content || ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateSelectedElementBatch({
                                      giftTitle: val,
                                      content: val,
                                    });
                                  }}
                                  placeholder="Ej: Mesa de Regalos"
                                  className="w-full rounded-xl px-3 py-2 border outline-none font-medium text-xs transition-colors focus:border-[var(--primary-accent)]"
                                  style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-main)',
                                  }}
                                />
                              </div>
                              <div>
                                <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                  Tipo de Regalo
                                </label>
                                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                  {[
                                    { id: 'stores', label: 'Tiendas en Línea' },
                                    { id: 'bank', label: 'Datos Bancarios' },
                                  ].map((t) => (
                                    <button
                                      key={t.id}
                                      type="button"
                                      onClick={() => updateSelectedElement('giftType', t.id)}
                                      className="px-2.5 py-1.5 text-[10px] font-bold rounded-lg border transition-all cursor-pointer text-center"
                                      style={{
                                        backgroundColor: (selectedElement.giftType || 'stores') === t.id ? 'var(--primary-accent-light)' : 'var(--bg-app)',
                                        color: (selectedElement.giftType || 'stores') === t.id ? 'var(--primary-accent)' : 'var(--text-main)',
                                        borderColor: (selectedElement.giftType || 'stores') === t.id ? 'var(--primary-accent)' : 'var(--border-color)',
                                      }}
                                    >
                                      {t.label}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {selectedElement.giftType === 'bank' ? (
                                <div>
                                  <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    Detalles Bancarios / CLABE / Cuenta
                                  </label>
                                  <textarea
                                    rows={3}
                                    value={selectedElement.giftBankDetails || ''}
                                    onChange={(e) => updateSelectedElement('giftBankDetails', e.target.value)}
                                    placeholder="Ej: Banco: BBVA Bancomer&#10;CLABE: 012345678901234567&#10;Titular: Juan Perez"
                                    className="w-full rounded-xl px-3 py-2 border outline-none font-medium text-xs font-mono transition-colors focus:border-[var(--primary-accent)]"
                                    style={{
                                      backgroundColor: 'var(--bg-card)',
                                      borderColor: 'var(--border-color)',
                                      color: 'var(--text-main)',
                                    }}
                                  />
                                </div>
                              ) : (
                                <div>
                                  <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    Enlace a Tienda / Mesa de Regalos
                                  </label>
                                  <input
                                    type="text"
                                    value={selectedElement.giftStoreUrl || ''}
                                    onChange={(e) => updateSelectedElement('giftStoreUrl', e.target.value)}
                                    placeholder="https://mesaderegalos.liverpool.com.mx/..."
                                    className="w-full rounded-xl px-3 py-2 border outline-none font-medium text-xs font-mono transition-colors focus:border-[var(--primary-accent)]"
                                    style={{
                                      backgroundColor: 'var(--bg-card)',
                                      borderColor: 'var(--border-color)',
                                      color: 'var(--text-main)',
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          {/* SECCIÓN GUARDAR / CONFIGURAR COMO WIDGET */}
                          <div className="pt-3.5 border-t space-y-2.5" style={{ borderColor: 'var(--border-color)' }}>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--primary-accent)' }}>
                                <Puzzle size={14} />
                                {selectedElement.isWidget ? 'Widget Configurado' : 'Guardar como Widget'}
                              </span>
                              {selectedElement.isWidget && (
                                <span className="text-[9px] font-bold px-2 py-0.5 rounded-md uppercase border" style={{ backgroundColor: 'var(--primary-accent-light)', borderColor: 'var(--primary-accent)', color: 'var(--primary-accent)' }}>
                                  {selectedElement.widgetType || 'custom'}
                                </span>
                              )}
                            </div>
                            {selectedElement.isWidget ? (
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setWidgetModalTitle(selectedElement.componentName || selectedElement.content || 'Mi Widget');
                                    setWidgetModalType(selectedElement.widgetType || 'map');
                                    setIsWidgetModalOpen(true);
                                  }}
                                  className="flex-1 py-1 px-2 rounded-lg border hover:opacity-80 text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer shadow-2xs"
                                  style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                  title="Editar Configuración"
                                >
                                  <Settings size={12} />
                                  <span>Ajustes</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isSavingWidgetTemplate}
                                  onClick={() => handleSaveWidgetToDatabase()}
                                  className={`flex-1 py-1 px-2 rounded-lg text-white text-[11px] font-bold transition-all flex items-center justify-center gap-1 shadow-xs active:scale-95 cursor-pointer ${
                                    widgetSavedId === selectedElement.id ? 'opacity-90' : 'hover:opacity-90'
                                  }`}
                                  style={{ backgroundColor: widgetSavedId === selectedElement.id ? 'var(--success)' : 'var(--primary-accent)' }}
                                  title="Guardar plantilla de Widget en la base de datos"
                                >
                                  {isSavingWidgetTemplate ? (
                                    <>
                                      <CheckCircle2 size={12} className="animate-spin" />
                                      <span>Guardando...</span>
                                    </>
                                  ) : widgetSavedId === selectedElement.id ? (
                                    <>
                                      <CheckCircle2 size={12} />
                                      <span>¡Widget Guardado!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Save size={12} />
                                      <span>Guardar Widget</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setWidgetModalTitle(selectedElement.componentName || selectedElement.content || 'Mi Widget');
                                  setWidgetModalType(selectedElement.widgetType || 'map');
                                  setIsWidgetModalOpen(true);
                                }}
                                className="w-full py-1.5 px-2.5 rounded-lg text-white font-bold text-[11px] flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer hover:opacity-90"
                                style={{ backgroundColor: 'var(--primary-accent)' }}
                              >
                                <Puzzle size={12} />
                                <span>Guardar como Widget</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ) : selectedElement.isComponentParent || selectedElement.type === 'component' ? (
                        <div className="pt-2 space-y-3">
                          <div>
                            <label className="block font-extrabold uppercase text-[9px] tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                              Nombre del Componente
                            </label>
                            <input
                              type="text"
                              value={selectedElement.componentName || selectedElement.content || 'Componente'}
                              onChange={(e) => {
                                const newName = e.target.value;
                                updateSelectedElementBatch({
                                  componentName: newName,
                                  content: newName,
                                });
                              }}
                              placeholder="Nombre del componente"
                              className="w-full rounded-xl px-3 py-2 border outline-none font-medium text-xs transition-colors focus:border-[var(--primary-accent)]"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-main)',
                              }}
                            />
                          </div>

                          {/* SECCIÓN GUARDAR / CONFIGURAR COMO WIDGET */}
                          <div className="pt-3.5 border-t space-y-2.5" style={{ borderColor: 'var(--border-color)' }}>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--primary-accent)' }}>
                                <Puzzle size={14} />
                                {selectedElement.isWidget ? 'Widget Configurado' : 'Guardar como Widget'}
                              </span>
                              {selectedElement.isWidget && (
                                <span className="text-[9px] font-bold px-2 py-0.5 rounded-md uppercase border" style={{ backgroundColor: 'var(--primary-accent-light)', borderColor: 'var(--primary-accent)', color: 'var(--primary-accent)' }}>
                                  {selectedElement.widgetType || 'custom'}
                                </span>
                              )}
                            </div>
                            {selectedElement.isWidget ? (
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setWidgetModalTitle(selectedElement.componentName || selectedElement.content || 'Mi Widget');
                                    setWidgetModalType(selectedElement.widgetType || 'map');
                                    setIsWidgetModalOpen(true);
                                  }}
                                  className="flex-1 py-1 px-2 rounded-lg border hover:opacity-80 text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer shadow-2xs"
                                  style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                  title="Editar Configuración"
                                >
                                  <Settings size={12} />
                                  <span>Ajustes</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isSavingWidgetTemplate}
                                  onClick={() => handleSaveWidgetToDatabase()}
                                  className={`flex-1 py-1 px-2 rounded-lg text-white text-[11px] font-bold transition-all flex items-center justify-center gap-1 shadow-xs active:scale-95 cursor-pointer ${
                                    widgetSavedId === selectedElement.id ? 'opacity-90' : 'hover:opacity-90'
                                  }`}
                                  style={{ backgroundColor: widgetSavedId === selectedElement.id ? 'var(--success)' : 'var(--primary-accent)' }}
                                  title="Guardar plantilla de Widget en la base de datos"
                                >
                                  {isSavingWidgetTemplate ? (
                                    <>
                                      <CheckCircle2 size={12} className="animate-spin" />
                                      <span>Guardando...</span>
                                    </>
                                  ) : widgetSavedId === selectedElement.id ? (
                                    <>
                                      <CheckCircle2 size={12} />
                                      <span>¡Widget Guardado!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Save size={12} />
                                      <span>Guardar Widget</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setWidgetModalTitle(selectedElement.componentName || selectedElement.content || 'Mi Widget');
                                  setWidgetModalType(selectedElement.widgetType || 'map');
                                  setIsWidgetModalOpen(true);
                                }}
                                className="w-full py-1.5 px-2.5 rounded-lg text-white font-bold text-[11px] flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer hover:opacity-90"
                                style={{ backgroundColor: 'var(--primary-accent)' }}
                              >
                                <Puzzle size={12} />
                                <span>Guardar como Widget</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="pt-2 space-y-2">
                          <div className="flex gap-2">
                            {/* COLUMNA IZQUIERDA CON ÍCONOS DE ACCIÓN */}
                            <div className="flex flex-col items-center gap-1.5 p-1 rounded-xl border shrink-0" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                              {/* Botón 1: Candado / Bloqueo de Campo */}
                              <button
                                type="button"
                                onClick={() => {
                                  const isCurrentlyLocked = selectedElement.isEditableInWidget === false;
                                  updateSelectedElement('isEditableInWidget', isCurrentlyLocked ? true : false);
                                }}
                                title={
                                  selectedElement.isEditableInWidget === false
                                    ? 'Campo Bloqueado (Clic para desbloquear)'
                                    : 'Campo Desbloqueado / Normal (Clic para bloquear en rojo)'
                                }
                                className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                                  selectedElement.isEditableInWidget === false
                                    ? 'bg-red-500/20 text-red-500 border-red-500/40 shadow-xs font-bold'
                                    : 'bg-transparent text-gray-400 hover:bg-black/10 dark:hover:bg-white/10 border-transparent'
                                }`}
                              >
                                {selectedElement.isEditableInWidget === false ? <Lock size={13} /> : <Unlock size={13} />}
                              </button>

                              <div className="w-4 h-px opacity-30" style={{ backgroundColor: 'var(--border-color)' }} />

                              {/* Botón Único Modo: Alterna entre Texto Libre (Type) y Base de Datos (Database) */}
                              <button
                                type="button"
                                onClick={() => {
                                  const isDbMode = selectedElement.contentMode === 'db' || selectedElement.content?.includes('[');
                                  const newMode = isDbMode ? 'text' : 'db';
                                  updateSelectedElement('contentMode', newMode);
                                  if (newMode === 'db') {
                                    setShowDbInspectorPopover(true);
                                  } else {
                                    setShowDbInspectorPopover(false);
                                  }
                                }}
                                title={
                                  selectedElement.contentMode === 'db' || selectedElement.content?.includes('[')
                                    ? 'Modo Base de Datos activo (Clic para cambiar a Texto Libre)'
                                    : 'Modo Texto Libre (Clic para activar Modo Base de Datos)'
                                }
                                className="p-1.5 rounded-lg border transition-all cursor-pointer"
                                style={{
                                  backgroundColor: selectedElement.contentMode === 'db' || selectedElement.content?.includes('[') ? 'var(--primary-accent-light)' : 'transparent',
                                  borderColor: selectedElement.contentMode === 'db' || selectedElement.content?.includes('[') ? 'var(--primary-accent)' : 'transparent',
                                  color: selectedElement.contentMode === 'db' || selectedElement.content?.includes('[') ? 'var(--primary-accent)' : 'var(--text-muted)',
                                }}
                              >
                                {selectedElement.contentMode === 'db' || selectedElement.content?.includes('[') ? (
                                  <Database size={13} />
                                ) : (
                                  <Type size={13} />
                                )}
                              </button>
                            </div>

                            {/* ÁREA DERECHA: TEXTAREA + INSPECTOR INTELIGENTE POPUP */}
                            <div className="flex-1 relative">
                              <textarea
                                rows={3}
                                value={selectedElement.content || ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateSelectedElement('content', val);
                                  
                                  // Si está escribiendo un corchete "[" o "[]", abre las opciones automáticamente
                                  if (val.includes('[') || val.endsWith('[') || val.endsWith('[]')) {
                                    setShowDbInspectorPopover(true);
                                    const match = val.match(/\[([^\]]*)$/);
                                    if (match) {
                                      setDbSearchQuery(match[1]);
                                    }
                                  }
                                }}
                                placeholder="Escribe el texto o coloca un campo entre corchetes [nombre_invitado]..."
                                className="w-full rounded-xl px-3 py-2 border outline-none font-medium text-xs resize-y transition-all"
                                style={{
                                  backgroundColor: 'var(--bg-card)',
                                  borderColor: selectedElement.content?.includes('[') ? 'var(--primary-accent)' : 'var(--border-color)',
                                  color: 'var(--text-main)',
                                }}
                              />

                              {/* Botón flotante rápido para abrir Inspector de BD */}
                              <div className="flex items-center justify-between mt-1">
                                <button
                                  type="button"
                                  onClick={() => setShowDbInspectorPopover(!showDbInspectorPopover)}
                                  className="text-[10px] font-extrabold flex items-center gap-1 px-2 py-0.5 rounded-lg border transition-all cursor-pointer"
                                  style={{
                                    backgroundColor: showDbInspectorPopover ? 'var(--primary-accent-light)' : 'var(--bg-card)',
                                    borderColor: showDbInspectorPopover ? 'var(--primary-accent)' : 'var(--border-color)',
                                    color: 'var(--primary-accent)',
                                  }}
                                >
                                  <Brackets size={12} />
                                  <span>Campos BD [ ]</span>
                                </button>

                                {selectedElement.content?.includes('[') && (
                                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 uppercase" style={{ backgroundColor: 'var(--primary-accent-light)', borderColor: 'var(--primary-accent)', color: 'var(--primary-accent)' }}>
                                    <Database size={10} />
                                    <span>Variable BD</span>
                                  </span>
                                )}
                              </div>

                              {/* POPUP: INSPECTOR INTELIGENTE DE BASE DE DATOS CON SENSIVILIDAD A TIPO DE WIDGET */}
                              {showDbInspectorPopover && (() => {
                                const parentElement = elements.find(e => e.id === selectedElement.parentId);
                                const activeWidgetType = selectedElement.widgetType || parentElement?.widgetType;
                                
                                const widgetLabels: Record<string, { label: string; icon: string }> = {
                                  countdown: { label: 'Cuenta Regresiva', icon: '⏳' },
                                  rsvp: { label: 'RSVP / Confirmación', icon: '✅' },
                                  gift: { label: 'Mesa de Regalos', icon: '🎁' },
                                  map: { label: 'Ubicación / Mapa', icon: '📍' },
                                  menu: { label: 'Menú', icon: '🍽️' },
                                  custom: { label: 'Widget Personalizado', icon: '🧩' },
                                };

                                const widgetMeta = activeWidgetType ? widgetLabels[activeWidgetType] : null;

                                const filtered = DB_FIELDS.filter(f =>
                                  f.label.toLowerCase().includes(dbSearchQuery.toLowerCase()) ||
                                  f.key.toLowerCase().includes(dbSearchQuery.toLowerCase()) ||
                                  f.description.toLowerCase().includes(dbSearchQuery.toLowerCase())
                                );

                                const recommended = activeWidgetType ? filtered.filter(f => f.category === activeWidgetType) : [];
                                const others = activeWidgetType ? filtered.filter(f => f.category !== activeWidgetType) : filtered;

                                return (
                                  <div
                                    className="absolute left-0 right-0 z-50 mt-1 p-3 rounded-2xl border shadow-2xl space-y-2.5 backdrop-blur-md animate-in fade-in zoom-in-95 duration-150"
                                    style={{
                                      backgroundColor: 'var(--bg-card)',
                                      borderColor: 'var(--primary-accent)',
                                      color: 'var(--text-main)',
                                    }}
                                  >
                                    <div className="flex items-center justify-between pb-1.5 border-b" style={{ borderColor: 'var(--border-color)' }}>
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1" style={{ color: 'var(--primary-accent)' }}>
                                          <Database size={13} />
                                          Campos BD
                                        </span>
                                        {widgetMeta && (
                                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1" style={{ backgroundColor: 'var(--primary-accent-light)', borderColor: 'var(--primary-accent)', color: 'var(--primary-accent)' }}>
                                            <span>{widgetMeta.icon}</span>
                                            <span>{widgetMeta.label}</span>
                                          </span>
                                        )}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => setShowDbInspectorPopover(false)}
                                        className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                                        style={{ color: 'var(--text-muted)' }}
                                      >
                                        <X size={13} />
                                      </button>
                                    </div>

                                    <div className="relative">
                                      <Search size={13} className="absolute left-2.5 top-2.5" style={{ color: 'var(--text-muted)' }} />
                                      <input
                                        type="text"
                                        value={dbSearchQuery}
                                        onChange={(e) => setDbSearchQuery(e.target.value)}
                                        placeholder="Buscar campo (ej: días, invitado, mesa)..."
                                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border outline-none font-medium transition-colors focus:border-[var(--primary-accent)]"
                                        style={{
                                          backgroundColor: 'var(--bg-app)',
                                          borderColor: 'var(--border-color)',
                                          color: 'var(--text-main)',
                                        }}
                                      />
                                    </div>

                                    <div className="max-h-56 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                                      {/* RECOMENDADOS PARA EL WIDGET ACTUAL */}
                                      {recommended.length > 0 && (
                                        <div className="space-y-1">
                                          <div className="text-[9px] font-extrabold uppercase tracking-wider flex items-center gap-1" style={{ color: 'var(--primary-accent)' }}>
                                            <span>⭐</span>
                                            <span>Recomendados para {widgetMeta?.label || 'Widget'}</span>
                                          </div>
                                          {recommended.map((field) => (
                                            <button
                                              key={field.key}
                                              type="button"
                                              onClick={() => {
                                                let currentContent = selectedElement.content || '';
                                                if (/\[[^\]]*$/.test(currentContent)) {
                                                  currentContent = currentContent.replace(/\[[^\]]*$/, `[${field.key}]`);
                                                } else {
                                                  currentContent = `${currentContent}[${field.key}]`;
                                                }
                                                updateSelectedElementBatch({
                                                  content: currentContent,
                                                  contentMode: 'db',
                                                  dbField: field.key,
                                                });
                                                setShowDbInspectorPopover(false);
                                                setDbSearchQuery('');
                                              }}
                                              className="w-full flex items-center justify-between p-2 rounded-xl text-left transition-all cursor-pointer group border shadow-2xs"
                                              style={{
                                                backgroundColor: 'var(--primary-accent-light)',
                                                borderColor: 'var(--primary-accent)',
                                              }}
                                            >
                                              <div className="flex items-center gap-2">
                                                <span className="text-base">{field.icon}</span>
                                                <div>
                                                  <div className="text-xs font-bold" style={{ color: 'var(--primary-accent)' }}>
                                                    {field.label}
                                                  </div>
                                                  <div className="text-[10px] font-mono font-bold" style={{ color: 'var(--primary-accent)' }}>
                                                    [{field.key}]
                                                  </div>
                                                </div>
                                              </div>
                                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg text-white shadow-2xs" style={{ backgroundColor: 'var(--primary-accent)' }}>
                                                + Insertar
                                              </span>
                                            </button>
                                          ))}
                                        </div>
                                      )}

                                      {/* OTROS CAMPOS */}
                                      {others.length > 0 && (
                                        <div className="space-y-1">
                                          {recommended.length > 0 && (
                                            <div className="text-[9px] font-extrabold uppercase tracking-wider pt-1" style={{ color: 'var(--text-muted)' }}>
                                              Otros Campos Disponibles
                                            </div>
                                          )}
                                          {others.map((field) => (
                                            <button
                                              key={field.key}
                                              type="button"
                                              onClick={() => {
                                                let currentContent = selectedElement.content || '';
                                                if (/\[[^\]]*$/.test(currentContent)) {
                                                  currentContent = currentContent.replace(/\[[^\]]*$/, `[${field.key}]`);
                                                } else {
                                                  currentContent = `${currentContent}[${field.key}]`;
                                                }
                                                updateSelectedElementBatch({
                                                  content: currentContent,
                                                  contentMode: 'db',
                                                  dbField: field.key,
                                                });
                                                setShowDbInspectorPopover(false);
                                                setDbSearchQuery('');
                                              }}
                                              className="w-full flex items-center justify-between p-2 rounded-xl text-left transition-all cursor-pointer group border"
                                              style={{
                                                backgroundColor: 'var(--bg-app)',
                                                borderColor: 'var(--border-color)',
                                              }}
                                            >
                                              <div className="flex items-center gap-2">
                                                <span className="text-base">{field.icon}</span>
                                                <div>
                                                  <div className="text-xs font-bold" style={{ color: 'var(--text-main)' }}>
                                                    {field.label}
                                                  </div>
                                                  <div className="text-[10px] font-mono font-bold" style={{ color: 'var(--primary-accent)' }}>
                                                    [{field.key}]
                                                  </div>
                                                </div>
                                              </div>
                                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-colors group-hover:bg-black/10 dark:group-hover:bg-white/10" style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                                                + Insertar
                                              </span>
                                            </button>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 1.5 ACORDEÓN: ELEMENTO 3D (solo 3d) */}
                {selectedElement.type === '3d' && (
                  <div className="border-t" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                    <div className="w-full flex items-center justify-between px-4 py-3 select-none">
                      <button
                        type="button"
                        onClick={() => toggleSection('threeD')}
                        className="flex-1 flex items-center justify-between font-extrabold uppercase text-[10px] cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors pr-2"
                        style={{ color: openSections.threeD ? 'var(--primary-accent)' : 'var(--text-muted)' }}
                      >
                        <span className="flex items-center gap-1.5">
                          <span>Elemento 3D</span>
                          {!isSuperAdmin && selectedElement.lockedSections?.threeD && (
                            <Lock size={12} className="text-amber-500 shrink-0" title="Propiedad restringida por el diseñador" />
                          )}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowThreeDModal(true);
                            }}
                            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                            title="Configurar objeto 3D y pivote"
                            style={{ color: 'var(--primary-accent)' }}
                          >
                            <Settings size={13} />
                          </button>
                          {openSections.threeD ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </div>
                      </button>
                      
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            const currentLocks = selectedElement.lockedSections || {};
                            updateSelectedElement('lockedSections', {
                              ...currentLocks,
                              threeD: !currentLocks.threeD
                            });
                          }}
                          className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                          title={selectedElement.lockedSections?.threeD ? "Desbloquear sección para usuario" : "Bloquear sección para usuario"}
                          style={{ color: selectedElement.lockedSections?.threeD ? 'var(--primary-accent)' : 'var(--text-muted)' }}
                        >
                          {selectedElement.lockedSections?.threeD ? <Lock size={13} /> : <Unlock size={13} />}
                        </button>
                      )}
                    </div>

                    {openSections.threeD && (() => {
                      if (isElementSectionLocked(selectedElement, 'threeD')) {
                        return (
                          <div className="px-4 pb-4 pt-1">
                            <div className="p-3 rounded-lg border flex items-center gap-2 text-[10px] font-bold opacity-80" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                              <Lock size={14} className="text-amber-500" />
                              Esta sección ha sido bloqueada por el diseñador.
                            </div>
                          </div>
                        );
                      }
                      
                      return (
                        <div className="px-4 pb-4 pt-1 space-y-4 animate-in slide-in-from-top-1 fade-in duration-200">
                          <div className="space-y-3">
                            <div className="space-y-2 pt-1 border-b pb-3" style={{ borderColor: 'var(--border-color)' }}>
                              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold" style={{ color: 'var(--text-main)' }}>
                                <input
                                  type="checkbox"
                                  checked={selectedElement.modelAutoPlay !== false}
                                  onChange={(e) => updateSelectedElement('modelAutoPlay', e.target.checked)}
                                  className="w-4 h-4 rounded"
                                  style={{ accentColor: 'var(--primary-accent)' }}
                                />
                                Reproducir animación 3D nativa (Autoplay)
                              </label>

                              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold" style={{ color: 'var(--text-main)' }}>
                                <input
                                  type="checkbox"
                                  checked={selectedElement.modelAutoRotate || false}
                                  onChange={(e) => updateSelectedElement('modelAutoRotate', e.target.checked)}
                                  className="w-4 h-4 rounded"
                                  style={{ accentColor: 'var(--primary-accent)' }}
                                />
                                Rotación automática 360° (Auto-rotate)
                              </label>
                            </div>

                            <span className="block font-extrabold uppercase text-[10px] text-amber-500 tracking-wider">
                              Orientación & Rotación 3D (X, Y, Z)
                            </span>

                            <div className="grid grid-cols-3 gap-1.5">
                              <div>
                                <label className="block font-extrabold mb-1 uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                  Rot X (°)
                                </label>
                                <InspectorNumberInput
                                  value={selectedElement.rotationX || 0}
                                  min={-360}
                                  max={360}
                                  step={5}
                                  onChange={(val) => updateSelectedElement('rotationX', val)}
                                />
                              </div>
                              <div>
                                <label className="block font-extrabold mb-1 uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                  Rot Y (°)
                                </label>
                                <InspectorNumberInput
                                  value={selectedElement.rotationY || 0}
                                  min={-360}
                                  max={360}
                                  step={5}
                                  onChange={(val) => updateSelectedElement('rotationY', val)}
                                />
                              </div>
                              <div>
                                <label className="block font-extrabold mb-1 uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                  Rot Z (°)
                                </label>
                                <InspectorNumberInput
                                  value={selectedElement.rotationZ || 0}
                                  min={-360}
                                  max={360}
                                  step={5}
                                  onChange={(val) => updateSelectedElement('rotationZ', val)}
                                />
                              </div>
                            </div>

                            <span className="block font-extrabold uppercase text-[10px] text-amber-500 tracking-wider pt-1">
                              Escala 3D Tridimensional
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              <div>
                                <label className="block font-extrabold mb-1 uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                  Escala X
                                </label>
                                <InspectorNumberInput
                                  value={selectedElement.modelScaleX ?? 1}
                                  min={0.1}
                                  max={10}
                                  step={0.1}
                                  isFloat={true}
                                  onChange={(val) => updateSelectedElement('modelScaleX', val)}
                                />
                              </div>
                              <div>
                                <label className="block font-extrabold mb-1 uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                  Escala Y
                                </label>
                                <InspectorNumberInput
                                  value={selectedElement.modelScaleY ?? 1}
                                  min={0.1}
                                  max={10}
                                  step={0.1}
                                  isFloat={true}
                                  onChange={(val) => updateSelectedElement('modelScaleY', val)}
                                />
                              </div>
                              <div>
                                <label className="block font-extrabold mb-1 uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                  Escala Z
                                </label>
                                <InspectorNumberInput
                                  value={selectedElement.modelScaleZ ?? 1}
                                  min={0.1}
                                  max={10}
                                  step={0.1}
                                  isFloat={true}
                                  onChange={(val) => updateSelectedElement('modelScaleZ', val)}
                                />
                              </div>
                            </div>

                            <span className="block font-extrabold uppercase text-[10px] text-amber-500 tracking-wider pt-1">
                              Pivote / Posición 3D (X, Y, Z)
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              <div>
                                <label className="block font-extrabold mb-1 uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                  Pos X (m)
                                </label>
                                <InspectorNumberInput
                                  value={selectedElement.modelOffsetX ?? 0}
                                  min={-100}
                                  max={100}
                                  step={0.1}
                                  isFloat={true}
                                  onChange={(val) => updateSelectedElement('modelOffsetX', val)}
                                />
                              </div>
                              <div>
                                <label className="block font-extrabold mb-1 uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                  Pos Y (m)
                                </label>
                                <InspectorNumberInput
                                  value={selectedElement.modelOffsetY ?? 0}
                                  min={-100}
                                  max={100}
                                  step={0.1}
                                  isFloat={true}
                                  onChange={(val) => updateSelectedElement('modelOffsetY', val)}
                                />
                              </div>
                              <div>
                                <label className="block font-extrabold mb-1 uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                  Pos Z (m)
                                </label>
                                <InspectorNumberInput
                                  value={selectedElement.modelOffsetZ ?? 0}
                                  min={-100}
                                  max={100}
                                  step={0.1}
                                  isFloat={true}
                                  onChange={(val) => updateSelectedElement('modelOffsetZ', val)}
                                />
                              </div>
                            </div>

                            <span className="block font-extrabold uppercase text-[10px] text-amber-500 tracking-wider pt-1">
                              Renderizado 3D
                            </span>

                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="block font-extrabold uppercase text-[9px] tracking-wider" style={{ color: 'var(--text-muted)' }}>
                                  Intensidad de Sombra 3D
                                </label>
                                <span className="text-[11px] font-mono font-bold" style={{ color: 'var(--primary-accent)' }}>
                                  {((selectedElement.modelShadowIntensity ?? 0.5) * 100).toFixed(0)}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={1}
                                step={0.05}
                                value={selectedElement.modelShadowIntensity ?? 0.5}
                                onChange={(e) => updateSelectedElement('modelShadowIntensity', parseFloat(e.target.value))}
                                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer"
                                style={{ backgroundColor: 'var(--border-color)', accentColor: 'var(--primary-accent)' }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* 2. ACORDEÓN: POSICIÓN & TAMAÑO */}
                <div className="border-t" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                  <div className="w-full flex items-center justify-between px-4 py-3 select-none">
                    <button
                      type="button"
                      onClick={() => toggleSection('transform')}
                      className="flex-1 flex items-center justify-between font-extrabold uppercase text-[10px] cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors pr-2"
                      style={{ color: openSections.transform ? 'var(--primary-accent)' : 'var(--text-muted)' }}
                    >
                      <span className="flex items-center gap-1.5">
                        <span>Posición & Tamaño</span>
                        {!isSuperAdmin && selectedElement.lockedSections?.transform && (
                          <Lock size={12} className="text-amber-500 shrink-0" title="Propiedad restringida por el diseñador" />
                        )}
                      </span>
                      {openSections.transform ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>

                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSectionLock('transform');
                        }}
                        className={`p-1 rounded-md border transition-all cursor-pointer shrink-0 ${
                          selectedElement.lockedSections?.transform
                            ? 'bg-amber-500/20 text-amber-500 border-amber-500/40 shadow-xs'
                            : 'hover:bg-black/10 dark:hover:bg-white/10 text-gray-400 border-transparent'
                        }`}
                        title={
                          selectedElement.lockedSections?.transform
                            ? 'Bloqueado para otros roles (Clic para permitir edición)'
                            : 'Permitido para otros roles (Clic para bloquear edición)'
                        }
                      >
                        {selectedElement.lockedSections?.transform ? <Lock size={13} /> : <Unlock size={13} />}
                      </button>
                    )}
                  </div>

                  {openSections.transform && (() => {
                    const parentComp = selectedElement.parentComponentId
                      ? getSelectedElementRecursive(elements, selectedElement.parentComponentId)
                      : undefined;
                    const sceneW = activeScene?.resolutionWidth || 1080;
                    const sceneH = activeScene?.resolutionHeight || 1920;

                    const parentWidth = parentComp
                      ? (parentComp.widthUnit === '%' ? (parentComp.width / 100) * sceneW : parentComp.width)
                      : sceneW;
                    const parentHeight = parentComp
                      ? (parentComp.heightUnit === '%' ? (parentComp.height / 100) * sceneH : parentComp.height)
                      : sceneH;

                    const elemPixW = selectedElement.widthUnit === '%' ? (selectedElement.width / 100) * parentWidth : selectedElement.width;
                    const elemPixH = selectedElement.heightUnit === '%' ? (selectedElement.height / 100) * parentHeight : selectedElement.height;

                    const setAlignedX = (targetPixX: number) => {
                      const newVal = selectedElement.xUnit === '%'
                        ? parseFloat(((targetPixX / parentWidth) * 100).toFixed(1))
                        : Math.round(targetPixX);
                      updateSelectedElement('x', newVal);
                    };

                    const setAlignedY = (targetPixY: number) => {
                      const newVal = selectedElement.yUnit === '%'
                        ? parseFloat(((targetPixY / parentHeight) * 100).toFixed(1))
                        : Math.round(targetPixY);
                      updateSelectedElement('y', newVal);
                    };

                    return (
                    <div
                      className={`px-4 pb-3 pt-2 border-t space-y-3 transition-opacity ${
                        isElementTransformLocked(selectedElement)
                          ? 'opacity-60 pointer-events-none select-none'
                          : ''
                      }`}
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      {/* Botones de Alineación, Volteo & Aspect Ratio */}
                      <div className="flex items-center justify-between gap-0.5 p-0.5 rounded-lg border shadow-2xs" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                        {/* Grupo 1: Alineación Horizontal */}
                        <div className="flex items-center gap-0">
                          <button
                            onClick={() => {
                              const rad = ((selectedElement.rotation || 0) * Math.PI) / 180;
                              const cos = Math.abs(Math.cos(rad));
                              const sin = Math.abs(Math.sin(rad));
                              const bboxW = elemPixW * cos + elemPixH * sin;
                              const targetX = (bboxW - elemPixW) / 2;
                              setAlignedX(targetX);
                            }}
                            className="p-1 rounded-md hover:opacity-80 transition-colors"
                            style={{ color: 'var(--text-main)' }}
                            title="Alinear a la izquierda del contenedor"
                          >
                            <AlignStartVertical size={13} />
                          </button>
                          <button
                            onClick={() => setAlignedX((parentWidth - elemPixW) / 2)}
                            className="p-1 rounded-md hover:opacity-80 transition-colors"
                            style={{ color: 'var(--text-main)' }}
                            title="Alinear al centro horizontal del contenedor"
                          >
                            <AlignCenterVertical size={13} />
                          </button>
                          <button
                            onClick={() => {
                              const rad = ((selectedElement.rotation || 0) * Math.PI) / 180;
                              const cos = Math.abs(Math.cos(rad));
                              const sin = Math.abs(Math.sin(rad));
                              const bboxW = elemPixW * cos + elemPixH * sin;
                              const targetX = parentWidth - bboxW + (bboxW - elemPixW) / 2;
                              setAlignedX(targetX);
                            }}
                            className="p-1 rounded-md hover:opacity-80 transition-colors"
                            style={{ color: 'var(--text-main)' }}
                            title="Alinear a la derecha del contenedor"
                          >
                            <AlignEndVertical size={13} />
                          </button>
                        </div>

                        <div className="h-3.5 w-px shrink-0 opacity-60" style={{ backgroundColor: 'var(--border-color)' }} />

                        {/* Grupo 2: Alineación Vertical */}
                        <div className="flex items-center gap-0">
                          <button
                            onClick={() => {
                              const rad = ((selectedElement.rotation || 0) * Math.PI) / 180;
                              const cos = Math.abs(Math.cos(rad));
                              const sin = Math.abs(Math.sin(rad));
                              const bboxH = elemPixW * sin + elemPixH * cos;
                              const targetY = (bboxH - elemPixH) / 2;
                              setAlignedY(targetY);
                            }}
                            className="p-1 rounded-md hover:opacity-80 transition-colors"
                            style={{ color: 'var(--text-main)' }}
                            title="Alinear arriba del contenedor"
                          >
                            <AlignStartHorizontal size={13} />
                          </button>
                          <button
                            onClick={() => setAlignedY((parentHeight - elemPixH) / 2)}
                            className="p-1 rounded-md hover:opacity-80 transition-colors"
                            style={{ color: 'var(--text-main)' }}
                            title="Alinear al centro vertical del contenedor"
                          >
                            <AlignCenterHorizontal size={13} />
                          </button>
                          <button
                            onClick={() => {
                              const rad = ((selectedElement.rotation || 0) * Math.PI) / 180;
                              const cos = Math.abs(Math.cos(rad));
                              const sin = Math.abs(Math.sin(rad));
                              const bboxH = elemPixW * sin + elemPixH * cos;
                              const targetY = parentHeight - bboxH + (bboxH - elemPixH) / 2;
                              setAlignedY(targetY);
                            }}
                            className="p-1 rounded-md hover:opacity-80 transition-colors"
                            style={{ color: 'var(--text-main)' }}
                            title="Alinear abajo del contenedor"
                          >
                            <AlignEndHorizontal size={13} />
                          </button>
                        </div>

                        <div className="h-3.5 w-px shrink-0 opacity-60" style={{ backgroundColor: 'var(--border-color)' }} />

                        {/* Grupo 3: Volteo / Flip & Aspect Ratio */}
                        <div className="flex items-center gap-0">
                          <button
                            onClick={() => updateSelectedElement('flipH', !selectedElement.flipH)}
                            className="p-1 rounded-md transition-colors border"
                            style={{
                              backgroundColor: selectedElement.flipH ? 'var(--primary-accent-light)' : 'transparent',
                              borderColor: selectedElement.flipH ? 'var(--primary-accent)' : 'transparent',
                              color: selectedElement.flipH ? 'var(--primary-accent)' : 'var(--text-main)',
                            }}
                            title="Voltear horizontal (Flip H)"
                          >
                            <FlipHorizontal size={13} />
                          </button>
                          <button
                            onClick={() => updateSelectedElement('flipV', !selectedElement.flipV)}
                            className="p-1 rounded-md transition-colors border"
                            style={{
                              backgroundColor: selectedElement.flipV ? 'var(--primary-accent-light)' : 'transparent',
                              borderColor: selectedElement.flipV ? 'var(--primary-accent)' : 'transparent',
                              color: selectedElement.flipV ? 'var(--primary-accent)' : 'var(--text-main)',
                            }}
                            title="Voltear vertical (Flip V)"
                          >
                            <FlipVertical size={13} />
                          </button>

                          <div className="h-3.5 w-px mx-0.5 shrink-0 opacity-60" style={{ backgroundColor: 'var(--border-color)' }} />

                          <button
                            onClick={() => updateSelectedElement('keepAspectRatio', !selectedElement.keepAspectRatio)}
                            className="p-1 rounded-md transition-colors border"
                            style={{
                              backgroundColor: selectedElement.keepAspectRatio ? 'var(--primary-accent-light)' : 'transparent',
                              borderColor: selectedElement.keepAspectRatio ? 'var(--primary-accent)' : 'transparent',
                              color: selectedElement.keepAspectRatio ? 'var(--primary-accent)' : 'var(--text-main)',
                            }}
                            title={selectedElement.keepAspectRatio ? "Aspect Ratio Bloqueado (Proporcional)" : "Aspect Ratio Libre"}
                          >
                            <Ratio size={13} />
                          </button>

                          <button
                            onClick={() => {
                              updateSelectedElementBatch({
                                x: 0,
                                y: 0,
                                width: parentWidth,
                                height: parentHeight,
                              });
                            }}
                            className="p-1 rounded-md transition-colors hover:bg-black/10 dark:hover:bg-white/10 border border-transparent"
                            style={{ color: 'var(--primary-accent)' }}
                            title={parentComp ? `Ajustar al componente padre (${parentWidth}x${parentHeight})` : `Ajustar al lienzo principal (${parentWidth}x${parentHeight})`}
                          >
                            <Maximize size={13} />
                          </button>
                        </div>
                      </div>

                      {/* Coordenadas X, Y arriba | W, H abajo (Iconos al lado del control) */}
                      <div className="grid grid-cols-2 gap-2 font-mono">
                        {/* Fila 1: X e Y */}
                        <div className="flex items-center gap-1.5" title="Posición X (Horizontal)">
                          <MoveHorizontal size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                          <div className="flex-1 min-w-0 flex items-center gap-1">
                            <InspectorNumberInput
                              value={selectedElement.x}
                              unit={selectedElement.xUnit || 'px'}
                              canvasDimension={parentWidth}
                              onChange={(val, newUnit) => {
                                const targetUnit = newUnit || selectedElement.xUnit || 'px';
                                updateSelectedElementBatch({ x: val, xUnit: targetUnit });
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const currentUnit = selectedElement.xUnit || 'px';
                                const nextUnit = currentUnit === 'px' ? '%' : 'px';
                                const currentVal = selectedElement.x || 0;
                                const newVal = nextUnit === '%'
                                  ? parseFloat(((currentVal / parentWidth) * 100).toFixed(1))
                                  : Math.round((currentVal / 100) * parentWidth);
                                updateSelectedElementBatch({ x: newVal, xUnit: nextUnit });
                              }}
                              className="w-6 h-6 text-[9px] font-bold rounded border flex items-center justify-center transition-colors hover:bg-black/10 dark:hover:bg-white/10 shrink-0 select-none"
                              style={{
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-muted)',
                              }}
                              title="Cambiar unidad de X (px / %)"
                            >
                              {selectedElement.xUnit || 'px'}
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5" title="Posición Y (Vertical)">
                          <MoveVertical size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                          <div className="flex-1 min-w-0 flex items-center gap-1">
                            <InspectorNumberInput
                              value={selectedElement.y}
                              unit={selectedElement.yUnit || 'px'}
                              canvasDimension={parentHeight}
                              onChange={(val, newUnit) => {
                                const targetUnit = newUnit || selectedElement.yUnit || 'px';
                                updateSelectedElementBatch({ y: val, yUnit: targetUnit });
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const currentUnit = selectedElement.yUnit || 'px';
                                const nextUnit = currentUnit === 'px' ? '%' : 'px';
                                const currentVal = selectedElement.y || 0;
                                const newVal = nextUnit === '%'
                                  ? parseFloat(((currentVal / parentHeight) * 100).toFixed(1))
                                  : Math.round((currentVal / 100) * parentHeight);
                                updateSelectedElementBatch({ y: newVal, yUnit: nextUnit });
                              }}
                              className="w-6 h-6 text-[9px] font-bold rounded border flex items-center justify-center transition-colors hover:bg-black/10 dark:hover:bg-white/10 shrink-0 select-none"
                              style={{
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-muted)',
                              }}
                              title="Cambiar unidad de Y (px / %)"
                            >
                              {selectedElement.yUnit || 'px'}
                            </button>
                          </div>
                        </div>

                        {/* Fila 2: W e H */}
                        <div className="flex items-center gap-1.5" title="Anchura (W)">
                          <ArrowLeftRight size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                          <div className="flex-1 min-w-0 flex items-center gap-1">
                            <InspectorNumberInput
                              value={selectedElement.width}
                              unit={selectedElement.widthUnit || 'px'}
                              min={1}
                              canvasDimension={parentWidth}
                              onChange={(val, newUnit) => {
                                const targetUnit = newUnit || selectedElement.widthUnit || 'px';
                                updateSelectedElementBatch({ width: val, widthUnit: targetUnit });
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const currentUnit = selectedElement.widthUnit || 'px';
                                const nextUnit = currentUnit === 'px' ? '%' : 'px';
                                const currentVal = selectedElement.width || 0;
                                const newVal = nextUnit === '%'
                                  ? parseFloat(((currentVal / parentWidth) * 100).toFixed(1))
                                  : Math.round((currentVal / 100) * parentWidth);
                                updateSelectedElementBatch({ width: newVal, widthUnit: nextUnit });
                              }}
                              className="w-6 h-6 text-[9px] font-bold rounded border flex items-center justify-center transition-colors hover:bg-black/10 dark:hover:bg-white/10 shrink-0 select-none"
                              style={{
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-muted)',
                              }}
                              title="Cambiar unidad de Anchura (px / %)"
                            >
                              {selectedElement.widthUnit || 'px'}
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5" title="Altura (H)">
                          <ArrowUpDown size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                          <div className="flex-1 min-w-0 flex items-center gap-1">
                            <InspectorNumberInput
                              value={selectedElement.height}
                              unit={selectedElement.heightUnit || 'px'}
                              min={1}
                              canvasDimension={parentHeight}
                              onChange={(val, newUnit) => {
                                const targetUnit = newUnit || selectedElement.heightUnit || 'px';
                                updateSelectedElementBatch({ height: val, heightUnit: targetUnit });
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const currentUnit = selectedElement.heightUnit || 'px';
                                const nextUnit = currentUnit === 'px' ? '%' : 'px';
                                const currentVal = selectedElement.height || 0;
                                const newVal = nextUnit === '%'
                                  ? parseFloat(((currentVal / parentHeight) * 100).toFixed(1))
                                  : Math.round((currentVal / 100) * parentHeight);
                                updateSelectedElementBatch({ height: newVal, heightUnit: nextUnit });
                              }}
                              className="w-6 h-6 text-[9px] font-bold rounded border flex items-center justify-center transition-colors hover:bg-black/10 dark:hover:bg-white/10 shrink-0 select-none"
                              style={{
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-muted)',
                              }}
                              title="Cambiar unidad de Altura (px / %)"
                            >
                              {selectedElement.heightUnit || 'px'}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Rotación y Opacidad con Iconos al lado del control */}
                      <div className="grid grid-cols-2 gap-2 font-mono pt-1">
                        <div className="flex items-center gap-1.5" title="Rotación en grados (°)">
                          <RotateCw size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                          <div className="flex-1 min-w-0">
                            <InspectorNumberInput
                              value={selectedElement.rotation || 0}
                              min={-360}
                              max={360}
                              step={1}
                              onChange={(val) => updateSelectedElement('rotation', val)}
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5" title="Opacidad en porcentaje (%)">
                          <Eye size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                          <div className="flex-1 min-w-0">
                            <InspectorNumberInput
                              value={selectedElement.opacity !== undefined ? selectedElement.opacity : 100}
                              min={0}
                              max={100}
                              step={1}
                              onChange={(val) => updateSelectedElement('opacity', val)}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Profundidad Parallax (Todo en una fila) */}
                      <div className="font-mono pt-3 pb-1 border-t mt-3" style={{ borderColor: 'var(--border-color)' }}>
                        <div className="flex items-center justify-between gap-2">
                          {/* Lado Izquierdo: Checkbox + Parallax */}
                          <div 
                            className="flex items-center gap-2 cursor-pointer group select-none shrink-0" 
                            onClick={() => updateSelectedElement('parallaxEnabled', !selectedElement.parallaxEnabled)}
                          >
                            <div 
                              className="w-4 h-4 rounded-[4px] flex items-center justify-center transition-all duration-200 shrink-0"
                              style={{
                                backgroundColor: selectedElement.parallaxEnabled ? 'var(--primary-accent)' : 'transparent',
                                borderColor: selectedElement.parallaxEnabled ? 'var(--primary-accent)' : 'var(--border-color)',
                                borderWidth: '1.5px',
                                boxShadow: selectedElement.parallaxEnabled ? '0 0 0 2px rgba(var(--primary-accent-rgb), 0.2)' : 'none'
                              }}
                            >
                              {selectedElement.parallaxEnabled && <Check size={12} color="#ffffff" strokeWidth={3.5} />}
                            </div>
                            <span className="font-extrabold text-[11px] group-hover:opacity-80 transition-opacity" style={{ color: 'var(--text-main)' }}>
                              Parallax
                            </span>
                          </div>

                          {/* Lado Derecho: Icono Capas + Control de Profundidad (solamente si está activo Parallax) */}
                          {selectedElement.parallaxEnabled && (
                            <div className="flex items-center gap-1.5 shrink-0" title="Intensidad del efecto Parallax (-100 a 100)">
                              <Layers size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <div className="w-20">
                                <InspectorNumberInput
                                  value={selectedElement.depth || 0}
                                  min={-100}
                                  max={100}
                                  step={5}
                                  onChange={(val) => updateSelectedElement('depth', val)}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                    </div>
                    );
                  })()}
                </div>

                {/* 2.5 ACORDEÓN: AJUSTE & FILTROS (Imagen y Video) */}
                {(selectedElement.type === 'image' || selectedElement.type === 'video') && (
                  <div className="border-t" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                    <div className="w-full flex items-center justify-between px-4 py-3 select-none">
                      <button
                        type="button"
                        onClick={() => toggleSection('imageFit')}
                        className="flex-1 flex items-center justify-between font-extrabold uppercase text-[10px] cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors pr-2"
                        style={{ color: openSections.imageFit ? 'var(--primary-accent)' : 'var(--text-muted)' }}
                      >
                        <span className="flex items-center gap-1.5">
                          <span>Ajuste & Filtros de {selectedElement.type === 'video' ? 'Video' : 'Imagen'}</span>
                          {!isSuperAdmin && selectedElement.lockedSections?.appearance && (
                            <Lock size={12} className="text-amber-500 shrink-0" title="Propiedad restringida por el diseñador" />
                          )}
                        </span>
                        {openSections.imageFit ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>

                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSectionLock('appearance');
                          }}
                          className={`p-1 rounded-md border transition-all cursor-pointer shrink-0 ${
                            selectedElement.lockedSections?.appearance
                              ? 'bg-amber-500/20 text-amber-500 border-amber-500/40 shadow-xs'
                              : 'hover:bg-black/10 dark:hover:bg-white/10 text-gray-400 border-transparent'
                          }`}
                          title={
                            selectedElement.lockedSections?.appearance
                              ? 'Bloqueado para otros roles (Clic para permitir edición)'
                              : 'Permitido para otros roles (Clic para bloquear edición)'
                          }
                        >
                          {selectedElement.lockedSections?.appearance ? <Lock size={13} /> : <Unlock size={13} />}
                        </button>
                      )}
                    </div>

                    {openSections.imageFit && (
                      <div
                        className={`px-4 pb-3 pt-2 border-t space-y-3 transition-opacity ${
                          isElementSectionLocked(selectedElement, 'appearance')
                            ? 'opacity-60 pointer-events-none select-none'
                            : ''
                        }`}
                        style={{ borderColor: 'var(--border-color)' }}
                      >
                        {/* 1. MODO DE ENCUADRE Y REPETICIÓN */}
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block font-extrabold uppercase text-[9px] tracking-wider" style={{ color: 'var(--text-muted)' }}>
                              Modo de Encuadre
                            </label>
                            {/* Checkbox "Toda la Página" para expandir al lienzo completo (1080x1920) con memoria de estado previo */}
                            <label
                              className="flex items-center gap-1 text-[9px] font-extrabold uppercase cursor-pointer select-none transition-colors hover:opacity-80"
                              style={{ color: 'var(--primary-accent)' }}
                              title="Expandir imagen a toda la página del lienzo (1080x1920) y centrarla"
                            >
                              <input
                                type="checkbox"
                                checked={selectedElement.width === 1080 && selectedElement.height === 1920 && selectedElement.x === 0 && selectedElement.y === 0}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    // Guardar el estado exacto anterior a expandir
                                    const preState = {
                                      x: selectedElement.x,
                                      y: selectedElement.y,
                                      width: selectedElement.width,
                                      height: selectedElement.height,
                                      objectFit: selectedElement.objectFit,
                                    };
                                    updateSelectedElementBatch({
                                      x: 0,
                                      y: 0,
                                      width: 1080,
                                      height: 1920,
                                      objectFit: 'cover',
                                      preFitState: preState,
                                    });
                                  } else {
                                    // Si hay memoria previa guardada, restaurarla
                                    if (selectedElement.preFitState) {
                                      const { x, y, width, height, objectFit } = selectedElement.preFitState;
                                      updateSelectedElementBatch({
                                        x,
                                        y,
                                        width,
                                        height,
                                        objectFit: objectFit || 'contain',
                                        preFitState: undefined,
                                      });
                                    } else {
                                      // Fallback a dimensiones iniciales/originales si no hay preFitState
                                      const origW = selectedElement.initialWidth || selectedElement.naturalWidth || 600;
                                      const origH = selectedElement.initialHeight || selectedElement.naturalHeight || 800;
                                      updateSelectedElementBatch({
                                        x: Math.round((1080 - origW) / 2),
                                        y: Math.round((1920 - origH) / 2),
                                        width: origW,
                                        height: origH,
                                        objectFit: 'contain',
                                      });
                                    }
                                  }
                                }}
                                className="h-3 w-3 rounded border cursor-pointer accent-[var(--primary-accent)]"
                              />
                              <span>Toda la Página</span>
                            </label>
                          </div>
                          <div className="grid grid-cols-4 gap-1 p-0.5 rounded-lg border shadow-2xs mb-2" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                            {[
                              { id: 'contain', label: 'Ajustar', title: 'Ajustar (Mantiene imagen completa)' },
                              { id: 'cover', label: 'Cubrir', title: 'Cubrir (Recorta los bordes sobrantes)' },
                              { id: 'fill', label: 'Estirar', title: 'Estirar (Llenar contenedor)' },
                              { id: 'none', label: 'Real', title: 'Sin escala (Tamaño original)' },
                            ].map((mode) => {
                              const currentFit = selectedElement.objectFit || 'contain';
                              const isActive = currentFit === mode.id;
                              return (
                                <button
                                  key={mode.id}
                                  type="button"
                                  onClick={() => updateSelectedElement('objectFit', mode.id)}
                                  title={mode.title}
                                  className="py-1 rounded-md text-[9px] font-extrabold uppercase transition-all cursor-pointer select-none border flex items-center justify-center"
                                  style={{
                                    backgroundColor: isActive ? 'var(--primary-accent-light)' : 'transparent',
                                    borderColor: isActive ? 'var(--primary-accent)' : 'transparent',
                                    color: isActive ? 'var(--primary-accent)' : 'var(--text-main)',
                                  }}
                                >
                                  {mode.label}
                                </button>
                              );
                            })}
                          </div>

                          {/* FILA CONJUNTA: ESCALA A LA IZQUIERDA Y SELECT DE REPETICIÓN A LA DERECHA (solo para Imagen) */}
                          <div className={`grid ${selectedElement.type === 'image' ? 'grid-cols-2' : 'grid-cols-1'} gap-2 pt-1 font-mono`}>
                            {/* Control Escala de Imagen tomando en cuenta su tamaño original */}
                            <div className="flex items-center gap-1.5" title="Escala del elemento (%)">
                              <ZoomIn size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <div className="flex-1 min-w-0">
                                <InspectorNumberInput
                                  value={(() => {
                                    const baseW = selectedElement.initialWidth || selectedElement.naturalWidth || selectedElement.width || 200;
                                    if (!baseW) return 100;
                                    return Math.round((selectedElement.width / baseW) * 100);
                                  })()}
                                  min={10}
                                  max={500}
                                  step={5}
                                  onChange={(scaleVal) => {
                                    // Base sobre la cual calcular el porcentaje (initialWidth o width si no existe)
                                    const baseW = selectedElement.initialWidth || selectedElement.naturalWidth || selectedElement.width || 200;
                                    const baseH = selectedElement.initialHeight || selectedElement.naturalHeight || selectedElement.height || 200;
                                    const currentAspect = selectedElement.width > 0 && selectedElement.height > 0 ? selectedElement.height / selectedElement.width : baseH / baseW;
                                    
                                    const targetW = Math.round(baseW * (scaleVal / 100));
                                    const targetH = Math.round(targetW * currentAspect);

                                    updateSelectedElementBatch({
                                      imgScale: scaleVal,
                                      initialWidth: baseW,
                                      initialHeight: baseH,
                                      width: Math.max(10, targetW),
                                      height: Math.max(10, targetH),
                                    });
                                  }}
                                />
                              </div>
                            </div>

                            {/* Select de Repetición / Patrón (solo si es tipo imagen) */}
                            {selectedElement.type === 'image' && (
                              <div>
                                <label className="block font-extrabold mb-1 uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                  Repetición
                                </label>
                                <InspectorSelect
                                  value={
                                    selectedElement.objectFit === 'repeat' ||
                                    selectedElement.objectFit === 'repeat-x' ||
                                    selectedElement.objectFit === 'repeat-y'
                                      ? selectedElement.objectFit
                                      : 'no-repeat'
                                  }
                                  onChange={(val) => {
                                    if (val === 'no-repeat') {
                                      updateSelectedElement('objectFit', 'contain');
                                    } else {
                                      updateSelectedElement('objectFit', val);
                                    }
                                  }}
                                  options={[
                                    { value: 'no-repeat', label: 'Sin repetición' },
                                    { value: 'repeat', label: 'Repetir (Mosaico XY)' },
                                    { value: 'repeat-x', label: 'Repetir X (Horizontal)' },
                                    { value: 'repeat-y', label: 'Repetir Y (Vertical)' },
                                  ]}
                                />
                              </div>
                            )}
                          </div>

                          {/* Si está activa la repetición en mosaico, permitir ajustar tamaño del azulejo */}
                          {(selectedElement.objectFit === 'repeat' ||
                            selectedElement.objectFit === 'repeat-x' ||
                            selectedElement.objectFit === 'repeat-y') && (
                            <div className="pt-2 font-mono">
                              <div className="flex items-center gap-1.5" title="Tamaño del Azulejo Patrón (px)">
                                <Ratio size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                                <div className="flex-1 min-w-0">
                                  <InspectorNumberInput
                                    value={selectedElement.repeatTileSize || 100}
                                    min={10}
                                    max={1000}
                                    step={10}
                                    onChange={(val) => updateSelectedElement('repeatTileSize', val)}
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {/* CONTROLES DE POSICIONAMIENTO E ENCUADRE INTERNO DE LA IMAGEN DENTRO DE LA MÁSCARA/CONTENEDOR */}
                          <div className="pt-2 border-t space-y-2" style={{ borderColor: 'var(--border-color)' }}>
                            <div className="grid grid-cols-2 gap-2 font-mono">
                              <div className="flex items-center gap-1.5" title="Desplazamiento horizontal interno X (px)">
                                <MoveHorizontal size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                                <div className="flex-1 min-w-0">
                                  <InspectorNumberInput
                                    value={selectedElement.mediaX || 0}
                                    min={-1000}
                                    max={1000}
                                    step={5}
                                    onChange={(val) => updateSelectedElement('mediaX', val)}
                                  />
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5" title="Desplazamiento vertical interno Y (px)">
                                <MoveVertical size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                                <div className="flex-1 min-w-0">
                                  <InspectorNumberInput
                                    value={selectedElement.mediaY || 0}
                                    min={-1000}
                                    max={1000}
                                    step={5}
                                    onChange={(val) => updateSelectedElement('mediaY', val)}
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 font-mono">
                              <div className="flex items-center gap-1.5" title="Zoom / Escala interna (%)">
                                <ZoomIn size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                                <div className="flex-1 min-w-0">
                                  <InspectorNumberInput
                                    value={selectedElement.mediaScale ?? 100}
                                    min={10}
                                    max={500}
                                    step={5}
                                    onChange={(val) => updateSelectedElement('mediaScale', val)}
                                  />
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5" title="Rotación interna en grados (°)">
                                <RotateCw size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                                <div className="flex-1 min-w-0">
                                  <InspectorNumberInput
                                    value={selectedElement.mediaRotation || 0}
                                    min={-360}
                                    max={360}
                                    step={5}
                                    onChange={(val) => updateSelectedElement('mediaRotation', val)}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 2. FILTROS VISUALES DE IMAGEN */}
                        <div className="space-y-2 pt-1 border-t" style={{ borderColor: 'var(--border-color)' }}>
                          <span className="block font-extrabold uppercase text-[9px] tracking-wider opacity-70" style={{ color: 'var(--text-muted)' }}>
                            Filtros de Color & Ajuste
                          </span>

                          {/* Brillo & Contraste con Iconos */}
                          <div className="grid grid-cols-2 gap-2 font-mono">
                            <div className="flex items-center gap-1.5" title="Brillo en porcentaje (0% a 200%)">
                              <Sun size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <div className="flex-1 min-w-0">
                                <InspectorNumberInput
                                  value={selectedElement.imgBrightness !== undefined ? selectedElement.imgBrightness : 100}
                                  min={0}
                                  max={200}
                                  step={5}
                                  onChange={(val) => updateSelectedElement('imgBrightness', val)}
                                />
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5" title="Contraste en porcentaje (0% a 200%)">
                              <Contrast size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <div className="flex-1 min-w-0">
                                <InspectorNumberInput
                                  value={selectedElement.imgContrast !== undefined ? selectedElement.imgContrast : 100}
                                  min={0}
                                  max={200}
                                  step={5}
                                  onChange={(val) => updateSelectedElement('imgContrast', val)}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Saturación & Desenfoque (Blur) con Iconos */}
                          <div className="grid grid-cols-2 gap-2 font-mono">
                            <div className="flex items-center gap-1.5" title="Saturación en porcentaje (0% a 200%)">
                              <Droplet size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <div className="flex-1 min-w-0">
                                <InspectorNumberInput
                                  value={selectedElement.imgSaturate !== undefined ? selectedElement.imgSaturate : 100}
                                  min={0}
                                  max={200}
                                  step={5}
                                  onChange={(val) => updateSelectedElement('imgSaturate', val)}
                                />
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5" title="Desenfoque Blur (0px a 20px)">
                              <Sparkles size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <div className="flex-1 min-w-0">
                                <InspectorNumberInput
                                  value={selectedElement.imgBlur || 0}
                                  min={0}
                                  max={20}
                                  step={1}
                                  onChange={(val) => updateSelectedElement('imgBlur', val)}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Toggles de Efectos Rápidos: B&N y Sepia (Con Checkbox estilizado) */}
                          <div className="grid grid-cols-2 gap-2 pt-2 border-t mt-1" style={{ borderColor: 'var(--border-color)' }}>
                            {/* Checkbox Blanco y Negro */}
                            <div 
                              className="flex items-center gap-2 cursor-pointer group select-none shrink-0" 
                              onClick={() => updateSelectedElement('imgGrayscale', !selectedElement.imgGrayscale)}
                              title="Convertir imagen/video a Blanco y Negro"
                            >
                              <div 
                                className="w-4 h-4 rounded-[4px] flex items-center justify-center transition-all duration-200 shrink-0"
                                style={{
                                  backgroundColor: selectedElement.imgGrayscale ? 'var(--primary-accent)' : 'transparent',
                                  borderColor: selectedElement.imgGrayscale ? 'var(--primary-accent)' : 'var(--border-color)',
                                  borderWidth: '1.5px',
                                  boxShadow: selectedElement.imgGrayscale ? '0 0 0 2px rgba(var(--primary-accent-rgb), 0.2)' : 'none'
                                }}
                              >
                                {selectedElement.imgGrayscale && <Check size={12} color="#ffffff" strokeWidth={3.5} />}
                              </div>
                              <span className="font-extrabold text-[11px] group-hover:opacity-80 transition-opacity" style={{ color: 'var(--text-main)' }}>
                                B&N
                              </span>
                            </div>

                            {/* Checkbox Sepia */}
                            <div 
                              className="flex items-center gap-2 cursor-pointer group select-none shrink-0" 
                              onClick={() => updateSelectedElement('imgSepia', !selectedElement.imgSepia)}
                              title="Aplicar filtro tono Sepia vintage"
                            >
                              <div 
                                className="w-4 h-4 rounded-[4px] flex items-center justify-center transition-all duration-200 shrink-0"
                                style={{
                                  backgroundColor: selectedElement.imgSepia ? 'var(--primary-accent)' : 'transparent',
                                  borderColor: selectedElement.imgSepia ? 'var(--primary-accent)' : 'var(--border-color)',
                                  borderWidth: '1.5px',
                                  boxShadow: selectedElement.imgSepia ? '0 0 0 2px rgba(var(--primary-accent-rgb), 0.2)' : 'none'
                                }}
                              >
                                {selectedElement.imgSepia && <Check size={12} color="#ffffff" strokeWidth={3.5} />}
                              </div>
                              <span className="font-extrabold text-[11px] group-hover:opacity-80 transition-opacity" style={{ color: 'var(--text-main)' }}>
                                Sepia
                              </span>
                            </div>
                          </div>
                          {/* 3. SECCIÓN PATRÓN DE DISEÑO REPETITIVO (SVG / TEXTURAS PARA FIGURAS/SHAPES) */}
                          {selectedElement.type === 'shape' && (
                            <div className="space-y-2 pt-2 border-t font-mono text-[10px]" style={{ borderColor: 'var(--border-color)' }}>
                              <div className="flex items-center justify-between">
                                <span className="font-extrabold uppercase text-[9px] tracking-wider flex items-center gap-1" style={{ color: 'var(--primary-accent)' }}>
                                  <Grid size={11} /> Patrón de Diseño (SVG)
                                </span>
                              </div>

                              {/* Selector de tipo de patrón vectorial */}
                              <div className="grid grid-cols-5 gap-1">
                                {[
                                  { id: 'none', label: 'Ninguno', icon: Circle },
                                  { id: 'dots', label: 'Puntos', icon: Circle },
                                  { id: 'lines', label: 'Líneas', icon: Spline },
                                  { id: 'grid', label: 'Malla', icon: Grid },
                                  { id: 'waves', label: 'Ondas', icon: Waves },
                                  { id: 'hearts', label: 'Corazones', icon: Heart },
                                  { id: 'stars', label: 'Estrellas', icon: Star },
                                  { id: 'diamonds', label: 'Rombos', icon: Square },
                                  { id: 'floral', label: 'Floral', icon: Flower2 },
                                  { id: 'checkers', label: 'Cuadros', icon: Grid },
                                ].map((pattern) => {
                                  const IconComp = pattern.icon;
                                  const active = (selectedElement.patternType || 'none') === pattern.id;
                                  return (
                                    <button
                                      key={pattern.id}
                                      type="button"
                                      onClick={() => updateSelectedElement('patternType', pattern.id as any)}
                                      className="flex flex-col items-center justify-center p-1.5 rounded-lg border transition-all cursor-pointer text-center gap-1"
                                      style={{
                                        backgroundColor: active ? 'var(--primary-accent-light)' : 'var(--bg-card)',
                                        borderColor: active ? 'var(--primary-accent)' : 'var(--border-color)',
                                        color: active ? 'var(--primary-accent)' : 'var(--text-main)',
                                      }}
                                      title={pattern.label}
                                    >
                                      <IconComp size={12} />
                                      <span className="text-[8px] font-bold uppercase truncate w-full">{pattern.label}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Opciones adicionales si el patrón está activo */}
                              {(selectedElement.patternType || 'none') !== 'none' && (
                                <div className="p-2 rounded-lg border space-y-2" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                  {/* Color del patrón y escala */}
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <label className="block font-extrabold mb-1 uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                        Color Patrón
                                      </label>
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="color"
                                          value={selectedElement.patternColor || '#ffffff'}
                                          onChange={(e) => updateSelectedElement('patternColor', e.target.value)}
                                          className="w-6 h-6 rounded border cursor-pointer"
                                        />
                                        <span className="text-[9px] uppercase">{selectedElement.patternColor || '#ffffff'}</span>
                                      </div>
                                    </div>
                                    <div>
                                      <label className="block font-extrabold mb-1 uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                        Escala (px)
                                      </label>
                                      <InspectorNumberInput
                                        value={selectedElement.patternScale || 24}
                                        min={8}
                                        max={120}
                                        step={2}
                                        onChange={(val) => updateSelectedElement('patternScale', val)}
                                      />
                                    </div>
                                  </div>

                                  {/* Opacidad del patrón */}
                                  <div>
                                    <div className="flex items-center justify-between mb-1">
                                      <label className="font-extrabold uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                        Opacidad ({Math.round((selectedElement.patternOpacity ?? 0.5) * 100)}%)
                                      </label>
                                    </div>
                                    <input
                                      type="range"
                                      min={0.05}
                                      max={1}
                                      step={0.05}
                                      value={selectedElement.patternOpacity ?? 0.5}
                                      onChange={(e) => updateSelectedElement('patternOpacity', Number(e.target.value))}
                                      className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-black/20 dark:bg-white/20"
                                      style={{ accentColor: 'var(--primary-accent)' }}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* 4. SECCIÓN CHROMA KEY (EFECTO PANTALLA VERDE / ELIMINAR FONDO DE VIDEO O IMAGEN) */}
                          {(selectedElement.type === 'video' || selectedElement.type === 'image') && (
                            <div className="pt-2 border-t mt-2" style={{ borderColor: 'var(--border-color)' }}>
                              {/* Fila Principal: Check + Chroma Key a la Izquierda */}
                              <div className="flex items-center justify-between gap-2">
                                <div 
                                  className="flex items-center gap-2 cursor-pointer group select-none shrink-0" 
                                  onClick={() => updateSelectedElement('chromaKeyEnabled', !selectedElement.chromaKeyEnabled)}
                                  title="Activar/Desactivar efecto Chroma Key"
                                >
                                  <div 
                                    className="w-4 h-4 rounded-[4px] flex items-center justify-center transition-all duration-200 shrink-0"
                                    style={{
                                      backgroundColor: selectedElement.chromaKeyEnabled ? 'var(--primary-accent)' : 'transparent',
                                      borderColor: selectedElement.chromaKeyEnabled ? 'var(--primary-accent)' : 'var(--border-color)',
                                      borderWidth: '1.5px',
                                      boxShadow: selectedElement.chromaKeyEnabled ? '0 0 0 2px rgba(var(--primary-accent-rgb), 0.2)' : 'none'
                                    }}
                                  >
                                    {selectedElement.chromaKeyEnabled && <Check size={12} color="#ffffff" strokeWidth={3.5} />}
                                  </div>
                                  <span className="font-extrabold text-[11px] group-hover:opacity-80 transition-opacity" style={{ color: 'var(--text-main)' }}>
                                    Chroma Key
                                  </span>
                                </div>
                              </div>

                              {selectedElement.chromaKeyEnabled && (
                                <div className="p-2 rounded-lg border space-y-2 font-mono text-[10px]" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                  {/* Fila: Selección y Gestión de Múltiples Colores Clave */}
                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                      <span className="font-extrabold uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                        Colores a Remover ({((selectedElement.chromaKeyColors && selectedElement.chromaKeyColors.length > 0) ? selectedElement.chromaKeyColors : [selectedElement.chromaKeyColor || '#00FF00']).length})
                                      </span>

                                      {/* Cuentagotas si el navegador lo soporta */}
                                      {typeof window !== 'undefined' && 'EyeDropper' in window && (
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            try {
                                              const eyeDropper = new (window as any).EyeDropper();
                                              const result = await eyeDropper.open();
                                              if (result?.sRGBHex) {
                                                const newColor = result.sRGBHex.toUpperCase();
                                                const currentList = selectedElement.chromaKeyColors && selectedElement.chromaKeyColors.length > 0
                                                  ? selectedElement.chromaKeyColors
                                                  : [selectedElement.chromaKeyColor || '#00FF00'];
                                                if (!currentList.includes(newColor)) {
                                                  const newList = [...currentList, newColor];
                                                  updateSelectedElementBatch({
                                                    chromaKeyColor: newColor,
                                                    chromaKeyColors: newList,
                                                  });
                                                }
                                              }
                                            } catch (err) {
                                              // Cancelado
                                            }
                                          }}
                                          className="p-1 rounded-md border flex items-center justify-center transition-all hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                          style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                                          title="Cuentagotas: Tomar muestra de color y agregarlo al ChromaKey"
                                        >
                                          <Palette size={12} />
                                        </button>
                                      )}
                                    </div>

                                    {/* Chips de colores activos */}
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      {((selectedElement.chromaKeyColors && selectedElement.chromaKeyColors.length > 0)
                                        ? selectedElement.chromaKeyColors
                                        : [selectedElement.chromaKeyColor || '#00FF00']
                                      ).map((hex, index) => (
                                        <div
                                          key={`${hex}-${index}`}
                                          className="flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9px] font-bold shadow-2xs"
                                          style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                                        >
                                          {/* Círculo de color interactivo (Cuentagotas o Selector para cambiar el color) */}
                                          {typeof window !== 'undefined' && 'EyeDropper' in window ? (
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                try {
                                                  const eyeDropper = new (window as any).EyeDropper();
                                                  const result = await eyeDropper.open();
                                                  if (result?.sRGBHex) {
                                                    const updatedHex = result.sRGBHex.toUpperCase();
                                                    const currentList = selectedElement.chromaKeyColors && selectedElement.chromaKeyColors.length > 0
                                                      ? selectedElement.chromaKeyColors
                                                      : [selectedElement.chromaKeyColor || '#00FF00'];
                                                    const newList = [...currentList];
                                                    newList[index] = updatedHex;
                                                    updateSelectedElementBatch({
                                                      chromaKeyColor: newList[0] || '#00FF00',
                                                      chromaKeyColors: newList,
                                                    });
                                                  }
                                                } catch (err) {
                                                  // Cancelado
                                                }
                                              }}
                                              className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0 cursor-pointer transition-transform hover:scale-110"
                                              style={{ backgroundColor: hex }}
                                              title="Usar cuentagotas para cambiar este color"
                                            />
                                          ) : (
                                            <label
                                              className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0 cursor-pointer transition-transform hover:scale-110 relative"
                                              style={{ backgroundColor: hex }}
                                              title="Cambiar este color"
                                            >
                                              <input
                                                type="color"
                                                value={hex}
                                                onChange={(e) => {
                                                  const updatedHex = e.target.value.toUpperCase();
                                                  const currentList = selectedElement.chromaKeyColors && selectedElement.chromaKeyColors.length > 0
                                                    ? selectedElement.chromaKeyColors
                                                    : [selectedElement.chromaKeyColor || '#00FF00'];
                                                  const newList = [...currentList];
                                                  newList[index] = updatedHex;
                                                  updateSelectedElementBatch({
                                                    chromaKeyColor: newList[0] || '#00FF00',
                                                    chromaKeyColors: newList,
                                                  });
                                                }}
                                                className="sr-only"
                                              />
                                            </label>
                                          )}
                                          <span className="uppercase font-mono">{hex}</span>
                                          {((selectedElement.chromaKeyColors || []).length > 1 || (selectedElement.chromaKeyColors && selectedElement.chromaKeyColors.length === 1)) && (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const currentList = selectedElement.chromaKeyColors && selectedElement.chromaKeyColors.length > 0
                                                  ? selectedElement.chromaKeyColors
                                                  : [selectedElement.chromaKeyColor || '#00FF00'];
                                                const newList = currentList.filter((_, i) => i !== index);
                                                updateSelectedElementBatch({
                                                  chromaKeyColor: newList[0] || '#00FF00',
                                                  chromaKeyColors: newList,
                                                });
                                              }}
                                              className="ml-0.5 p-0.5 rounded hover:bg-red-500/20 text-red-500 cursor-pointer"
                                              title="Eliminar este color de la lista ChromaKey"
                                            >
                                              <X size={10} />
                                            </button>
                                          )}
                                        </div>
                                      ))}

                                      {/* Agregar nuevo color picker estilizado */}
                                      <div className="relative flex items-center">
                                        <label
                                          className="p-1 rounded-md border flex items-center justify-center transition-all hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                          style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                                          title="Agregar otro color a remover en ChromaKey"
                                        >
                                          <Plus size={12} />
                                          <input
                                            type="color"
                                            value="#00FF00"
                                            onChange={(e) => {
                                              const newColor = e.target.value.toUpperCase();
                                              const currentList = selectedElement.chromaKeyColors && selectedElement.chromaKeyColors.length > 0
                                                ? selectedElement.chromaKeyColors
                                                : [selectedElement.chromaKeyColor || '#00FF00'];
                                              if (!currentList.includes(newColor)) {
                                                const newList = [...currentList, newColor];
                                                updateSelectedElementBatch({
                                                  chromaKeyColor: newColor,
                                                  chromaKeyColors: newList,
                                                });
                                              }
                                            }}
                                            className="sr-only"
                                          />
                                        </label>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Tolerancia de color */}
                                  <div>
                                    <div className="flex items-center justify-between mb-1">
                                      <label className="font-extrabold uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                        Tolerancia ({selectedElement.chromaKeyTolerance ?? 40}%)
                                      </label>
                                    </div>
                                    <input
                                      type="range"
                                      min={5}
                                      max={80}
                                      step={1}
                                      value={selectedElement.chromaKeyTolerance ?? 40}
                                      onChange={(e) => updateSelectedElement('chromaKeyTolerance', Number(e.target.value))}
                                      className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-black/20 dark:bg-white/20"
                                      style={{ accentColor: 'var(--primary-accent)' }}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Fin Secciones Especiales */}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 2.5 ACORDEÓN: MÁSCARA & DESVANECIMIENTO (solo para Imagen y Video) */}
                {(selectedElement.type === 'image' || selectedElement.type === 'video') && (
                  <div className="border-t" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                    <div className="w-full flex items-center justify-between px-4 py-3 select-none">
                      <button
                        type="button"
                        onClick={() => toggleSection('mask')}
                        className="flex-1 flex items-center justify-between font-extrabold uppercase text-[10px] cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors pr-2"
                        style={{ color: openSections.mask ? 'var(--primary-accent)' : 'var(--text-muted)' }}
                      >
                        <span className="flex items-center gap-1.5">
                          <span>Máscara & Desvanecimiento</span>
                          {!isSuperAdmin && selectedElement.lockedSections?.appearance && (
                            <Lock size={12} className="text-amber-500 shrink-0" title="Propiedad restringida por el diseñador" />
                          )}
                        </span>
                        {openSections.mask ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>

                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSectionLock('appearance');
                          }}
                          className={`p-1 rounded-md border transition-all cursor-pointer shrink-0 ${
                            selectedElement.lockedSections?.appearance
                              ? 'bg-amber-500/20 text-amber-500 border-amber-500/40 shadow-xs'
                              : 'hover:bg-black/10 dark:hover:bg-white/10 text-gray-400 border-transparent'
                          }`}
                          title={
                            selectedElement.lockedSections?.appearance
                              ? 'Bloqueado para otros roles (Clic para permitir edición)'
                              : 'Permitido para otros roles (Clic para bloquear edición)'
                          }
                        >
                          {selectedElement.lockedSections?.appearance ? <Lock size={13} /> : <Unlock size={13} />}
                        </button>
                      )}
                    </div>

                    {openSections.mask && (
                      <div
                        className={`px-4 pb-3 pt-2 border-t space-y-3 transition-opacity ${
                          isElementSectionLocked(selectedElement, 'appearance')
                            ? 'opacity-60 pointer-events-none select-none'
                            : ''
                        }`}
                        style={{ borderColor: 'var(--border-color)' }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div 
                            className="flex items-center gap-2 cursor-pointer group select-none shrink-0" 
                            onClick={() => updateSelectedElement('maskEnabled', !selectedElement.maskEnabled)}
                            title="Activar/Desactivar máscara"
                          >
                            <div 
                              className="w-4 h-4 rounded-[4px] flex items-center justify-center transition-all duration-200 shrink-0"
                              style={{
                                backgroundColor: selectedElement.maskEnabled ? 'var(--primary-accent)' : 'transparent',
                                borderColor: selectedElement.maskEnabled ? 'var(--primary-accent)' : 'var(--border-color)',
                                borderWidth: '1.5px',
                                boxShadow: selectedElement.maskEnabled ? '0 0 0 2px rgba(var(--primary-accent-rgb), 0.2)' : 'none'
                              }}
                            >
                              {selectedElement.maskEnabled && <Check size={12} color="#ffffff" strokeWidth={3.5} />}
                            </div>
                            <span className="font-extrabold text-[11px] group-hover:opacity-80 transition-opacity" style={{ color: 'var(--text-main)' }}>
                              Activar Máscara
                            </span>
                          </div>
                        </div>

                        {selectedElement.maskEnabled && (
                          <div className="space-y-3 font-mono text-[10px]">
                            {/* TAB / MODOS DE MÁSCARA */}
                            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg border shadow-2xs" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                              {[
                                { id: 'feather', label: 'Desvanecer', title: 'Desvanecido suave progresivo' },
                                { id: 'shape', label: 'Por Forma', title: 'Recorte geométrico o de silueta' },
                              ].map((m) => {
                                const active = (selectedElement.maskMode || 'feather') === m.id;
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => updateSelectedElement('maskMode', m.id as any)}
                                    title={m.title}
                                    className="py-1 rounded-md text-[9px] font-extrabold uppercase transition-all cursor-pointer select-none border flex items-center justify-center"
                                    style={{
                                      backgroundColor: active ? 'var(--primary-accent-light)' : 'transparent',
                                      borderColor: active ? 'var(--primary-accent)' : 'transparent',
                                      color: active ? 'var(--primary-accent)' : 'var(--text-main)',
                                    }}
                                  >
                                    {m.label}
                                  </button>
                                );
                              })}
                            </div>

                            {/* MODO 1: DESVANECIMIENTO (FEATHER) */}
                            {(selectedElement.maskMode || 'feather') === 'feather' && (
                              <div className="p-2.5 rounded-lg border space-y-3" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                {/* Dirección del desvanecimiento */}
                                <div>
                                  <label className="block font-extrabold uppercase text-[9px] mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    Dirección del Desvanecimiento
                                  </label>
                                  <div className="grid grid-cols-5 gap-1">
                                    {[
                                      { id: 'bottom', label: 'Abajo' },
                                      { id: 'top', label: 'Arriba' },
                                      { id: 'left', label: 'Izq.' },
                                      { id: 'right', label: 'Der.' },
                                      { id: 'radial', label: 'Radial' },
                                    ].map((dir) => {
                                      const active = (selectedElement.maskDirection || 'bottom') === dir.id;
                                      return (
                                        <button
                                          key={dir.id}
                                          type="button"
                                          onClick={() => updateSelectedElement('maskDirection', dir.id as any)}
                                          className="py-1 rounded text-[9px] font-bold border transition-all cursor-pointer text-center"
                                          style={{
                                            backgroundColor: active ? 'var(--primary-accent-light)' : 'var(--bg-app)',
                                            borderColor: active ? 'var(--primary-accent)' : 'var(--border-color)',
                                            color: active ? 'var(--primary-accent)' : 'var(--text-main)',
                                          }}
                                        >
                                          {dir.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* Intensidad / Feather (Slider) */}
                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <label className="font-extrabold uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                      Borde Suave ({selectedElement.maskFeather ?? 30}%)
                                    </label>
                                  </div>
                                  <input
                                    type="range"
                                    min={5}
                                    max={95}
                                    step={5}
                                    value={selectedElement.maskFeather ?? 30}
                                    onChange={(e) => updateSelectedElement('maskFeather', Number(e.target.value))}
                                    className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-black/20 dark:bg-white/20"
                                    style={{ accentColor: 'var(--primary-accent)' }}
                                  />
                                </div>
                              </div>
                            )}

                            {/* MODO 2: RECORTE POR FORMA (SHAPE MASK) */}
                            {selectedElement.maskMode === 'shape' && (
                              <div className="p-2.5 rounded-lg border space-y-3" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                <div>
                                  <label className="block font-extrabold uppercase text-[9px] mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    Selecciona una Forma
                                  </label>
                                    <div className="grid grid-cols-4 gap-1.5">
                                      {[
                                        { id: 'circle', label: 'Círculo', icon: Circle },
                                        { id: 'rounded', label: 'Redondeado', icon: Square },
                                        { id: 'diamond', label: 'Rombo', icon: Square },
                                        { id: 'star', label: 'Estrella', icon: Star },
                                        { id: 'heart', label: 'Corazón', icon: Heart },
                                        { id: 'arch', label: 'Arco', icon: Circle },
                                        { id: 'custom', label: 'Cargar SVG', icon: Upload, span: 2 },
                                      ].map((s) => {
                                        const IconC = s.icon;
                                        const active = (selectedElement.maskShape || 'circle') === s.id;
                                        return (
                                          <button
                                            key={s.id}
                                            type="button"
                                            onClick={() => {
                                              if (s.id === 'custom') {
                                                const input = document.createElement('input');
                                                input.type = 'file';
                                                input.accept = '.svg,image/svg+xml';
                                                input.onchange = (e: any) => {
                                                  const file = e.target.files?.[0];
                                                  if (file) {
                                                    const reader = new FileReader();
                                                    reader.onload = (re) => {
                                                      const dataUrl = re.target?.result as string;
                                                      updateSelectedElement('maskShape', 'custom');
                                                      updateSelectedElement('maskCustomSvgUrl', dataUrl);
                                                    };
                                                    reader.readAsDataURL(file);
                                                  }
                                                };
                                                input.click();
                                              } else {
                                                updateSelectedElement('maskShape', s.id as any);
                                              }
                                            }}
                                            className={`flex flex-col items-center justify-center p-2 rounded-lg border transition-all cursor-pointer text-center gap-1 ${
                                              s.span === 2 ? 'col-span-2 py-2.5' : ''
                                            }`}
                                            style={{
                                              backgroundColor: active ? 'var(--primary-accent-light)' : 'var(--bg-app)',
                                              borderColor: active ? 'var(--primary-accent)' : 'var(--border-color)',
                                              color: active ? 'var(--primary-accent)' : 'var(--text-main)',
                                            }}
                                            title={s.label}
                                          >
                                            {s.id === 'custom' && selectedElement.maskCustomSvgUrl ? (
                                              <img
                                                src={selectedElement.maskCustomSvgUrl}
                                                alt="SVG Custom"
                                                className="w-8 h-8 object-contain shrink-0"
                                              />
                                            ) : (
                                              <>
                                                <IconC size={14} className={s.id === 'diamond' ? 'rotate-45' : ''} />
                                                <span className="text-[8px] font-bold uppercase truncate">{s.label}</span>
                                              </>
                                            )}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* Botón para re-subir SVG si ya está en modo custom */}
                                  {selectedElement.maskShape === 'custom' && (
                                    <div className="flex items-center justify-between p-2 rounded-lg border" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                      <span className="text-[10px] font-bold truncate flex-1 opacity-80" style={{ color: 'var(--text-main)' }}>
                                        {selectedElement.maskCustomSvgUrl ? 'SVG Cargado' : 'Sin SVG seleccionado'}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const input = document.createElement('input');
                                          input.type = 'file';
                                          input.accept = '.svg,image/svg+xml';
                                          input.onchange = (e: any) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                              const reader = new FileReader();
                                              reader.onload = (re) => {
                                                const dataUrl = re.target?.result as string;
                                                updateSelectedElement('maskShape', 'custom');
                                                updateSelectedElement('maskCustomSvgUrl', dataUrl);
                                              };
                                              reader.readAsDataURL(file);
                                            }
                                          };
                                          input.click();
                                        }}
                                        className="px-2 py-1 text-[9px] font-extrabold uppercase rounded border transition-all"
                                        style={{ backgroundColor: 'var(--primary-accent-light)', borderColor: 'var(--primary-accent)', color: 'var(--primary-accent)' }}
                                      >
                                        Cambiar SVG
                                      </button>
                                    </div>
                                  )}

                                {/* Slider Radio si es rectángulo redondeado */}
                                {selectedElement.maskShape === 'rounded' && (
                                  <div>
                                    <div className="flex items-center justify-between mb-1">
                                      <label className="flex items-center gap-1.5 font-extrabold uppercase text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                        <Circle size={12} className="shrink-0 opacity-70" />
                                        Radio de Bordes ({selectedElement.maskShapeRadius ?? 20}px)
                                      </label>
                                    </div>
                                    <input
                                      type="range"
                                      min={2}
                                      max={100}
                                      step={2}
                                      value={selectedElement.maskShapeRadius ?? 20}
                                      onChange={(e) => updateSelectedElement('maskShapeRadius', Number(e.target.value))}
                                      className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-black/20 dark:bg-white/20"
                                      style={{ accentColor: 'var(--primary-accent)' }}
                                    />
                                  </div>
                                )}

                                {/* Desvanecer y Tamaño de la Forma en la misma línea (Icono + Tooltip + Control) */}
                                <div className="grid grid-cols-2 gap-2">
                                  <div className="flex items-center gap-1.5" title="Desvanecer Bordes">
                                    <Sparkles size={14} className="shrink-0 opacity-70 cursor-help" style={{ color: 'var(--text-muted)' }} />
                                    <input
                                      type="range"
                                      min={0}
                                      max={80}
                                      step={5}
                                      value={selectedElement.maskFeather ?? 0}
                                      onChange={(e) => updateSelectedElement('maskFeather', Number(e.target.value))}
                                      className="flex-1 min-w-0 h-1.5 rounded-lg appearance-none cursor-pointer bg-black/20 dark:bg-white/20"
                                      style={{ accentColor: 'var(--primary-accent)' }}
                                    />
                                    <span className="text-[9px] font-mono font-bold w-6 text-right shrink-0" style={{ color: 'var(--text-muted)' }}>
                                      {selectedElement.maskFeather ?? 0}%
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1.5" title="Tamaño de la Forma">
                                    <Maximize size={14} className="shrink-0 opacity-70 cursor-help" style={{ color: 'var(--text-muted)' }} />
                                    <input
                                      type="range"
                                      min={20}
                                      max={150}
                                      step={5}
                                      value={selectedElement.maskShapeScale ?? 100}
                                      onChange={(e) => updateSelectedElement('maskShapeScale', Number(e.target.value))}
                                      className="flex-1 min-w-0 h-1.5 rounded-lg appearance-none cursor-pointer bg-black/20 dark:bg-white/20"
                                      style={{ accentColor: 'var(--primary-accent)' }}
                                    />
                                    <span className="text-[9px] font-mono font-bold w-7 text-right shrink-0" style={{ color: 'var(--text-muted)' }}>
                                      {selectedElement.maskShapeScale ?? 100}%
                                    </span>
                                  </div>
                                </div>

                                {/* Slider Escala de la Imagen (Icono + Tooltip + Control) */}
                                <div className="flex items-center gap-1.5" title="Escala de Imagen (Contenido)">
                                  <ZoomIn size={14} className="shrink-0 opacity-70 cursor-help" style={{ color: 'var(--text-muted)' }} />
                                  <input
                                    type="range"
                                    min={50}
                                    max={300}
                                    step={5}
                                    value={selectedElement.mediaScale ?? 100}
                                    onChange={(e) => updateSelectedElement('mediaScale', Number(e.target.value))}
                                    className="flex-1 min-w-0 h-1.5 rounded-lg appearance-none cursor-pointer bg-black/20 dark:bg-white/20"
                                    style={{ accentColor: 'var(--primary-accent)' }}
                                  />
                                  <span className="text-[9px] font-mono font-bold w-7 text-right shrink-0" style={{ color: 'var(--text-muted)' }}>
                                    {selectedElement.mediaScale ?? 100}%
                                  </span>
                                </div>

                                {/* Desplazamiento X e Y de la Forma */}
                                <div>
                                  <label className="flex items-center gap-1.5 font-extrabold uppercase text-[9px] mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    <Move size={12} className="shrink-0 opacity-70" />
                                    Desplazar Forma (X / Y px)
                                  </label>
                                  <div className="grid grid-cols-2 gap-2 font-mono">
                                    <div className="flex items-center gap-1.5" title="Posición horizontal de la forma en px">
                                      <MoveHorizontal size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                                      <div className="flex-1 min-w-0">
                                        <InspectorNumberInput
                                          value={selectedElement.maskShapeX || 0}
                                          min={-500}
                                          max={500}
                                          step={5}
                                          onChange={(val) => updateSelectedElement('maskShapeX', val)}
                                        />
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1.5" title="Posición vertical de la forma en px">
                                      <MoveVertical size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                                      <div className="flex-1 min-w-0">
                                        <InspectorNumberInput
                                          value={selectedElement.maskShapeY || 0}
                                          min={-500}
                                          max={500}
                                          step={5}
                                          onChange={(val) => updateSelectedElement('maskShapeY', val)}
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. ACORDEÓN: TIPOGRAFÍA & ESTILO (solo si aplica a Texto o Botones) */}
                {(selectedElement.type === 'text' || selectedElement.type === 'button') && (
                  <div className="border-t" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                    <div className="w-full flex items-center justify-between px-4 py-3 select-none">
                      <button
                        type="button"
                        onClick={() => toggleSection('typography')}
                        className="flex-1 flex items-center justify-between font-extrabold uppercase text-[10px] cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors pr-2"
                        style={{ color: openSections.typography ? 'var(--primary-accent)' : 'var(--text-muted)' }}
                      >
                        <span className="flex items-center gap-1.5">
                          <span>Tipografía & Estilo</span>
                          {!isSuperAdmin && selectedElement.lockedSections?.typography && (
                            <Lock size={12} className="text-amber-500 shrink-0" title="Propiedad restringida por el diseñador" />
                          )}
                        </span>
                        {openSections.typography ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>

                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSectionLock('typography');
                          }}
                          className={`p-1 rounded-md border transition-all cursor-pointer shrink-0 ${
                            selectedElement.lockedSections?.typography
                              ? 'bg-amber-500/20 text-amber-500 border-amber-500/40 shadow-xs'
                              : 'hover:bg-black/10 dark:hover:bg-white/10 text-gray-400 border-transparent'
                          }`}
                          title={
                            selectedElement.lockedSections?.typography
                              ? 'Bloqueado para otros roles (Clic para permitir edición)'
                              : 'Permitido para otros roles (Clic para bloquear edición)'
                          }
                        >
                          {selectedElement.lockedSections?.typography ? <Lock size={13} /> : <Unlock size={13} />}
                        </button>
                      )}
                    </div>

                    {openSections.typography && (
                      <div
                        className={`px-4 pb-3 pt-2 border-t space-y-3 transition-opacity ${
                          isElementSectionLocked(selectedElement, 'typography')
                            ? 'opacity-60 pointer-events-none select-none'
                            : ''
                        }`}
                        style={{ borderColor: 'var(--border-color)' }}
                      >
                        {/* Fuente */}
                        <div>
                          <label className="block font-bold mb-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            Fuente
                          </label>
                          <div className="flex items-center gap-1.5">
                            <select
                              value={selectedElement.fontFamily || 'Inter'}
                              onChange={(e) => {
                                const font = e.target.value;
                                loadFontIntoDOM(font);
                                updateSelectedElement('fontFamily', font);
                              }}
                              className="w-full h-7 rounded-lg px-2 py-1 border outline-none font-medium text-xs cursor-pointer truncate"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-main)',
                                fontFamily: selectedElement.fontFamily || 'Inter',
                              }}
                            >
                              {availableFonts.map((f) => (
                                <option key={f.name} value={f.name} style={{ fontFamily: f.name }}>
                                  {f.name} {f.type === 'custom' ? '(Local)' : f.type === 'google' ? '(Google)' : ''}
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={() => setShowFontModal(true)}
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-all hover:opacity-80 shadow-2xs cursor-pointer"
                              style={{
                                backgroundColor: 'var(--primary-accent)',
                                borderColor: 'var(--primary-accent)',
                                color: '#FFFFFF',
                              }}
                              title="Gestionar y explorar más fuentes en Google Fonts o subir archivo"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        </div>

                        {/* Estilo del Texto */}
                        <div>
                          <StylePickerPopover
                            label="Texto"
                            elementType="text"
                            eventColors={event?.colors || []}
                            eventColorImage={event?.color_image_url || (event?.color_image ? `/storage/${event.color_image}` : null)}
                            styleConfig={{
                              color: selectedElement.color,
                              borderColor: selectedElement.textBorderColor || '#E07A5F',
                              borderWidth: selectedElement.textBorderWidth ?? 0,
                              shadowColor: selectedElement.textShadowColor || '#212121',
                              shadowBlur: selectedElement.textShadowBlur ?? 0,
                              shadowOffsetX: selectedElement.textShadowOffsetX ?? 0,
                              shadowOffsetY: selectedElement.textShadowOffsetY ?? 0,
                              textAboveBorder: selectedElement.textAboveBorder,
                            }}
                            onChange={(updatedStyles) => {
                              const mapped: any = {};
                              if (updatedStyles.color !== undefined) mapped.color = updatedStyles.color;
                              if (updatedStyles.borderColor !== undefined) mapped.textBorderColor = updatedStyles.borderColor;
                              if (updatedStyles.borderWidth !== undefined) mapped.textBorderWidth = updatedStyles.borderWidth;
                              if (updatedStyles.shadowColor !== undefined) mapped.textShadowColor = updatedStyles.shadowColor;
                              if (updatedStyles.shadowBlur !== undefined) mapped.textShadowBlur = updatedStyles.shadowBlur;
                              if (updatedStyles.shadowOffsetX !== undefined) mapped.textShadowOffsetX = updatedStyles.shadowOffsetX;
                              if (updatedStyles.shadowOffsetY !== undefined) mapped.textShadowOffsetY = updatedStyles.shadowOffsetY;
                              if (updatedStyles.textAboveBorder !== undefined) mapped.textAboveBorder = updatedStyles.textAboveBorder;
                              
                              Object.entries(mapped).forEach(([key, val]) => {
                                updateSelectedElement(key as any, val);
                              });
                            }}
                          />
                        </div>

                        {/* Tamaño & Peso */}
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block font-bold mb-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              Tamaño
                            </label>
                            <InspectorNumberInput
                              value={selectedElement.fontSize || 16}
                              min={6}
                              max={200}
                              step={1}
                              onChange={(val) => updateSelectedElement('fontSize', val)}
                            />
                          </div>
                          <div>
                            <label className="block font-bold mb-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              Peso
                            </label>
                            <select
                              value={selectedElement.fontWeight || 'normal'}
                              onChange={(e) => updateSelectedElement('fontWeight', e.target.value)}
                              className="w-full h-7 rounded-lg px-2 py-1 border outline-none font-semibold text-xs"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-main)',
                              }}
                            >
                              <option value="normal">Normal</option>
                              <option value="semibold">Semibold</option>
                              <option value="bold">Bold</option>
                            </select>
                          </div>
                        </div>

                        {/* Alineación de Texto */}
                        <div>
                          <label className="block font-bold mb-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            Alineación Horizontal
                          </label>
                          <div className="grid grid-cols-4 gap-0.5 rounded-lg p-0.5 border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                            <button
                              onClick={() => updateSelectedElement('textAlign', 'left')}
                              title="Izquierda"
                              className={`flex items-center justify-center py-0.5 rounded transition-colors ${
                                (selectedElement.textAlign || 'left') === 'left' ? 'bg-black/10 dark:bg-white/10 font-bold' : 'hover:opacity-75'
                              }`}
                            >
                              <AlignLeft size={12} />
                            </button>
                            <button
                              onClick={() => updateSelectedElement('textAlign', 'center')}
                              title="Centrado"
                              className={`flex items-center justify-center py-0.5 rounded transition-colors ${
                                selectedElement.textAlign === 'center' ? 'bg-black/10 dark:bg-white/10 font-bold' : 'hover:opacity-75'
                              }`}
                            >
                              <AlignCenter size={12} />
                            </button>
                            <button
                              onClick={() => updateSelectedElement('textAlign', 'right')}
                              title="Derecha"
                              className={`flex items-center justify-center py-0.5 rounded transition-colors ${
                                selectedElement.textAlign === 'right' ? 'bg-black/10 dark:bg-white/10 font-bold' : 'hover:opacity-75'
                              }`}
                            >
                              <AlignRight size={12} />
                            </button>
                            <button
                              onClick={() => updateSelectedElement('textAlign', 'justify')}
                              title="Justificado"
                              className={`flex items-center justify-center py-0.5 rounded transition-colors ${
                                selectedElement.textAlign === 'justify' ? 'bg-black/10 dark:bg-white/10 font-bold' : 'hover:opacity-75'
                              }`}
                            >
                              <AlignJustify size={12} />
                            </button>
                          </div>
                        </div>

                        {/* Alineación Vertical */}
                        <div>
                          <label className="block font-bold mb-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            Alineación Vertical
                          </label>
                          <div className="grid grid-cols-3 gap-0.5 rounded-lg p-0.5 border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                            <button
                              onClick={() => updateSelectedElement('verticalAlign', 'top')}
                              title="Arriba"
                              className={`flex items-center justify-center py-0.5 rounded transition-colors ${
                                selectedElement.verticalAlign === 'top' ? 'bg-black/10 dark:bg-white/10 font-bold' : 'hover:opacity-75'
                              }`}
                            >
                              <AlignStartHorizontal size={12} />
                            </button>
                            <button
                              onClick={() => updateSelectedElement('verticalAlign', 'middle')}
                              title="Centro"
                              className={`flex items-center justify-center py-0.5 rounded transition-colors ${
                                (!selectedElement.verticalAlign || selectedElement.verticalAlign === 'middle') ? 'bg-black/10 dark:bg-white/10 font-bold' : 'hover:opacity-75'
                              }`}
                            >
                              <AlignCenterHorizontal size={12} />
                            </button>
                            <button
                              onClick={() => updateSelectedElement('verticalAlign', 'bottom')}
                              title="Abajo"
                              className={`flex items-center justify-center py-0.5 rounded transition-colors ${
                                selectedElement.verticalAlign === 'bottom' ? 'bg-black/10 dark:bg-white/10 font-bold' : 'hover:opacity-75'
                              }`}
                            >
                              <AlignEndHorizontal size={12} />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 4. ACORDEÓN: WORDART (solo si aplica a Texto o Botones) */}
                {(selectedElement.type === 'text' || selectedElement.type === 'button') && (
                  <div className="border-t" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                    <button
                      type="button"
                      onClick={() => toggleSection('wordart')}
                      className="w-full flex items-center justify-between px-4 py-3 font-extrabold uppercase text-[10px] cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors select-none"
                      style={{ color: openSections.wordart ? 'var(--primary-accent)' : 'var(--text-muted)' }}
                    >
                      <span>WordArt</span>
                      {openSections.wordart ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>

                    {openSections.wordart && (
                      <div className="px-4 pb-3 pt-2 border-t space-y-3" style={{ borderColor: 'var(--border-color)' }}>
                        {/* Selector de Forma / Efecto WordArt con Botones e Iconos Unicolor */}
                        <div>
                          <label className="block font-bold mb-1.5 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            Forma de Texto
                          </label>
                          <div className="grid grid-cols-5 gap-1 rounded-lg p-1 border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                            {[
                              { id: 'none', label: 'Normal', icon: Minus },
                              { id: 'arc', label: 'Arco', icon: Spline },
                              { id: 'wave', label: 'Onda', icon: Waves },
                              { id: 'circle', label: 'Circular', icon: LoaderCircle },
                              { id: 'skew', label: 'Inclinado', icon: Spline },
                            ].map((item) => {
                              const IconComp = item.icon;
                              const isSelected = (selectedElement.wordArtShape || 'none') === item.id;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => updateSelectedElement('wordArtShape', item.id as any)}
                                  title={item.label}
                                  className={`flex items-center justify-center h-7 rounded-md transition-all cursor-pointer ${
                                    isSelected ? 'font-extrabold shadow-2xs' : 'hover:opacity-80'
                                  }`}
                                  style={{
                                    backgroundColor: isSelected ? 'var(--primary-accent-light)' : 'transparent',
                                    color: isSelected ? 'var(--primary-accent)' : 'var(--text-main)',
                                    borderColor: isSelected ? 'var(--primary-accent)' : 'transparent',
                                  }}
                                >
                                  <IconComp size={16} />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Controles: Curvatura (si aplica) y Espaciado de Letras */}
                        <div className={selectedElement.wordArtShape && selectedElement.wordArtShape !== 'none' ? 'grid grid-cols-2 gap-2' : 'w-full'}>
                          {selectedElement.wordArtShape && selectedElement.wordArtShape !== 'none' && (
                            <div>
                              <label className="block font-bold mb-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                Curvatura (%)
                              </label>
                              <InspectorNumberInput
                                value={selectedElement.wordArtCurve ?? 50}
                                min={-100}
                                max={100}
                                step={5}
                                onChange={(val) => updateSelectedElement('wordArtCurve', val)}
                              />
                            </div>
                          )}

                          <div className={selectedElement.wordArtShape && selectedElement.wordArtShape !== 'none' ? '' : 'w-full'}>
                            <label className="block font-bold mb-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              Espaciado (px)
                            </label>
                            <InspectorNumberInput
                              value={selectedElement.letterSpacing ?? 0}
                              min={-5}
                              max={50}
                              step={1}
                              onChange={(val) => updateSelectedElement('letterSpacing', val)}
                            />
                          </div>
                        </div>

                        {/* Inclinación 3D Skew X / Skew Y si se selecciona Inclinado o estilo personalizado */}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div>
                            <label className="block font-bold mb-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              Inclinación X (°)
                            </label>
                            <InspectorNumberInput
                              value={selectedElement.skewX ?? 0}
                              min={-45}
                              max={45}
                              step={1}
                              onChange={(val) => updateSelectedElement('skewX', val)}
                            />
                          </div>
                          <div>
                            <label className="block font-bold mb-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              Inclinación Y (°)
                            </label>
                            <InspectorNumberInput
                              value={selectedElement.skewY ?? 0}
                              min={-45}
                              max={45}
                              step={1}
                              onChange={(val) => updateSelectedElement('skewY', val)}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 5. ACORDEÓN: CONTENEDOR & ESTILO */}
                <div className="border-t" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                  <div className="w-full flex items-center justify-between px-4 py-3 select-none">
                    <button
                      type="button"
                      onClick={() => toggleSection('container')}
                      className="flex-1 flex items-center justify-between font-extrabold uppercase text-[10px] cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors pr-2"
                      style={{ color: openSections.container ? 'var(--primary-accent)' : 'var(--text-muted)' }}
                    >
                      <span className="flex items-center gap-1.5">
                        <span>Contenedor & Estilo</span>
                        {!isSuperAdmin && selectedElement.lockedSections?.container && (
                          <Lock size={12} className="text-amber-500 shrink-0" title="Propiedad restringida por el diseñador" />
                        )}
                      </span>
                      {openSections.container ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>

                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSectionLock('container');
                        }}
                        className={`p-1 rounded-md border transition-all cursor-pointer shrink-0 ${
                          selectedElement.lockedSections?.container
                            ? 'bg-amber-500/20 text-amber-500 border-amber-500/40 shadow-xs'
                            : 'hover:bg-black/10 dark:hover:bg-white/10 text-gray-400 border-transparent'
                        }`}
                        title={
                          selectedElement.lockedSections?.container
                            ? 'Bloqueado para otros roles (Clic para permitir edición)'
                            : 'Permitido para otros roles (Clic para bloquear edición)'
                        }
                      >
                        {selectedElement.lockedSections?.container ? <Lock size={13} /> : <Unlock size={13} />}
                      </button>
                    )}
                  </div>

                  {openSections.container && (
                    <div
                      className={`px-4 pb-3 pt-2 border-t space-y-2 transition-opacity ${
                        isElementSectionLocked(selectedElement, 'container')
                          ? 'opacity-60 pointer-events-none select-none'
                          : ''
                      }`}
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      {/* Fila conjunta: Estilo del Contenedor (con icono Palette) a la izquierda y Redondez (con icono Square) a la derecha */}
                      <div className="grid grid-cols-2 gap-2 font-mono items-center">
                        {/* Estilo del contenedor con icono de paleta a la izquierda */}
                        <div className="flex items-center gap-1.5" title="Estilo del contenedor (Fondo, borde y sombra)">
                          <Palette size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                          <div className="flex-1 min-w-0">
                            <StylePickerPopover
                              label=""
                              elementType="container"
                              eventColors={event?.colors || []}
                              eventColorImage={event?.color_image_url || (event?.color_image ? `/storage/${event.color_image}` : null)}
                              styleConfig={{
                                backgroundColor: selectedElement.backgroundColor,
                                borderColor: selectedElement.containerBorderColor || '#E07A5F',
                                borderWidth: selectedElement.containerBorderWidth ?? 0,
                                borderStyle: selectedElement.containerBorderStyle || 'solid',
                                borderRadius: selectedElement.containerBorderRadius ?? 0,
                                shadowColor: selectedElement.containerShadowColor || '#212121',
                                shadowBlur: selectedElement.containerShadowBlur ?? 0,
                                shadowOffsetX: selectedElement.containerShadowOffsetX ?? 0,
                                shadowOffsetY: selectedElement.containerShadowOffsetY ?? 0,
                              }}
                              onChange={(updatedStyles) => {
                                const mapped: any = {};
                                if (updatedStyles.backgroundColor !== undefined) mapped.backgroundColor = updatedStyles.backgroundColor;
                                if (updatedStyles.borderColor !== undefined) mapped.containerBorderColor = updatedStyles.borderColor;
                                if (updatedStyles.borderWidth !== undefined) mapped.containerBorderWidth = updatedStyles.borderWidth;
                                if (updatedStyles.borderStyle !== undefined) mapped.containerBorderStyle = updatedStyles.borderStyle;
                                if (updatedStyles.borderRadius !== undefined) mapped.containerBorderRadius = updatedStyles.borderRadius;
                                if (updatedStyles.shadowColor !== undefined) mapped.containerShadowColor = updatedStyles.shadowColor;
                                if (updatedStyles.shadowBlur !== undefined) mapped.containerShadowBlur = updatedStyles.shadowBlur;
                                if (updatedStyles.shadowOffsetX !== undefined) mapped.containerShadowOffsetX = updatedStyles.shadowOffsetX;
                                if (updatedStyles.shadowOffsetY !== undefined) mapped.containerShadowOffsetY = updatedStyles.shadowOffsetY;

                                Object.entries(mapped).forEach(([key, val]) => {
                                  updateSelectedElement(key as any, val);
                                });
                              }}
                            />
                          </div>
                        </div>

                        {/* Control directo de Redondez de Bordes con icono a la izquierda */}
                        <div className="flex items-center gap-1.5" title="Redondez de esquinas (px)">
                          <Square size={13} className="shrink-0 opacity-70 rounded-md" style={{ color: 'var(--text-muted)' }} />
                          <div className="flex-1 min-w-0">
                            <InspectorNumberInput
                              value={selectedElement.containerBorderRadius ?? selectedElement.borderRadius ?? 0}
                              min={0}
                              max={200}
                              step={1}
                              onChange={(val) => {
                                updateSelectedElement('containerBorderRadius', val);
                                updateSelectedElement('borderRadius', val);
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Efecto Esmerilado (Glassmorphism) */}
                      <div className="pt-2 border-t mt-2" style={{ borderColor: 'var(--border-color)' }}>
                        {/* Fila Principal: Check + Glass a la Izquierda | Selector de Color a la Derecha */}
                        <div className="flex items-center justify-between gap-2">
                          <div 
                            className="flex items-center gap-2 cursor-pointer group select-none shrink-0" 
                            onClick={() => updateSelectedElement('backdropBlurEnabled', !selectedElement.backdropBlurEnabled)}
                          >
                            <div 
                              className="w-4 h-4 rounded-[4px] flex items-center justify-center transition-all duration-200 shrink-0"
                              style={{
                                backgroundColor: selectedElement.backdropBlurEnabled ? 'var(--primary-accent)' : 'transparent',
                                borderColor: selectedElement.backdropBlurEnabled ? 'var(--primary-accent)' : 'var(--border-color)',
                                borderWidth: '1.5px',
                                boxShadow: selectedElement.backdropBlurEnabled ? '0 0 0 2px rgba(var(--primary-accent-rgb), 0.2)' : 'none'
                              }}
                            >
                              {selectedElement.backdropBlurEnabled && <Check size={12} color="#ffffff" strokeWidth={3.5} />}
                            </div>
                            <span className="font-extrabold text-[11px] group-hover:opacity-80 transition-opacity" style={{ color: 'var(--text-main)' }}>
                              Glass
                            </span>
                          </div>

                          {/* Color / Tinta Glass a la Derecha de la fila principal con Icono de Paleta a la Izquierda */}
                          {selectedElement.backdropBlurEnabled && (
                            <div className="flex items-center gap-1.5 shrink-0" title="Tinta del cristal (Color de fondo traslúcido)">
                              <Palette size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <div className="w-20">
                                <ColorPickerPopover
                                  value={selectedElement.backdropColor || selectedElement.backgroundColor || '#FFFFFF'}
                                  onChange={(val) => {
                                    updateSelectedElement('backdropColor', val);
                                    updateSelectedElement('backgroundColor', val);
                                  }}
                                  allowGradient={false}
                                  allowTransparent={true}
                                  eventColors={event?.colors || []}
                                  eventColorImage={event?.color_image_url || (event?.color_image ? `/storage/${event.color_image}` : null)}
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Fila Inferior: Desenfoque (Blur) y Opacidad (Sliders con Iconos y Tooltip) */}
                        {selectedElement.backdropBlurEnabled && (
                          <div className="grid grid-cols-2 gap-2 pt-2 mt-2 border-t font-mono" style={{ borderColor: 'var(--border-color)' }}>
                            <div className="flex items-center gap-1.5" title={`Desenfoque Blur: ${selectedElement.backdropBlurAmount ?? 10}px`}>
                              <Sparkles size={13} className="opacity-70 shrink-0" style={{ color: 'var(--text-muted)' }} />
                              <input
                                type="range"
                                min="0"
                                max="40"
                                step="1"
                                value={selectedElement.backdropBlurAmount ?? 10}
                                onChange={(e) => updateSelectedElement('backdropBlurAmount', Number(e.target.value))}
                                className="w-full h-1 bg-black/20 dark:bg-white/20 rounded-lg appearance-none cursor-pointer"
                                style={{ accentColor: 'var(--primary-accent)' }}
                              />
                            </div>
                            <div className="flex items-center gap-1.5" title={`Opacidad de tinta: ${selectedElement.backdropOpacity ?? 30}%`}>
                              <Eye size={13} className="opacity-70 shrink-0" style={{ color: 'var(--text-muted)' }} />
                              <input
                                type="range"
                                min="0"
                                max="100"
                                step="1"
                                value={selectedElement.backdropOpacity ?? 30}
                                onChange={(e) => updateSelectedElement('backdropOpacity', Number(e.target.value))}
                                className="w-full h-1 bg-black/20 dark:bg-white/20 rounded-lg appearance-none cursor-pointer"
                                style={{ accentColor: 'var(--primary-accent)' }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* TAB: ANIMACIÓN */
              <div className="p-3 space-y-4 text-xs">
                {/* Cabecera Informativa con Estado de Bloqueo SuperAdmin */}
                <div className="p-3 rounded-xl border flex items-center justify-between gap-2 shadow-2xs" style={{ backgroundColor: 'var(--primary-accent-light)', borderColor: 'var(--primary-accent)' }}>
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      <Zap size={18} />
                    </div>
                    <div>
                      <p className="font-extrabold text-xs" style={{ color: 'var(--primary-accent)' }}>Animaciones del Elemento</p>
                      <p className="text-[10px] opacity-80" style={{ color: 'var(--text-main)' }}>Configura entrada, salida, tiempos y curvas</p>
                    </div>
                  </div>

                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => toggleSectionLock('animation')}
                      className={`p-1.5 rounded-md border transition-all cursor-pointer shrink-0 ${
                        selectedElement.lockedSections?.animation
                          ? 'bg-amber-500/20 text-amber-500 border-amber-500/40 shadow-xs'
                          : 'hover:bg-black/10 dark:hover:bg-white/10 text-gray-400 border-transparent'
                      }`}
                      title={
                        selectedElement.lockedSections?.animation
                          ? 'Bloqueado para otros roles (Clic para permitir edición)'
                          : 'Permitido para otros roles (Clic para bloquear edición)'
                      }
                    >
                      {selectedElement.lockedSections?.animation ? <Lock size={13} /> : <Unlock size={13} />}
                    </button>
                  )}
                </div>

                <div className={`space-y-4 transition-opacity ${isElementSectionLocked(selectedElement, 'animation') ? 'opacity-60 pointer-events-none select-none' : ''}`}>
                  
                  {/* Botón de Reproducir y Switch Loop */}
                  <div className="flex gap-2 w-full h-[38px]">
                    <button
                      type="button"
                      onClick={() => {
                        updateSelectedElement('previewKey', Date.now());
                      }}
                      className="flex-1 rounded-xl font-bold flex items-center justify-center gap-2 shadow-sm transition-all hover:scale-[1.01] active:scale-[0.99] border cursor-pointer"
                      style={{
                        backgroundColor: 'var(--primary-accent)',
                        borderColor: 'var(--primary-accent)',
                        color: '#ffffff',
                      }}
                    >
                      <Play size={14} className="fill-white" />
                      <span>Probar Animación</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateSelectedElement('animLoop', !selectedElement.animLoop);
                      }}
                      className="flex flex-col items-center justify-center px-4 rounded-xl border transition-all cursor-pointer shadow-sm active:scale-95 group"
                      style={{
                        backgroundColor: selectedElement.animLoop ? 'var(--primary-accent-light)' : 'var(--bg-app)',
                        borderColor: selectedElement.animLoop ? 'var(--primary-accent)' : 'var(--border-color)',
                        color: selectedElement.animLoop ? 'var(--primary-accent)' : 'var(--text-muted)',
                      }}
                      title={selectedElement.animLoop ? 'Bucle infinito activado' : 'Reproducir 1 sola vez (Clic para activar bucle)'}
                    >
                      <Repeat size={14} className={`mb-0.5 group-hover:scale-110 transition-transform ${selectedElement.animLoop ? 'text-[var(--primary-accent)]' : ''}`} />
                      <span className="text-[9px] font-extrabold uppercase">Loop</span>
                    </button>
                  </div>

                  {/* ACCORDION DE ANIMACIONES */}
                  <div className="space-y-2">
                    
                    {/* 1. SECCIÓN INICIO / ENTRADA */}
                    <div className="rounded-xl border relative z-30" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                      <button
                        type="button"
                        onClick={() => updateSelectedElement('animAccordion', selectedElement.animAccordion === 'in' ? null : 'in')}
                        className="w-full px-3 py-2.5 flex items-center justify-between font-bold text-xs cursor-pointer transition-colors"
                        style={{ backgroundColor: (selectedElement.animAccordion || 'in') === 'in' ? 'var(--primary-accent-light)' : 'transparent' }}
                      >
                        <div className="flex items-center gap-2">
                          <Zap size={14} className="text-emerald-500" />
                          <span style={{ color: 'var(--text-main)' }}>1. Inicio (Entrada)</span>
                          {selectedElement.animIn && selectedElement.animIn !== 'none' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-normal border" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                              {selectedElement.animIn}
                            </span>
                          )}
                        </div>
                        <ChevronDown
                          size={14}
                          className={`transition-transform duration-200 ${
                            (selectedElement.animAccordion || 'in') === 'in' ? 'rotate-180 text-[var(--primary-accent)]' : 'text-gray-400'
                          }`}
                        />
                      </button>

                      {(selectedElement.animAccordion || 'in') === 'in' && (
                        <div className="p-3 border-t space-y-3" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
                          
                          {/* Selects: Efecto y Dirección uno debajo del otro */}
                          <div className="flex flex-col gap-2 font-mono">
                            <div className="flex items-center gap-1.5" title="Efecto de Entrada">
                              <Sparkles size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <div className="flex-1 min-w-0">
                                <InspectorSelect
                                  value={selectedElement.animInType || (selectedElement.animIn ? (selectedElement.animIn === 'fadeIn' ? 'fade' : selectedElement.animIn === 'zoomIn' ? 'zoom' : selectedElement.animIn === 'bounceIn' ? 'bounce' : selectedElement.animIn === 'spinIn' ? 'spin' : selectedElement.animIn === 'none' ? 'none' : 'slide') : 'none')}
                                  onChange={(val) => {
                                    updateSelectedElement('animInType', val);
                                    const dir = selectedElement.animInDir || 'up';
                                    let combined = 'slideInUp';
                                    if (val === 'none') combined = 'none';
                                    else if (val === 'fade') combined = 'fadeIn';
                                    else if (val === 'slide') combined = dir === 'up' ? 'slideInUp' : dir === 'down' ? 'slideInDown' : dir === 'left' ? 'slideInLeft' : 'slideInRight';
                                    else if (val === 'zoom') combined = 'zoomIn';
                                    else if (val === 'bounce') combined = 'bounceIn';
                                    else if (val === 'spin') combined = 'spinIn';
                                    updateSelectedElement('animIn', combined);
                                  }}
                                  options={ANIM_EFFECT_TYPE_OPTIONS}
                                  buttonClassName="h-7 px-2 text-[10px] font-semibold"
                                />
                              </div>
                            </div>

                            <div className={`flex items-center gap-1.5 ${['none', 'fade', 'zoom', 'bounce', 'spin'].includes(selectedElement.animInType || 'none') ? 'opacity-40 pointer-events-none' : ''}`} title="Dirección de Entrada">
                              <Compass size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <div className="flex-1 min-w-0">
                                <InspectorSelect
                                  value={selectedElement.animInDir || 'up'}
                                  disabled={['none', 'fade', 'zoom', 'bounce', 'spin'].includes(selectedElement.animInType || 'none')}
                                  onChange={(dir) => {
                                    updateSelectedElement('animInDir', dir);
                                    const type = selectedElement.animInType || 'none';
                                    let combined = 'slideInUp';
                                    if (type === 'slide') combined = dir === 'up' ? 'slideInUp' : dir === 'down' ? 'slideInDown' : dir === 'left' ? 'slideInLeft' : 'slideInRight';
                                    else if (type === 'fade') combined = 'fadeIn';
                                    else if (type === 'zoom') combined = 'zoomIn';
                                    else if (type === 'bounce') combined = 'bounceIn';
                                    else if (type === 'spin') combined = 'spinIn';
                                    updateSelectedElement('animIn', combined);
                                  }}
                                  options={ANIM_DIRECTION_OPTIONS}
                                  buttonClassName="h-7 px-2 text-[10px] font-semibold"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Fila 2: Curva Easing de Entrada */}
                          <div className={`flex items-center gap-1.5 ${(selectedElement.animInType || 'none') === 'none' ? 'opacity-40 pointer-events-none' : ''}`} title="Curva de Aceleración (Easing)">
                            <RotateCw size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                            <div className="flex-1 min-w-0">
                              <InspectorSelect
                                value={selectedElement.animEasingIn || selectedElement.animEasing || 'ease-out'}
                                disabled={(selectedElement.animInType || 'none') === 'none'}
                                onChange={(val) => updateSelectedElement('animEasingIn', val)}
                                options={ANIM_EASING_OPTIONS}
                                buttonClassName="h-7 px-2.5 text-[10px]"
                              />
                            </div>
                          </div>

                          {/* Fila 3: Duración & Retraso de Entrada en la misma fila */}
                          <div className={`pt-1 border-t grid grid-cols-2 gap-2 ${(selectedElement.animInType || 'none') === 'none' ? 'opacity-40 pointer-events-none' : ''}`} style={{ borderColor: 'var(--border-color)' }}>
                            <div className="flex items-center gap-1 min-w-0" title="Duración de Entrada">
                              <Clock size={12} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <input
                                type="range"
                                min="0.1"
                                max="5.0"
                                step="0.1"
                                disabled={(selectedElement.animInType || 'none') === 'none'}
                                value={selectedElement.animDuration || 0.8}
                                onChange={(e) => updateSelectedElement('animDuration', parseFloat(e.target.value) || 0.8)}
                                className="flex-1 min-w-0 h-1.5 rounded-lg appearance-none cursor-pointer bg-black/20 dark:bg-white/20 disabled:cursor-not-allowed"
                                style={{ accentColor: 'var(--primary-accent)' }}
                              />
                              <EditableNumberBadge
                                value={selectedElement.animDuration || 0.8}
                                min={0.1}
                                max={5.0}
                                disabled={(selectedElement.animInType || 'none') === 'none'}
                                onChange={(val) => updateSelectedElement('animDuration', val)}
                              />
                            </div>

                            <div className="flex items-center gap-1 min-w-0" title="Retraso de Inicio (Delay)">
                              <Sliders size={12} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <input
                                type="range"
                                min="0.0"
                                max="10.0"
                                step="0.1"
                                value={selectedElement.animStartTime || 0}
                                onChange={(e) => updateSelectedElement('animStartTime', parseFloat(e.target.value) || 0)}
                                className="flex-1 min-w-0 h-1.5 rounded-lg appearance-none cursor-pointer bg-black/20 dark:bg-white/20"
                                style={{ accentColor: 'var(--primary-accent)' }}
                              />
                              <EditableNumberBadge
                                value={selectedElement.animStartTime || 0}
                                min={0.0}
                                max={10.0}
                                onChange={(val) => updateSelectedElement('animStartTime', val)}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 2. SECCIÓN DURANTE / LOOP */}
                    <div className="rounded-xl border relative z-20" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                      <button
                        type="button"
                        onClick={() => updateSelectedElement('animAccordion', selectedElement.animAccordion === 'idle' ? null : 'idle')}
                        className="w-full px-3 py-2.5 flex items-center justify-between font-bold text-xs cursor-pointer transition-colors"
                        style={{ backgroundColor: selectedElement.animAccordion === 'idle' ? 'var(--primary-accent-light)' : 'transparent' }}
                      >
                        <div className="flex items-center gap-2">
                          <Waves size={14} className="text-blue-500" />
                          <span style={{ color: 'var(--text-main)' }}>2. Durante (Permanencia / Bucle)</span>
                          {selectedElement.animIdle && selectedElement.animIdle !== 'none' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-normal border" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                              {selectedElement.animIdle}
                            </span>
                          )}
                        </div>
                        <ChevronDown
                          size={14}
                          className={`transition-transform duration-200 ${
                            selectedElement.animAccordion === 'idle' ? 'rotate-180 text-[var(--primary-accent)]' : 'text-gray-400'
                          }`}
                        />
                      </button>

                      {selectedElement.animAccordion === 'idle' && (
                        <div className="p-3 border-t space-y-3" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
                          
                          {/* Selects: Efecto y Dirección uno debajo del otro */}
                          <div className="flex flex-col gap-2 font-mono">
                            <div className="flex items-center gap-1.5" title="Efecto de Durante">
                              <Sparkles size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <div className="flex-1 min-w-0">
                                <InspectorSelect
                                  value={selectedElement.animIdle || 'none'}
                                  onChange={(val) => updateSelectedElement('animIdle', val)}
                                  options={ANIM_IDLE_OPTIONS}
                                  buttonClassName="h-7 px-2 text-[10px] font-semibold"
                                />
                              </div>
                            </div>

                            <div className={`flex items-center gap-1.5 ${['none', 'show', 'float', 'pulse', 'wiggle', 'heartbeat', 'spin'].includes(selectedElement.animIdle || 'none') ? 'opacity-40 pointer-events-none' : ''}`} title="Dirección de Durante">
                              <Compass size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <div className="flex-1 min-w-0">
                                <InspectorSelect
                                  value={selectedElement.animIdleDir || 'center'}
                                  disabled={['none', 'show', 'float', 'pulse', 'wiggle', 'heartbeat', 'spin'].includes(selectedElement.animIdle || 'none')}
                                  onChange={(val) => updateSelectedElement('animIdleDir', val)}
                                  options={ANIM_DIRECTION_OPTIONS}
                                  buttonClassName="h-7 px-2 text-[10px] font-semibold"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Fila 2: Curva Easing de Durante */}
                          <div className={`flex items-center gap-1.5 ${(selectedElement.animIdle || 'none') === 'none' ? 'opacity-40 pointer-events-none' : ''}`} title="Curva de Aceleración (Easing)">
                            <RotateCw size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                            <div className="flex-1 min-w-0">
                              <InspectorSelect
                                value={selectedElement.animEasingIdle || 'ease-in-out'}
                                disabled={(selectedElement.animIdle || 'none') === 'none'}
                                onChange={(val) => updateSelectedElement('animEasingIdle', val)}
                                options={ANIM_EASING_OPTIONS}
                                buttonClassName="h-7 px-2.5 text-[10px]"
                              />
                            </div>
                          </div>

                          {/* Fila 3: Duración de Durante */}
                          <div className={`space-y-1 pt-1 border-t ${(selectedElement.animIdle || 'none') === 'none' ? 'opacity-40 pointer-events-none' : ''}`} style={{ borderColor: 'var(--border-color)' }}>
                            <div className="flex items-center gap-1.5" title="Duración de Durante">
                              <Clock size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <input
                                type="range"
                                min="0.5"
                                max="10.0"
                                step="0.5"
                                disabled={(selectedElement.animIdle || 'none') === 'none'}
                                value={selectedElement.animIdleDuration || 3.0}
                                onChange={(e) => updateSelectedElement('animIdleDuration', parseFloat(e.target.value) || 3.0)}
                                className="flex-1 min-w-0 h-1.5 rounded-lg appearance-none cursor-pointer bg-black/20 dark:bg-white/20 disabled:cursor-not-allowed"
                                style={{ accentColor: 'var(--primary-accent)' }}
                              />
                              <EditableNumberBadge
                                value={selectedElement.animIdleDuration || 3.0}
                                min={0.5}
                                max={10.0}
                                step={0.5}
                                disabled={(selectedElement.animIdle || 'none') === 'none'}
                                onChange={(val) => updateSelectedElement('animIdleDuration', val)}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 3. SECCIÓN FINAL / SALIDA */}
                    <div className="rounded-xl border relative z-10" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                      <button
                        type="button"
                        onClick={() => updateSelectedElement('animAccordion', selectedElement.animAccordion === 'out' ? null : 'out')}
                        className="w-full px-3 py-2.5 flex items-center justify-between font-bold text-xs cursor-pointer transition-colors"
                        style={{ backgroundColor: selectedElement.animAccordion === 'out' ? 'var(--primary-accent-light)' : 'transparent' }}
                      >
                        <div className="flex items-center gap-2">
                          <Zap size={14} className="text-rose-500" />
                          <span style={{ color: 'var(--text-main)' }}>3. Final (Salida)</span>
                          {selectedElement.animOut && selectedElement.animOut !== 'none' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-normal border" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                              {selectedElement.animOut}
                            </span>
                          )}
                        </div>
                        <ChevronDown
                          size={14}
                          className={`transition-transform duration-200 ${
                            selectedElement.animAccordion === 'out' ? 'rotate-180 text-[var(--primary-accent)]' : 'text-gray-400'
                          }`}
                        />
                      </button>

                      {selectedElement.animAccordion === 'out' && (
                        <div className="p-3 border-t space-y-3" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
                          
                          {/* Selects: Efecto y Dirección uno debajo del otro */}
                          <div className="flex flex-col gap-2 font-mono">
                            <div className="flex items-center gap-1.5" title="Efecto de Salida">
                              <Sparkles size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <div className="flex-1 min-w-0">
                                <InspectorSelect
                                  value={selectedElement.animOutType || (selectedElement.animOut ? (selectedElement.animOut === 'fadeOut' ? 'fade' : selectedElement.animOut === 'zoomOut' ? 'zoom' : selectedElement.animOut === 'none' ? 'none' : 'slide') : 'none')}
                                  onChange={(val) => {
                                    updateSelectedElement('animOutType', val);
                                    const dir = selectedElement.animOutDir || 'down';
                                    let combined = 'slideOutDown';
                                    if (val === 'none') combined = 'none';
                                    else if (val === 'fade') combined = 'fadeOut';
                                    else if (val === 'slide') combined = dir === 'down' ? 'slideOutDown' : dir === 'up' ? 'slideOutUp' : dir === 'right' ? 'slideOutRight' : 'slideOutLeft';
                                    else if (val === 'zoom') combined = 'zoomOut';
                                    updateSelectedElement('animOut', combined);
                                  }}
                                  options={ANIM_EFFECT_TYPE_OPTIONS}
                                  buttonClassName="h-7 px-2 text-[10px] font-semibold"
                                />
                              </div>
                            </div>

                            <div className={`flex items-center gap-1.5 ${['none', 'fade', 'zoom'].includes(selectedElement.animOutType || 'none') ? 'opacity-40 pointer-events-none' : ''}`} title="Dirección de Salida">
                              <Compass size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <div className="flex-1 min-w-0">
                                <InspectorSelect
                                  value={selectedElement.animOutDir || 'down'}
                                  disabled={['none', 'fade', 'zoom'].includes(selectedElement.animOutType || 'none')}
                                  onChange={(dir) => {
                                    updateSelectedElement('animOutDir', dir);
                                    const type = selectedElement.animOutType || 'none';
                                    let combined = 'slideOutDown';
                                    if (type === 'slide') combined = dir === 'down' ? 'slideOutDown' : dir === 'up' ? 'slideOutUp' : dir === 'right' ? 'slideOutRight' : 'slideOutLeft';
                                    else if (type === 'fade') combined = 'fadeOut';
                                    else if (type === 'zoom') combined = 'zoomOut';
                                    updateSelectedElement('animOut', combined);
                                  }}
                                  options={ANIM_DIRECTION_OPTIONS}
                                  buttonClassName="h-7 px-2 text-[10px] font-semibold"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Fila 2: Curva Easing de Salida */}
                          <div className={`flex items-center gap-1.5 ${(selectedElement.animOutType || 'none') === 'none' ? 'opacity-40 pointer-events-none' : ''}`} title="Curva de Aceleración (Easing)">
                            <RotateCw size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                            <div className="flex-1 min-w-0">
                              <InspectorSelect
                                value={selectedElement.animEasingOut || selectedElement.animEasing || 'ease-in'}
                                disabled={(selectedElement.animOutType || 'none') === 'none'}
                                onChange={(val) => updateSelectedElement('animEasingOut', val)}
                                options={ANIM_EASING_OPTIONS}
                                buttonClassName="h-7 px-2.5 text-[10px]"
                              />
                            </div>
                          </div>

                          {/* Fila 3: Duración de Salida */}
                          <div className={`space-y-1 pt-1 border-t ${(selectedElement.animOutType || 'none') === 'none' ? 'opacity-40 pointer-events-none' : ''}`} style={{ borderColor: 'var(--border-color)' }}>
                            <div className="flex items-center gap-1.5" title="Duración de Salida">
                              <Clock size={13} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                              <input
                                type="range"
                                min="0.1"
                                max="5.0"
                                step="0.1"
                                disabled={(selectedElement.animOutType || 'none') === 'none'}
                                value={selectedElement.animOutDuration || 0.8}
                                onChange={(e) => updateSelectedElement('animOutDuration', parseFloat(e.target.value) || 0.8)}
                                className="flex-1 min-w-0 h-1.5 rounded-lg appearance-none cursor-pointer bg-black/20 dark:bg-white/20 disabled:cursor-not-allowed"
                                style={{ accentColor: 'var(--primary-accent)' }}
                              />
                              <EditableNumberBadge
                                value={selectedElement.animOutDuration || 0.8}
                                min={0.1}
                                max={5.0}
                                disabled={(selectedElement.animOutType || 'none') === 'none'}
                                onChange={(val) => updateSelectedElement('animOutDuration', val)}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                  </div>

                </div>
              </div>
          )}
        </div>
        </aside>
      </div>



      {/* Modal de Advertencia de Cambios sin Guardar */}
      {showUnsavedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div
            className="w-full max-w-md rounded-2xl p-6 shadow-2xl border transition-all scale-100"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-main)',
            }}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="text-base font-extrabold" style={{ color: 'var(--text-main)' }}>
                  ¿Deseas salir sin guardar?
                </h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Tienes cambios sin guardar en el diseñador. Si sales ahora, perderás las modificaciones realizadas.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                onClick={() => setShowUnsavedModal(false)}
                className="rounded-xl px-4 py-2.5 text-xs font-bold transition-all border hover:opacity-80"
                style={{
                  backgroundColor: 'var(--bg-app)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-main)',
                }}
              >
                No, continuar editando
              </button>
              <button
                onClick={handleConfirmExit}
                className="rounded-xl px-4 py-2.5 text-xs font-extrabold text-white transition-all shadow-sm hover:opacity-90 bg-red-600 hover:bg-red-700"
              >
                Sí, salir sin guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Gestión y Selección de Fuentes (Google Fonts & Cargar Archivo) */}
      {showFontModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div
            className="w-full max-w-2xl max-h-[85vh] rounded-2xl flex flex-col shadow-2xl border transition-all overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-main)',
            }}
          >
            {/* Header del Modal */}
            <div className="p-4 border-b flex items-center justify-between shrink-0" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-500/10 text-pink-500 border border-pink-500/20">
                  <Type size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold" style={{ color: 'var(--text-main)' }}>
                    Gestionar & Agregar Fuentes
                  </h3>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Explora la librería de Google Fonts o sube un archivo local (.ttf, .otf, .woff)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowFontModal(false)}
                className="p-1.5 rounded-lg hover:opacity-80 transition-colors cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Tabs del Modal */}
            <div className="grid grid-cols-2 h-10 border-b text-xs font-bold shrink-0" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
              <button
                onClick={() => setFontModalTab('google')}
                className={`flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
                  fontModalTab === 'google' ? 'font-black' : 'opacity-60 hover:opacity-90'
                }`}
                style={{
                  borderColor: fontModalTab === 'google' ? 'var(--primary-accent)' : 'transparent',
                  color: fontModalTab === 'google' ? 'var(--primary-accent)' : 'var(--text-main)',
                }}
              >
                <Globe size={14} /> Google Fonts (Web)
              </button>
              <button
                onClick={() => setFontModalTab('upload')}
                className={`flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
                  fontModalTab === 'upload' ? 'font-black' : 'opacity-60 hover:opacity-90'
                }`}
                style={{
                  borderColor: fontModalTab === 'upload' ? 'var(--primary-accent)' : 'transparent',
                  color: fontModalTab === 'upload' ? 'var(--primary-accent)' : 'var(--text-main)',
                }}
              >
                <Upload size={14} /> Cargar Archivo (.ttf, .otf, .woff)
              </button>
            </div>

            {/* Body del Modal */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {fontModalTab === 'google' ? (
                <>
                  {/* Buscador de fuentes y Texto de Vista Previa */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="relative">
                      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                      <input
                        type="text"
                        placeholder="Buscar por nombre o categoría..."
                        value={googleFontSearch}
                        onChange={(e) => setGoogleFontSearch(e.target.value)}
                        className="w-full rounded-xl pl-9 pr-4 py-2 border outline-none text-xs font-medium"
                        style={{
                          backgroundColor: 'var(--bg-app)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-main)',
                        }}
                      />
                    </div>
                    <div className="relative">
                      <Type size={15} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                      <input
                        type="text"
                        placeholder="Escribe un texto de prueba..."
                        value={fontPreviewText}
                        onChange={(e) => setFontPreviewText(e.target.value)}
                        className="w-full rounded-xl pl-9 pr-4 py-2 border outline-none text-xs font-medium"
                        style={{
                          backgroundColor: 'var(--bg-app)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-main)',
                        }}
                        title="Si se deja vacío, la vista previa mostrará el nombre de la fuente"
                      />
                    </div>
                  </div>

                  {/* Grid de Google Fonts */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {GOOGLE_FONTS_CATALOG.filter((f) =>
                      f.name.toLowerCase().includes(googleFontSearch.toLowerCase()) ||
                      f.category.toLowerCase().includes(googleFontSearch.toLowerCase())
                    ).map((f) => {
                      loadFontIntoDOM(f.name);
                      const isCurrent = selectedElement?.fontFamily === f.name;

                      return (
                        <div
                          key={f.name}
                          className={`rounded-xl p-3 border flex flex-col justify-between transition-all hover:border-pink-500/50 ${
                            isCurrent ? 'border-pink-500 bg-pink-500/5' : ''
                          }`}
                          style={{
                            backgroundColor: 'var(--bg-app)',
                            borderColor: isCurrent ? undefined : 'var(--border-color)',
                          }}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-bold" style={{ color: 'var(--text-main)' }}>
                                {f.name}
                              </span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-md font-semibold bg-gray-500/10 text-gray-400">
                                {f.category}
                              </span>
                            </div>
                            <p
                              className="text-lg py-2 truncate text-slate-800 dark:text-slate-100"
                              style={{ fontFamily: `'${f.name}', sans-serif` }}
                            >
                              {fontPreviewText.trim() !== '' ? fontPreviewText : f.name}
                            </p>
                          </div>

                          <button
                            onClick={() => handleSelectGoogleFont(f.name)}
                            className="mt-2 w-full rounded-lg py-1.5 text-xs font-bold transition-all border flex items-center justify-center gap-1 hover:opacity-90 cursor-pointer"
                            style={{
                              backgroundColor: isCurrent ? 'var(--primary-accent)' : 'var(--bg-card)',
                              borderColor: 'var(--border-color)',
                              color: isCurrent ? '#FFFFFF' : 'var(--text-main)',
                            }}
                          >
                            {isCurrent ? (
                              <>
                                <Check size={13} /> Fuente Activa
                              </>
                            ) : (
                              '+ Usar esta Fuente'
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                /* Tab Upload File */
                <div className="py-8 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-pink-500/10 text-pink-500 border border-pink-500/20 flex items-center justify-center mb-4">
                    <Upload size={32} />
                  </div>
                  <h4 className="text-sm font-extrabold mb-1" style={{ color: 'var(--text-main)' }}>
                    Cargar archivo de fuente local
                  </h4>
                  <p className="text-xs max-w-sm mb-6 opacity-70" style={{ color: 'var(--text-muted)' }}>
                    Soporta archivos de tipografía formato <strong>.ttf</strong>, <strong>.otf</strong>, <strong>.woff</strong> y <strong>.woff2</strong>.
                  </p>

                  <label
                    className="px-6 py-3 rounded-xl font-extrabold text-xs text-white shadow-md cursor-pointer transition-all hover:opacity-90 flex items-center gap-2"
                    style={{ backgroundColor: 'var(--primary-accent)' }}
                  >
                    <FileText size={16} /> Seleccionar archivo de fuente
                    <input
                      type="file"
                      accept=".ttf,.otf,.woff,.woff2"
                      onChange={handleFileUploadFont}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Configuración Avanzada de Calibración Base 3D */}
      {showThreeDModal && selectedElement && selectedElement.type === '3d' && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div
            className="w-full max-w-4xl max-h-[90vh] rounded-2xl flex flex-col shadow-2xl border transition-all overflow-hidden"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
          >
          {/* Header */}
          <div className="p-4 border-b flex items-center justify-between shrink-0" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--primary-accent) 15%, transparent)',
                  borderColor: 'color-mix(in srgb, var(--primary-accent) 30%, transparent)',
                  color: 'var(--primary-accent)',
                }}
              >
                <Box size={20} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold" style={{ color: 'var(--text-main)' }}>
                  Configuración Base & Calibración de Pivote 3D
                </h3>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Ajusta la orientación base y el origen/pivote del objeto subido. Los controles del inspector operarán sobre esta base.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowThreeDModal(false)}
              className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
              style={{ color: 'var(--text-main)' }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Body */}
          <div className="flex flex-col md:flex-row flex-1 overflow-hidden h-[500px]">
            {/* Preview Viewport Canvas 3D Real (Three.js + OrbitControls + TransformControls Gizmo) */}
            <div className="w-full md:w-1/2 flex items-center justify-center border-r relative overflow-hidden bg-slate-900" style={{ borderColor: 'var(--border-color)' }}>
              <ThreeDViewportCanvas
                modelUrl={selectedElement.content}
                activeTab={threeDModalTab}
                offsetX={selectedElement.modelOffsetX ?? 0}
                offsetY={selectedElement.modelOffsetY ?? 0}
                offsetZ={selectedElement.modelOffsetZ ?? 0}
                rotationX={selectedElement.rotationX ?? 0}
                rotationY={selectedElement.rotationY ?? 0}
                rotationZ={selectedElement.rotationZ ?? 0}
                scaleX={selectedElement.modelScaleX ?? 1}
                scaleY={selectedElement.modelScaleY ?? 1}
                scaleZ={selectedElement.modelScaleZ ?? 1}
                pivotX={selectedElement.modelPivotX ?? 0}
                pivotY={selectedElement.modelPivotY ?? 0}
                pivotZ={selectedElement.modelPivotZ ?? 0}
                baseRotX={selectedElement.modelBaseRotX ?? 0}
                baseRotY={selectedElement.modelBaseRotY ?? 0}
                baseRotZ={selectedElement.modelBaseRotZ ?? 0}
                baseScale={selectedElement.modelBaseScale ?? 1}
                onChangeOffset={(ox, oy, oz) => {
                  updateSelectedElementBatch({
                    modelOffsetX: ox,
                    modelOffsetY: oy,
                    modelOffsetZ: oz,
                  });
                }}
                onChangeRotation={(rx, ry, rz) => {
                  updateSelectedElementBatch({
                    rotationX: rx,
                    rotationY: ry,
                    rotationZ: rz,
                  });
                }}
                onChangeScale3D={(sx, sy, sz) => {
                  updateSelectedElementBatch({
                    modelScaleX: sx,
                    modelScaleY: sy,
                    modelScaleZ: sz,
                  });
                }}
                onChangePivot={(px, py, pz) => {
                  updateSelectedElementBatch({
                    modelPivotX: px,
                    modelPivotY: py,
                    modelPivotZ: pz,
                  });
                }}
                onChangeBaseRot={(rx, ry, rz) => {
                  updateSelectedElementBatch({
                    modelBaseRotX: rx,
                    modelBaseRotY: ry,
                    modelBaseRotZ: rz,
                  });
                }}
                onChangeBaseScale={(sc) => {
                  updateSelectedElement('modelBaseScale', sc);
                }}
              />
            </div>

            {/* Controls con Pestañas / Tabs */}
            <div className="w-full md:w-1/2 overflow-y-auto p-6 flex flex-col justify-between">
              <div className="space-y-5">
                {/* NAVEGACIÓN PESTAÑAS (TABS) */}
                <div className="flex items-center p-1 rounded-xl bg-black/10 dark:bg-white/5 border" style={{ borderColor: 'var(--border-color)' }}>
                  <button
                    type="button"
                    onClick={() => setThreeDModalTab('object')}
                    className="flex-1 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-2 shadow-xs"
                    style={{
                      backgroundColor: threeDModalTab === 'object' ? 'var(--primary-accent)' : 'transparent',
                      color: threeDModalTab === 'object' ? '#ffffff' : 'var(--text-muted)',
                    }}
                  >
                    <Box size={15} />
                    <span>Objeto 3D</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setThreeDModalTab('pivot')}
                    className="flex-1 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-2 shadow-xs"
                    style={{
                      backgroundColor: threeDModalTab === 'pivot' ? 'var(--primary-accent)' : 'transparent',
                      color: threeDModalTab === 'pivot' ? '#ffffff' : 'var(--text-muted)',
                    }}
                  >
                    <Target size={15} />
                    <span>Pivote</span>
                  </button>
                </div>

                {/* TAB 1: OBJETO 3D (Posición, Rotación y Escala de la Escena) */}
                {threeDModalTab === 'object' && (
                  <div className="space-y-5 animate-in fade-in duration-150">
                    <div>
                      <span className="block font-extrabold uppercase text-[10px] tracking-wider mb-2" style={{ color: 'var(--primary-accent)' }}>
                        Posición del Objeto en la Escena (X, Y, Z)
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Pos X (m)</label>
                          <InspectorNumberInput value={selectedElement.modelOffsetX ?? 0} min={-50} max={50} step={0.1} isFloat={true} onChange={(val) => updateSelectedElement('modelOffsetX', val)} />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Pos Y (m)</label>
                          <InspectorNumberInput value={selectedElement.modelOffsetY ?? 0} min={-50} max={50} step={0.1} isFloat={true} onChange={(val) => updateSelectedElement('modelOffsetY', val)} />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Pos Z (m)</label>
                          <InspectorNumberInput value={selectedElement.modelOffsetZ ?? 0} min={-50} max={50} step={0.1} isFloat={true} onChange={(val) => updateSelectedElement('modelOffsetZ', val)} />
                        </div>
                      </div>
                    </div>

                    <div>
                      <span className="block font-extrabold uppercase text-[10px] tracking-wider mb-2" style={{ color: 'var(--primary-accent)' }}>
                        Rotación del Objeto (X, Y, Z °)
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Rot X (°)</label>
                          <InspectorNumberInput value={selectedElement.rotationX || 0} min={-360} max={360} step={5} onChange={(val) => updateSelectedElement('rotationX', val)} />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Rot Y (°)</label>
                          <InspectorNumberInput value={selectedElement.rotationY || 0} min={-360} max={360} step={5} onChange={(val) => updateSelectedElement('rotationY', val)} />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Rot Z (°)</label>
                          <InspectorNumberInput value={selectedElement.rotationZ || 0} min={-360} max={360} step={5} onChange={(val) => updateSelectedElement('rotationZ', val)} />
                        </div>
                      </div>
                    </div>

                    <div>
                      <span className="block font-extrabold uppercase text-[10px] tracking-wider mb-2" style={{ color: 'var(--primary-accent)' }}>
                        Escala Tridimensional del Objeto
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Escala X</label>
                          <InspectorNumberInput value={selectedElement.modelScaleX ?? 1} min={0.1} max={10} step={0.1} isFloat={true} onChange={(val) => updateSelectedElement('modelScaleX', val)} />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Escala Y</label>
                          <InspectorNumberInput value={selectedElement.modelScaleY ?? 1} min={0.1} max={10} step={0.1} isFloat={true} onChange={(val) => updateSelectedElement('modelScaleY', val)} />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Escala Z</label>
                          <InspectorNumberInput value={selectedElement.modelScaleZ ?? 1} min={0.1} max={10} step={0.1} isFloat={true} onChange={(val) => updateSelectedElement('modelScaleZ', val)} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: PIVOTE (Posición del Pivote, Rotación y Escala Base) */}
                {threeDModalTab === 'pivot' && (
                  <div className="space-y-5 animate-in fade-in duration-150">
                    <div>
                      <span className="block font-extrabold uppercase text-[10px] tracking-wider mb-2" style={{ color: 'var(--primary-accent)' }}>
                        Posición del Pivote (X, Y, Z)
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Pivote X (m)</label>
                          <InspectorNumberInput value={selectedElement.modelPivotX ?? 0} min={-50} max={50} step={0.05} isFloat={true} onChange={(val) => updateSelectedElement('modelPivotX', val)} />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Pivote Y (m)</label>
                          <InspectorNumberInput value={selectedElement.modelPivotY ?? 0} min={-50} max={50} step={0.05} isFloat={true} onChange={(val) => updateSelectedElement('modelPivotY', val)} />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Pivote Z (m)</label>
                          <InspectorNumberInput value={selectedElement.modelPivotZ ?? 0} min={-50} max={50} step={0.05} isFloat={true} onChange={(val) => updateSelectedElement('modelPivotZ', val)} />
                        </div>
                      </div>
                    </div>

                    <div>
                      <span className="block font-extrabold uppercase text-[10px] tracking-wider mb-2" style={{ color: 'var(--primary-accent)' }}>
                        Rotación del Pivote / Base (X, Y, Z °)
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Rot X (°)</label>
                          <InspectorNumberInput value={selectedElement.modelBaseRotX ?? 0} min={-360} max={360} step={5} onChange={(val) => updateSelectedElement('modelBaseRotX', val)} />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Rot Y (°)</label>
                          <InspectorNumberInput value={selectedElement.modelBaseRotY ?? 0} min={-360} max={360} step={5} onChange={(val) => updateSelectedElement('modelBaseRotY', val)} />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Rot Z (°)</label>
                          <InspectorNumberInput value={selectedElement.modelBaseRotZ ?? 0} min={-360} max={360} step={5} onChange={(val) => updateSelectedElement('modelBaseRotZ', val)} />
                        </div>
                      </div>
                    </div>

                    <div>
                      <span className="block font-extrabold uppercase text-[10px] tracking-wider mb-2" style={{ color: 'var(--primary-accent)' }}>
                        Escala del Pivote / Base
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[9px] font-bold opacity-70 mb-1 uppercase" style={{ color: 'var(--text-muted)' }}>Escala Base</label>
                          <InspectorNumberInput value={selectedElement.modelBaseScale ?? 1} min={0.01} max={50} step={0.1} isFloat={true} onChange={(val) => updateSelectedElement('modelBaseScale', val)} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex justify-end pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
                <button
                  onClick={async () => {
                    setShowThreeDModal(false);
                    // Persistir configuración en el banco de recursos en el servidor si coincide con un asset
                    try {
                      const partnerId = event?.partner_id;
                      if (partnerId && selectedElement.content) {
                        const assetsRes = await api.get(`/partners/${partnerId}/assets?type=3d`);
                        const assetList = assetsRes.data?.data || assetsRes.data || [];
                        const matchedAsset = assetList.find((a: any) => a.url === selectedElement.content);
                        if (matchedAsset) {
                          await api.put(`/assets/${matchedAsset.id}`, {
                            settings: {
                              modelPivotX: selectedElement.modelPivotX ?? 0,
                              modelPivotY: selectedElement.modelPivotY ?? 0,
                              modelPivotZ: selectedElement.modelPivotZ ?? 0,
                              modelBaseScale: selectedElement.modelBaseScale ?? 1,
                              modelBaseRotX: selectedElement.modelBaseRotX ?? 0,
                              modelBaseRotY: selectedElement.modelBaseRotY ?? 0,
                              modelBaseRotZ: selectedElement.modelBaseRotZ ?? 0,
                            }
                          });
                        }
                      }
                    } catch (e) {
                      console.error('Error al guardar configuración base en el banco de recursos:', e);
                    }
                  }}
                  className="px-6 py-2 rounded-xl text-white font-extrabold text-xs shadow-md transition-all hover:opacity-90"
                  style={{ backgroundColor: 'var(--primary-accent)' }}
                >
                  Finalizar Configuración Base
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Modal de Editor de Video (Trim, Mute, Loop Yoyo, Velocidad) */}
      {showVideoEditorModal && selectedElement && selectedElement.type === 'video' && (
        <VideoEditorModal
          isOpen={showVideoEditorModal}
          element={selectedElement}
          onClose={() => setShowVideoEditorModal(false)}
          onSave={async (updates, saveAsNew) => {
            let finalContentUrl = updates.content;

            // Si se trata de un nuevo blob (Corte físico), subirlo al banco de recursos
            if (finalContentUrl && finalContentUrl.startsWith('blob:')) {
              try {
                // Notificar al usuario que se está subiendo
                const blobResp = await fetch(finalContentUrl);
                const blob = await blobResp.blob();
                const file = new File([blob], `corte_${Date.now()}.mp4`, { type: 'video/mp4' });
                
                const formData = new FormData();
                formData.append('file', file);
                formData.append('type', 'video');

                const partnerId = event?.partner_id;
                if (partnerId) {
                  const res = await api.post(`/partners/${partnerId}/assets`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                  });
                  if (res.data && res.data.url) {
                    finalContentUrl = res.data.url;
                    updates.content = finalContentUrl;
                  }
                }
              } catch (err: any) {
                console.error("Error subiendo el video recortado al banco de recursos:", err);
                window.alert("Hubo un error subiendo el video al servidor. Por favor intenta de nuevo.");
              }
            }

            if (saveAsNew) {
              const newId = `el-${selectedElement.type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
              const newElement = {
                ...selectedElement,
                ...updates,
                id: newId,
                x: selectedElement.x + 20,
                y: selectedElement.y + 20,
              };
              
              const addRecursive = (elList: CanvasElement[]): CanvasElement[] => {
                const result: CanvasElement[] = [];
                for (const el of elList) {
                  result.push(el);
                  if (el.id === selectedElement.id) {
                    result.push(newElement);
                  } else if (el.children && el.children.length > 0) {
                    result[result.length - 1] = { ...el, children: addRecursive(el.children) };
                  }
                }
                return result;
              };
              
              const nextElements = addRecursive(elements);
              pushHistorySnapshot(nextElements);
              setSelectedElementId(newId);
              setSelectedElementIds([newId]);
            } else {
              updateSelectedElementBatch(updates);
            }
          }}
        />
      )}

      {/* MODAL CONFIGURAR Y GUARDAR COMO WIDGET */}
      {isWidgetModalOpen && selectedElement && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div 
            className="w-full max-w-md rounded-2xl border shadow-2xl p-6 space-y-5"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-start justify-between border-b pb-4" style={{ borderColor: 'var(--border-color)' }}>
              <div className="flex items-center gap-3">
                <div 
                  className="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0" 
                  style={{ backgroundColor: 'var(--primary-accent-light)', borderColor: 'var(--primary-accent)', color: 'var(--primary-accent)' }}
                >
                  <Puzzle size={22} />
                </div>
                <div>
                  <h3 className="font-extrabold text-base leading-tight" style={{ color: 'var(--text-main)' }}>Guardar como Widget</h3>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Convierte este componente en un widget interactivo</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsWidgetModalOpen(false)}
                className="p-1 rounded-lg transition-colors hover:bg-black/10 dark:hover:bg-white/10"
                style={{ color: 'var(--text-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-main)' }}>Nombre del Widget</label>
                <input
                  type="text"
                  value={widgetModalTitle}
                  onChange={(e) => setWidgetModalTitle(e.target.value)}
                  placeholder="Ej: Mapa de recepción, RSVP elegante..."
                  className="w-full rounded-xl px-3 py-2 border text-xs outline-none focus:ring-1"
                  style={{ 
                    backgroundColor: 'var(--bg-app)', 
                    borderColor: 'var(--border-color)', 
                    color: 'var(--text-main)'
                  }}
                  onFocus={(e) => e.target.style.borderColor = 'var(--primary-accent)'}
                  onBlur={(e) => e.target.style.borderColor = 'var(--border-color)'}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-2" style={{ color: 'var(--text-main)' }}>Selecciona el Tipo de Widget</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'map', label: 'Ubicación / Mapa', icon: MapPin },
                    { id: 'rsvp', label: 'Confirmación RSVP', icon: UserCheck },
                    { id: 'menu', label: 'Selección de Menú', icon: Utensils },
                    { id: 'countdown', label: 'Cuenta Regresiva', icon: Clock },
                    { id: 'gift', label: 'Mesa de Regalos', icon: Gift },
                    { id: 'custom', label: 'Widget Personalizado', icon: Sparkles },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isSel = widgetModalType === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setWidgetModalType(item.id as any)}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all ${isSel ? 'ring-1' : 'hover:opacity-80'}`}
                        style={{
                          backgroundColor: isSel ? 'var(--primary-accent-light)' : 'var(--bg-app)',
                          borderColor: isSel ? 'var(--primary-accent)' : 'var(--border-color)',
                          color: isSel ? 'var(--primary-accent)' : 'var(--text-main)',
                        }}
                      >
                        <Icon size={16} />
                        <span className="text-xs truncate font-medium">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>



              <div 
                className="p-3 rounded-xl border text-[11px] leading-relaxed"
                style={{ backgroundColor: 'var(--primary-accent-light)', borderColor: 'var(--primary-accent)', color: 'var(--primary-accent)' }}
              >
                💡 <strong>¿Cómo funciona?</strong> Todos los sub-elementos (textos, imágenes, formas) diseñados dentro de este componente mantendrán su diseño visual completo y actuarán de forma agrupada como un widget interactivo.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t" style={{ borderColor: 'var(--border-color)' }}>
              {selectedElement.isWidget && (
                <button
                  type="button"
                  onClick={() => {
                    updateSelectedElementBatch({ isWidget: false, widgetType: undefined });
                    setIsWidgetModalOpen(false);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold mr-auto transition-colors hover:opacity-80"
                  style={{ color: 'var(--danger)', backgroundColor: 'transparent' }}
                >
                  Quitar Marcado de Widget
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsWidgetModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold transition-colors hover:opacity-80 border"
                style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-main)', borderColor: 'var(--border-color)' }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSavingWidgetTemplate}
                onClick={async () => {
                  setIsWidgetModalOpen(false);
                  await handleSaveWidgetToDatabase(selectedElement, widgetModalType, widgetModalTitle);
                }}
                className={`px-5 py-2 rounded-xl text-xs font-bold text-white shadow-lg flex items-center gap-1.5 transition-all ${isSavingWidgetTemplate ? 'opacity-70 cursor-not-allowed' : 'active:scale-95'}`}
                style={{ backgroundColor: 'var(--primary-accent)' }}
              >
                <CheckCircle2 size={14} className={isSavingWidgetTemplate ? 'animate-spin' : ''} />
                <span>{isSavingWidgetTemplate ? 'Guardando...' : 'Guardar Widget'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMACIÓN: SOBREESCRIBIR O CREAR COPIA DE WIDGET */}
      {widgetOverwriteModal?.isOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div 
            className="w-full max-w-md rounded-2xl border shadow-2xl p-6 space-y-4"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-color)' }}>
              <div className="flex items-center gap-3">
                <div 
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                  style={{ backgroundColor: 'var(--primary-accent-light)', borderColor: 'var(--primary-accent)', color: 'var(--primary-accent)' }}
                >
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-base leading-tight" style={{ color: 'var(--text-main)' }}>¿Sobreescribir Widget?</h3>
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Ya existe una plantilla guardada con este nombre.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWidgetOverwriteModal(null)}
                className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 text-muted transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div 
              className="p-3.5 rounded-xl border text-xs leading-relaxed"
              style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
            >
              Ya existe una plantilla de widget registrada como <span className="font-bold underline" style={{ color: 'var(--primary-accent)' }}>"{widgetOverwriteModal.targetTitle}"</span>. ¿Qué acción deseas realizar?
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                disabled={isSavingWidgetTemplate}
                onClick={async () => {
                  await handleSaveWidgetToDatabase(
                    widgetOverwriteModal.targetEl,
                    widgetOverwriteModal.targetType,
                    widgetOverwriteModal.targetTitle,
                    'overwrite'
                  );
                }}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${isSavingWidgetTemplate ? 'opacity-70 cursor-not-allowed' : 'active:scale-95 hover:opacity-90'}`}
                style={{ backgroundColor: 'var(--primary-accent)' }}
              >
                <Save size={14} className={isSavingWidgetTemplate ? 'animate-spin' : ''} />
                <span>{isSavingWidgetTemplate ? 'Sobreescribiendo...' : 'Sobreescribir plantilla existente'}</span>
              </button>

              <button
                type="button"
                disabled={isSavingWidgetTemplate}
                onClick={async () => {
                  await handleSaveWidgetToDatabase(
                    widgetOverwriteModal.targetEl,
                    widgetOverwriteModal.targetType,
                    widgetOverwriteModal.targetTitle,
                    'copy'
                  );
                }}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-2 hover:opacity-80 active:scale-95 cursor-pointer"
                style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-main)', borderColor: 'var(--border-color)' }}
              >
                <Copy size={14} />
                <span>Guardar como copia nueva</span>
              </button>

              <button
                type="button"
                onClick={() => setWidgetOverwriteModal(null)}
                className="w-full py-2 text-xs font-bold opacity-70 hover:opacity-100 transition-opacity mt-1 cursor-pointer text-center"
                style={{ color: 'var(--text-muted)' }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}



      {/* Barra flotante de Línea del Tiempo (Escena: Entrada/Salida | Elemento: Animación) */}
      {(() => {
        const curScene = scenes.find((s) => s.id === activeSceneId) as any;
        const curEl = selectedElementId
          ? (getSelectedElementRecursive(elements, selectedElementId) as any)
          : null;
        const isElementMode = Boolean(curEl);
        const activePropKfs: PropKeyframeMap = isElementMode
          ? curEl?.phaseTimelines?.[timelinePhase]?.propKeyframes || {}
          : curScene?.phaseTimelines?.[timelinePhase]?.propKeyframes || {};

        const toggleKf = (prop: string, defaultVal: number) => {
          const currentVal = interpolateKeyframes(activePropKfs[prop], defaultVal, timelinePct);
          const nextList = toggleKeyframeAtPct(activePropKfs[prop], timelinePct, currentVal);
          const nextPropKfs: PropKeyframeMap = { ...activePropKfs, [prop]: nextList };
          if (isElementMode && curEl) {
            const nextPhases = {
              ...(curEl.phaseTimelines || {}),
              [timelinePhase]: {
                ...(curEl.phaseTimelines?.[timelinePhase] || {}),
                durationMs: timelineDurationMs,
                propKeyframes: nextPropKfs,
              },
            };
            updateSelectedElement('phaseTimelines' as any, nextPhases);
          } else if (curScene) {
            setScenes((prev) =>
              prev.map((s) =>
                s.id === curScene.id
                  ? ({
                      ...s,
                      phaseTimelines: {
                        ...((s as any).phaseTimelines || {}),
                        [timelinePhase]: {
                          ...((s as any).phaseTimelines?.[timelinePhase] || {}),
                          durationMs: timelineDurationMs,
                          propKeyframes: nextPropKfs,
                        },
                      },
                    } as Scene)
                  : s
              )
            );
          }
        };

        const propsToShow = isElementMode
          ? [
              { key: 'opacity', label: 'Opacidad', def: curEl?.opacity ?? 1 },
              { key: 'scale', label: 'Escala', def: curEl?.scale ?? 1 },
              { key: 'rotation', label: 'Rotación', def: curEl?.rotation ?? 0 },
              { key: 'blur', label: 'Blur', def: curEl?.blur ?? 0 },
            ]
          : [
              { key: 'opacity', label: 'Opacidad', def: 1 },
              { key: 'scale', label: 'Escala', def: 1 },
              { key: 'offsetY', label: 'Desplaz. Y', def: 0 },
            ];

        return (
          <div
            className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[120] w-[min(92vw,760px)] rounded-xl border shadow-2xl backdrop-blur-md transition-all"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-main)',
            }}
          >
            <div className="flex items-center justify-between gap-2 px-3 py-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setTimelineOpen((v) => !v)}
                  className="text-[11px] font-bold flex items-center gap-1.5 cursor-pointer hover:opacity-80"
                >
                  <Layers size={13} style={{ color: 'var(--primary-accent)' }} />
                  <span>Línea del Tiempo</span>
                </button>
                <span
                  className="px-1.5 py-0.5 rounded text-[10px] font-semibold truncate max-w-[180px]"
                  style={{ backgroundColor: 'var(--bg-app)', color: 'var(--primary-accent)' }}
                >
                  {isElementMode ? `Elemento: ${curEl?.name || curEl?.type || 'Seleccionado'}` : `Escena: ${curScene?.name || 'Activa'}`}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {(['enter', 'exit'] as ScenePhaseKey[]).map((ph) => (
                  <button
                    key={ph}
                    type="button"
                    onClick={() => {
                      setTimelinePhase(ph);
                      setTimelineOpen(true);
                    }}
                    className="px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer border transition-colors"
                    style={{
                      borderColor: timelinePhase === ph ? 'var(--primary-accent)' : 'var(--border-color)',
                      backgroundColor: timelinePhase === ph ? 'var(--primary-accent)' : 'transparent',
                      color: timelinePhase === ph ? '#fff' : 'var(--text-muted)',
                    }}
                  >
                    {ph === 'enter' ? 'Entrada' : 'Salida'}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setTimelinePlaying((v) => !v);
                    setTimelineOpen(true);
                  }}
                  className="p-1 rounded border cursor-pointer hover:opacity-80"
                  style={{ borderColor: 'var(--border-color)' }}
                  title={timelinePlaying ? 'Pausar' : 'Reproducir'}
                >
                  {timelinePlaying ? <Pause size={12} /> : <Play size={12} />}
                </button>
              </div>
            </div>

            {timelineOpen && (
              <div className="px-3 pb-2.5 pt-1 border-t space-y-2" style={{ borderColor: 'var(--border-color)' }}>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono w-9" style={{ color: 'var(--text-muted)' }}>
                    {timelinePct}%
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={timelinePct}
                    onChange={(e) => {
                      setTimelinePlaying(false);
                      setTimelinePct(Number(e.target.value));
                    }}
                    className="flex-1 accent-[var(--primary-accent)] cursor-pointer"
                  />
                  <select
                    value={timelineDurationMs}
                    onChange={(e) => setTimelineDurationMs(Number(e.target.value))}
                    className="h-6 px-1.5 rounded border text-[10px]"
                    style={{
                      backgroundColor: 'var(--bg-app)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-main)',
                    }}
                    title="Duración de la fase"
                  >
                    <option value={800}>0.8s</option>
                    <option value={1200}>1.2s</option>
                    <option value={2000}>2.0s</option>
                    <option value={3000}>3.0s</option>
                    <option value={4500}>4.5s</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {propsToShow.map((p) => {
                    const list = activePropKfs[p.key] || [];
                    const hasHere = list.some((k) => k.timePct === timelinePct);
                    return (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => toggleKf(p.key, p.def)}
                        className="px-2 py-0.5 rounded border text-[10px] font-semibold flex items-center gap-1 cursor-pointer hover:opacity-80"
                        style={{
                          borderColor: hasHere ? '#fbbf24' : 'var(--border-color)',
                          backgroundColor: 'var(--bg-app)',
                          color: hasHere ? '#fbbf24' : 'var(--text-main)',
                        }}
                        title={`Agregar/quitar keyframe de ${p.label} en ${timelinePct}%`}
                      >
                        <span>{hasHere ? '◆' : '◇'}</span>
                        <span>{p.label}</span>
                        {list.length > 0 && (
                          <span className="text-[9px] opacity-70">({list.length})</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Overlay de Guardado / Generando Preview */}
      {saving && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in text-white">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-solid border-current border-r-transparent mb-6" style={{ color: 'var(--primary-accent)' }} />
          <h2 className="text-2xl font-extrabold tracking-tight">Guardando diseño...</h2>
          <p className="text-sm opacity-80 mt-2 font-medium">Generando vista previa en alta calidad, por favor espera.</p>
        </div>
      )}
    </div>
  );
}
