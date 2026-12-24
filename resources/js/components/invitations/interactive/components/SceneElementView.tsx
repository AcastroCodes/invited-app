import { useEffect, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import type {
  ButtonElement,
  GalleryPhotoItem,
  InvitationElement,
  ThemeConfig,
} from '../types/invitation';
import { OrnamentView } from './OrnamentView';
import {
  CountdownElementView,
  GalleryElementView,
  MapElementView,
  SwatchesElementView,
  TimelineElementView,
  VideoElementView,
} from './RichElementsView';

interface SceneElementViewProps {
  element: InvitationElement;
  theme: ThemeConfig;
  selected?: boolean;
  interactive?: boolean;
  parallaxX?: number; // -1 to 1
  parallaxY?: number; // -1 to 1
  onPointerDown?: (e: ReactPointerEvent<HTMLDivElement>, el: InvitationElement) => void;
  onActionClick?: (el: ButtonElement) => void;
  onOpenLightbox?: (items: GalleryPhotoItem[], index: number) => void;
}

/**
 * Shared element renderer used by both the Desktop Editor (390x844 canvas)
 * and the 2.5D Interactive Viewer so the JSON contract renders identically everywhere.
 */
export function SceneElementView({
  element,
  theme,
  selected = false,
  interactive = false,
  parallaxX = 0,
  parallaxY = 0,
  onPointerDown,
  onActionClick,
  onOpenLightbox,
}: SceneElementViewProps) {
  if (element.hidden) return null;

  const strength = theme.parallaxStrength / 100;
  // depth (-200..+150) drives 2.5D layer shift proportional to gyroscope / pointer
  const depthRatio = element.depth / 110;
  const pxOffset = depthRatio * 24 * strength * parallaxX;
  const pyOffset = depthRatio * 18 * strength * parallaxY;
  // Subtle micro-tilt rotation for deep foreground/background separation
  const tiltSkew = depthRatio * 1.4 * strength * parallaxX;

  const doorAnim = (element as any).doorAnimation as 'left' | 'right' | 'seal' | undefined;
  const [doorOpened, setDoorOpened] = useState(false);

  useEffect(() => {
    if (!doorAnim || onPointerDown) {
      setDoorOpened(false);
      return;
    }
    const timer = setTimeout(() => setDoorOpened(true), 900);
    return () => clearTimeout(timer);
  }, [doorAnim, onPointerDown]);

  const doorTransform =
    doorAnim && doorOpened
      ? doorAnim === 'left'
        ? 'translateX(-105%)'
        : doorAnim === 'right'
          ? 'translateX(105%)'
          : 'translateX(-320%)'
      : '';

  const baseStyle: CSSProperties = {
    position: 'absolute',
    left: `${element.x}%`,
    top: `${element.y}%`,
    width: `${element.width}%`,
    opacity: element.opacity,
    zIndex: element.zIndex + 2,
    transform: `translate(-50%, -50%) translate3d(${pxOffset.toFixed(2)}px, ${pyOffset.toFixed(2)}px, ${Math.round(element.depth * 0.45)}px) rotate(${(element.rotate + tiltSkew).toFixed(2)}deg) ${doorTransform}`,
    transition: doorAnim ? 'transform 2.2s cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
    willChange: 'transform',
  };

  const selectionRing = selected
    ? 'ring-1 ring-[#e8d493] ring-offset-2 ring-offset-transparent bg-[#d9c078]/[0.04]'
    : onPointerDown
      ? 'hover:ring-1 hover:ring-[#d9c078]/45 cursor-move'
      : '';

  if (element.type === 'text') {
    const foilPosX = 50 + parallaxX * 38;
    const foilPosY = 50 + parallaxY * 28;
    const textStyle: CSSProperties = {
      fontFamily: `"${element.fontFamily}", serif`,
      fontSize: `${element.fontSize}px`,
      fontWeight: element.fontWeight,
      fontStyle: element.fontStyle,
      letterSpacing: `${element.letterSpacing}em`,
      lineHeight: element.lineHeight,
      textAlign: element.textAlign,
      textTransform: element.textTransform ?? 'none',
      whiteSpace: (element as any).boxMode === false ? 'pre' : 'pre-wrap',
      wordBreak: (element as any).boxMode === false ? undefined : 'break-word',
      color: element.foilGradient ? undefined : element.color,
      backgroundImage: element.foilGradient
        ? `linear-gradient(125deg, #9d803a 0%, #c8ab5d 26%, #faf0c8 48%, ${element.color} 68%, #9f823c 100%)`
        : undefined,
      backgroundSize: element.foilGradient ? '220% 220%' : undefined,
      backgroundPosition: element.foilGradient ? `${foilPosX.toFixed(1)}% ${foilPosY.toFixed(1)}%` : undefined,
      WebkitBackgroundClip: element.foilGradient ? 'text' : undefined,
      backgroundClip: element.foilGradient ? 'text' : undefined,
      WebkitTextFillColor: element.foilGradient ? 'transparent' : undefined,
      WebkitTextStroke:
        (element as any).borderWidth && !(element as any).textAboveBorder
          ? `${(element as any).borderWidth}px ${(element as any).borderColor || '#000000'}`
          : undefined,
      textShadow: (element as any).shadowBlur
        ? `${(element as any).shadowOffsetX || 0}px ${(element as any).shadowOffsetY || 0}px ${(element as any).shadowBlur}px ${(element as any).shadowColor || 'rgba(0,0,0,0.4)'}`
        : element.foilGradient
          ? '0 3px 20px rgba(0,0,0,0.24)'
          : '0 1px 10px rgba(0,0,0,0.2)',
    };

    const containerStyle: CSSProperties =
      (element as any).boxMode === false
        ? {}
        : {
            backgroundColor: (element as any).containerBackgroundColor,
            borderColor: (element as any).containerBorderColor,
            borderWidth: (element as any).containerBorderWidth ? `${(element as any).containerBorderWidth}px` : undefined,
            borderStyle: (element as any).containerBorderWidth ? ((element as any).containerBorderStyle || 'solid') : undefined,
            borderRadius: (element as any).containerBorderRadius !== undefined ? `${(element as any).containerBorderRadius}px` : undefined,
            boxShadow: (element as any).containerShadowBlur
              ? `${(element as any).containerShadowOffsetX || 0}px ${(element as any).containerShadowOffsetY || 0}px ${(element as any).containerShadowBlur}px ${(element as any).containerShadowColor || 'rgba(0,0,0,0.4)'}`
              : undefined,
          };

    return (
      <div
        data-element-id={element.id}
        style={{
          ...baseStyle,
          ...containerStyle,
          width: (element as any).boxMode === false ? 'max-content' : baseStyle.width,
          height: (element as any).boxMode !== false && (element as any).heightPx ? `${(element as any).heightPx}px` : undefined,
          overflow: (element as any).boxMode !== false && (element as any).heightPx ? 'hidden' : undefined,
        }}
        className={`select-none rounded-sm px-1 ${selectionRing}`}
        onPointerDown={(e) => onPointerDown?.(e, element)}
        onClick={(e) => {
          if (onPointerDown) e.stopPropagation();
        }}
      >
        <div className="relative w-full">
          {(element as any).textAboveBorder && (element as any).borderWidth ? (
            <div
              aria-hidden="true"
              style={{
                ...textStyle,
                color: 'transparent',
                backgroundImage: undefined,
                WebkitBackgroundClip: undefined,
                backgroundClip: undefined,
                WebkitTextFillColor: 'transparent',
                WebkitTextStroke: `${(element as any).borderWidth}px ${(element as any).borderColor || '#000000'}`,
                textShadow: 'none',
              }}
              className="absolute inset-0 w-full break-words pointer-events-none select-none"
            >
              {element.content}
            </div>
          ) : null}
          <div style={textStyle} className="relative w-full break-words">
            {element.content}
          </div>
        </div>
      </div>
    );
  }

  if (element.type === 'svg_ornament') {
    const extraStyle: CSSProperties = {
      backgroundColor: (element as any).backgroundColor,
      borderColor: (element as any).borderColor,
      borderWidth: (element as any).borderWidth ? `${(element as any).borderWidth}px` : undefined,
      borderStyle: (element as any).borderWidth ? ((element as any).borderStyle || 'solid') : undefined,
      borderRadius: (element as any).borderRadius !== undefined ? `${(element as any).borderRadius}px` : undefined,
      boxShadow: (element as any).shadowBlur
        ? `${(element as any).shadowOffsetX || 0}px ${(element as any).shadowOffsetY || 0}px ${(element as any).shadowBlur}px ${(element as any).shadowColor || 'rgba(0,0,0,0.4)'}`
        : undefined,
    };

    return (
      <div
        data-element-id={element.id}
        style={{ ...baseStyle, ...extraStyle }}
        className={`select-none rounded-sm ${selectionRing} ${interactive ? 'pointer-events-none' : ''}`}
        onPointerDown={(e) => onPointerDown?.(e, element)}
        onClick={(e) => {
          if (onPointerDown) e.stopPropagation();
        }}
      >
        <OrnamentView element={element} />
      </div>
    );
  }

  if (element.type === 'image') {
    const extraStyle: CSSProperties = {
      backgroundColor: (element as any).backgroundColor,
      borderColor: (element as any).borderColor,
      borderWidth: (element as any).borderWidth ? `${(element as any).borderWidth}px` : undefined,
      borderStyle: (element as any).borderWidth ? ((element as any).borderStyle || 'solid') : undefined,
      borderRadius: (element as any).borderRadius !== undefined ? `${(element as any).borderRadius}px` : undefined,
      boxShadow: (element as any).shadowBlur
        ? `${(element as any).shadowOffsetX || 0}px ${(element as any).shadowOffsetY || 0}px ${(element as any).shadowBlur}px ${(element as any).shadowColor || 'rgba(0,0,0,0.4)'}`
        : undefined,
    };

    return (
      <div
        data-element-id={element.id}
        style={{ ...baseStyle, ...extraStyle }}
        className={`select-none overflow-hidden ${selectionRing}`}
        onPointerDown={(e) => onPointerDown?.(e, element)}
        onClick={(e) => {
          if (onPointerDown) e.stopPropagation();
        }}
      >
        {element.src ? (
          <img
            src={element.src}
            alt={element.alt}
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-auto block"
            style={{
              objectFit: element.objectFit,
              borderRadius: `${element.borderRadius}px`,
            }}
          />
        ) : (
          <div
            className="w-full aspect-[4/3] flex items-center justify-center border border-dashed border-[#d9c078]/40 bg-[#d9c078]/5 text-[11px] text-[#e4cd87]/80"
            style={{ borderRadius: `${element.borderRadius}px` }}
          >
            Imagen
          </div>
        )}
      </div>
    );
  }

  if (element.type === 'video') {
    const extraStyle: CSSProperties = {
      backgroundColor: (element as any).backgroundColor,
      borderColor: (element as any).borderColor,
      borderWidth: (element as any).borderWidth ? `${(element as any).borderWidth}px` : undefined,
      borderStyle: (element as any).borderWidth ? ((element as any).borderStyle || 'solid') : undefined,
      borderRadius: (element as any).borderRadius !== undefined ? `${(element as any).borderRadius}px` : undefined,
      boxShadow: (element as any).shadowBlur
        ? `${(element as any).shadowOffsetX || 0}px ${(element as any).shadowOffsetY || 0}px ${(element as any).shadowBlur}px ${(element as any).shadowColor || 'rgba(0,0,0,0.4)'}`
        : undefined,
    };

    return (
      <div
        data-element-id={element.id}
        style={{ ...baseStyle, ...extraStyle }}
        className={`select-none rounded-sm ${selectionRing}`}
        onPointerDown={(e) => onPointerDown?.(e, element)}
        onClick={(e) => {
          if (onPointerDown) e.stopPropagation();
        }}
      >
        <VideoElementView
          element={element}
          interactive={interactive}
          accentColor={theme.accentColor}
        />
      </div>
    );
  }

  if (element.type === 'gallery') {
    const extraStyle: CSSProperties = {
      backgroundColor: (element as any).backgroundColor,
      borderColor: (element as any).borderColor,
      borderWidth: (element as any).borderWidth ? `${(element as any).borderWidth}px` : undefined,
      borderStyle: (element as any).borderWidth ? ((element as any).borderStyle || 'solid') : undefined,
      borderRadius: (element as any).borderRadius !== undefined ? `${(element as any).borderRadius}px` : undefined,
      boxShadow: (element as any).shadowBlur
        ? `${(element as any).shadowOffsetX || 0}px ${(element as any).shadowOffsetY || 0}px ${(element as any).shadowBlur}px ${(element as any).shadowColor || 'rgba(0,0,0,0.4)'}`
        : undefined,
    };

    return (
      <div
        data-element-id={element.id}
        style={{ ...baseStyle, ...extraStyle }}
        className={`select-none rounded-sm ${selectionRing}`}
        onPointerDown={(e) => onPointerDown?.(e, element)}
        onClick={(e) => {
          if (onPointerDown) e.stopPropagation();
        }}
      >
        <GalleryElementView
          element={element}
          interactive={interactive}
          onOpenLightbox={onOpenLightbox}
        />
      </div>
    );
  }

  if (element.type === 'countdown') {
    const extraStyle: CSSProperties = {
      backgroundColor: (element as any).backgroundColor,
      borderColor: (element as any).borderColor,
      borderWidth: (element as any).borderWidth ? `${(element as any).borderWidth}px` : undefined,
      borderStyle: (element as any).borderWidth ? ((element as any).borderStyle || 'solid') : undefined,
      borderRadius: (element as any).borderRadius !== undefined ? `${(element as any).borderRadius}px` : undefined,
      boxShadow: (element as any).shadowBlur
        ? `${(element as any).shadowOffsetX || 0}px ${(element as any).shadowOffsetY || 0}px ${(element as any).shadowBlur}px ${(element as any).shadowColor || 'rgba(0,0,0,0.4)'}`
        : undefined,
    };

    return (
      <div
        data-element-id={element.id}
        style={{ ...baseStyle, ...extraStyle }}
        className={`select-none rounded-sm ${selectionRing}`}
        onPointerDown={(e) => onPointerDown?.(e, element)}
        onClick={(e) => {
          if (onPointerDown) e.stopPropagation();
        }}
      >
        <CountdownElementView element={element} />
      </div>
    );
  }

  if (element.type === 'timeline') {
    const extraStyle: CSSProperties = {
      backgroundColor: (element as any).backgroundColor,
      borderColor: (element as any).borderColor,
      borderWidth: (element as any).borderWidth ? `${(element as any).borderWidth}px` : undefined,
      borderStyle: (element as any).borderWidth ? ((element as any).borderStyle || 'solid') : undefined,
      borderRadius: (element as any).borderRadius !== undefined ? `${(element as any).borderRadius}px` : undefined,
      boxShadow: (element as any).shadowBlur
        ? `${(element as any).shadowOffsetX || 0}px ${(element as any).shadowOffsetY || 0}px ${(element as any).shadowBlur}px ${(element as any).shadowColor || 'rgba(0,0,0,0.4)'}`
        : undefined,
    };

    return (
      <div
        data-element-id={element.id}
        style={{ ...baseStyle, ...extraStyle }}
        className={`select-none rounded-sm ${selectionRing}`}
        onPointerDown={(e) => onPointerDown?.(e, element)}
        onClick={(e) => {
          if (onPointerDown) e.stopPropagation();
        }}
      >
        <TimelineElementView element={element} />
      </div>
    );
  }

  if (element.type === 'swatches') {
    const extraStyle: CSSProperties = {
      backgroundColor: (element as any).backgroundColor,
      borderColor: (element as any).borderColor,
      borderWidth: (element as any).borderWidth ? `${(element as any).borderWidth}px` : undefined,
      borderStyle: (element as any).borderWidth ? ((element as any).borderStyle || 'solid') : undefined,
      borderRadius: (element as any).borderRadius !== undefined ? `${(element as any).borderRadius}px` : undefined,
      boxShadow: (element as any).shadowBlur
        ? `${(element as any).shadowOffsetX || 0}px ${(element as any).shadowOffsetY || 0}px ${(element as any).shadowBlur}px ${(element as any).shadowColor || 'rgba(0,0,0,0.4)'}`
        : undefined,
    };

    return (
      <div
        data-element-id={element.id}
        style={{ ...baseStyle, ...extraStyle }}
        className={`select-none rounded-sm ${selectionRing}`}
        onPointerDown={(e) => onPointerDown?.(e, element)}
        onClick={(e) => {
          if (onPointerDown) e.stopPropagation();
        }}
      >
        <SwatchesElementView element={element} />
      </div>
    );
  }

  if (element.type === 'map') {
    const extraStyle: CSSProperties = {
      backgroundColor: (element as any).backgroundColor,
      borderColor: (element as any).borderColor,
      borderWidth: (element as any).borderWidth ? `${(element as any).borderWidth}px` : undefined,
      borderStyle: (element as any).borderWidth ? ((element as any).borderStyle || 'solid') : undefined,
      borderRadius: (element as any).borderRadius !== undefined ? `${(element as any).borderRadius}px` : undefined,
      boxShadow: (element as any).shadowBlur
        ? `${(element as any).shadowOffsetX || 0}px ${(element as any).shadowOffsetY || 0}px ${(element as any).shadowBlur}px ${(element as any).shadowColor || 'rgba(0,0,0,0.4)'}`
        : undefined,
    };

    return (
      <div
        data-element-id={element.id}
        style={{ ...baseStyle, ...extraStyle }}
        className={`select-none rounded-sm ${selectionRing}`}
        onPointerDown={(e) => onPointerDown?.(e, element)}
        onClick={(e) => {
          if (onPointerDown) e.stopPropagation();
        }}
      >
        <MapElementView element={element} theme={theme} interactive={interactive} />
      </div>
    );
  }

  // Interactive button element (RSVP, Map, Calendar, URL, Copy)
  const variantClasses =
    element.styleVariant === 'solid-gold'
      ? 'bg-[#d9c078] text-[#10241e] hover:bg-[#e8d493] border border-[#e8d493]/70 shadow-lg shadow-black/25'
      : element.styleVariant === 'ghost-gold'
        ? 'bg-transparent border border-transparent hover:border-[#d9c078]/40 underline underline-offset-4'
        : 'bg-[#0c1d18]/45 backdrop-blur-[2px] border border-[#d9c078]/65 hover:bg-[#d9c078]/15';

  return (
    <div
      style={baseStyle}
      className={`select-none rounded-sm ${selectionRing}`}
      onPointerDown={(e) => onPointerDown?.(e, element)}
      onClick={(e) => {
        if (onPointerDown) e.stopPropagation();
      }}
    >
      <button
        type="button"
        onClick={(e) => {
          if (interactive) {
            e.stopPropagation();
            onActionClick?.(element);
          }
        }}
        className={`w-full min-h-[42px] px-4 py-2.5 rounded-sm transition-colors duration-200 whitespace-nowrap truncate flex items-center justify-center tracking-[0.14em] uppercase cursor-pointer ${variantClasses}`}
        style={{
          fontFamily: `"${element.fontFamily}", serif`,
          fontSize: `${element.fontSize}px`,
          color: element.styleVariant === 'solid-gold' ? element.color : element.color,
          backgroundColor:
            element.styleVariant === 'solid-gold' && element.backgroundColor
              ? element.backgroundColor
              : undefined,
        }}
      >
        {element.label}
      </button>
    </div>
  );
}
