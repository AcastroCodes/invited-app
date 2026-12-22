import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { isLightColor } from '../lib/themeStyle';
import type { MapStyleMode, ThemeConfig } from '../types/invitation';

export interface OsmMapViewProps {
  lat: number;
  lng: number;
  zoom?: number;
  placeName?: string;
  address?: string;
  theme: ThemeConfig;
  mapStyle?: MapStyleMode;
  baseColor?: string;
  pinColor?: string;
  tintStrength?: number; // 0-100
  interactive?: boolean;
  draggablePin?: boolean;
  onPinMove?: (lat: number, lng: number) => void;
  className?: string;
}

export const MAP_STYLE_OPTIONS: { value: MapStyleMode; label: string }[] = [
  { value: 'theme', label: 'Paleta de la invitación' },
  { value: 'custom', label: 'Colores personalizados' },
  { value: 'sepia', label: 'Marfil / Sepia editorial' },
  { value: 'dark', label: 'Nocturno elegante' },
  { value: 'light', label: 'Claro minimalista' },
  { value: 'classic', label: 'Clásico OpenStreetMap' },
];

export function buildOsmViewUrl(lat: number, lng: number, zoom = 15): string {
  return `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lng.toFixed(6)}#map=${Math.round(zoom)}/${lat.toFixed(6)}/${lng.toFixed(6)}`;
}

export function buildOsmDirectionsUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/directions?to=${lat.toFixed(6)}%2C${lng.toFixed(6)}`;
}

export async function geocodeAddress(
  query: string
): Promise<{ lat: number; lng: number; displayName: string } | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(trimmed)}`,
      {
        headers: {
          Accept: 'application/json',
        },
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
    }>;
    if (!Array.isArray(data) || data.length === 0) return null;
    const lat = Number(data[0].lat);
    const lng = Number(data[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng, displayName: data[0].display_name };
  } catch {
    return null;
  }
}

function resolveMapColors(
  mapStyle: MapStyleMode,
  theme: ThemeConfig,
  customBase?: string,
  customPin?: string,
  tintStrength = 78
) {
  const strength = Math.max(0, Math.min(100, tintStrength)) / 100;

  if (mapStyle === 'classic') {
    return {
      tileFilter: 'none',
      baseColor: '#e8e8e4',
      pinColor: customPin || theme.accentColor,
      overlay1: null as null | { color: string; blend: 'screen' | 'multiply'; opacity: number },
      overlay2: null as null | { color: string; blend: 'color'; opacity: number },
      isDark: false,
    };
  }

  if (mapStyle === 'sepia') {
    return {
      tileFilter: 'grayscale(55%) sepia(48%) contrast(0.96) brightness(1.01)',
      baseColor: '#efe7d6',
      pinColor: customPin || '#9a7538',
      overlay1: { color: '#efe5cf', blend: 'multiply' as const, opacity: 0.25 * strength + 0.1 },
      overlay2: null,
      isDark: false,
    };
  }

  if (mapStyle === 'dark') {
    return {
      tileFilter: 'grayscale(100%) invert(94%) contrast(1.08) brightness(0.82)',
      baseColor: '#12151a',
      pinColor: customPin || '#e2caa0',
      overlay1: { color: '#1b222c', blend: 'screen' as const, opacity: 0.55 * strength },
      overlay2: null,
      isDark: true,
    };
  }

  if (mapStyle === 'light') {
    return {
      tileFilter: 'grayscale(100%) contrast(0.92) brightness(1.04)',
      baseColor: '#f5f5f2',
      pinColor: customPin || '#2d2d2a',
      overlay1: null,
      overlay2: null,
      isDark: false,
    };
  }

  // 'theme' or 'custom'
  const resolvedBase =
    mapStyle === 'custom' && customBase ? customBase : theme.backgroundColor || '#132a24';
  const resolvedPin =
    mapStyle === 'custom' && customPin ? customPin : theme.accentColor || '#d9c078';
  const dark = isLightColor(resolvedBase) === false;

  if (dark) {
    return {
      tileFilter: `grayscale(100%) invert(94%) contrast(1.12) brightness(${(0.82 + (1 - strength) * 0.1).toFixed(2)})`,
      baseColor: resolvedBase,
      pinColor: resolvedPin,
      overlay1: {
        color: resolvedBase,
        blend: 'screen' as const,
        opacity: Math.max(0.18, 0.82 * strength),
      },
      overlay2: {
        color: resolvedPin,
        blend: 'color' as const,
        opacity: Math.max(0.05, 0.26 * strength),
      },
      isDark: true,
    };
  }

  return {
    tileFilter: 'grayscale(100%) contrast(0.94) brightness(1.04)',
    baseColor: resolvedBase,
    pinColor: resolvedPin,
    overlay1: {
      color: resolvedBase,
      blend: 'multiply' as const,
      opacity: Math.max(0.15, 0.76 * strength),
    },
    overlay2: {
      color: resolvedPin,
      blend: 'color' as const,
      opacity: Math.max(0.04, 0.16 * strength),
    },
    isDark: false,
  };
}

function createPinIcon(pinColor: string) {
  const html = `
    <div style="position:relative;width:36px;height:44px;display:flex;align-items:flex-end;justify-content:center;">
      <span style="position:absolute;bottom:2px;left:50%;transform:translateX(-50%);width:22px;height:22px;border-radius:9999px;background:${pinColor};opacity:0.28;animation:osmPinPulse 2s ease-out infinite;"></span>
      <svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg" style="position:relative;filter:drop-shadow(0 4px 8px rgba(0,0,0,0.38));">
        <path d="M16 1C8.268 1 2 7.268 2 15C2 25.5 16 39 16 39C16 39 30 25.5 30 15C30 7.268 23.732 1 16 1Z" fill="${pinColor}" stroke="rgba(255,255,255,0.85)" stroke-width="1.5"/>
        <circle cx="16" cy="14.5" r="5.5" fill="rgba(16,24,20,0.78)"/>
        <circle cx="16" cy="14.5" r="2.2" fill="#fffaf0"/>
      </svg>
    </div>
  `;
  return L.divIcon({
    className: 'osm-custom-pin',
    html,
    iconSize: [36, 44],
    iconAnchor: [18, 41],
    popupAnchor: [0, -38],
  });
}

export function OsmMapView({
  lat,
  lng,
  zoom = 15,
  placeName,
  address,
  theme,
  mapStyle = 'theme',
  baseColor,
  pinColor,
  tintStrength = 78,
  interactive = true,
  draggablePin = false,
  onPinMove,
  className = '',
}: OsmMapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onPinMoveRef = useRef(onPinMove);

  useEffect(() => {
    onPinMoveRef.current = onPinMove;
  }, [onPinMove]);

  const colors = resolveMapColors(mapStyle, theme, baseColor, pinColor, tintStrength);

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [lat, lng],
      zoom,
      zoomControl: interactive,
      dragging: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      touchZoom: interactive,
      boxZoom: interactive,
      keyboard: interactive,
      attributionControl: true,
    });

    map.attributionControl.setPrefix('');

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
      crossOrigin: true,
    }).addTo(map);

    const marker = L.marker([lat, lng], {
      icon: createPinIcon(colors.pinColor),
      draggable: draggablePin && interactive,
    }).addTo(map);

    if (placeName || address) {
      marker.bindTooltip(placeName || address || '', {
        direction: 'top',
        offset: [0, -40],
        opacity: 0.94,
      });
    }

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onPinMoveRef.current?.(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    mapRef.current = map;
    markerRef.current = marker;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(el);

    const initTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(initTimer);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Update center & zoom when coordinates change
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      marker.setLatLng([lat, lng]);
      map.setView([lat, lng], zoom, { animate: false });
    }
  }, [lat, lng, zoom]);

  // Update marker icon when pin color changes
  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;
    marker.setIcon(createPinIcon(colors.pinColor));
  }, [colors.pinColor]);

  // Update tooltip text
  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;
    const label = placeName || address || '';
    if (label) {
      if (marker.getTooltip()) marker.setTooltipContent(label);
      else marker.bindTooltip(label, { direction: 'top', offset: [0, -40], opacity: 0.94 });
    } else if (marker.getTooltip()) {
      marker.unbindTooltip();
    }
  }, [placeName, address]);

  // Update interactivity
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    if (interactive) {
      map.dragging.enable();
      map.touchZoom.enable();
      map.doubleClickZoom.enable();
      map.scrollWheelZoom.enable();
    } else {
      map.dragging.disable();
      map.touchZoom.disable();
      map.doubleClickZoom.disable();
      map.scrollWheelZoom.disable();
    }
    if (draggablePin && interactive) marker.dragging?.enable();
    else marker.dragging?.disable();
  }, [interactive, draggablePin]);

  // Apply filter directly to the Leaflet tile pane so the pin & UI keep true colors
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const tilePane = map.getPane('tilePane');
    if (tilePane) {
      tilePane.style.filter = colors.tileFilter;
    }
  }, [colors.tileFilter]);

  return (
    <div
      className={`relative w-full h-full overflow-hidden osm-themed-map ${colors.isDark ? 'osm-dark-ui' : 'osm-light-ui'} ${className}`}
      style={{ backgroundColor: colors.baseColor }}
      onPointerDown={(e) => {
        if (interactive) e.stopPropagation();
      }}
      onClick={(e) => {
        if (interactive) e.stopPropagation();
      }}
    >
      <div ref={containerRef} className="w-full h-full" />

      {/* Palette tint overlays placed strictly over tiles (below marker/controls) */}
      {colors.overlay1 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: colors.overlay1.color,
            mixBlendMode: colors.overlay1.blend,
            opacity: colors.overlay1.opacity,
            zIndex: 350,
          }}
        />
      )}
      {colors.overlay2 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: colors.overlay2.color,
            mixBlendMode: colors.overlay2.blend,
            opacity: colors.overlay2.opacity,
            zIndex: 351,
          }}
        />
      )}
    </div>
  );
}
