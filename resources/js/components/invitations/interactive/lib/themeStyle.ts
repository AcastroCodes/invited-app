import type { CSSProperties } from 'react';
import type {
  BackgroundStyle,
  InvitationElement,
  InvitationScene,
  TexturePreset,
  ThemeConfig,
} from '../types/invitation';

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.trim().replace('#', '');
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return { r, g, b };
  }
  if (cleaned.length === 6) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return { r, g, b };
  }
  return null;
}

export function shiftHex(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const r = clamp(Math.round(rgb.r + amount), 0, 255);
  const g = clamp(Math.round(rgb.g + amount), 0, 255);
  const b = clamp(Math.round(rgb.b + amount), 0, 255);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function isLightColor(hex: string): boolean {
  const rgb = hexToRgb(hex);
  if (!rgb) return false;
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.58;
}

export function buildBackgroundGradient(
  style: BackgroundStyle,
  baseColor: string,
  glowColor?: string
): string {
  const glow = glowColor || shiftHex(baseColor, isLightColor(baseColor) ? 10 : 18);
  const edge = shiftHex(baseColor, isLightColor(baseColor) ? -14 : -14);

  switch (style) {
    case 'solid':
      return 'none';
    case 'linear':
      return `linear-gradient(160deg, ${glow} 0%, ${baseColor} 55%, ${edge} 100%)`;
    case 'radial':
    case 'image':
    case 'video':
    default:
      return `radial-gradient(ellipse at 52% 40%, ${glow} 0%, ${baseColor} 56%, ${edge} 100%)`;
  }
}

export interface ResolvedBackground {
  backgroundColor: string;
  backgroundImage: string;
  imageUrl?: string;
  imageOpacity: number; // 0 to 1
  imageBlur: number; // px
  videoUrl?: string;
  videoPosterUrl?: string;
  videoSpeed: number;
  videoLoop: boolean;
  isLight: boolean;
}

export function resolveBackgroundStyles(
  theme: ThemeConfig,
  scene?: InvitationScene
): ResolvedBackground {
  const override = scene?.backgroundOverride?.enabled ? scene.backgroundOverride : undefined;
  const style: BackgroundStyle = override?.backgroundStyle ?? theme.backgroundStyle ?? 'radial';
  const baseColor = override?.backgroundColor || theme.backgroundColor;
  const glowColor = override?.backgroundGlowColor || theme.backgroundGlowColor;

  let backgroundImage = 'none';
  if (override) {
    backgroundImage = buildBackgroundGradient(style, baseColor, glowColor);
  } else if (style === 'solid') {
    backgroundImage = 'none';
  } else if (theme.backgroundGradient && style === 'radial' && !theme.backgroundGlowColor) {
    backgroundImage = theme.backgroundGradient;
  } else {
    backgroundImage = buildBackgroundGradient(style, baseColor, glowColor);
  }

  const imageUrl =
    style === 'image'
      ? override?.backgroundImageUrl || theme.backgroundImageUrl
      : undefined;

  const videoUrl =
    style === 'video' || ((theme as any).backgroundVideoEnabled !== false && Boolean(override?.backgroundVideoUrl || theme.backgroundVideoUrl))
      ? override?.backgroundVideoUrl || theme.backgroundVideoUrl
      : undefined;

  const videoPosterUrl =
    override?.backgroundVideoPosterUrl || theme.backgroundVideoPosterUrl || undefined;

  const videoSpeed = clamp(
    override?.backgroundVideoSpeed ?? theme.backgroundVideoSpeed ?? 1,
    0.25,
    2.0
  );

  const videoLoop = override?.backgroundVideoLoop ?? theme.backgroundVideoLoop ?? true;

  const rawOpacity =
    override?.overlayOpacity !== undefined
      ? override.overlayOpacity
      : (theme.backgroundImageOpacity ?? 55);

  return {
    backgroundColor: baseColor,
    backgroundImage,
    imageUrl,
    imageOpacity: clamp(rawOpacity, 0, 100) / 100,
    imageBlur: clamp(theme.backgroundImageBlur ?? 0, 0, 20),
    videoUrl,
    videoPosterUrl,
    videoSpeed,
    videoLoop,
    isLight: isLightColor(baseColor),
  };
}

export const TEXTURE_OPTIONS: { value: TexturePreset; label: string }[] = [
  { value: 'none', label: 'Sin textura' },
  { value: 'fine_paper', label: 'Papel algodón' },
  { value: 'linen', label: 'Lino fino' },
  { value: 'film', label: 'Grano cinematográfico' },
];

export const BACKGROUND_STYLE_OPTIONS: { value: BackgroundStyle; label: string }[] = [
  { value: 'radial', label: 'Radial' },
  { value: 'linear', label: 'Lineal' },
  { value: 'solid', label: 'Sólido' },
  { value: 'image', label: 'Imagen' },
  { value: 'video', label: 'Video' },
];

export function getTextureOverlayStyle(
  preset: TexturePreset | undefined,
  isLight: boolean
): CSSProperties | null {
  if (!preset || preset === 'none') return null;

  if (preset === 'linen') {
    const lineColor = isLight ? 'rgba(60, 48, 32, 0.055)' : 'rgba(255, 248, 225, 0.045)';
    return {
      backgroundImage: `repeating-linear-gradient(0deg, ${lineColor} 0px, ${lineColor} 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, ${lineColor} 0px, ${lineColor} 1px, transparent 1px, transparent 5px)`,
      opacity: 0.9,
    };
  }

  const freq = preset === 'fine_paper' ? '0.92' : '0.68';
  const alpha = isLight
    ? preset === 'fine_paper'
      ? '0.07'
      : '0.09'
    : preset === 'fine_paper'
      ? '0.055'
      : '0.075';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" stitchTiles="stitch"/></filter><rect width="160" height="160" filter="url(#n)" opacity="${alpha}"/></svg>`;

  return {
    backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
    backgroundRepeat: 'repeat',
    backgroundSize: '160px 160px',
    mixBlendMode: isLight ? 'multiply' : 'screen',
  };
}

/**
 * Recolors elements across all scenes to harmonize with the current ThemeConfig.
 */
export function applyThemeColorsToElements(
  scenes: InvitationScene[],
  theme: ThemeConfig
): InvitationScene[] {
  return scenes.map((scene) => ({
    ...scene,
    elements: scene.elements.map((el): InvitationElement => {
      switch (el.type) {
        case 'text':
          return {
            ...el,
            color: el.fontSize >= 20 || el.foilGradient ? theme.textPrimary : theme.textMuted,
          };
        case 'svg_ornament':
          return { ...el, color: theme.accentColor };
        case 'button':
          return {
            ...el,
            color:
              el.styleVariant === 'solid-gold'
                ? isLightColor(theme.accentColor)
                  ? '#1a1a18'
                  : '#f8f5ec'
                : theme.accentColor,
            backgroundColor: el.styleVariant === 'solid-gold' ? theme.accentColor : el.backgroundColor,
          };
        case 'gallery':
          return { ...el, accentColor: theme.accentColor };
        case 'countdown':
          return { ...el, color: theme.textPrimary, labelColor: theme.textMuted };
        case 'timeline':
          return { ...el, color: theme.textPrimary, accentColor: theme.accentColor };
        case 'swatches':
          return { ...el, color: theme.textPrimary };
        default:
          return el;
      }
    }),
  }));
}
