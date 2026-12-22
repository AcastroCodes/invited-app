import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Film, Image as ImageIcon, MapPin, Play } from 'lucide-react';
import { parseVideoSource } from '../lib/actions';
import { isLightColor } from '../lib/themeStyle';
import type {
  CountdownElement,
  GalleryElement,
  GalleryPhotoItem,
  MapElement,
  SwatchesElement,
  ThemeConfig,
  TimelineElement,
  VideoElement,
} from '../types/invitation';
import { OsmMapView, buildOsmViewUrl } from './OsmMapView';

const ASPECT_CLASS: Record<VideoElement['aspectRatio'], string> = {
  '16:9': 'aspect-video',
  '9:16': 'aspect-[9/16]',
  '4:5': 'aspect-[4/5]',
  '1:1': 'aspect-square',
};

export function VideoElementView({
  element,
  interactive,
  accentColor,
}: {
  element: VideoElement;
  interactive: boolean;
  accentColor: string;
}) {
  const parsed = parseVideoSource(element.src);
  const ratioClass = ASPECT_CLASS[element.aspectRatio] ?? 'aspect-video';

  return (
    <div className="w-full space-y-2">
      <div
        className={`relative w-full overflow-hidden border border-[#d9c078]/30 bg-[#091411]/85 shadow-xl shadow-black/35 ${ratioClass}`}
        style={{ borderRadius: `${element.borderRadius}px` }}
      >
        {parsed.kind === 'empty' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
            <div
              className="w-11 h-11 rounded-full border flex items-center justify-center"
              style={{ borderColor: `${accentColor}66`, color: accentColor }}
            >
              <Film className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-medium text-[#e8d493]">Video · Save the Date</p>
            <p className="text-[10px] text-[#a5b5af] leading-snug max-w-[200px]">
              Agrega un enlace MP4, YouTube o Vimeo en el panel derecho
            </p>
          </div>
        ) : !interactive ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0b1915]">
            {element.posterUrl ? (
              <img
                src={element.posterUrl}
                alt={element.name}
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-cover opacity-70"
              />
            ) : null}
            <div className="absolute inset-0 bg-black/35 flex flex-col items-center justify-center gap-1.5">
              <div
                className="w-11 h-11 rounded-full border bg-black/45 flex items-center justify-center"
                style={{ borderColor: accentColor, color: accentColor }}
              >
                <Play className="w-4 h-4 ml-0.5" />
              </div>
              <span className="text-[10px] tracking-[0.14em] uppercase text-[#ebd798]">
                {parsed.kind === 'embed' ? 'Video insertado' : 'Video MP4'}
              </span>
            </div>
          </div>
        ) : parsed.kind === 'embed' ? (
          <iframe
            src={parsed.url}
            title={element.name}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <video
            src={parsed.url}
            poster={element.posterUrl || undefined}
            controls={element.controls ?? true}
            autoPlay={Boolean(element.autoplay)}
            muted={Boolean(element.muted ?? element.autoplay)}
            loop={Boolean(element.loop)}
            playsInline
            className="w-full h-full object-cover"
          />
        )}
      </div>
      {element.caption && (
        <p className="text-[10px] text-center text-[#c8b377]/80 italic leading-snug px-1">
          {element.caption}
        </p>
      )}
    </div>
  );
}

export function GalleryElementView({
  element,
  interactive,
  onOpenLightbox,
}: {
  element: GalleryElement;
  interactive: boolean;
  onOpenLightbox?: (items: GalleryPhotoItem[], index: number) => void;
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const items = element.items.length > 0 ? element.items : [];
  const safeIdx = items.length > 0 ? Math.min(slideIdx, items.length - 1) : 0;
  const current = items[safeIdx];

  if (items.length === 0) {
    return (
      <div
        className="w-full aspect-[4/3] border border-dashed border-[#d9c078]/35 bg-[#091411]/60 flex flex-col items-center justify-center gap-1.5 text-[11px] text-[#d9c078]/80"
        style={{ borderRadius: `${element.borderRadius}px` }}
      >
        <ImageIcon className="w-5 h-5" />
        Sin fotos en la galería
      </div>
    );
  }

  if (element.layout === 'grid') {
    return (
      <div className="grid grid-cols-2 gap-2 w-full">
        {items.slice(0, 6).map((item, idx) => (
          <button
            key={item.id}
            type="button"
            disabled={!interactive}
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onOpenLightbox?.(items, idx);
            }}
            className={`relative aspect-[4/5] w-full overflow-hidden border border-[#d9c078]/25 bg-[#0a1613]/85 text-left ${
              interactive ? 'cursor-pointer hover:border-[#d9c078]/65 transition-colors' : ''
            }`}
            style={{ borderRadius: `${element.borderRadius}px` }}
          >
            {item.src ? (
              <img
                src={item.src}
                alt={item.caption || `Foto ${idx + 1}`}
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1 px-2 text-center text-[#c8b377]/75">
                <ImageIcon className="w-4 h-4 opacity-70" />
                <span className="text-[9px] leading-tight line-clamp-2">
                  {item.caption || `Foto ${idx + 1}`}
                </span>
              </div>
            )}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="w-full space-y-2">
      <div
        className="relative w-full aspect-[4/5] overflow-hidden border border-[#d9c078]/30 bg-[#0a1613]/85 shadow-xl shadow-black/35"
        style={{ borderRadius: `${element.borderRadius}px` }}
      >
        <button
          type="button"
          disabled={!interactive}
          onClick={(e) => {
            if (!interactive) return;
            e.stopPropagation();
            onOpenLightbox?.(items, safeIdx);
          }}
          className={`w-full h-full block ${interactive ? 'cursor-pointer' : ''}`}
        >
          {current?.src ? (
            <img
              src={current.src}
              alt={current.caption || `Foto ${safeIdx + 1}`}
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 px-5 text-center">
              <div
                className="w-11 h-11 rounded-full border flex items-center justify-center"
                style={{ borderColor: `${element.accentColor}66`, color: element.accentColor }}
              >
                <ImageIcon className="w-5 h-5" />
              </div>
              <p className="text-[11px] font-medium text-[#ebd798]">
                {current?.caption || `Foto ${safeIdx + 1}`}
              </p>
              <p className="text-[10px] text-[#9eb0a9]">
                Sube imágenes desde el panel derecho
              </p>
            </div>
          )}
        </button>

        {items.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Foto anterior"
              onClick={(e) => {
                e.stopPropagation();
                setSlideIdx((prev) => (prev > 0 ? prev - 1 : items.length - 1));
              }}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 border border-[#d9c078]/35 text-[#ebd798] flex items-center justify-center hover:bg-black/65 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Siguiente foto"
              onClick={(e) => {
                e.stopPropagation();
                setSlideIdx((prev) => (prev < items.length - 1 ? prev + 1 : 0));
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 border border-[#d9c078]/35 text-[#ebd798] flex items-center justify-center hover:bg-black/65 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 px-1 text-[10px] text-[#d9c078]/85">
        <span className="truncate italic">{current?.caption || ''}</span>
        <span className="font-mono tabular-nums shrink-0">
          {String(safeIdx + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
        </span>
      </div>
    </div>
  );
}

export function CountdownElementView({ element }: { element: CountdownElement }) {
  const computeRemaining = () => {
    const target = new Date(element.targetIso).getTime();
    if (Number.isNaN(target)) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    const diff = Math.max(0, target - Date.now());
    const days = Math.floor(diff / 86_400_000);
    const hours = Math.floor((diff % 86_400_000) / 3_600_000);
    const minutes = Math.floor((diff % 3_600_000) / 60_000);
    const seconds = Math.floor((diff % 60_000) / 1000);
    return { days, hours, minutes, seconds };
  };

  const [left, setLeft] = useState(computeRemaining);

  useEffect(() => {
    setLeft(computeRemaining());
    const timer = window.setInterval(() => setLeft(computeRemaining()), 1000);
    return () => window.clearInterval(timer);
  }, [element.targetIso]);

  const cells = [
    { label: 'Días', value: String(left.days) },
    { label: 'Horas', value: String(left.hours).padStart(2, '0') },
    { label: 'Min', value: String(left.minutes).padStart(2, '0') },
    ...(element.showSeconds ? [{ label: 'Seg', value: String(left.seconds).padStart(2, '0') }] : []),
  ];

  return (
    <div
      className="w-full grid gap-2 py-3 px-2 rounded-md border border-[#d9c078]/25 bg-[#0a1814]/45 backdrop-blur-[2px]"
      style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}
    >
      {cells.map((cell, idx) => (
        <div
          key={cell.label}
          className={`flex flex-col items-center justify-center ${
            idx > 0 ? 'border-l border-[#d9c078]/18' : ''
          }`}
        >
          <span
            className="text-3xl leading-none font-medium tabular-nums"
            style={{ fontFamily: '"Cormorant Garamond", serif', color: element.color }}
          >
            {cell.value}
          </span>
          <span
            className="mt-1.5 text-[9px] tracking-[0.18em] uppercase"
            style={{ fontFamily: '"Cinzel", serif', color: element.labelColor }}
          >
            {cell.label}
          </span>
        </div>
      ))}
    </div>
  );
}

export function TimelineElementView({ element }: { element: TimelineElement }) {
  return (
    <div className="w-full px-2">
      <div className="relative pl-6 space-y-4">
        <div
          className="absolute left-[7px] top-1.5 bottom-1.5 w-px opacity-45"
          style={{ backgroundColor: element.accentColor }}
        />
        {element.items.map((item) => (
          <div key={item.id} className="relative">
            <span
              className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-[#0c1d18]"
              style={{ backgroundColor: element.accentColor }}
            />
            <div className="flex items-baseline gap-2.5">
              <span
                className="font-mono text-[10px] tracking-[0.08em] tabular-nums shrink-0"
                style={{ color: element.accentColor }}
              >
                {item.time}
              </span>
              <div className="min-w-0">
                <p
                  className="text-[15px] leading-tight font-medium"
                  style={{ fontFamily: '"Cormorant Garamond", serif', color: element.color }}
                >
                  {item.title}
                </p>
                {item.detail && (
                  <p
                    className="text-[12px] italic opacity-80 leading-snug mt-0.5"
                    style={{ fontFamily: '"Cormorant Garamond", serif', color: element.color }}
                  >
                    {item.detail}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SwatchesElementView({ element }: { element: SwatchesElement }) {
  return (
    <div className="w-full text-center space-y-3">
      {element.title && (
        <p
          className="text-[10px] tracking-[0.2em] uppercase opacity-85"
          style={{ fontFamily: '"Cinzel", serif', color: element.color }}
        >
          {element.title}
        </p>
      )}
      <div className="flex items-start justify-center flex-wrap gap-3.5">
        {element.items.map((item) => (
          <div key={item.id} className="flex flex-col items-center gap-1.5 w-14">
            <span
              className="w-9 h-9 rounded-full ring-1 ring-[#e8d493]/45 shadow-md shadow-black/35"
              style={{ backgroundColor: item.hex }}
            />
            <span
              className="text-[9px] tracking-[0.08em] leading-tight opacity-90"
              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', color: element.color }}
            >
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MapElementView({
  element,
  theme,
  interactive,
}: {
  element: MapElement;
  theme: ThemeConfig;
  interactive: boolean;
}) {
  const accent = element.mapStyle === 'custom' && element.pinColor ? element.pinColor : theme.accentColor;
  const cardBg =
    element.mapStyle === 'custom' && element.baseColor ? element.baseColor : theme.backgroundColor;
  const light = isLightColor(cardBg);
  const textColor = light ? '#2f2920' : '#f4efe2';
  const mutedColor = light ? '#6d6250' : '#c8b377';
  const osmUrl = buildOsmViewUrl(element.lat, element.lng, element.zoom);

  return (
    <div
      className="w-full overflow-hidden shadow-lg shadow-black/25"
      style={{
        borderRadius: `${element.borderRadius}px`,
        border: `1px solid ${accent}55`,
        backgroundColor: cardBg,
      }}
    >
      <div className="relative w-full" style={{ height: `${element.heightPx}px` }}>
        <OsmMapView
          lat={element.lat}
          lng={element.lng}
          zoom={element.zoom}
          placeName={element.placeName}
          address={element.address}
          theme={theme}
          mapStyle={element.mapStyle}
          baseColor={element.baseColor}
          pinColor={element.pinColor}
          tintStrength={element.tintStrength ?? 78}
          interactive={interactive}
        />
      </div>

      {(element.showAddressCard !== false || element.showOpenButton !== false) && (
        <div
          className="px-3 py-2.5 flex items-center justify-between gap-2"
          style={{
            borderTop: `1px solid ${accent}33`,
            backgroundColor: cardBg,
          }}
        >
          {element.showAddressCard !== false && (
            <div className="min-w-0 flex items-start gap-2 text-left">
              <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: accent }} />
              <div className="min-w-0">
                {element.placeName && (
                  <p
                    className="text-[11px] font-medium truncate leading-tight"
                    style={{ color: textColor }}
                  >
                    {element.placeName}
                  </p>
                )}
                <p
                  className="text-[9.5px] leading-snug line-clamp-2"
                  style={{ color: mutedColor }}
                >
                  {element.address}
                </p>
              </div>
            </div>
          )}

          {element.showOpenButton !== false && (
            <a
              href={osmUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (!interactive) e.preventDefault();
                e.stopPropagation();
              }}
              className="shrink-0 h-7 px-2.5 rounded-sm text-[9.5px] font-semibold uppercase tracking-wider flex items-center gap-1 transition-opacity hover:opacity-90"
              style={{
                backgroundColor: accent,
                color: isLightColor(accent) ? '#14201b' : '#f8f5ec',
              }}
            >
              Abrir
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}

