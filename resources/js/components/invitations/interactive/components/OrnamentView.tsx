import { Sparkles } from 'lucide-react';
import type { OrnamentElement } from '../types/invitation';
import { BotanicalArt } from './BotanicalArt';
import { ChromaVideoOrnament } from './ChromaVideoOrnament';

interface OrnamentViewProps {
  element: OrnamentElement;
}

/**
 * Safe multi-source ornament renderer supporting:
 * - 'preset': built-in etched botanical SVGs
 * - 'svg': uploaded/external SVG (safely rendered via mask-image when recoloring or <img> when multicolor — zero raw HTML injection)
 * - 'image': PNG / WebP transparent ornament
 * - 'video': MP4 / WebM looping ornament with real-time Chroma Key, Screen blend, or native alpha
 */
export function OrnamentView({ element }: OrnamentViewProps) {
  const sourceType = element.sourceType ?? 'preset';
  const flipTransform = `scale(${(element.flipX ? -1 : 1) * element.scale}, ${(element.flipY ? -1 : 1) * element.scale})`;

  const animClass =
    element.animation === 'sway'
      ? 'orn-anim-sway'
      : element.animation === 'float'
        ? 'orn-anim-float'
        : element.animation === 'pulse'
          ? 'orn-anim-pulse'
          : '';

  const renderContent = () => {
    if (sourceType === 'svg') {
      if (!element.customSrc) {
        return (
          <div className="w-full aspect-square rounded border border-dashed border-[#d9c078]/40 bg-[#d9c078]/5 flex flex-col items-center justify-center gap-1 text-[10px] text-[#e4cd87]/80">
            <Sparkles className="w-4 h-4 opacity-70" />
            <span>Sube un SVG</span>
          </div>
        );
      }

      if (element.recolorCustom !== false) {
        // Safe CSS mask-image tinting preserves crisp vector edges without dangerouslySetInnerHTML
        return (
          <div
            className="w-full relative"
            aria-label={element.name}
            role="img"
          >
            {/* Hidden aspect-ratio image gives natural SVG dimensions */}
            <img
              src={element.customSrc}
              alt=""
              draggable={false}
              className="w-full h-auto block opacity-0 pointer-events-none"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundColor: element.color,
                WebkitMaskImage: `url("${element.customSrc}")`,
                maskImage: `url("${element.customSrc}")`,
                WebkitMaskRepeat: 'no-repeat',
                maskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                maskPosition: 'center',
                WebkitMaskSize: 'contain',
                maskSize: 'contain',
              }}
            />
          </div>
        );
      }

      return (
        <img
          src={element.customSrc}
          alt={element.name}
          draggable={false}
          referrerPolicy="no-referrer"
          className="w-full h-auto block pointer-events-none"
        />
      );
    }

    if (sourceType === 'image') {
      if (!element.customSrc) {
        return (
          <div className="w-full aspect-square rounded border border-dashed border-[#d9c078]/40 bg-[#d9c078]/5 flex flex-col items-center justify-center gap-1 text-[10px] text-[#e4cd87]/80">
            <Sparkles className="w-4 h-4 opacity-70" />
            <span>Sube PNG / WebP</span>
          </div>
        );
      }

      return (
        <img
          src={element.customSrc}
          alt={element.name}
          draggable={false}
          referrerPolicy="no-referrer"
          className="w-full h-auto block pointer-events-none"
        />
      );
    }

    if (sourceType === 'video') {
      if (!element.customSrc) {
        return (
          <div className="w-full aspect-square rounded border border-dashed border-[#d9c078]/40 bg-[#d9c078]/5 flex flex-col items-center justify-center gap-1 text-[10px] text-[#e4cd87]/80">
            <Sparkles className="w-4 h-4 opacity-70" />
            <span>Sube MP4 / WebM</span>
          </div>
        );
      }

      return (
        <ChromaVideoOrnament
          src={element.customSrc}
          keyMode={element.videoKeyMode ?? 'chroma'}
          chromaColor={element.chromaColor ?? '#00ff00'}
          similarity={element.chromaSimilarity ?? 38}
          smoothness={element.chromaSmoothness ?? 20}
          spill={element.chromaSpill ?? 40}
          speed={element.videoSpeed ?? 1}
        />
      );
    }

    return (
      <BotanicalArt
        id={element.ornamentId}
        color={element.color}
        strokeWidth={element.strokeWidth ?? 0.9}
      />
    );
  };

  return (
    <div style={{ transform: flipTransform }} className="w-full">
      <div className={animClass}>{renderContent()}</div>
    </div>
  );
}
