import React, { useState, useEffect } from 'react';
import {
  Camera,
  CheckCircle2,
  XCircle,
  QrCode,
  Tv,
  Settings,
  Image as ImageIcon,
  Download,
  Trash2,
  Sparkles,
  ExternalLink,
  Sliders,
  Share2,
  Smartphone,
  Type,
  MousePointer2,
  MousePointerClick,
  Palette,
  Maximize2,
  RotateCw,
  Plus,
  Minus,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  Upload,
  Check,
  Save,
  Loader2,
  Eye,
  EyeOff,
  Hourglass,
  MapPin,
  UserPlus,
  Info,
} from 'lucide-react';
import api from '../../lib/api';
import MobileSimulator from './MobileSimulator';
import GradientPickerModal, { GradientData } from './GradientPickerModal';
import FontPickerModal from './FontPickerModal';
import FontPicker from './FontPicker';
import { StylePickerPopover } from '../StylePickerPopover';
import { ColorPickerPopover } from '../ColorPickerPopover';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Circle, useMap, useMapEvents } from 'react-leaflet';

const customGpsPinSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="24" height="36">
  <defs>
    <linearGradient id="gpsPinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#E07A5F" />
      <stop offset="100%" stop-color="#F2CC8F" />
    </linearGradient>
    <filter id="gpsShadow" x="-30%" y="-20%" width="160%" height="150%">
      <feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-color="#000" flood-opacity="0.4"/>
    </filter>
  </defs>
  <path d="M12 0 C5.37 0 0 5.37 0 12 C0 21 12 36 12 36 C12 36 24 21 24 12 C24 5.37 18.63 0 12 0 Z" fill="url(#gpsPinGrad)" stroke="#FFFFFF" stroke-width="1.5" filter="url(#gpsShadow)"/>
  <circle cx="12" cy="11" r="4" fill="#3D405B"/>
</svg>`;

const createGpsCustomIcon = (pinColor: string = '#E07A5F') => {
  const pinSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="24" height="36">
  <defs>
    <linearGradient id="gpsPinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${pinColor}" />
      <stop offset="100%" stop-color="#F2CC8F" />
    </linearGradient>
    <filter id="gpsShadow" x="-30%" y="-20%" width="160%" height="150%">
      <feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-color="#000" flood-opacity="0.4"/>
    </filter>
  </defs>
  <path d="M12 0 C5.37 0 0 5.37 0 12 C0 21 12 36 12 36 C12 36 24 21 24 12 C24 5.37 18.63 0 12 0 Z" fill="url(#gpsPinGrad)" stroke="#FFFFFF" stroke-width="1.5" filter="url(#gpsShadow)"/>
  <circle cx="12" cy="11" r="4" fill="#3D405B"/>
</svg>`;

  return new L.DivIcon({
    className: 'custom-leaflet-marker-pin',
    html: `<div style="width: 24px; height: 36px; display: flex; align-items: flex-end; justify-content: center;">${pinSvg}</div>`,
    iconSize: [24, 36],
    iconAnchor: [12, 36],
    popupAnchor: [0, -36],
  });
};

function GpsMapController({ coords }: { coords: [number, number] | null }) {
  const map = useMap();
  const [lastCoords, setLastCoords] = useState<[number, number] | null>(null);

  useEffect(() => {
    if (coords && coords[0] !== null && coords[1] !== null && !isNaN(coords[0]) && !isNaN(coords[1])) {
      if (!lastCoords || lastCoords[0] !== coords[0] || lastCoords[1] !== coords[1]) {
        map.setView(coords, map.getZoom() || 15);
        setLastCoords(coords);
      }
    }
  }, [coords?.[0], coords?.[1], map]);

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 250);
    return () => clearTimeout(timer);
  }, [map]);

  return null;
}

function GpsMapEvents({ setCoordinates }: { setCoordinates: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      setCoordinates(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

interface PhotoManagerProps {
  eventId: number;
  activeSubTab?: 'app_movil' | 'display' | 'totem' | 'moderation' | 'qr';
  onSubTabChange?: (tab: 'app_movil' | 'display' | 'totem' | 'moderation' | 'qr') => void;
}

interface Photo {
  id: number;
  file_path: string;
  guest_name?: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

interface CtrlPixelPorcentageProps {
  value: number;
  unit: string;
  onChangeValue: (val: number) => void;
  onChangeUnit: (unit: string) => void;
  min?: number;
  max?: number;
}

export const CtrlPixelPorcentage = ({
  value,
  unit,
  onChangeValue,
  onChangeUnit,
  min = -100,
  max = 300,
}: CtrlPixelPorcentageProps) => (
  <div className="flex items-center gap-1.5 w-full">
    {/* Stepper container: [-] [ valor ] [+] */}
    <div
      className="flex-1 flex items-center h-8 rounded-xl border overflow-hidden transition-all focus-within:ring-1 focus-within:ring-[var(--primary-accent)] shadow-2xs min-w-0"
      style={{
        backgroundColor: 'var(--bg-app)',
        borderColor: 'var(--border-color)',
      }}
    >
      {/* Botón Disminuir (-) */}
      <button
        type="button"
        onClick={() => onChangeValue(Math.max(min, (parseInt(value as any) || 0) - 1))}
        className="w-7 h-full flex items-center justify-center border-r hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          color: 'var(--primary-accent)',
        }}
        title="Disminuir"
      >
        <Minus size={11} />
      </button>

      {/* Input de valor numérico */}
      <div className="flex-1 min-w-0 flex items-center justify-center px-1 h-full">
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChangeValue(parseInt(e.target.value) || 0)}
          className="w-full h-full text-center bg-transparent outline-none font-bold text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          style={{ color: 'var(--text-main)' }}
        />
      </div>

      {/* Botón Aumentar (+) */}
      <button
        type="button"
        onClick={() => onChangeValue(Math.min(max, (parseInt(value as any) || 0) + 1))}
        className="w-7 h-full flex items-center justify-center border-l hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          color: 'var(--primary-accent)',
        }}
        title="Aumentar"
      >
        <Plus size={11} />
      </button>
    </div>

    {/* Espacio + Selector de Unidad (% y px) */}
    <div
      className="flex items-center h-7 rounded-md border p-0.5 shrink-0 shadow-2xs gap-0.5"
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--border-color)',
      }}
    >
      {['px', '%'].map((u) => (
        <button
          key={u}
          type="button"
          onClick={() => onChangeUnit(u)}
          className="px-1.5 h-full text-[9px] font-bold rounded-sm transition-all cursor-pointer flex items-center justify-center"
          style={{
            backgroundColor: unit === u ? 'var(--primary-accent)' : 'transparent',
            color: unit === u ? '#ffffff' : 'var(--text-muted)',
          }}
        >
          {u}
        </button>
      ))}
    </div>
  </div>
);

export default function PhotoManager({ eventId, activeSubTab, onSubTabChange }: PhotoManagerProps) {
  const [subTab, setSubTabState] = useState<'app_movil' | 'display' | 'totem' | 'moderation' | 'qr'>(activeSubTab || 'app_movil');

  useEffect(() => {
    if (activeSubTab) {
      setSubTabState(activeSubTab);
    }
  }, [activeSubTab]);

  const setSubTab = (tab: 'app_movil' | 'display' | 'totem' | 'moderation' | 'qr') => {
    setSubTabState(tab);
    if (onSubTabChange) {
      onSubTabChange(tab);
    }
  };
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  // Modals state
  const [showFontModal, setShowFontModal] = useState(false);
  const [showGradientModal, setShowGradientModal] = useState(false);

  // Mobile app config states
  const [mobileActiveView, setMobileActiveView] = useState<'general' | 'welcome' | 'gps' | 'registro' | 'camera' | 'share' | 'gallery'>('welcome');
  const [previewView, setPreviewView] = useState<string>('welcome');
  const [activeLogoState, setActiveLogoState] = useState<'precarga' | 'qr' | 'welcome' | 'camera' | 'gallery'>('welcome');
  const [precargaLogoState, setPrecargaLogoState] = useState<'precarga' | 'qr'>('precarga');
  const [generalSubTab, setGeneralSubTab] = useState<'fuentes' | 'botones' | 'fondos' | 'logos'>('fuentes');
  const [welcomeSubTab, setWelcomeSubTab] = useState<'precarga' | 'evento'>('precarga');
  const [infoScreenTarget, setInfoScreenTarget] = useState<'bienvenida' | 'gps' | 'registro' | 'camera' | 'gallery'>('bienvenida');
  const [logoActiveScreen, setLogoActiveScreen] = useState<'welcome' | 'gps' | 'registro' | 'camera' | 'gallery'>('welcome');
  const [bienvenidaSubTab, setBienvenidaSubTab] = useState<'fuentes' | 'fondos' | 'logos' | 'info'>('fuentes');
  const [gpsSubTab, setGpsSubTab] = useState<'fuentes' | 'fondos' | 'logos' | 'info'>('fuentes');
  const [registroSubTab, setRegistroSubTab] = useState<'fuentes' | 'fondos' | 'logos' | 'info'>('fuentes');
  const [precargaSubTab, setPrecargaSubTab] = useState<'fuentes' | 'botones' | 'fondos' | 'logos'>('fuentes');
  const [textTarget, setTextTarget] = useState<'global_title' | 'global_text'>('global_title');
  const [precargaTextTarget, setPrecargaTextTarget] = useState<'title' | 'subtitle' | 'powered_by' | 'button'>('title');
  const [containerTarget, setContainerTarget] = useState<'fondo' | 'mensaje' | 'barra' | 'botones'>('fondo');
  const [precargaContainerTarget, setPrecargaContainerTarget] = useState<'fondo' | 'mensaje' | 'boton'>('fondo');
  const [buttonState, setButtonState] = useState<'normal' | 'hover'>('normal');
  const [buttonTarget, setButtonTarget] = useState<'mensaje' | 'barra'>('mensaje');

  const [settings, setSettings] = useState<any>({
    welcome_title: '¡Bienvenido al evento!',
    welcome_subtitle: 'Prepárate para capturar los mejores momentos',
    welcome_button_text: 'Continuar',

    global_title_font_family: 'Inter',
    global_title_font_size: '22',
    global_title_font_color: '#ffffff',
    global_title_bold: true,
    global_title_italic: false,
    global_title_uppercase: true,

    global_text_font_family: 'Inter',
    global_text_font_size: '14',
    global_text_font_color: '#e2e8f0',

    global_title_stroke_active: false,
    global_title_stroke_color: '#000000',
    global_title_stroke_width: '2',
    global_title_stroke_type: 'OUT',
    global_title_shadow_active: true,
    global_title_shadow_color: '#000000',
    global_title_shadow_blur: '8',

    global_button_bg: '#6366F1',
    global_button_text: '#ffffff',
    global_button_radius: 16,
    global_button_hover_bg: '#4f46e5',
    global_button_shadow: true,

    screen_bg_type: 'color',
    screen_bg_color: '#0A0A0A',
    screen_bg_opacity: 100,
    screen_gradient_from: '#1e1b4b',
    screen_gradient_to: '#0f172a',
    screen_gradient_angle: 180,

    container_bg_type: 'color',
    container_bg_color: '#0f172a',
    container_bg_opacity: 75,
    container_border_radius: 24,

    camera_instructions: 'Encuadra la foto y presiona para capturar',
    camera_show_grid: true,
    camera_safe_zone: true,
    gallery_title: 'Galería del Evento',
    gallery_empty_text: 'Sé el primero en subir una foto',
    gallery_card_bg_color: '#1e293b',
    allow_downloads: true,
  });

  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    setSaveSuccess(false);
    try {
      const res = await api.put(`/events/${eventId}`, {
        mobile_settings: settings,
      });
      const updatedEvent = res.data.data || res.data;
      if (updatedEvent) {
        setEventData(updatedEvent);
        if (updatedEvent.mobile_settings) {
          const loaded = typeof updatedEvent.mobile_settings === 'string'
            ? JSON.parse(updatedEvent.mobile_settings)
            : updatedEvent.mobile_settings;
          if (loaded && typeof loaded === 'object') {
            setSettings((prev: any) => ({ ...prev, ...loaded }));
          }
        }
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Error al guardar la configuración de la app móvil:', err);
      alert('Ocurrió un error al guardar la configuración. Revisa la consola o intenta nuevamente.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const updateSetting = (key: string, val: any) => {
    setSettings((prev: any) => ({ ...prev, [key]: val }));
  };

  const handleTabChange = (view: 'general' | 'welcome' | 'gps' | 'registro' | 'camera' | 'share' | 'gallery') => {
    setMobileActiveView(view);
    if (view === 'general') {
      setPreviewView('welcome');
      setInfoScreenTarget('bienvenida');
    } else {
      setPreviewView(view);
      setInfoScreenTarget(view === 'welcome' ? 'bienvenida' : view as any);
      setActiveLogoState(view);
    }
  };

  // Event colors state
  const [eventColors, setEventColors] = useState<string[]>([]);
  const [eventColorImage, setEventColorImage] = useState<string | null>(null);

  const fetchPhotos = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/events/${eventId}/photos`);
      const rawData = res.data.data || res.data;
      setPhotos(Array.isArray(rawData) ? rawData : []);
    } catch (err) {
      console.error('Error fetching event photos:', err);
      setPhotos([]);
    } finally {
      setLoading(false);
    }
  };

  const [eventData, setEventData] = useState<any>(null);

  const fetchEventDetails = async () => {
    try {
      const res = await api.get(`/events/${eventId}`);
      const ev = res.data.data || res.data;
      if (ev) {
        setEventData(ev);
        if (Array.isArray(ev.colors) && ev.colors.length > 0) {
          setEventColors(ev.colors);
        } else if (ev.color_palette) {
          try {
            const parsed = typeof ev.color_palette === 'string' ? JSON.parse(ev.color_palette) : ev.color_palette;
            if (Array.isArray(parsed)) setEventColors(parsed);
          } catch(e) {}
        }
        if (ev.banner_image || ev.image_url) {
          setEventColorImage(ev.banner_image || ev.image_url);
        }
        if (ev.mobile_settings) {
          const loaded = typeof ev.mobile_settings === 'string'
            ? JSON.parse(ev.mobile_settings)
            : ev.mobile_settings;
          if (loaded && typeof loaded === 'object') {
            setSettings((prev: any) => ({ ...prev, ...loaded }));
          }
        }
      }
    } catch (err) {
      console.error('Error fetching event details:', err);
    }
  };

  useEffect(() => {
    fetchPhotos();
    fetchEventDetails();
  }, [eventId]);

  const targetPrefix = containerTarget === 'fondo'
    ? 'screen'
    : containerTarget === 'mensaje'
    ? 'container'
    : containerTarget === 'barra'
    ? 'bar'
    : (buttonState === 'hover' ? 'button_hover' : 'button');
  const currentImageKey = `${targetPrefix}_image_url`;
  const currentBgTypeKey = `${targetPrefix}_bg_type`;
  const currentVideoRotateKey = `${targetPrefix}_video_rotate`;
  const currentImageUrl = settings[currentImageKey] || '';
  const currentBgType = settings[currentBgTypeKey] || 'color';
  const currentVideoRotate = !!settings[currentVideoRotateKey];

  const safePhotos = Array.isArray(photos) ? photos : [];

  const filteredPhotos = safePhotos.filter((p) => {
    if (filterStatus === 'all') return true;
    return p.status === filterStatus;
  });

  const updatePhotoStatus = async (photoId: number, status: 'approved' | 'rejected') => {
    try {
      await api.patch(`/events/${eventId}/photos/${photoId}`, { status });
      setPhotos((prev) => prev.map((p) => (p.id === photoId ? { ...p, status } : p)));
    } catch (err) {
      console.error('Error updating photo status:', err);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">

      {/* MODERATION SUB-TAB */}
      {subTab === 'moderation' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Filtrar por:
              </span>
              {(['pending', 'approved', 'rejected', 'all'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className="px-2.5 py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer capitalize"
                  style={{
                    backgroundColor: filterStatus === st ? 'var(--primary-accent-light)' : 'var(--bg-card)',
                    borderColor: filterStatus === st ? 'var(--primary-accent)' : 'var(--border-color)',
                    color: filterStatus === st ? 'var(--primary-accent)' : 'var(--text-main)',
                  }}
                >
                  {st === 'pending' ? 'Pendientes' : st === 'approved' ? 'Aprobadas' : st === 'rejected' ? 'Rechazadas' : 'Todas'}
                </button>
              ))}
            </div>

            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Total: {filteredPhotos.length} fotos
            </span>
          </div>

          {filteredPhotos.length === 0 ? (
            <div
              className="py-12 text-center rounded-2xl border-2 border-dashed space-y-3"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
            >
              <ImageIcon className="mx-auto opacity-40" size={36} style={{ color: 'var(--text-muted)' }} />
              <p className="text-sm font-bold" style={{ color: 'var(--text-main)' }}>
                No hay fotos {filterStatus === 'pending' ? 'pendientes' : 'para mostrar'}
              </p>
              <p className="text-xs max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
                Las fotos que capturen o suban los invitados aparecerán aquí para ser moderadas antes de la pantalla.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {filteredPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="rounded-2xl border overflow-hidden shadow-sm flex flex-col justify-between group"
                  style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                >
                  <div className="relative aspect-square overflow-hidden bg-black/5">
                    <img
                      src={photo.file_path}
                      alt={photo.guest_name || 'Foto de invitado'}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute top-2 right-2">
                      <span
                        className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase shadow-xs backdrop-blur-md"
                        style={{
                          backgroundColor:
                            photo.status === 'approved'
                              ? 'rgba(34, 197, 94, 0.9)'
                              : photo.status === 'rejected'
                              ? 'rgba(239, 68, 68, 0.9)'
                              : 'rgba(234, 179, 8, 0.9)',
                          color: '#ffffff',
                        }}
                      >
                        {photo.status === 'approved' ? 'Aprobada' : photo.status === 'rejected' ? 'Rechazada' : 'Pendiente'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 space-y-2">
                    <p className="text-xs font-bold truncate" style={{ color: 'var(--text-main)' }}>
                      {photo.guest_name || 'Invitado Anónimo'}
                    </p>

                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => updatePhotoStatus(photo.id, 'approved')}
                        className="py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
                        style={{
                          backgroundColor: photo.status === 'approved' ? 'var(--success)' : 'var(--bg-app)',
                          color: photo.status === 'approved' ? '#ffffff' : 'var(--success)',
                          border: '1px solid var(--success)',
                        }}
                      >
                        <CheckCircle2 size={13} />
                        <span>Aprobar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => updatePhotoStatus(photo.id, 'rejected')}
                        className="py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
                        style={{
                          backgroundColor: photo.status === 'rejected' ? 'var(--danger)' : 'var(--bg-app)',
                          color: photo.status === 'rejected' ? '#ffffff' : 'var(--danger)',
                          border: '1px solid var(--danger)',
                        }}
                      >
                        <XCircle size={13} />
                        <span>Rechazar</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* QR & ACCESS SUB-TAB */}
      {subTab === 'qr' && (
        <div
          className="rounded-2xl p-6 border space-y-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center gap-3">
            <QrCode size={24} style={{ color: 'var(--primary-accent)' }} />
            <div>
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-main)' }}>
                Código QR & Enlace de Captura Móvil
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Imprime o comparte este código QR en las mesas para que los invitados escaneen y suban sus fotos.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl border flex flex-col items-center gap-3 max-w-sm mx-auto bg-white dark:bg-slate-900">
            <div className="w-48 h-48 rounded-xl bg-slate-100 flex items-center justify-center border text-slate-400">
              <QrCode size={80} />
            </div>
            <p className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300">
              https://invited.app/e/{eventId}/photos
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary-500 text-white flex items-center gap-1"
              >
                <Share2 size={13} /> Compartir
              </button>
              <button
                type="button"
                className="px-3 py-1.5 rounded-lg text-xs font-bold border text-slate-700 dark:text-slate-200 flex items-center gap-1"
              >
                <Download size={13} /> Descargar QR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DISPLAY PROJECTION SUB-TAB */}
      {subTab === 'display' && (
        <div
          className="rounded-2xl p-6 border space-y-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center gap-3">
            <Tv size={24} style={{ color: 'var(--primary-accent)' }} />
            <div>
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-main)' }}>
                Proyección en Pantalla Gigante (Kiosco)
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Abre esta pantalla en la laptop o TV conectada al proyector del evento para transmitir el pase de fotos automático.
              </p>
            </div>
          </div>

          <div className="p-6 rounded-xl border text-center space-y-3" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
            <Tv className="mx-auto text-primary-500 animate-pulse" size={40} />
            <h4 className="text-sm font-extrabold" style={{ color: 'var(--text-main)' }}>
              Pantalla de Proyección Lista
            </h4>
            <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
              El reproductor proyectará automáticamente las fotos aprobadas con transiciones continuas.
            </p>
            <a
              href={`/events/${eventId}/display`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-md transition-all hover:opacity-90"
              style={{ backgroundColor: 'var(--primary-accent)' }}
            >
              <ExternalLink size={14} />
              <span>Abrir Proyector Kiosco a Pantalla Completa</span>
            </a>
          </div>
        </div>
      )}

      {/* APP MÓVIL SUB-TAB (DPHOTOS CUSTOMIZER FULL) */}
      {subTab === 'app_movil' && (
        <div className="flex flex-col lg:flex-row gap-5 items-stretch flex-1 min-h-0 w-full overflow-hidden">
          {/* COLUMNA IZQUIERDA: PREVISUALIZACIÓN DE LA APP MÓVIL (MÓVIL + BOTONES DE ESTADO DE LA DERECHA) */}
          <div className="flex flex-col items-center justify-center h-full shrink-0">
            <div className="flex flex-col items-center justify-center h-full py-0">
              {/* ENVOLTORIO CONTENEDOR DEL PREVIEW (INCLUYE EL TELÉFONO Y LOS BOTONES FLOTANTES A SU DERECHA) */}
              <div 
                id="mobile-preview-column"
                className="relative flex items-center justify-center h-full max-h-full pr-14"
              >
                {/* FRAME DEL TELÉFONO CON ASPECT RATIO DINÁMICO (9 : 18 -> FORMATO ANDROID INTERMEDIO ESTÁNDAR) */}
                <div 
                  className="h-full max-h-full aspect-[9/18] rounded-[22px] p-1.5 border-[4px] shadow-2xl relative flex flex-col justify-center shrink-0 overflow-hidden"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  {/* Isla Dinámica / Notch del teléfono */}
                  <div 
                    className="absolute top-2 left-1/2 -translate-x-1/2 w-16 h-3.5 rounded-full z-40 border flex items-center justify-end px-1"
                    style={{
                      backgroundColor: 'var(--bg-app)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    <div 
                      className="w-1.5 h-1.5 rounded-full border"
                      style={{
                        backgroundColor: 'var(--primary-accent)',
                        borderColor: 'var(--border-color)',
                      }}
                    />
                  </div>

                  <MobileSimulator
                    data={{ settings }}
                    event={{ ...eventData, title: settings.welcome_title || eventData?.name || eventData?.title }}
                    previewView={previewView}
                    previewButtonState={buttonState}
                  />
                </div>

                {/* BOTONES FLOTANTES INTEGRADOS CON LOS COLORES DEL PROYECTO */}
                {['general', 'welcome', 'gps', 'registro', 'camera', 'share', 'gallery'].includes(mobileActiveView) && (
                  <div 
                    className="absolute right-2 top-2 z-50 flex flex-col gap-1.5 p-1.5 rounded-xl border shadow-2xl shrink-0 backdrop-blur-md"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    {[
                      { id: 'welcome', label: 'Bienvenida', icon: Tv },
                      { id: 'gps', label: 'Verificación GPS', icon: MapPin },
                      { id: 'registro', label: 'Registro Asistente', icon: UserPlus },
                      { id: 'camera', label: 'Cámara', icon: Camera },
                      { id: 'share', label: 'Compartir', icon: Share2 },
                      { id: 'gallery', label: 'Galería', icon: ImageIcon },
                    ].map((viewItem) => {
                      const Icon = viewItem.icon;
                      const isActive = previewView === viewItem.id;
                      return (
                        <button
                          key={viewItem.id}
                          type="button"
                          title={`Ver vista de ${viewItem.label}`}
                          onClick={() => {
                            setPreviewView(viewItem.id);
                            setMobileActiveView(viewItem.id as any);
                            setInfoScreenTarget(viewItem.id === 'welcome' ? 'bienvenida' : viewItem.id as any);
                          }}
                          className="p-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center"
                          style={{
                            backgroundColor: isActive ? 'var(--primary-accent)' : 'var(--bg-app)',
                            color: isActive ? '#ffffff' : 'var(--text-muted)',
                            border: `1px solid ${isActive ? 'var(--primary-accent)' : 'var(--border-color)'}`,
                            boxShadow: isActive ? '0 0 8px var(--primary-accent-light)' : 'none',
                          }}
                        >
                          <Icon size={15} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* COLUMNA DERECHA: PESTAÑAS Y CONTENIDO DE CONFIGURACIÓN (TOMA EL ANCHO SOBRANTE DINÁMICAMENTE) */}
          <div className="flex-1 space-y-3 pt-3 flex flex-col h-full overflow-hidden min-w-0">
            {/* BARRA DE PANTALLA Y PERSONALIZACIÓN MÓVIL (GENERAL, BIENVENIDA, CÁMARA, GALERÍA) Y BOTÓN DE GUARDAR */}
            <div
              className="px-4 flex items-center justify-between gap-4 text-white shadow-md relative h-9 z-20 overflow-visible rounded-lg shrink-0"
              style={{ backgroundColor: 'var(--primary-accent)' }}
            >
              <div className="flex items-center gap-4 flex-1 overflow-visible">
                <div className="border-r border-white/30 pr-4 py-0.5 shrink-0">
                  <span className="font-black text-sm uppercase tracking-wider">PANTALLA</span>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto flex-1">
                  {[
                    { id: 'general', label: 'General', icon: Sparkles },
                    { id: 'welcome', label: 'Bienvenida', icon: Tv },
                    { id: 'gps', label: 'GPS', icon: MapPin },
                    { id: 'registro', label: 'Registro', icon: UserPlus },
                    { id: 'camera', label: 'Cámara', icon: Camera },
                    { id: 'share', label: 'Compartir', icon: Share2 },
                    { id: 'gallery', label: 'Galería', icon: ImageIcon },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const isActive = mobileActiveView === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        title={tab.label}
                        onClick={() => handleTabChange(tab.id as any)}
                        className={`flex items-center gap-1.5 rounded-lg font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-white text-[var(--primary-accent)] shadow-2xl text-xs sm:text-sm px-3.5 sm:px-4 py-1.5 -my-1 z-30 scale-105 border-[2.5px]'
                            : 'bg-white/20 text-white hover:bg-white/35 px-2.5 py-1 text-xs'
                        }`}
                        style={isActive ? { borderColor: 'var(--primary-accent)' } : undefined}
                      >
                        <Icon size={isActive ? 16 : 15} />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECCIÓN INDEPENDIENTE DE GUARDAR / ACTUALIZAR CONFIGURACIÓN */}
              <div className="shrink-0 flex items-center pl-3 border-l border-white/30">
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={isSavingSettings}
                  className="py-1 px-3.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md bg-white text-[var(--primary-accent)] hover:bg-slate-100 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={saveSuccess ? { backgroundColor: '#10B981', color: '#ffffff' } : undefined}
                  title="Guardar o actualizar configuración de la app móvil"
                >
                  {isSavingSettings ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Guardando...</span>
                    </>
                  ) : saveSuccess ? (
                    <>
                      <Check size={13} />
                      <span>¡Guardado!</span>
                    </>
                  ) : (
                    <>
                      <Save size={13} />
                      <span>Guardar</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* CONTENEDOR CON SCROLL ÚNICAMENTE PARA EL CONTENIDO (FUENTES, CONTENEDOR, LOGOS, ETC.) */}
            <div className="overflow-y-auto pr-1 flex-1 space-y-4 pt-1">
                {/* 1. GENERAL TAB */}
                {mobileActiveView === 'general' && (
                  <div className="space-y-4">
                    {/* SUB-PESTAÑAS DE GENERAL: FUENTES, CONTENEDOR, LOGOS */}
                    <div className="flex p-1 rounded-xl border gap-1" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                      {[
                        { id: 'fuentes', label: 'Fuente', icon: Type },
                        { id: 'fondos', label: 'Contenedor', icon: Palette },
                        { id: 'logos', label: 'Logos', icon: ImageIcon },
                      ].map((sub) => {
                        const SubIcon = sub.icon;
                        const isSubActive = generalSubTab === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => setGeneralSubTab(sub.id as any)}
                            className="flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            style={{
                              backgroundColor: isSubActive ? 'var(--primary-accent-light)' : 'transparent',
                              color: isSubActive ? 'var(--primary-accent)' : 'var(--text-muted)',
                              border: isSubActive ? '1px solid var(--primary-accent)' : '1px solid transparent',
                            }}
                          >
                            <SubIcon size={14} />
                            <span>{sub.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* FUENTES Y ESTILOS */}
                        {generalSubTab === 'fuentes' && (() => {
                          const activeTarget = precargaTextTarget === 'button' || precargaTextTarget === 'powered_by' ? 'title' : precargaTextTarget;

                          const getTargetSubtitle = () => {
                            if (activeTarget === 'title') return 'Título Principal';
                            if (activeTarget === 'event') return 'Subtítulo del Evento';
                            return 'Contenido';
                          };

                          return (
                          <div className="space-y-4">
                            {/* 1. TARJETA SUPERIOR: FUENTES Y TEXTOS DE BIENVENIDA */}
                            <div className="rounded-2xl p-4 border space-y-4 shadow-sm" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                              <div className="pb-2 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                <div className="flex items-center gap-2.5">
                                  <Type size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                  <div className="flex flex-col leading-tight">
                                    <h3 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-main)' }}>
                                      Fuentes y Textos de Bienvenida
                                    </h3>
                                    <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                      {getTargetSubtitle()}
                                    </span>
                                  </div>
                                </div>

                                {/* PESTAÑAS TÍTULO / SUBTÍTULO / CONTENIDO EN EL LADO DERECHO */}
                                <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                  {[
                                    { id: 'title', label: 'Título' },
                                    { id: 'event', label: 'Subtítulo' },
                                    { id: 'subtitle', label: 'Contenido' },
                                  ].map((targetItem) => {
                                    const isTargetActive = activeTarget === targetItem.id;
                                    return (
                                      <button
                                        key={targetItem.id}
                                        type="button"
                                        onClick={() => setPrecargaTextTarget(targetItem.id as any)}
                                        className="botab-item flex items-center gap-1"
                                        style={{
                                          backgroundColor: isTargetActive ? 'var(--primary-accent)' : 'transparent',
                                          color: isTargetActive ? '#ffffff' : 'var(--text-muted)',
                                        }}
                                      >
                                        <span>{targetItem.label}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* CONTROLES DE TEXTO, TIPOGRAFÍA Y ESTILOS */}
                              <div className="flex flex-col md:flex-row items-stretch md:items-end gap-3">
                                {/* CAMPO TEXTO / CONTENIDO */}
                                <div className="w-full md:w-52 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    {activeTarget === 'title' ? 'Texto del Título' : activeTarget === 'event' ? 'Texto del Evento' : 'Texto del Contenido'}
                                  </label>
                                  <input
                                    type="text"
                                    readOnly={activeTarget === 'event'}
                                    disabled={activeTarget === 'event'}
                                    value={
                                      activeTarget === 'title'
                                        ? (settings.welcome_title ?? '¡Bienvenido al evento!')
                                        : activeTarget === 'event'
                                        ? (eventData?.event_name || eventData?.name || eventData?.title || settings.welcome_event || settings.event_name || 'Evento')
                                        : (settings.welcome_subtitle ?? 'Prepárate para capturar los mejores momentos')
                                    }
                                    onChange={(e) => {
                                      if (activeTarget === 'title') {
                                        updateSetting('welcome_title', e.target.value);
                                      } else if (activeTarget === 'subtitle') {
                                        updateSetting('welcome_subtitle', e.target.value);
                                      }
                                    }}
                                    placeholder={activeTarget === 'title' ? 'Ej: Título del Evento' : activeTarget === 'event' ? 'Nombre del Evento' : 'Ej: Mensaje de Bienvenida'}
                                    className={`w-full h-9 rounded-xl px-3 border outline-none text-xs font-medium ${activeTarget === 'event' ? 'opacity-70 cursor-not-allowed select-none' : ''}`}
                                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                  />
                                </div>

                                {/* FUENTE */}
                                <div className="flex-1 min-w-[180px]">
                                  <FontPicker
                                    label="Fuente"
                                    value={
                                      settings[`welcome_${activeTarget}_font_family`] ||
                                      (activeTarget === 'title' || activeTarget === 'event' ? (settings.global_title_font_family || 'Inter') : (settings.global_text_font_family || 'Inter'))
                                    }
                                    onChange={(f) => updateSetting(`welcome_${activeTarget}_font_family`, f)}
                                  />
                                </div>

                                {/* TAMAÑO */}
                                <div className="w-full md:w-36 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    Tamaño
                                  </label>
                                  <div
                                    className="flex items-center h-9 rounded-xl border overflow-hidden transition-all focus-within:ring-1 focus-within:ring-[var(--primary-accent)] w-full shadow-2xs"
                                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const defaultSize = activeTarget === 'title' ? 18 : 12;
                                        const curr = parseFloat(settings[`welcome_${activeTarget}_font_size`] || defaultSize.toString());
                                        updateSetting(`welcome_${activeTarget}_font_size`, Math.max(5, curr - 0.5).toString());
                                      }}
                                      className="w-8 h-full flex items-center justify-center border-r hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                                    >
                                      <Minus size={12} />
                                    </button>

                                    <div className="flex-1 flex items-center justify-center px-1">
                                      <input
                                        type="number"
                                        min={5}
                                        max={80}
                                        step={0.5}
                                        value={
                                          settings[`welcome_${activeTarget}_font_size`] ||
                                          (activeTarget === 'title' ? '18' : '12')
                                        }
                                        onChange={(e) => updateSetting(`welcome_${activeTarget}_font_size`, e.target.value)}
                                        className="w-full h-full text-center bg-transparent outline-none font-bold text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                        style={{ color: 'var(--text-main)' }}
                                      />
                                      <span className="text-xs font-extrabold opacity-60 ml-0.5 select-none" style={{ color: 'var(--text-muted)' }}>px</span>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        const defaultSize = activeTarget === 'title' ? 18 : 12;
                                        const curr = parseFloat(settings[`welcome_${activeTarget}_font_size`] || defaultSize.toString());
                                        updateSetting(`welcome_${activeTarget}_font_size`, Math.min(80, curr + 0.5).toString());
                                      }}
                                      className="w-8 h-full flex items-center justify-center border-l hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                                    >
                                      <Plus size={12} />
                                    </button>
                                  </div>
                                </div>

                                 {/* FORMATO */}
                                <div className="w-full md:w-28 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Formato</label>
                                  <div className="flex items-center h-9 rounded-xl border p-0.5 gap-0.5 shadow-2xs" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                    <button
                                      type="button"
                                      onClick={() => updateSetting(`welcome_${activeTarget}_font_weight`, settings[`welcome_${activeTarget}_font_weight`] === 'bold' ? 'normal' : 'bold')}
                                      className="flex-1 h-full rounded-lg flex items-center justify-center transition-all cursor-pointer"
                                      style={{
                                        backgroundColor: settings[`welcome_${activeTarget}_font_weight`] === 'bold' ? 'var(--primary-accent)' : 'transparent',
                                        color: settings[`welcome_${activeTarget}_font_weight`] === 'bold' ? '#ffffff' : 'var(--text-muted)',
                                      }}
                                      title="Negrita"
                                    >
                                      <Bold size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateSetting(`welcome_${activeTarget}_font_style`, settings[`welcome_${activeTarget}_font_style`] === 'italic' ? 'normal' : 'italic')}
                                      className="flex-1 h-full rounded-lg flex items-center justify-center transition-all cursor-pointer"
                                      style={{
                                        backgroundColor: settings[`welcome_${activeTarget}_font_style`] === 'italic' ? 'var(--primary-accent)' : 'transparent',
                                        color: settings[`welcome_${activeTarget}_font_style`] === 'italic' ? '#ffffff' : 'var(--text-muted)',
                                      }}
                                      title="Itálica"
                                    >
                                      <Italic size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateSetting(`welcome_${activeTarget}_text_decoration`, settings[`welcome_${activeTarget}_text_decoration`] === 'underline' ? 'none' : 'underline')}
                                      className="flex-1 h-full rounded-lg flex items-center justify-center transition-all cursor-pointer"
                                      style={{
                                        backgroundColor: settings[`welcome_${activeTarget}_text_decoration`] === 'underline' ? 'var(--primary-accent)' : 'transparent',
                                        color: settings[`welcome_${activeTarget}_text_decoration`] === 'underline' ? '#ffffff' : 'var(--text-muted)',
                                      }}
                                      title="Subrayado"
                                    >
                                      <Underline size={13} />
                                    </button>
                                  </div>
                                </div>

                                {/* ALINEACIÓN */}
                                <div className="w-full md:w-32 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Alineación</label>
                                  <div className="flex items-center h-9 rounded-xl border p-0.5 gap-0.5 shadow-2xs" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                    {[
                                      { id: 'left', icon: AlignLeft, title: 'Izquierda' },
                                      { id: 'center', icon: AlignCenter, title: 'Centro' },
                                      { id: 'right', icon: AlignRight, title: 'Derecha' },
                                      { id: 'justify', icon: AlignJustify, title: 'Justificado' },
                                    ].map((align) => {
                                      const AlignIcon = align.icon;
                                      const isAlignActive = (settings[`welcome_${activeTarget}_text_align`] || 'center') === align.id;
                                      return (
                                        <button
                                          key={align.id}
                                          type="button"
                                          onClick={() => updateSetting(`welcome_${activeTarget}_text_align`, align.id)}
                                          className="flex-1 h-full rounded-lg flex items-center justify-center transition-all cursor-pointer"
                                          style={{
                                            backgroundColor: isAlignActive ? 'var(--primary-accent)' : 'transparent',
                                            color: isAlignActive ? '#ffffff' : 'var(--text-muted)',
                                          }}
                                          title={align.title}
                                        >
                                          <AlignIcon size={13} />
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* ESTILO DEL TEXTO (StylePickerPopover) */}
                                <div className="w-full md:w-32 shrink-0">
                                  <StylePickerPopover
                                    label="Estilo"
                                    elementType="text"
                                    eventColors={eventColors.length > 0 ? eventColors : ['#E07A5F', '#F2CC8F', '#52B788', '#E63946', '#0A0A0A', '#1E1B4B']}
                                    eventColorImage={eventColorImage}
                                    styleConfig={{
                                      fillType: 'color',
                                      fillColor: settings[`welcome_${activeTarget}_font_color`] || '#ffffff',
                                      strokeActive: settings[`welcome_${activeTarget}_stroke_active`] || false,
                                      strokeColor: settings[`welcome_${activeTarget}_stroke_color`] || '#000000',
                                      strokeWidth: parseInt(settings[`welcome_${activeTarget}_stroke_width`] || '2'),
                                      strokeType: settings[`welcome_${activeTarget}_stroke_type`] || 'OUT',
                                      shadowActive: settings[`welcome_${activeTarget}_shadow_active`] || false,
                                      shadowColor: settings[`welcome_${activeTarget}_shadow_color`] || '#000000',
                                      shadowBlur: parseInt(settings[`welcome_${activeTarget}_shadow_blur`] || '8'),
                                    }}
                                    onChange={(updated) => {
                                      if (updated.fillColor) updateSetting(`welcome_${activeTarget}_font_color`, updated.fillColor);
                                      if (updated.strokeActive !== undefined) updateSetting(`welcome_${activeTarget}_stroke_active`, updated.strokeActive);
                                      if (updated.strokeColor) updateSetting(`welcome_${activeTarget}_stroke_color`, updated.strokeColor);
                                      if (updated.strokeWidth !== undefined) updateSetting(`welcome_${activeTarget}_stroke_width`, updated.strokeWidth.toString());
                                      if (updated.strokeType) updateSetting(`welcome_${activeTarget}_stroke_type`, updated.strokeType);
                                      if (updated.shadowActive !== undefined) updateSetting(`welcome_${activeTarget}_shadow_active`, updated.shadowActive);
                                      if (updated.shadowColor) updateSetting(`welcome_${activeTarget}_shadow_color`, updated.shadowColor);
                                      if (updated.shadowBlur !== undefined) updateSetting(`welcome_${activeTarget}_shadow_blur`, updated.shadowBlur.toString());
                                    }}
                                  />
                                </div>
                              </div>
                            </div>

                            {/* 2. TARJETA INFERIOR: FUENTE Y ESTILOS DE BOTÓN (MENSAJE / BARRA · NORMAL / SOBRE) */}
                            {(() => {
                              const isBarBtnFont = buttonTarget === 'barra';
                              const btnFontPrefix = isBarBtnFont ? 'bar_button' : 'welcome_button';
                              const isH = buttonState === 'hover';
                              const btnStylePrefix = isH ? `${btnFontPrefix}_hover` : btnFontPrefix;
                              const defaultFontSize = isBarBtnFont ? '7.5' : '14';
                              const curFontWeight = settings[`${btnFontPrefix}_font_weight`] || (isBarBtnFont ? 'bold' : 'normal');
                              const curFontStyle = settings[`${btnFontPrefix}_font_style`] || 'normal';
                              const curTextDec = settings[`${btnFontPrefix}_text_decoration`] || 'none';
                              const curTextAlign = settings[`${btnFontPrefix}_text_align`] || settings.global_button_text_align || 'center';

                              return (
                            <div className="rounded-2xl p-4 border space-y-4 shadow-sm" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                              <div className="pb-2 border-b flex flex-wrap items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                <div className="flex items-center gap-2.5">
                                  <MousePointer2 size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                  <div className="flex flex-col leading-tight">
                                    <h3 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-main)' }}>
                                      Fuente y Estilo de Botón ({isBarBtnFont ? 'Barra' : 'Mensaje'} · {isH ? 'Sobre' : 'Normal'})
                                    </h3>
                                    <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                      {isBarBtnFont ? 'Tipografía y estilo de texto de los botones de barra' : 'Tipografía, alineación, formato y estilo de texto del botón'}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                    {[
                                      { id: 'mensaje', label: 'Mensaje' },
                                      { id: 'barra', label: 'Barra' },
                                    ].map((bTarget) => {
                                      const isBTargetActive = buttonTarget === bTarget.id;
                                      return (
                                        <button
                                          key={bTarget.id}
                                          type="button"
                                          onClick={() => {
                                            setButtonTarget(bTarget.id as any);
                                            if (bTarget.id === 'barra') {
                                              setPreviewView('camera');
                                            } else if (previewView === 'camera') {
                                              setPreviewView('welcome');
                                            }
                                          }}
                                          className="botab-item"
                                          style={{
                                            backgroundColor: isBTargetActive ? 'var(--primary-accent)' : 'transparent',
                                            color: isBTargetActive ? '#ffffff' : 'var(--text-muted)',
                                          }}
                                        >
                                          {bTarget.label}
                                        </button>
                                      );
                                    })}
                                  </div>

                                  <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                    {[
                                      { id: 'normal', label: 'Normal' },
                                      { id: 'hover', label: 'Sobre' },
                                    ].map((modeItem) => {
                                      const isModeActive = buttonState === modeItem.id;
                                      return (
                                        <button
                                          key={modeItem.id}
                                          type="button"
                                          onClick={() => setButtonState(modeItem.id as any)}
                                          className="botab-item"
                                          style={{
                                            backgroundColor: isModeActive ? 'var(--primary-accent)' : 'transparent',
                                            color: isModeActive ? '#ffffff' : 'var(--text-muted)',
                                          }}
                                        >
                                          {modeItem.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-col md:flex-row items-stretch md:items-end gap-3">
                                {/* CHECK MOSTRAR TEXTO (solo para Barra) */}
                                {isBarBtnFont && (
                                  <div className="shrink-0">
                                    <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                      Texto
                                    </label>
                                    <label
                                      className="flex items-center gap-2 h-9 px-3 rounded-xl border cursor-pointer select-none text-xs font-bold"
                                      style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                      title="Mostrar u ocultar el texto debajo de los iconos de la barra"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={settings.bar_button_show_text ?? true}
                                        onChange={(e) => updateSetting('bar_button_show_text', e.target.checked)}
                                        className="rounded border-gray-400 focus:ring-0 h-3.5 w-3.5 cursor-pointer"
                                        style={{ accentColor: 'var(--primary-accent)' }}
                                      />
                                      <span>Mostrar</span>
                                    </label>
                                  </div>
                                )}

                                {/* TEXTO DEL BOTÓN (solo para Mensaje) */}
                                {!isBarBtnFont && (
                                  <div className="w-full md:w-52 shrink-0">
                                    <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                      Texto del Botón
                                    </label>
                                    <input
                                      type="text"
                                      value={settings.welcome_button_text ?? 'Continuar'}
                                      onChange={(e) => updateSetting('welcome_button_text', e.target.value)}
                                      placeholder="Ej: Continuar"
                                      className="w-full h-9 rounded-xl px-3 border outline-none text-xs font-medium"
                                      style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                    />
                                  </div>
                                )}

                                {/* FUENTE */}
                                <div className="flex-1 min-w-[180px]">
                                  <FontPicker
                                    label="Fuente"
                                    value={settings[`${btnFontPrefix}_font_family`] || settings.global_button_font_family || 'Inter'}
                                    onChange={(f) => updateSetting(`${btnFontPrefix}_font_family`, f)}
                                  />
                                </div>

                                {/* TAMAÑO */}
                                <div className="w-full md:w-36 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Tamaño</label>
                                  <div className="flex items-center h-9 rounded-xl border overflow-hidden transition-all focus-within:ring-1 focus-within:ring-[var(--primary-accent)] w-full shadow-2xs" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const curr = parseFloat(settings[`${btnFontPrefix}_font_size`] || defaultFontSize);
                                        updateSetting(`${btnFontPrefix}_font_size`, Math.max(5, curr - 0.5).toString());
                                      }}
                                      className="w-8 h-full flex items-center justify-center border-r hover:bg-black/5 cursor-pointer shrink-0"
                                      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                                    >
                                      <Minus size={12} />
                                    </button>
                                    <div className="flex-1 flex items-center justify-center px-1">
                                      <input
                                        type="number"
                                        min={5}
                                        max={80}
                                        step={0.5}
                                        value={settings[`${btnFontPrefix}_font_size`] || defaultFontSize}
                                        onChange={(e) => updateSetting(`${btnFontPrefix}_font_size`, e.target.value)}
                                        className="w-full h-full text-center bg-transparent outline-none font-bold text-xs"
                                        style={{ color: 'var(--text-main)' }}
                                      />
                                      <span className="text-xs font-extrabold opacity-60 ml-0.5 select-none" style={{ color: 'var(--text-muted)' }}>px</span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const curr = parseFloat(settings[`${btnFontPrefix}_font_size`] || defaultFontSize);
                                        updateSetting(`${btnFontPrefix}_font_size`, Math.min(80, curr + 0.5).toString());
                                      }}
                                      className="w-8 h-full flex items-center justify-center border-l hover:bg-black/5 cursor-pointer shrink-0"
                                      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                                    >
                                      <Plus size={12} />
                                    </button>
                                  </div>
                                </div>

                                {/* FORMATO */}
                                <div className="w-full md:w-28 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Formato</label>
                                  <div className="flex items-center h-9 rounded-xl border p-0.5 gap-0.5 shadow-2xs" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                    <button
                                      type="button"
                                      onClick={() => updateSetting(`${btnFontPrefix}_font_weight`, curFontWeight === 'bold' ? 'normal' : 'bold')}
                                      className="flex-1 h-full rounded-lg flex items-center justify-center cursor-pointer"
                                      style={{ backgroundColor: curFontWeight === 'bold' ? 'var(--primary-accent)' : 'transparent', color: curFontWeight === 'bold' ? '#ffffff' : 'var(--text-muted)' }}
                                    >
                                      <Bold size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateSetting(`${btnFontPrefix}_font_style`, curFontStyle === 'italic' ? 'normal' : 'italic')}
                                      className="flex-1 h-full rounded-lg flex items-center justify-center cursor-pointer"
                                      style={{ backgroundColor: curFontStyle === 'italic' ? 'var(--primary-accent)' : 'transparent', color: curFontStyle === 'italic' ? '#ffffff' : 'var(--text-muted)' }}
                                    >
                                      <Italic size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateSetting(`${btnFontPrefix}_text_decoration`, curTextDec === 'underline' ? 'none' : 'underline')}
                                      className="flex-1 h-full rounded-lg flex items-center justify-center cursor-pointer"
                                      style={{ backgroundColor: curTextDec === 'underline' ? 'var(--primary-accent)' : 'transparent', color: curTextDec === 'underline' ? '#ffffff' : 'var(--text-muted)' }}
                                    >
                                      <Underline size={13} />
                                    </button>
                                  </div>
                                </div>

                                {/* ALINEACIÓN (Arriba/Abajo en Barra; Izq/Cen/Der/Just en Mensaje) */}
                                <div className="w-full md:w-32 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    {isBarBtnFont ? 'Posición Texto' : 'Alineación'}
                                  </label>
                                  {isBarBtnFont ? (
                                    <div className="flex items-center h-9 rounded-xl border p-0.5 gap-0.5 shadow-2xs" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                      {[
                                        { id: 'top', label: 'Arriba' },
                                        { id: 'bottom', label: 'Abajo' },
                                      ].map((pos) => {
                                        const isPosActive = (settings.bar_button_text_position || 'bottom') === pos.id;
                                        return (
                                          <button
                                            key={pos.id}
                                            type="button"
                                            onClick={() => updateSetting('bar_button_text_position', pos.id)}
                                            className="flex-1 h-full rounded-lg flex items-center justify-center text-[11px] font-bold transition-all cursor-pointer"
                                            style={{
                                              backgroundColor: isPosActive ? 'var(--primary-accent)' : 'transparent',
                                              color: isPosActive ? '#ffffff' : 'var(--text-muted)',
                                            }}
                                            title={`Colocar texto ${pos.label.toLowerCase()} del icono`}
                                          >
                                            {pos.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <div className="flex items-center h-9 rounded-xl border p-0.5 gap-0.5 shadow-2xs" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                      {[
                                        { id: 'left', icon: AlignLeft, title: 'Izquierda' },
                                        { id: 'center', icon: AlignCenter, title: 'Centro' },
                                        { id: 'right', icon: AlignRight, title: 'Derecha' },
                                        { id: 'justify', icon: AlignJustify, title: 'Justificado' },
                                      ].map((align) => {
                                        const AlignIcon = align.icon;
                                        const isAlignActive = curTextAlign === align.id;
                                        return (
                                          <button
                                            key={align.id}
                                            type="button"
                                            onClick={() => updateSetting(`${btnFontPrefix}_text_align`, align.id)}
                                            className="flex-1 h-full rounded-lg flex items-center justify-center transition-all cursor-pointer"
                                            style={{
                                              backgroundColor: isAlignActive ? 'var(--primary-accent)' : 'transparent',
                                              color: isAlignActive ? '#ffffff' : 'var(--text-muted)',
                                            }}
                                            title={align.title}
                                          >
                                            <AlignIcon size={13} />
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>

                                {/* ESTILO DEL TEXTO (Normal / Sobre) */}
                                <div className="w-full md:w-32 shrink-0">
                                  {(() => {
                                    const colorKey = `${btnStylePrefix}_font_color`;
                                    const strokeActiveKey = `${btnStylePrefix}_stroke_active`;
                                    const strokeColorKey = `${btnStylePrefix}_stroke_color`;
                                    const strokeWidthKey = `${btnStylePrefix}_stroke_width`;
                                    const shadowActiveKey = `${btnStylePrefix}_shadow_active`;
                                    const shadowColorKey = `${btnStylePrefix}_shadow_color`;
                                    const shadowBlurKey = `${btnStylePrefix}_shadow_blur`;

                                    return (
                                      <StylePickerPopover
                                        label={isBarBtnFont ? `Texto (${isH ? 'Sobre' : 'Normal'})` : `Estilo (${isH ? 'Sobre' : 'Normal'})`}
                                        elementType="text"
                                        eventColors={eventColors.length > 0 ? eventColors : ['#E07A5F', '#F2CC8F', '#52B788', '#E63946', '#0A0A0A', '#1E1B4B']}
                                        eventColorImage={eventColorImage}
                                        styleConfig={{
                                          color: settings[colorKey] || (isBarBtnFont ? '#1f2937' : '#ffffff'),
                                          borderColor: settings[strokeColorKey] || '#000000',
                                          borderWidth: parseInt(settings[strokeWidthKey] || '0'),
                                          shadowColor: settings[shadowColorKey] || '#000000',
                                          shadowBlur: parseInt(settings[shadowBlurKey] || '0'),
                                          textAboveBorder: !!settings[`${btnStylePrefix}_text_above_border`],
                                        }}
                                        onChange={(updated) => {
                                          if (updated.color !== undefined) updateSetting(colorKey, updated.color);
                                          if (updated.borderColor !== undefined) updateSetting(strokeColorKey, updated.borderColor);
                                          if (updated.borderWidth !== undefined) {
                                            updateSetting(strokeWidthKey, updated.borderWidth.toString());
                                            updateSetting(strokeActiveKey, updated.borderWidth > 0);
                                          }
                                          if (updated.shadowColor !== undefined) updateSetting(shadowColorKey, updated.shadowColor);
                                          if (updated.shadowBlur !== undefined) {
                                            updateSetting(shadowBlurKey, updated.shadowBlur.toString());
                                            updateSetting(shadowActiveKey, updated.shadowBlur > 0);
                                          }
                                          if (updated.textAboveBorder !== undefined) {
                                            updateSetting(`${btnStylePrefix}_text_above_border`, updated.textAboveBorder);
                                          }
                                        }}
                                      />
                                    );
                                  })()}
                                </div>

                                {/* ESTILO DEL ICONO (solo para Barra) */}
                                {isBarBtnFont && (
                                  <div className="w-full md:w-32 shrink-0">
                                    {(() => {
                                      const iconColorKey = `${btnStylePrefix}_icon_color`;
                                      const iconStrokeActiveKey = `${btnStylePrefix}_icon_stroke_active`;
                                      const iconStrokeColorKey = `${btnStylePrefix}_icon_stroke_color`;
                                      const iconStrokeWidthKey = `${btnStylePrefix}_icon_stroke_width`;
                                      const iconShadowActiveKey = `${btnStylePrefix}_icon_shadow_active`;
                                      const iconShadowColorKey = `${btnStylePrefix}_icon_shadow_color`;
                                      const iconShadowBlurKey = `${btnStylePrefix}_icon_shadow_blur`;

                                      return (
                                        <StylePickerPopover
                                          label={`Icono (${isH ? 'Sobre' : 'Normal'})`}
                                          elementType="text"
                                          eventColors={eventColors.length > 0 ? eventColors : ['#E07A5F', '#F2CC8F', '#52B788', '#E63946', '#0A0A0A', '#1E1B4B']}
                                          eventColorImage={eventColorImage}
                                          styleConfig={{
                                            color: settings[iconColorKey] || '#374151',
                                            borderColor: settings[iconStrokeColorKey] || '#000000',
                                            borderWidth: parseInt(settings[iconStrokeWidthKey] || '0'),
                                            shadowColor: settings[iconShadowColorKey] || '#000000',
                                            shadowBlur: parseInt(settings[iconShadowBlurKey] || '0'),
                                          }}
                                          onChange={(updated) => {
                                            if (updated.color !== undefined) updateSetting(iconColorKey, updated.color);
                                            if (updated.borderColor !== undefined) updateSetting(iconStrokeColorKey, updated.borderColor);
                                            if (updated.borderWidth !== undefined) {
                                              updateSetting(iconStrokeWidthKey, updated.borderWidth.toString());
                                              updateSetting(iconStrokeActiveKey, updated.borderWidth > 0);
                                            }
                                            if (updated.shadowColor !== undefined) updateSetting(iconShadowColorKey, updated.shadowColor);
                                            if (updated.shadowBlur !== undefined) {
                                              updateSetting(iconShadowBlurKey, updated.shadowBlur.toString());
                                              updateSetting(iconShadowActiveKey, updated.shadowBlur > 0);
                                            }
                                          }}
                                        />
                                      );
                                    })()}
                                  </div>
                                )}
                              </div>
                            </div>
                              );
                            })()}
                          </div>
                          );
                        })()}

                        {/* 2.2.2 SUB-PESTAÑA CONTENEDOR EN GENERAL (FONDO GENERAL, CONTENEDOR MENSAJE Y BARRA DE CÁMARA) */}

                        {generalSubTab === 'fondos' && (() => {
                          const activeLeftTarget = (containerTarget === 'fondo' || containerTarget === 'mensaje' || containerTarget === 'barra')
                            ? containerTarget
                            : 'fondo';
                          const isFondoTarget = activeLeftTarget === 'fondo';
                          const isBarraTarget = activeLeftTarget === 'barra';
                          const prefix = isFondoTarget ? 'screen' : isBarraTarget ? 'bar' : 'container';
                          const fallbackPrefix = isFondoTarget ? 'welcome_screen' : isBarraTarget ? 'bar' : 'welcome_card';
                          const hasSeparateFallback = fallbackPrefix !== prefix;
                          const bgTypeKey = `${prefix}_bg_type`;
                          const bgColorKey = `${prefix}_bg_color`;
                          const gradKey = `${prefix}_gradient_data`;
                          const imageKey = `${prefix}_image_url`;
                          const videoRotateKey = `${prefix}_video_rotate`;
                          const useMediaKey = `${prefix}_use_media`;
                          const useMedia = settings[useMediaKey] ?? (hasSeparateFallback ? settings[`${fallbackPrefix}_use_media`] : undefined) ?? true;

                          const imageUrl = settings[imageKey] || (hasSeparateFallback ? settings[`${fallbackPrefix}_image_url`] : '') || '';
                          const bgType = settings[bgTypeKey] || (hasSeparateFallback ? settings[`${fallbackPrefix}_bg_type`] : '') || 'color';
                          const videoRotate = !!(settings[videoRotateKey] ?? (hasSeparateFallback ? settings[`${fallbackPrefix}_video_rotate`] : false));

                          const buttonPrefix =
                            buttonTarget === 'barra'
                              ? (buttonState === 'hover' ? 'bar_button_hover' : 'bar_button')
                              : (buttonState === 'hover' ? 'button_hover' : 'button');
                          const buttonImageKey = `${buttonPrefix}_image_url`;
                          const buttonBgTypeKey = `${buttonPrefix}_bg_type`;
                          const buttonVideoRotateKey = `${buttonPrefix}_video_rotate`;
                          const buttonUseMediaKey = `${buttonPrefix}_use_media`;
                          const buttonUseMedia = settings[buttonUseMediaKey] ?? true;
                          const buttonImageUrl = settings[buttonImageKey] || '';
                          const buttonBgType = settings[buttonBgTypeKey] || 'color';
                          const buttonVideoRotate = !!settings[buttonVideoRotateKey];

                          const defaultPanelBg = isFondoTarget ? '#0a0a0a' : isBarraTarget ? '#ffffff' : '#0f172a';
                          const defaultPanelRadius = isFondoTarget ? 0 : isBarraTarget ? 8 : 24;
                          const defaultPanelGlass = isFondoTarget || isBarraTarget ? false : true;
                          const defaultPanelOpacity = isFondoTarget || isBarraTarget ? 100 : 75;
                          const currentGlassEnabled =
                            settings[`${prefix}_glass_enabled`] ??
                            (hasSeparateFallback ? settings[`${fallbackPrefix}_glass_enabled`] : undefined) ??
                            defaultPanelGlass;

                          return (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                              {/* COLUMNA IZQUIERDA: CONTENEDORES (FONDO GENERAL / CONTENEDOR MENSAJE / BARRA CÁMARA) */}
                              <div className="rounded-2xl p-3 border space-y-3 shadow-sm flex flex-col justify-between" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                <div>
                                  <div className="pb-2 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                    <div className="flex items-center gap-2">
                                      <Palette size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                      <div className="flex flex-col leading-tight">
                                        <h3 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-main)' }}>
                                          Contenedores ({isFondoTarget ? 'Fondo General' : isBarraTarget ? 'Barra Cámara' : 'Mensaje'})
                                        </h3>
                                        <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                          {isFondoTarget
                                            ? 'Fondo general de la pantalla'
                                            : isBarraTarget
                                            ? 'Fondo y estilo de la barra inferior de cámara'
                                            : 'Estilo y contenedor general de mensajes'}
                                        </span>
                                      </div>
                                    </div>

                                    {/* PESTAÑAS FONDO / MENSAJE / BARRA */}
                                    <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                      {[
                                        { id: 'fondo', label: 'Fondo' },
                                        { id: 'mensaje', label: 'Mensaje' },
                                        { id: 'barra', label: 'Barra' },
                                      ].map((cTarget) => {
                                        const isCTargetActive = activeLeftTarget === cTarget.id;
                                        return (
                                          <button
                                            key={cTarget.id}
                                            type="button"
                                            onClick={() => {
                                              setContainerTarget(cTarget.id as any);
                                              if (cTarget.id === 'barra') {
                                                setPreviewView('camera');
                                              } else {
                                                setPrecargaContainerTarget(cTarget.id as any);
                                                if (previewView === 'camera') {
                                                  setPreviewView('welcome');
                                                }
                                              }
                                            }}
                                            className="botab-item"
                                            style={{
                                              backgroundColor: isCTargetActive ? 'var(--primary-accent)' : 'transparent',
                                              color: isCTargetActive ? '#ffffff' : 'var(--text-muted)',
                                            }}
                                          >
                                            {cTarget.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  <div className="space-y-3 pt-2">
                                    {/* SUBIR IMAGEN / VIDEO DEL CONTENEDOR */}
                                    <div className="space-y-1.5">
                                      <div className="flex items-center justify-between">
                                        <label className="block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                                          Imagen / Video ({isFondoTarget ? 'Fondo General' : isBarraTarget ? 'Barra Cámara' : 'Recuadro Central'})
                                        </label>
                                        <div className="flex items-center gap-3">
                                          <label className="flex items-center gap-1 text-[10px] font-bold cursor-pointer select-none" style={{ color: 'var(--text-muted)' }} title="Rotar orientación de video 90° en la pantalla del teléfono">
                                            <input
                                              type="checkbox"
                                              checked={videoRotate}
                                              onChange={(e) => {
                                                updateSetting(videoRotateKey, e.target.checked);
                                                if (hasSeparateFallback) updateSetting(`${fallbackPrefix}_video_rotate`, e.target.checked);
                                              }}
                                              className="rounded border-gray-400 focus:ring-0 h-3 w-3 cursor-pointer"
                                              style={{ accentColor: 'var(--primary-accent)' }}
                                            />
                                            <span>Rotar</span>
                                          </label>
                                          <label className="flex items-center gap-1 text-[10px] font-bold cursor-pointer select-none" style={{ color: 'var(--text-muted)' }} title="Habilitar o deshabilitar el uso de la imagen/video">
                                            <input
                                              type="checkbox"
                                              checked={useMedia}
                                              onChange={(e) => {
                                                updateSetting(useMediaKey, e.target.checked);
                                                if (hasSeparateFallback) updateSetting(`${fallbackPrefix}_use_media`, e.target.checked);
                                              }}
                                              className="rounded border-gray-400 focus:ring-0 h-3 w-3 cursor-pointer"
                                              style={{ accentColor: 'var(--primary-accent)' }}
                                            />
                                            <span>Utilizar</span>
                                          </label>
                                        </div>
                                      </div>
                                      
                                      <div className="border-2 border-dashed rounded-2xl p-2 text-center flex flex-col items-center justify-center transition-all relative overflow-hidden group h-[120px] min-h-[120px]" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                        {imageUrl ? (
                                          <div className="relative w-full h-full rounded-xl overflow-hidden group bg-black/40 flex items-center justify-center">
                                            {bgType === 'video' || String(imageUrl).startsWith('data:video') || /\.(mp4|webm|ogg|mov)$/i.test(String(imageUrl)) ? (
                                              <video
                                                src={imageUrl}
                                                autoPlay
                                                loop
                                                muted
                                                playsInline
                                                className="w-full h-full object-contain"
                                              />
                                            ) : (
                                              <img src={imageUrl} alt="Imagen de fondo" className="w-full h-full object-contain" />
                                            )}
                                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                              <label className="p-2 bg-white/20 rounded-lg text-white hover:bg-white/40 cursor-pointer transition-colors" title="Cambiar archivo">
                                                <Upload size={16} />
                                                <input
                                                  type="file"
                                                  accept="image/*,video/*"
                                                  className="hidden"
                                                  onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) {
                                                      const isVideo = file.type.startsWith('video/');
                                                      const reader = new FileReader();
                                                      reader.onload = (ev) => {
                                                        const result = ev.target?.result as string;
                                                        const typeStr = isVideo ? 'video' : 'image';
                                                        updateSetting(imageKey, result);
                                                        updateSetting(bgTypeKey, typeStr);
                                                        if (hasSeparateFallback) {
                                                          updateSetting(`${fallbackPrefix}_image_url`, result);
                                                          updateSetting(`${fallbackPrefix}_bg_type`, typeStr);
                                                        }
                                                      };
                                                      reader.readAsDataURL(file);
                                                    }
                                                  }}
                                                />
                                              </label>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  updateSetting(imageKey, '');
                                                  if (hasSeparateFallback) updateSetting(`${fallbackPrefix}_image_url`, '');
                                                }}
                                                className="p-2 bg-red-500/80 rounded-lg text-white hover:bg-red-600 transition-colors"
                                                title="Eliminar archivo"
                                              >
                                                <Trash2 size={16} />
                                              </button>
                                            </div>
                                          </div>
                                        ) : (
                                          <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer p-4">
                                            <div className="p-2.5 rounded-full mb-1.5" style={{ backgroundColor: 'var(--primary-accent-light)', color: 'var(--primary-accent)' }}>
                                              <Upload size={18} />
                                            </div>
                                            <span className="text-xs font-bold" style={{ color: 'var(--text-main)' }}>Subir Imagen / Video</span>
                                            <input
                                              type="file"
                                              accept="image/*,video/*"
                                              className="hidden"
                                              onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                  const isVideo = file.type.startsWith('video/');
                                                  const reader = new FileReader();
                                                  reader.onload = (ev) => {
                                                    const result = ev.target?.result as string;
                                                    const typeStr = isVideo ? 'video' : 'image';
                                                    updateSetting(imageKey, result);
                                                    updateSetting(bgTypeKey, typeStr);
                                                    if (hasSeparateFallback) {
                                                      updateSetting(`${fallbackPrefix}_image_url`, result);
                                                      updateSetting(`${fallbackPrefix}_bg_type`, typeStr);
                                                    }
                                                  };
                                                  reader.readAsDataURL(file);
                                                }
                                              }}
                                            />
                                          </label>
                                        )}
                                      </div>
                                    </div>

                                    {/* CONTROLES IZQUIERDA: ESTILO, REDONDEZ, GLASS */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end pt-1">
                                      <div>
                                        <StylePickerPopover
                                          label="Estilo"
                                          elementType="box"
                                          eventColors={eventColors.length > 0 ? eventColors : ['#E07A5F', '#F2CC8F', '#52B788', '#E63946', '#0A0A0A', '#1E1B4B']}
                                          eventColorImage={eventColorImage}
                                          styleConfig={{
                                            backgroundColor: (settings[bgTypeKey] === 'gradient' || (hasSeparateFallback && settings[`${fallbackPrefix}_bg_type`] === 'gradient')) && (settings[gradKey] || (hasSeparateFallback && settings[`${fallbackPrefix}_gradient_data`]))
                                              ? (typeof (settings[gradKey] || (hasSeparateFallback ? settings[`${fallbackPrefix}_gradient_data`] : undefined)) === 'string'
                                                  ? (settings[gradKey] || (hasSeparateFallback ? settings[`${fallbackPrefix}_gradient_data`] : undefined))
                                                  : settings[bgColorKey] || (hasSeparateFallback ? settings[`${fallbackPrefix}_bg_color`] : undefined) || defaultPanelBg)
                                              : (settings[bgColorKey] || (hasSeparateFallback ? settings[`${fallbackPrefix}_bg_color`] : undefined) || defaultPanelBg),
                                            borderWidth: settings[`${prefix}_border_width`] ?? (hasSeparateFallback ? settings[`${fallbackPrefix}_border_width`] : undefined) ?? 0,
                                            borderStyle: settings[`${prefix}_border_style`] || (hasSeparateFallback ? settings[`${fallbackPrefix}_border_style`] : undefined) || 'solid',
                                            borderColor: settings[`${prefix}_border_color`] || (hasSeparateFallback ? settings[`${fallbackPrefix}_border_color`] : undefined) || '#E07A5F',
                                            borderRadius: settings[`${prefix}_border_radius`] ?? (hasSeparateFallback ? settings[`${fallbackPrefix}_border_radius`] : undefined) ?? defaultPanelRadius,
                                            shadowColor: settings[`${prefix}_shadow_color`] || (hasSeparateFallback ? settings[`${fallbackPrefix}_shadow_color`] : undefined) || '#000000',
                                            shadowBlur: settings[`${prefix}_shadow_blur`] ?? (hasSeparateFallback ? settings[`${fallbackPrefix}_shadow_blur`] : undefined) ?? 0,
                                            shadowOffsetX: settings[`${prefix}_shadow_offset_x`] ?? (hasSeparateFallback ? settings[`${fallbackPrefix}_shadow_offset_x`] : undefined) ?? 0,
                                            shadowOffsetY: settings[`${prefix}_shadow_offset_y`] ?? (hasSeparateFallback ? settings[`${fallbackPrefix}_shadow_offset_y`] : undefined) ?? 0,
                                          }}
                                          onChange={(updated: any) => {
                                            const selectedColor = updated.backgroundColor || updated.fillColor;
                                            const selectedGradient = updated.fillGradient;

                                            if (updated.fillType === 'gradient' && selectedGradient) {
                                              updateSetting(bgTypeKey, 'gradient');
                                              updateSetting(gradKey, selectedGradient);
                                              if (hasSeparateFallback) {
                                                updateSetting(`${fallbackPrefix}_bg_type`, 'gradient');
                                                updateSetting(`${fallbackPrefix}_gradient_data`, selectedGradient);
                                              }
                                            } else if (selectedColor) {
                                              if (typeof selectedColor === 'string' && selectedColor.includes('gradient')) {
                                                updateSetting(bgTypeKey, 'gradient');
                                                updateSetting(gradKey, selectedColor);
                                                if (hasSeparateFallback) {
                                                  updateSetting(`${fallbackPrefix}_bg_type`, 'gradient');
                                                  updateSetting(`${fallbackPrefix}_gradient_data`, selectedColor);
                                                }
                                              } else {
                                                updateSetting(bgTypeKey, 'color');
                                                updateSetting(bgColorKey, selectedColor);
                                                if (hasSeparateFallback) {
                                                  updateSetting(`${fallbackPrefix}_bg_type`, 'color');
                                                  updateSetting(`${fallbackPrefix}_bg_color`, selectedColor);
                                                }
                                              }
                                            }

                                            const syncField = (field: string, value: any) => {
                                              if (value === undefined) return;
                                              updateSetting(`${prefix}_${field}`, value);
                                              if (hasSeparateFallback) updateSetting(`${fallbackPrefix}_${field}`, value);
                                            };

                                            syncField('border_width', updated.borderWidth);
                                            syncField('border_style', updated.borderStyle);
                                            syncField('border_color', updated.borderColor);
                                            syncField('border_radius', updated.borderRadius);
                                            syncField('shadow_color', updated.shadowColor);
                                            syncField('shadow_blur', updated.shadowBlur);
                                            syncField('shadow_offset_x', updated.shadowOffsetX);
                                            syncField('shadow_offset_y', updated.shadowOffsetY);
                                          }}
                                        />
                                      </div>

                                      <div>
                                        <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Redondez</label>
                                        <div className="flex items-center h-9 rounded-xl border overflow-hidden w-full" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const curr = parseInt(settings[`${prefix}_border_radius`] ?? (hasSeparateFallback ? settings[`${fallbackPrefix}_border_radius`] : undefined) ?? String(defaultPanelRadius));
                                              const nextVal = Math.max(0, curr - 2);
                                              updateSetting(`${prefix}_border_radius`, nextVal);
                                              if (hasSeparateFallback) updateSetting(`${fallbackPrefix}_border_radius`, nextVal);
                                            }}
                                            className="w-8 h-full flex items-center justify-center border-r shrink-0 cursor-pointer"
                                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                                          >
                                            <Minus size={12} />
                                          </button>
                                          <div className="flex-1 flex items-center justify-center px-1">
                                            <input
                                              type="number"
                                              min={0}
                                              max={50}
                                              value={settings[`${prefix}_border_radius`] ?? (hasSeparateFallback ? settings[`${fallbackPrefix}_border_radius`] : undefined) ?? defaultPanelRadius}
                                              onChange={(e) => {
                                                const nextVal = parseInt(e.target.value) || 0;
                                                updateSetting(`${prefix}_border_radius`, nextVal);
                                                if (hasSeparateFallback) updateSetting(`${fallbackPrefix}_border_radius`, nextVal);
                                              }}
                                              className="w-full h-full text-center bg-transparent outline-none font-bold text-xs"
                                              style={{ color: 'var(--text-main)' }}
                                            />
                                            <span className="text-xs font-extrabold opacity-60 ml-0.5 select-none" style={{ color: 'var(--text-muted)' }}>px</span>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const curr = parseInt(settings[`${prefix}_border_radius`] ?? (hasSeparateFallback ? settings[`${fallbackPrefix}_border_radius`] : undefined) ?? String(defaultPanelRadius));
                                              const nextVal = Math.min(50, curr + 2);
                                              updateSetting(`${prefix}_border_radius`, nextVal);
                                              if (hasSeparateFallback) updateSetting(`${fallbackPrefix}_border_radius`, nextVal);
                                            }}
                                            className="w-8 h-full flex items-center justify-center border-l shrink-0 cursor-pointer"
                                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                                          >
                                            <Plus size={12} />
                                          </button>
                                        </div>
                                      </div>

                                      {/* Glass / Cristal */}
                                      <div>
                                        <div className="flex items-center justify-between mb-1">
                                          <label className="block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                                            Glass (Blur)
                                          </label>
                                          <label className="relative flex items-center cursor-pointer shrink-0 select-none">
                                            <input
                                              type="checkbox"
                                              checked={currentGlassEnabled}
                                              onChange={(e) => {
                                                updateSetting(`${prefix}_glass_enabled`, e.target.checked);
                                                if (hasSeparateFallback) updateSetting(`${fallbackPrefix}_glass_enabled`, e.target.checked);
                                              }}
                                              className="sr-only peer"
                                            />
                                            <div
                                              className="w-4 h-4 rounded border flex items-center justify-center transition-all peer-checked:border-[var(--primary-accent)] peer-checked:bg-[var(--primary-accent)]"
                                              style={{
                                                borderColor: currentGlassEnabled ? 'var(--primary-accent)' : 'var(--border-color)',
                                                backgroundColor: currentGlassEnabled ? 'var(--primary-accent)' : 'var(--bg-card)',
                                              }}
                                            >
                                              {currentGlassEnabled && (
                                                <Check size={11} className="text-white stroke-[3]" />
                                              )}
                                            </div>
                                          </label>
                                        </div>

                                        <div
                                          className={`flex items-center h-9 rounded-xl border px-3 transition-opacity ${
                                            !currentGlassEnabled ? 'opacity-40 pointer-events-none' : ''
                                          }`}
                                          style={{
                                            backgroundColor: 'var(--bg-app)',
                                            borderColor: 'var(--border-color)',
                                          }}
                                        >
                                          <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            step="1"
                                            value={settings[`${prefix}_bg_opacity`] ?? (hasSeparateFallback ? settings[`${fallbackPrefix}_bg_opacity`] : undefined) ?? defaultPanelOpacity}
                                            onChange={(e) => {
                                              const nextVal = parseInt(e.target.value);
                                              updateSetting(`${prefix}_bg_opacity`, nextVal);
                                              if (hasSeparateFallback) updateSetting(`${fallbackPrefix}_bg_opacity`, nextVal);
                                            }}
                                            className="w-full accent-[var(--primary-accent)] cursor-pointer h-1.5 bg-gray-300 dark:bg-gray-700 rounded-lg appearance-none"
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* COLUMNA DERECHA: BOTONES (NORMAL / SOBRE) */}
                              <div className="rounded-2xl p-3 border space-y-3 shadow-sm flex flex-col justify-between" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                <div>
                                  <div className="pb-2 border-b flex flex-wrap items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                    <div className="flex items-center gap-2">
                                      <MousePointerClick size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                      <div className="flex flex-col leading-tight">
                                        <h3 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-main)' }}>
                                          Botones ({buttonTarget === 'barra' ? 'Barra' : 'Mensaje'} · {buttonState === 'hover' ? 'Sobre' : 'Normal'})
                                        </h3>
                                        <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                          {buttonTarget === 'barra' ? 'Botones de la barra de cámara' : 'Botones de contenedores de mensaje'}
                                        </span>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                      {/* PESTAÑAS MENSAJE / BARRA */}
                                      <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                        {[
                                          { id: 'mensaje', label: 'Mensaje' },
                                          { id: 'barra', label: 'Barra' },
                                        ].map((bTarget) => {
                                          const isBTargetActive = buttonTarget === bTarget.id;
                                          return (
                                            <button
                                              key={bTarget.id}
                                              type="button"
                                              onClick={() => {
                                                setButtonTarget(bTarget.id as any);
                                                if (bTarget.id === 'barra') {
                                                  setPreviewView('camera');
                                                } else if (previewView === 'camera') {
                                                  setPreviewView('welcome');
                                                }
                                              }}
                                              className="botab-item"
                                              style={{
                                                backgroundColor: isBTargetActive ? 'var(--primary-accent)' : 'transparent',
                                                color: isBTargetActive ? '#ffffff' : 'var(--text-muted)',
                                              }}
                                            >
                                              {bTarget.label}
                                            </button>
                                          );
                                        })}
                                      </div>

                                      {/* PESTAÑAS NORMAL / SOBRE */}
                                      <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                        {[
                                          { id: 'normal', label: 'Normal' },
                                          { id: 'hover', label: 'Sobre' },
                                        ].map((modeItem) => {
                                          const isModeActive = buttonState === modeItem.id;
                                          return (
                                            <button
                                              key={modeItem.id}
                                              type="button"
                                              onClick={() => setButtonState(modeItem.id as any)}
                                              className="botab-item"
                                              style={{
                                                backgroundColor: isModeActive ? 'var(--primary-accent)' : 'transparent',
                                                color: isModeActive ? '#ffffff' : 'var(--text-muted)',
                                              }}
                                            >
                                              {modeItem.label}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="space-y-3 pt-2">
                                    {/* SUBIR IMAGEN / VIDEO DEL BOTÓN */}
                                    <div className="space-y-1.5">
                                      <div className="flex items-center justify-between">
                                        <label className="block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                                          Imagen / Video ({buttonState === 'hover' ? 'Sobre' : 'Normal'})
                                        </label>
                                        <div className="flex items-center gap-3">
                                          <label className="flex items-center gap-1 text-[10px] font-bold cursor-pointer select-none" style={{ color: 'var(--text-muted)' }} title="Rotar orientación de video 90° en el botón">
                                            <input
                                              type="checkbox"
                                              checked={buttonVideoRotate}
                                              onChange={(e) => updateSetting(buttonVideoRotateKey, e.target.checked)}
                                              className="rounded border-gray-400 focus:ring-0 h-3 w-3 cursor-pointer"
                                              style={{ accentColor: 'var(--primary-accent)' }}
                                            />
                                            <span>Rotar</span>
                                          </label>
                                          <label className="flex items-center gap-1 text-[10px] font-bold cursor-pointer select-none" style={{ color: 'var(--text-muted)' }} title="Habilitar o deshabilitar el uso de la imagen/video en el botón">
                                            <input
                                              type="checkbox"
                                              checked={buttonUseMedia}
                                              onChange={(e) => updateSetting(buttonUseMediaKey, e.target.checked)}
                                              className="rounded border-gray-400 focus:ring-0 h-3 w-3 cursor-pointer"
                                              style={{ accentColor: 'var(--primary-accent)' }}
                                            />
                                            <span>Utilizar</span>
                                          </label>
                                        </div>
                                      </div>
                                      
                                      <div
                                        className="border-2 border-dashed rounded-2xl p-2 text-center flex flex-col items-center justify-center transition-all relative overflow-hidden group h-[120px] min-h-[120px]"
                                        style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                                      >
                                        {buttonImageUrl ? (
                                          <div className="relative w-full h-full rounded-xl overflow-hidden group bg-black/40 flex items-center justify-center">
                                            {buttonBgType === 'video' || String(buttonImageUrl).startsWith('data:video') || String(buttonImageUrl).match(/\.(mp4|webm|ogg)$/i) ? (
                                              <video
                                                src={buttonImageUrl}
                                                autoPlay
                                                loop
                                                muted
                                                playsInline
                                                className="w-full h-full object-contain"
                                              />
                                            ) : (
                                              <img
                                                src={buttonImageUrl}
                                                alt="Imagen del botón"
                                                className="w-full h-full object-contain"
                                              />
                                            )}
                                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                              <label className="p-2 bg-white/20 rounded-lg text-white hover:bg-white/40 cursor-pointer transition-colors" title="Cambiar archivo">
                                                <Upload size={16} />
                                                <input
                                                  type="file"
                                                  accept="image/*,video/*"
                                                  className="hidden"
                                                  onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) {
                                                      const isVideo = file.type.startsWith('video/');
                                                      const reader = new FileReader();
                                                      reader.onload = (ev) => {
                                                        updateSetting(buttonImageKey, ev.target?.result);
                                                        updateSetting(buttonBgTypeKey, isVideo ? 'video' : 'image');
                                                      };
                                                      reader.readAsDataURL(file);
                                                    }
                                                  }}
                                                />
                                              </label>
                                              <button
                                                type="button"
                                                onClick={() => updateSetting(buttonImageKey, '')}
                                                className="p-2 bg-red-500/80 rounded-lg text-white hover:bg-red-600 transition-colors"
                                                title="Eliminar archivo"
                                              >
                                                <Trash2 size={16} />
                                              </button>
                                            </div>
                                          </div>
                                        ) : (
                                          <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer p-4">
                                            <div className="p-2.5 rounded-full mb-1.5" style={{ backgroundColor: 'var(--primary-accent-light)', color: 'var(--primary-accent)' }}>
                                              <Upload size={18} />
                                            </div>
                                            <span className="text-xs font-bold" style={{ color: 'var(--text-main)' }}>Subir Imagen / Video</span>
                                            <span className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>PNG, JPG, MP4 o WEBM</span>
                                            <input
                                              type="file"
                                              accept="image/*,video/*"
                                              className="hidden"
                                              onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                  const isVideo = file.type.startsWith('video/');
                                                  const reader = new FileReader();
                                                  reader.onload = (ev) => {
                                                    updateSetting(buttonImageKey, ev.target?.result);
                                                    updateSetting(buttonBgTypeKey, isVideo ? 'video' : 'image');
                                                  };
                                                  reader.readAsDataURL(file);
                                                }
                                              }}
                                            />
                                          </label>
                                        )}
                                      </div>
                                    </div>

                                    {/* CONTROLES DERECHA: ESTILO, REDONDEZ, GLASS */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end pt-1">
                                      {/* Estilo */}
                                      <div>
                                        <StylePickerPopover
                                          label={`Estilo (${buttonState === 'hover' ? 'Sobre' : 'Normal'})`}
                                          elementType="box"
                                          eventColors={eventColors.length > 0 ? eventColors : ['#E07A5F', '#F2CC8F', '#52B788', '#E63946', '#0A0A0A', '#1E1B4B']}
                                          eventColorImage={eventColorImage}
                                          styleConfig={{
                                            backgroundColor: settings[`${buttonPrefix}_bg_type`] === 'gradient' && settings[`${buttonPrefix}_gradient_data`]
                                              ? (typeof settings[`${buttonPrefix}_gradient_data`] === 'string' ? settings[`${buttonPrefix}_gradient_data`] : settings[`${buttonPrefix}_bg_color`] || settings.global_button_bg || '#6366F1')
                                              : (settings[`${buttonPrefix}_bg_color`] || (buttonState === 'hover' ? (settings.global_button_hover_bg || settings.global_button_bg) : settings.global_button_bg) || '#6366F1'),
                                            borderWidth: settings[`${buttonPrefix}_border_width`] ?? 0,
                                            borderStyle: settings[`${buttonPrefix}_border_style`] || 'solid',
                                            borderColor: settings[`${buttonPrefix}_border_color`] || (buttonState === 'hover' ? (settings.global_button_hover_bg || settings.global_button_bg) : settings.global_button_bg) || '#6366F1',
                                            borderRadius: settings[`${buttonPrefix}_border_radius`] ?? settings.global_button_radius ?? 12,
                                            shadowColor: settings[`${buttonPrefix}_shadow_color`] || '#000000',
                                            shadowBlur: settings[`${buttonPrefix}_shadow_blur`] ?? 0,
                                            shadowOffsetX: settings[`${buttonPrefix}_shadow_offset_x`] ?? 0,
                                            shadowOffsetY: settings[`${buttonPrefix}_shadow_offset_y`] ?? 0,
                                          }}
                                          onChange={(updated) => {
                                            const prefix = buttonPrefix;
                                            const bgPrefix = `${prefix}_bg`;
                                            const gradKey = `${prefix}_gradient_data`;

                                            const selectedColor = updated.backgroundColor || updated.fillColor;
                                            const selectedGradient = updated.fillGradient;

                                            if (updated.fillType === 'gradient' && selectedGradient) {
                                              updateSetting(`${bgPrefix}_type`, 'gradient');
                                              updateSetting(gradKey, selectedGradient);
                                            } else if (selectedColor) {
                                              if (typeof selectedColor === 'string' && selectedColor.includes('gradient')) {
                                                updateSetting(`${bgPrefix}_type`, 'gradient');
                                                updateSetting(gradKey, selectedColor);
                                              } else {
                                                updateSetting(`${bgPrefix}_type`, 'color');
                                                updateSetting(`${bgPrefix}_color`, selectedColor);
                                              }
                                            }

                                            if (updated.borderWidth !== undefined) updateSetting(`${prefix}_border_width`, updated.borderWidth);
                                            if (updated.borderStyle !== undefined) updateSetting(`${prefix}_border_style`, updated.borderStyle);
                                            if (updated.borderColor !== undefined) updateSetting(`${prefix}_border_color`, updated.borderColor);
                                            if (updated.borderRadius !== undefined) updateSetting(`${prefix}_border_radius`, updated.borderRadius);
                                            if (updated.shadowColor !== undefined) updateSetting(`${prefix}_shadow_color`, updated.shadowColor);
                                            if (updated.shadowBlur !== undefined) updateSetting(`${prefix}_shadow_blur`, updated.shadowBlur);
                                            if (updated.shadowOffsetX !== undefined) updateSetting(`${prefix}_shadow_offset_x`, updated.shadowOffsetX);
                                            if (updated.shadowOffsetY !== undefined) updateSetting(`${prefix}_shadow_offset_y`, updated.shadowOffsetY);
                                          }}
                                        />
                                      </div>

                                      {/* Redondez */}
                                      <div>
                                        <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                          Redondez
                                        </label>
                                        <div
                                          className="flex items-center h-9 rounded-xl border overflow-hidden transition-all focus-within:ring-1 focus-within:ring-[var(--primary-accent)] w-full shadow-2xs"
                                          style={{
                                            backgroundColor: 'var(--bg-app)',
                                            borderColor: 'var(--border-color)',
                                          }}
                                        >
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const key = `${buttonPrefix}_border_radius`;
                                              const curr = parseInt(settings[key] ?? '12');
                                              const nextVal = Math.max(0, curr - 2);
                                              updateSetting(key, nextVal);
                                            }}
                                            className="w-8 h-full flex items-center justify-center border-r hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                            style={{
                                              backgroundColor: 'var(--bg-card)',
                                              borderColor: 'var(--border-color)',
                                              color: 'var(--primary-accent)',
                                            }}
                                            title="Disminuir redondez"
                                          >
                                            <Minus size={12} />
                                          </button>

                                          <div className="flex-1 flex items-center justify-center px-1">
                                            <input
                                              type="number"
                                              min={0}
                                              max={100}
                                              value={settings[`${buttonPrefix}_border_radius`] ?? 12}
                                              onChange={(e) => {
                                                const key = `${buttonPrefix}_border_radius`;
                                                updateSetting(key, parseInt(e.target.value) || 0);
                                              }}
                                              className="w-full h-full text-center bg-transparent outline-none font-bold text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                              style={{ color: 'var(--text-main)' }}
                                            />
                                            <span className="text-xs font-extrabold opacity-60 ml-0.5 select-none" style={{ color: 'var(--text-muted)' }}>
                                              px
                                            </span>
                                          </div>

                                          <button
                                            type="button"
                                            onClick={() => {
                                              const key = `${buttonPrefix}_border_radius`;
                                              const curr = parseInt(settings[key] ?? '12');
                                              const nextVal = Math.min(100, curr + 2);
                                              updateSetting(key, nextVal);
                                            }}
                                            className="w-8 h-full flex items-center justify-center border-l hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                            style={{
                                              backgroundColor: 'var(--bg-card)',
                                              borderColor: 'var(--border-color)',
                                              color: 'var(--primary-accent)',
                                            }}
                                            title="Aumentar redondez"
                                          >
                                            <Plus size={12} />
                                          </button>
                                        </div>
                                      </div>

                                      {/* Glass */}
                                      <div>
                                        <div className="flex items-center justify-between mb-1">
                                          <label className="block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                                            Glass ({settings[`${buttonPrefix}_bg_opacity`] ?? 100}%)
                                          </label>
                                          <label className="relative flex items-center cursor-pointer shrink-0 select-none">
                                            <input
                                              type="checkbox"
                                              checked={settings[`${buttonPrefix}_glass_enabled`] ?? true}
                                              onChange={(e) => {
                                                const key = `${buttonPrefix}_glass_enabled`;
                                                updateSetting(key, e.target.checked);
                                              }}
                                              className="sr-only peer"
                                            />
                                            <div
                                              className="w-4 h-4 rounded border flex items-center justify-center transition-all peer-checked:border-[var(--primary-accent)] peer-checked:bg-[var(--primary-accent)]"
                                              style={{
                                                borderColor: (settings[`${buttonPrefix}_glass_enabled`] ?? true) ? 'var(--primary-accent)' : 'var(--border-color)',
                                                backgroundColor: (settings[`${buttonPrefix}_glass_enabled`] ?? true) ? 'var(--primary-accent)' : 'var(--bg-card)',
                                              }}
                                            >
                                              {(settings[`${buttonPrefix}_glass_enabled`] ?? true) && (
                                                <Check size={11} className="text-white stroke-[3]" />
                                              )}
                                            </div>
                                          </label>
                                        </div>

                                        <div
                                          className={`flex items-center h-9 rounded-xl border px-3 transition-opacity ${
                                            !(settings[`${buttonPrefix}_glass_enabled`] ?? true) ? 'opacity-40 pointer-events-none' : ''
                                          }`}
                                          style={{
                                            backgroundColor: 'var(--bg-app)',
                                            borderColor: 'var(--border-color)',
                                          }}
                                        >
                                          <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            step="1"
                                            value={settings[`${buttonPrefix}_bg_opacity`] ?? 100}
                                            onChange={(e) => {
                                              const key = `${buttonPrefix}_bg_opacity`;
                                              updateSetting(key, parseInt(e.target.value));
                                            }}
                                            className="w-full h-1.5 rounded-lg cursor-pointer"
                                            style={{
                                              accentColor: 'var(--primary-accent)',
                                            }}
                                            title="Opacidad del vidrio"
                                            disabled={!(settings[`${buttonPrefix}_glass_enabled`] ?? true)}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* LOGOS EN BIENVENIDA (CONFIGURACIÓN DE LOGO DEL EVENTO Y LOGO DEL PARTNER) */}

                        {generalSubTab === 'logos' && (() => {
                          const displayEventLogo = settings.event_logo_url || eventData?.logo_url || (eventData?.logo ? `/storage/${eventData.logo}` : null);
                          const displayPartnerLogo = settings.project_logo_precarga_url || settings.partner_logo_precarga_url || settings.partner_logo_url || eventData?.partner_logo_url || eventData?.partner?.logo_url || "/dinvited.png";
                          const activeState = (['welcome', 'gps', 'registro', 'camera', 'gallery'].includes(previewView) ? previewView : logoActiveScreen) as 'welcome' | 'gps' | 'registro' | 'camera' | 'gallery';
                          const stateLabels: Record<string, string> = { welcome: 'Bienvenida', gps: 'GPS', registro: 'Registro', camera: 'Cámara', gallery: 'Galería' };

                          const getSettingVal = (type: 'event' | 'partner', field: string, defaultVal: any) => {
                            const key = `${type}_logo_${activeState}_${field}`;
                            if (settings[key] !== undefined) return settings[key];
                            if (activeState !== 'welcome') {
                              const welcomeKey = `${type}_logo_welcome_${field}`;
                              if (settings[welcomeKey] !== undefined) return settings[welcomeKey];
                            }
                            return defaultVal;
                          };
                          const updateLogoSetting = (type: 'event' | 'partner', field: string, value: any) => {
                            updateSetting(`${type}_logo_${activeState}_${field}`, value);
                          };

                          const eventV = getSettingVal('event', 'position_v', 'top');
                          const eventH = getSettingVal('event', 'position_h', 'center');
                          const eventSize = getSettingVal('event', 'size', 60);
                          const eventUnit = getSettingVal('event', 'unit', 'px');

                          const partnerV = getSettingVal('partner', 'position_v', 'bottom');
                          const partnerH = getSettingVal('partner', 'position_h', 'center');
                          const partnerSize = getSettingVal('partner', 'size', 40);
                          const partnerUnit = getSettingVal('partner', 'unit', 'px');

                          const eventShowKey = `event_logo_show_${activeState}`;
                          const partnerShowKey = `partner_logo_show_${activeState}`;

                          const eventShow = settings[eventShowKey] ?? (activeState !== 'welcome' ? (settings['event_logo_show_welcome'] ?? true) : true);
                          const partnerShow = settings[partnerShowKey] ?? (activeState !== 'welcome' ? (settings['partner_logo_show_welcome'] ?? true) : true);

                          return (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                              {/* COLUMNA 1: LOGO DEL EVENTO */}
                              <div className="rounded-2xl p-4 border shadow-sm flex flex-col justify-between" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                <div>
                                  <div className="pb-2 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                    <div className="flex items-center gap-2">
                                      <ImageIcon size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                      <div className="flex flex-col leading-tight">
                                        <h3 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-main)' }}>
                                          <span>Logo del Evento</span>
                                          <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase text-white shadow-2xs" style={{ backgroundColor: 'var(--primary-accent)' }}>
                                            {stateLabels[activeState]}
                                          </span>
                                        </h3>
                                        <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                          Configurando la pantalla de {stateLabels[activeState]}
                                        </span>
                                      </div>
                                    </div>

                                    {/* VISIBILIDAD DE LOGO EVENTO EN BIENVENIDA */}
                                    <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                      {[
                                        { id: 'welcome', label: 'Bienvenida', key: 'event_logo_show_welcome' },
                                        { id: 'gps', label: 'GPS', key: 'event_logo_show_gps' },
                                        { id: 'registro', label: 'Registro', key: 'event_logo_show_registro' },
                                        { id: 'camera', label: 'Cámara', key: 'event_logo_show_camera' },
                                        { id: 'gallery', label: 'Galería', key: 'event_logo_show_gallery' },
                                      ].map((screen) => {
                                        const isSelected = activeState === screen.id;
                                        const isVis = settings[screen.key] ?? (screen.id !== 'welcome' ? (settings['event_logo_show_welcome'] ?? true) : true);
                                        return (
                                          <div
                                            key={screen.id}
                                            onClick={() => {
                                              setLogoActiveScreen(screen.id as any);
                                              setPreviewView(screen.id);
                                            }}
                                            className="botab-item select-none cursor-pointer"
                                            style={{
                                              backgroundColor: isSelected ? 'var(--primary-accent)' : 'transparent',
                                              color: isSelected ? '#ffffff' : 'var(--text-muted)',
                                            }}
                                          >
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                updateSetting(screen.key, !isVis);
                                              }}
                                              className="flex items-center justify-center transition-all cursor-pointer opacity-90 hover:opacity-100 mr-0.5"
                                              style={{
                                                color: isSelected ? '#ffffff' : isVis ? 'var(--primary-accent)' : 'var(--text-muted)',
                                              }}
                                              title={isVis ? `Visible en ${screen.label}` : `Oculto en ${screen.label}`}
                                            >
                                              {isVis ? <Check size={12} className="stroke-[3]" /> : <EyeOff size={11} className="opacity-40" />}
                                            </button>
                                            <span>{screen.label}</span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* GRID INTERNO: IZQ = VISTA PREVIA, DER = CONTROLES */}
                                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3">
                                    {/* VISTA PREVIA LOGO EVENTO */}
                                    <div className="md:col-span-4 flex flex-col items-center justify-center">
                                      <div
                                        className="relative w-full h-full min-h-[140px] rounded-xl border overflow-hidden flex flex-col items-center justify-center p-3"
                                        style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                                      >
                                        {displayEventLogo ? (
                                          <div className="relative w-full h-full flex flex-col items-center justify-center">
                                            <img src={displayEventLogo} alt="Logo Evento" className="max-h-24 max-w-full object-contain drop-shadow-md" />
                                          </div>
                                        ) : (
                                          <div className="flex flex-col items-center justify-center text-center p-2">
                                            <ImageIcon size={20} className="opacity-40 mb-1" style={{ color: 'var(--text-muted)' }} />
                                            <span className="text-xs font-bold opacity-75" style={{ color: 'var(--text-main)' }}>
                                              Sin logo registrado
                                            </span>
                                            <span className="text-[10px] opacity-60 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                              El evento en BD no tiene un logo cargado
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    {/* CONTROLES LOGO EVENTO */}
                                    <div className="md:col-span-8 space-y-2.5">
                                      <div className="grid grid-cols-2 gap-2">
                                        {/* Alineación Vertical */}
                                        <div>
                                          <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                            Alineación Vertical
                                          </label>
                                          <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                            {[
                                              { id: 'top', label: 'Arriba', icon: AlignVerticalJustifyStart },
                                              { id: 'center', label: 'Centro', icon: AlignVerticalJustifyCenter },
                                              { id: 'bottom', label: 'Abajo', icon: AlignVerticalJustifyEnd },
                                            ].map((pos) => {
                                              const Icon = pos.icon;
                                              const isActive = eventV === pos.id;
                                              const isDisabled = partnerShow && partnerV === pos.id && partnerH === eventH;
                                              return (
                                                <button
                                                  key={pos.id}
                                                  type="button"
                                                  disabled={isDisabled}
                                                  onClick={() => updateLogoSetting('event', 'position_v', pos.id)}
                                                  className="botab-item flex-1"
                                                  style={{
                                                    backgroundColor: isActive ? 'var(--primary-accent)' : 'transparent',
                                                    color: isActive ? '#ffffff' : 'var(--text-muted)',
                                                    opacity: isDisabled ? 0.35 : 1,
                                                    cursor: isDisabled ? 'not-allowed' : 'pointer',
                                                  }}
                                                  title={isDisabled ? 'Ocupado por el Logo del Partner' : pos.label}
                                                >
                                                  <Icon size={14} />
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </div>

                                        {/* Alineación Horizontal */}
                                        <div>
                                          <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                            Alineación Horizontal
                                          </label>
                                          <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                            {[
                                              { id: 'left', label: 'Izquierda', icon: AlignLeft },
                                              { id: 'center', label: 'Centro', icon: AlignCenter },
                                              { id: 'right', label: 'Derecha', icon: AlignRight },
                                            ].map((pos) => {
                                              const Icon = pos.icon;
                                              const isActive = eventH === pos.id;
                                              const isDisabled = partnerShow && partnerH === pos.id && partnerV === eventV;
                                              return (
                                                <button
                                                  key={pos.id}
                                                  type="button"
                                                  disabled={isDisabled}
                                                  onClick={() => updateLogoSetting('event', 'position_h', pos.id)}
                                                  className="botab-item flex-1"
                                                  style={{
                                                    backgroundColor: isActive ? 'var(--primary-accent)' : 'transparent',
                                                    color: isActive ? '#ffffff' : 'var(--text-muted)',
                                                    opacity: isDisabled ? 0.35 : 1,
                                                    cursor: isDisabled ? 'not-allowed' : 'pointer',
                                                  }}
                                                  title={isDisabled ? 'Ocupado por el Logo del Partner' : pos.label}
                                                >
                                                  <Icon size={14} />
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      </div>

                                      {/* Tamaño / Ancho Máximo */}
                                      <div>
                                        <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                          Tamaño / Ancho Máximo
                                        </label>
                                        <CtrlPixelPorcentage
                                          value={eventSize}
                                          unit={eventUnit}
                                          onChangeValue={(v) => updateLogoSetting('event', 'size', v)}
                                          onChangeUnit={(u) => updateLogoSetting('event', 'unit', u)}
                                          min={10}
                                          max={eventUnit === '%' ? 100 : 300}
                                        />
                                      </div>

                                      {/* Márgenes independientes */}
                                      <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--border-color)' }}>
                                        <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                          Márgenes
                                        </label>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                          {[
                                            { field: 'margin_top', unitField: 'margin_top_unit', label: 'Arriba' },
                                            { field: 'margin_bottom', unitField: 'margin_bottom_unit', label: 'Abajo' },
                                            { field: 'margin_left', unitField: 'margin_left_unit', label: 'Izquierda' },
                                            { field: 'margin_right', unitField: 'margin_right_unit', label: 'Derecha' },
                                          ].map((m) => {
                                            const val = getSettingVal('event', m.field, 0);
                                            const currentUnit = getSettingVal('event', m.unitField, getSettingVal('event', 'margin_unit', 'px'));
                                            return (
                                              <div key={m.field} className="flex flex-col gap-0.5">
                                                <span className="text-[9px] font-bold" style={{ color: 'var(--text-muted)' }}>{m.label}</span>
                                                <CtrlPixelPorcentage
                                                  value={val}
                                                  unit={currentUnit}
                                                  onChangeValue={(v) => updateLogoSetting('event', m.field, v)}
                                                  onChangeUnit={(u) => updateLogoSetting('event', m.unitField, u)}
                                                  min={-100}
                                                  max={currentUnit === '%' ? 100 : 200}
                                                />
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* COLUMNA 2: LOGO DEL PARTNER / MARCA */}
                              <div className="rounded-2xl p-4 border shadow-sm flex flex-col justify-between" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                <div>
                                  <div className="pb-2 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                    <div className="flex items-center gap-2">
                                      <Smartphone size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                      <div className="flex flex-col leading-tight">
                                        <h3 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-main)' }}>
                                          <span>Logo del Partner</span>
                                          <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase text-white shadow-2xs" style={{ backgroundColor: 'var(--primary-accent)' }}>
                                            {stateLabels[activeState]}
                                          </span>
                                        </h3>
                                        <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                          Configurando la pantalla de {stateLabels[activeState]}
                                        </span>
                                      </div>
                                    </div>

                                    {/* VISIBILIDAD DE LOGO PARTNER EN BIENVENIDA */}
                                    <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                      {[
                                        { id: 'welcome', label: 'Bienvenida', key: 'partner_logo_show_welcome' },
                                        { id: 'gps', label: 'GPS', key: 'partner_logo_show_gps' },
                                        { id: 'registro', label: 'Registro', key: 'partner_logo_show_registro' },
                                        { id: 'camera', label: 'Cámara', key: 'partner_logo_show_camera' },
                                        { id: 'gallery', label: 'Galería', key: 'partner_logo_show_gallery' },
                                      ].map((screen) => {
                                        const isSelected = activeState === screen.id;
                                        const isVis = settings[screen.key] ?? (screen.id !== 'welcome' ? (settings['partner_logo_show_welcome'] ?? true) : true);
                                        return (
                                          <div
                                            key={screen.id}
                                            onClick={() => {
                                              setLogoActiveScreen(screen.id as any);
                                              setPreviewView(screen.id);
                                            }}
                                            className="botab-item select-none cursor-pointer"
                                            style={{
                                              backgroundColor: isSelected ? 'var(--primary-accent)' : 'transparent',
                                              color: isSelected ? '#ffffff' : 'var(--text-muted)',
                                            }}
                                          >
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                updateSetting(screen.key, !isVis);
                                              }}
                                              className="flex items-center justify-center transition-all cursor-pointer opacity-90 hover:opacity-100 mr-0.5"
                                              style={{
                                                color: isSelected ? '#ffffff' : isVis ? 'var(--primary-accent)' : 'var(--text-muted)',
                                              }}
                                              title={isVis ? `Visible en ${screen.label}` : `Oculto en ${screen.label}`}
                                            >
                                              {isVis ? <Check size={12} className="stroke-[3]" /> : <EyeOff size={11} className="opacity-40" />}
                                            </button>
                                            <span>{screen.label}</span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* GRID INTERNO: IZQ = VISTA PREVIA PARTNER, DER = CONTROLES PARTNER */}
                                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3">
                                    {/* VISTA PREVIA LOGO PARTNER */}
                                    <div className="md:col-span-4 flex flex-col items-center justify-center">
                                      <div
                                        className="relative w-full h-full min-h-[140px] rounded-xl border overflow-hidden flex flex-col items-center justify-center p-3"
                                        style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                                      >
                                        {displayPartnerLogo ? (
                                          <div className="relative w-full h-full flex flex-col items-center justify-center">
                                            <img src={displayPartnerLogo} alt="Logo Partner" className="max-h-24 max-w-full object-contain drop-shadow-md" />
                                          </div>
                                        ) : (
                                          <div className="flex flex-col items-center justify-center text-center p-2">
                                            <Smartphone size={20} className="opacity-40 mb-1" style={{ color: 'var(--text-muted)' }} />
                                            <span className="text-xs font-bold opacity-75" style={{ color: 'var(--text-main)' }}>
                                              Sin logo partner registrado
                                            </span>
                                            <span className="text-[10px] opacity-60 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                              El evento en BD no tiene un partner asignado
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    {/* CONTROLES LOGO PARTNER */}
                                    <div className="md:col-span-8 space-y-2.5">
                                      <div className="grid grid-cols-2 gap-2">
                                        {/* Alineación Vertical Partner */}
                                        <div>
                                          <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                            Alineación Vertical
                                          </label>
                                          <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                            {[
                                              { id: 'top', label: 'Arriba', icon: AlignVerticalJustifyStart },
                                              { id: 'center', label: 'Centro', icon: AlignVerticalJustifyCenter },
                                              { id: 'bottom', label: 'Abajo', icon: AlignVerticalJustifyEnd },
                                            ].map((pos) => {
                                              const Icon = pos.icon;
                                              const isActive = partnerV === pos.id;
                                              const isDisabled = eventShow && eventV === pos.id && eventH === partnerH;
                                              return (
                                                <button
                                                  key={pos.id}
                                                  type="button"
                                                  disabled={isDisabled}
                                                  onClick={() => updateLogoSetting('partner', 'position_v', pos.id)}
                                                  className="botab-item flex-1"
                                                  style={{
                                                    backgroundColor: isActive ? 'var(--primary-accent)' : 'transparent',
                                                    color: isActive ? '#ffffff' : 'var(--text-muted)',
                                                    opacity: isDisabled ? 0.35 : 1,
                                                    cursor: isDisabled ? 'not-allowed' : 'pointer',
                                                  }}
                                                  title={isDisabled ? 'Ocupado por el Logo del Evento' : pos.label}
                                                >
                                                  <Icon size={14} />
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </div>

                                        {/* Alineación Horizontal Partner */}
                                        <div>
                                          <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                            Alineación Horizontal
                                          </label>
                                          <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                            {[
                                              { id: 'left', label: 'Izquierda', icon: AlignLeft },
                                              { id: 'center', label: 'Centro', icon: AlignCenter },
                                              { id: 'right', label: 'Derecha', icon: AlignRight },
                                            ].map((pos) => {
                                              const Icon = pos.icon;
                                              const isActive = partnerH === pos.id;
                                              const isDisabled = eventShow && eventH === pos.id && eventV === partnerV;
                                              return (
                                                <button
                                                  key={pos.id}
                                                  type="button"
                                                  disabled={isDisabled}
                                                  onClick={() => updateLogoSetting('partner', 'position_h', pos.id)}
                                                  className="botab-item flex-1"
                                                  style={{
                                                    backgroundColor: isActive ? 'var(--primary-accent)' : 'transparent',
                                                    color: isActive ? '#ffffff' : 'var(--text-muted)',
                                                    opacity: isDisabled ? 0.35 : 1,
                                                    cursor: isDisabled ? 'not-allowed' : 'pointer',
                                                  }}
                                                  title={isDisabled ? 'Ocupado por el Logo del Evento' : pos.label}
                                                >
                                                  <Icon size={14} />
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      </div>

                                      {/* Tamaño / Ancho Máximo Partner */}
                                      <div>
                                        <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                          Tamaño / Ancho Máximo
                                        </label>
                                        <CtrlPixelPorcentage
                                          value={partnerSize}
                                          unit={partnerUnit}
                                          onChangeValue={(v) => updateLogoSetting('partner', 'size', v)}
                                          onChangeUnit={(u) => updateLogoSetting('partner', 'unit', u)}
                                          min={10}
                                          max={partnerUnit === '%' ? 100 : 300}
                                        />
                                      </div>

                                      {/* Márgenes independientes Partner */}
                                      <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--border-color)' }}>
                                        <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                          Márgenes
                                        </label>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                          {[
                                            { field: 'margin_top', unitField: 'margin_top_unit', label: 'Arriba' },
                                            { field: 'margin_bottom', unitField: 'margin_bottom_unit', label: 'Abajo' },
                                            { field: 'margin_left', unitField: 'margin_left_unit', label: 'Izquierda' },
                                            { field: 'margin_right', unitField: 'margin_right_unit', label: 'Derecha' },
                                          ].map((m) => {
                                            const val = getSettingVal('partner', m.field, 0);
                                            const currentUnit = getSettingVal('partner', m.unitField, getSettingVal('partner', 'margin_unit', 'px'));
                                            return (
                                              <div key={m.field} className="flex flex-col gap-0.5">
                                                <span className="text-[9px] font-bold" style={{ color: 'var(--text-muted)' }}>{m.label}</span>
                                                <CtrlPixelPorcentage
                                                  value={val}
                                                  unit={currentUnit}
                                                  onChangeValue={(v) => updateLogoSetting('partner', m.field, v)}
                                                  onChangeUnit={(u) => updateLogoSetting('partner', m.unitField, u)}
                                                  min={-100}
                                                  max={currentUnit === '%' ? 100 : 200}
                                                />
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* SUB-PESTAÑA INFORMACIÓN BIENVENIDA */}
                  </div>
                )}

                {/* PROGRAMA TAB MIGRADO AL MÓDULO APP MÓVIL (/app-movil) */}
                {false && (
                  <div className="space-y-4">
                    {/* BARRA DE NAVEGACIÓN DE SUB-PESTAÑAS PARA PROGRAMA */}
                    <div className="flex p-1 rounded-xl border gap-1" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                      {[
                        { id: 'fuentes', label: 'Fuente', icon: Type },
                        { id: 'fondos', label: 'Contenedor', icon: Palette },
                        { id: 'logos', label: 'Logos', icon: ImageIcon },
                      ].map((sub) => {
                        const SubIcon = sub.icon;
                        const isSubActive = precargaSubTab === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              setPrecargaSubTab(sub.id as any);
                              setPreviewView('precarga');
                            }}
                            className="flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            style={{
                              backgroundColor: isSubActive ? 'var(--primary-accent-light)' : 'transparent',
                              color: isSubActive ? 'var(--primary-accent)' : 'var(--text-muted)',
                              border: isSubActive ? '1px solid var(--primary-accent)' : '1px solid transparent',
                            }}
                          >
                            <SubIcon size={14} />
                            <span>{sub.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* CONTENIDO INTERNO DE PROGRAMA */}
                    {/* 2.1 SUB-PESTAÑA PRECARGA */}
                    
                      <div className="space-y-4">

                        {/* 2.1.1 SUB-PESTAÑA FUENTES EN PRECARGA */}
                        {precargaSubTab === 'fuentes' && (() => {
                          const partnerEnabled = settings.precarga_show_logo ?? settings.partner_logo_show_precarga ?? true;
                          const activeTarget = precargaTextTarget === 'button' ? 'title' : precargaTextTarget;
                          const isPoweredByDisabled = activeTarget === 'powered_by' && !partnerEnabled;

                          return (
                          <div className="space-y-4">
                            {/* 1. TARJETA SUPERIOR: FUENTES Y TEXTOS (TÍTULO, SUBTÍTULO, GENERAL) */}
                            <div className="rounded-2xl p-4 border space-y-4 shadow-sm" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                              <div className="pb-2 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                <div className="flex items-center gap-2.5">
                                  <Type size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                  <div className="flex flex-col leading-tight">
                                    <h3 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-main)' }}>
                                      Fuentes y Textos
                                    </h3>
                                    <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                      {activeTarget === 'title' ? 'Título Principal' : activeTarget === 'subtitle' ? 'Subtítulo' : 'Contenido'}
                                    </span>
                                  </div>
                                </div>

                                {/* PESTAÑAS TÍTULO / SUBTÍTULO / CONTENIDO EN EL LADO DERECHO */}
                                <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                  {[
                                    { id: 'title', label: 'Título' },
                                    { id: 'subtitle', label: 'Subtítulo' },
                                    { id: 'powered_by', label: 'Contenido' },
                                  ].map((targetItem) => {
                                    const isTargetActive = activeTarget === targetItem.id;
                                    const isPoweredByItem = targetItem.id === 'powered_by';
                                    const isItemDisabled = isPoweredByItem && !partnerEnabled;

                                    return (
                                      <button
                                        key={targetItem.id}
                                        type="button"
                                        onClick={() => setPrecargaTextTarget(targetItem.id as any)}
                                        className="botab-item"
                                        style={{
                                          backgroundColor: isTargetActive ? 'var(--primary-accent)' : 'transparent',
                                          color: isTargetActive ? '#ffffff' : isItemDisabled ? 'var(--text-muted)' : 'var(--text-muted)',
                                          opacity: isItemDisabled ? 0.6 : 1,
                                        }}
                                        title={isItemDisabled ? 'Visibilidad desactivada en la pestaña Logos' : undefined}
                                      >
                                        <span>{targetItem.label}</span>
                                        {isItemDisabled && <EyeOff size={11} className="shrink-0" />}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* ADVERTENCIA DE VISIBILIDAD SI POWERED BY ESTÁ DESACTIVADO */}
                              {isPoweredByDisabled && (
                                <div className="p-2.5 rounded-xl border flex items-center gap-2 text-xs font-bold shadow-2xs" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}>
                                  <EyeOff size={16} className="shrink-0" />
                                  <span>El texto "Powered by" y el Logo están desactivados. Activa el suiche de visibilidad en la pestaña <strong>Logos</strong> para habilitar su edición y visualización.</span>
                                </div>
                              )}

                              {/* CONTROLES DE TEXTO, TIPOGRAFÍA Y ESTILOS */}
                              <div className={`flex flex-col md:flex-row items-stretch md:items-end gap-3 ${isPoweredByDisabled ? 'opacity-50 pointer-events-none' : ''}`}>
                                {/* CAMPO TEXTO / CONTENIDO (Ancho moderado fijo) */}
                                <div className="w-full md:w-52 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    {activeTarget === 'title' ? 'Texto del Título' : activeTarget === 'subtitle' ? 'Texto del Contenido' : 'Texto de Powered by'}
                                  </label>
                                  <input
                                    type="text"
                                    disabled={isPoweredByDisabled}
                                    value={
                                      activeTarget === 'title'
                                        ? (settings.welcome_precarga_text ?? settings.precarga_title ?? 'Cargando')
                                        : activeTarget === 'subtitle'
                                        ? (settings.precarga_subtitle ?? 'Espere por favor')
                                        : (settings.precarga_powered_by_text ?? 'Powered by')
                                    }
                                    onChange={(e) => {
                                      if (activeTarget === 'title') {
                                        updateSetting('welcome_precarga_text', e.target.value);
                                        updateSetting('precarga_title', e.target.value);
                                      } else if (activeTarget === 'subtitle') {
                                        updateSetting('precarga_subtitle', e.target.value);
                                      } else {
                                        updateSetting('precarga_powered_by_text', e.target.value);
                                      }
                                    }}
                                    placeholder={
                                      activeTarget === 'title'
                                        ? 'Ej: Cargando'
                                        : activeTarget === 'subtitle'
                                        ? 'Ej: Espere por favor'
                                        : 'Ej: Powered by'
                                    }
                                    className="w-full h-9 rounded-xl px-3 border outline-none text-xs font-medium"
                                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                  />
                                </div>

                                {/* FUENTE (Toma el ancho mayor flexible) */}
                                <div className="flex-1 min-w-[180px]">
                                  <FontPicker
                                    label="Fuente"
                                    value={
                                      settings[`precarga_${activeTarget}_font_family`] ||
                                      (activeTarget === 'title' ? (settings.global_title_font_family || 'Inter') : (settings.global_text_font_family || 'Inter'))
                                    }
                                    onChange={(f) => updateSetting(`precarga_${activeTarget}_font_family`, f)}
                                  />
                                </div>

                                {/* TAMAÑO (Un poco más ancho) */}
                                <div className="w-full md:w-36 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    Tamaño
                                  </label>
                                  <div
                                    className="flex items-center h-9 rounded-xl border overflow-hidden transition-all focus-within:ring-1 focus-within:ring-[var(--primary-accent)] w-full shadow-2xs"
                                    style={{
                                      backgroundColor: 'var(--bg-app)',
                                      borderColor: 'var(--border-color)',
                                    }}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const defaultSize = activeTarget === 'title' ? 13 : activeTarget === 'subtitle' ? 10 : 8.5;
                                        const curr = parseFloat(settings[`precarga_${activeTarget}_font_size`] || defaultSize.toString());
                                        const nextVal = Math.max(5, curr - 0.5);
                                        updateSetting(`precarga_${activeTarget}_font_size`, nextVal.toString());
                                      }}
                                      className="w-8 h-full flex items-center justify-center border-r hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                      style={{
                                        backgroundColor: 'var(--bg-card)',
                                        borderColor: 'var(--border-color)',
                                        color: 'var(--primary-accent)',
                                      }}
                                      title="Disminuir tamaño"
                                    >
                                      <Minus size={12} />
                                    </button>

                                    <div className="flex-1 flex items-center justify-center px-1">
                                      <input
                                        type="number"
                                        min={5}
                                        max={80}
                                        step={0.5}
                                        value={
                                          settings[`precarga_${activeTarget}_font_size`] ||
                                          (activeTarget === 'title' ? '13' : activeTarget === 'subtitle' ? '10' : '8.5')
                                        }
                                        onChange={(e) => updateSetting(`precarga_${activeTarget}_font_size`, e.target.value)}
                                        className="w-full h-full text-center bg-transparent outline-none font-bold text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                        style={{ color: 'var(--text-main)' }}
                                      />
                                      <span className="text-xs font-extrabold opacity-60 ml-0.5 select-none" style={{ color: 'var(--text-muted)' }}>
                                        px
                                      </span>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        const defaultSize = activeTarget === 'title' ? 13 : activeTarget === 'subtitle' ? 10 : 8.5;
                                        const curr = parseFloat(settings[`precarga_${activeTarget}_font_size`] || defaultSize.toString());
                                        const nextVal = Math.min(80, curr + 0.5);
                                        updateSetting(`precarga_${activeTarget}_font_size`, nextVal.toString());
                                      }}
                                      className="w-8 h-full flex items-center justify-center border-l hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                      style={{
                                        backgroundColor: 'var(--bg-card)',
                                        borderColor: 'var(--border-color)',
                                        color: 'var(--primary-accent)',
                                      }}
                                      title="Aumentar tamaño"
                                    >
                                      <Plus size={12} />
                                    </button>
                                  </div>
                                </div>

                                {/* FORMATO (NEGRITA, ITÁLICA, SUBRAYADO) */}
                                <div className="w-full md:w-28 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    Formato
                                  </label>
                                  <div
                                    className="flex items-center h-9 rounded-xl border p-0.5 gap-0.5 shadow-2xs"
                                    style={{
                                      backgroundColor: 'var(--bg-app)',
                                      borderColor: 'var(--border-color)',
                                    }}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => updateSetting(`precarga_${activeTarget}_font_weight`, settings[`precarga_${activeTarget}_font_weight`] === 'bold' ? 'normal' : 'bold')}
                                      className="flex-1 h-full rounded-lg flex items-center justify-center transition-all cursor-pointer"
                                      style={{
                                        backgroundColor: settings[`precarga_${activeTarget}_font_weight`] === 'bold' ? 'var(--primary-accent)' : 'transparent',
                                        color: settings[`precarga_${activeTarget}_font_weight`] === 'bold' ? '#ffffff' : 'var(--text-muted)',
                                      }}
                                      title="Negrita"
                                    >
                                      <Bold size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateSetting(`precarga_${activeTarget}_font_style`, settings[`precarga_${activeTarget}_font_style`] === 'italic' ? 'normal' : 'italic')}
                                      className="flex-1 h-full rounded-lg flex items-center justify-center transition-all cursor-pointer"
                                      style={{
                                        backgroundColor: settings[`precarga_${activeTarget}_font_style`] === 'italic' ? 'var(--primary-accent)' : 'transparent',
                                        color: settings[`precarga_${activeTarget}_font_style`] === 'italic' ? '#ffffff' : 'var(--text-muted)',
                                      }}
                                      title="Itálica"
                                    >
                                      <Italic size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateSetting(`precarga_${activeTarget}_text_decoration`, settings[`precarga_${activeTarget}_text_decoration`] === 'underline' ? 'none' : 'underline')}
                                      className="flex-1 h-full rounded-lg flex items-center justify-center transition-all cursor-pointer"
                                      style={{
                                        backgroundColor: settings[`precarga_${activeTarget}_text_decoration`] === 'underline' ? 'var(--primary-accent)' : 'transparent',
                                        color: settings[`precarga_${activeTarget}_text_decoration`] === 'underline' ? '#ffffff' : 'var(--text-muted)',
                                      }}
                                      title="Subrayado"
                                    >
                                      <Underline size={13} />
                                    </button>
                                  </div>
                                </div>

                                {/* ALINEACIÓN */}
                                <div className="w-full md:w-32 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Alineación</label>
                                  <div className="flex items-center h-9 rounded-xl border p-0.5 gap-0.5 shadow-2xs" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                    {[
                                      { id: 'left', icon: AlignLeft, title: 'Izquierda' },
                                      { id: 'center', icon: AlignCenter, title: 'Centro' },
                                      { id: 'right', icon: AlignRight, title: 'Derecha' },
                                      { id: 'justify', icon: AlignJustify, title: 'Justificado' },
                                    ].map((align) => {
                                      const AlignIcon = align.icon;
                                      const isAlignActive = (settings[`precarga_${activeTarget}_text_align`] || 'center') === align.id;
                                      return (
                                        <button
                                          key={align.id}
                                          type="button"
                                          onClick={() => updateSetting(`precarga_${activeTarget}_text_align`, align.id)}
                                          className="flex-1 h-full rounded-lg flex items-center justify-center transition-all cursor-pointer"
                                          style={{
                                            backgroundColor: isAlignActive ? 'var(--primary-accent)' : 'transparent',
                                            color: isAlignActive ? '#ffffff' : 'var(--text-muted)',
                                          }}
                                          title={align.title}
                                        >
                                          <AlignIcon size={13} />
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* ESTILO DEL TEXTO (StylePickerPopover) */}
                                <div className="w-full md:w-32 shrink-0">
                                  <StylePickerPopover
                                    label="Estilo texto"
                                    elementType="text"
                                    eventColors={eventColors.length > 0 ? eventColors : ['#E07A5F', '#F2CC8F', '#52B788', '#E63946', '#0A0A0A', '#1E1B4B']}
                                    eventColorImage={eventColorImage}
                                    styleConfig={{
                                      fillType: 'color',
                                      fillColor: settings[`precarga_${activeTarget}_font_color`] || (activeTarget === 'title' ? '#ffffff' : activeTarget === 'subtitle' ? '#e2e8f0' : '#ffffff'),
                                      strokeActive: settings[`precarga_${activeTarget}_stroke_active`] || false,
                                      strokeColor: settings[`precarga_${activeTarget}_stroke_color`] || '#000000',
                                      strokeWidth: parseInt(settings[`precarga_${activeTarget}_stroke_width`] || '2'),
                                      strokeType: settings[`precarga_${activeTarget}_stroke_type`] || 'OUT',
                                      shadowActive: settings[`precarga_${activeTarget}_shadow_active`] || false,
                                      shadowColor: settings[`precarga_${activeTarget}_shadow_color`] || '#000000',
                                      shadowBlur: parseInt(settings[`precarga_${activeTarget}_shadow_blur`] || '8'),
                                    }}
                                    onChange={(updated) => {
                                      if (updated.fillColor) updateSetting(`precarga_${activeTarget}_font_color`, updated.fillColor);
                                      if (updated.strokeActive !== undefined) updateSetting(`precarga_${activeTarget}_stroke_active`, updated.strokeActive);
                                      if (updated.strokeColor) updateSetting(`precarga_${activeTarget}_stroke_color`, updated.strokeColor);
                                      if (updated.strokeWidth !== undefined) updateSetting(`precarga_${activeTarget}_stroke_width`, updated.strokeWidth.toString());
                                      if (updated.strokeType) updateSetting(`precarga_${activeTarget}_stroke_type`, updated.strokeType);
                                      if (updated.shadowActive !== undefined) updateSetting(`precarga_${activeTarget}_shadow_active`, updated.shadowActive);
                                      if (updated.shadowColor) updateSetting(`precarga_${activeTarget}_shadow_color`, updated.shadowColor);
                                      if (updated.shadowBlur !== undefined) updateSetting(`precarga_${activeTarget}_shadow_blur`, updated.shadowBlur.toString());
                                    }}
                                  />
                                </div>
                              </div>
                            </div>

                            {/* 2. TARJETA INFERIOR: FUENTE DE BOTÓN (NORMAL / SOBRE) */}
                            <div className="rounded-2xl p-4 border space-y-4 shadow-sm" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                              <div className="pb-2 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                <div className="flex items-center gap-2.5">
                                  <MousePointer2 size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                  <div className="flex flex-col leading-tight">
                                    <h3 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-main)' }}>
                                      Fuente de Botón ({buttonState === 'hover' ? 'Sobre' : 'Normal'})
                                    </h3>
                                    <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                      Tipografía, texto y estilo del botón "Entrar"
                                    </span>
                                  </div>
                                </div>

                                {/* PESTAÑAS NORMAL / SOBRE */}
                                <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                  {[
                                    { id: 'normal', label: 'Normal' },
                                    { id: 'hover', label: 'Sobre' },
                                  ].map((modeItem) => {
                                    const isModeActive = buttonState === modeItem.id;
                                    return (
                                      <button
                                        key={modeItem.id}
                                        type="button"
                                        onClick={() => setButtonState(modeItem.id as any)}
                                        className="botab-item"
                                        style={{
                                          backgroundColor: isModeActive ? 'var(--primary-accent)' : 'transparent',
                                          color: isModeActive ? '#ffffff' : 'var(--text-muted)',
                                        }}
                                      >
                                        {modeItem.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* CONTROLES DE TEXTO, TIPOGRAFÍA Y ESTILOS PARA BOTÓN */}
                              <div className="flex flex-col md:flex-row items-stretch md:items-end gap-3">
                                {/* TEXTO DEL BOTÓN (Ancho moderado fijo) */}
                                <div className="w-full md:w-52 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    Texto del Botón
                                  </label>
                                  <input
                                    type="text"
                                    value={settings.welcome_button_text ?? 'Entrar'}
                                    onChange={(e) => updateSetting('welcome_button_text', e.target.value)}
                                    placeholder="Ej: Entrar"
                                    className="w-full h-9 rounded-xl px-3 border outline-none text-xs font-medium"
                                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                  />
                                </div>

                                {/* FUENTE (Toma el ancho mayor flexible) */}
                                <div className="flex-1 min-w-[180px]">
                                  <FontPicker
                                    label="Fuente"
                                    value={settings.precarga_button_font_family || settings.global_button_font_family || 'Inter'}
                                    onChange={(f) => {
                                      updateSetting('precarga_button_font_family', f);
                                      updateSetting('global_button_font_family', f);
                                    }}
                                  />
                                </div>

                                {/* TAMAÑO (Un poco más ancho) */}
                                <div className="w-full md:w-36 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    Tamaño
                                  </label>
                                  <div
                                    className="flex items-center h-9 rounded-xl border overflow-hidden transition-all focus-within:ring-1 focus-within:ring-[var(--primary-accent)] w-full shadow-2xs"
                                    style={{
                                      backgroundColor: 'var(--bg-app)',
                                      borderColor: 'var(--border-color)',
                                    }}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const curr = parseFloat(settings.precarga_button_font_size || settings.global_button_font_size || '14');
                                        const nextVal = Math.max(5, curr - 0.5);
                                        updateSetting('precarga_button_font_size', nextVal.toString());
                                        updateSetting('global_button_font_size', nextVal.toString());
                                      }}
                                      className="w-8 h-full flex items-center justify-center border-r hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                      style={{
                                        backgroundColor: 'var(--bg-card)',
                                        borderColor: 'var(--border-color)',
                                        color: 'var(--primary-accent)',
                                      }}
                                      title="Disminuir tamaño"
                                    >
                                      <Minus size={12} />
                                    </button>

                                    <div className="flex-1 flex items-center justify-center px-1">
                                      <input
                                        type="number"
                                        min={5}
                                        max={80}
                                        step={0.5}
                                        value={settings.precarga_button_font_size || settings.global_button_font_size || '14'}
                                        onChange={(e) => {
                                          updateSetting('precarga_button_font_size', e.target.value);
                                          updateSetting('global_button_font_size', e.target.value);
                                        }}
                                        className="w-full h-full text-center bg-transparent outline-none font-bold text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                        style={{ color: 'var(--text-main)' }}
                                      />
                                      <span className="text-xs font-extrabold opacity-60 ml-0.5 select-none" style={{ color: 'var(--text-muted)' }}>
                                        px
                                      </span>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        const curr = parseFloat(settings.precarga_button_font_size || settings.global_button_font_size || '14');
                                        const nextVal = Math.min(80, curr + 0.5);
                                        updateSetting('precarga_button_font_size', nextVal.toString());
                                        updateSetting('global_button_font_size', nextVal.toString());
                                      }}
                                      className="w-8 h-full flex items-center justify-center border-l hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                      style={{
                                        backgroundColor: 'var(--bg-card)',
                                        borderColor: 'var(--border-color)',
                                        color: 'var(--primary-accent)',
                                      }}
                                      title="Aumentar tamaño"
                                    >
                                      <Plus size={12} />
                                    </button>
                                  </div>
                                </div>

                                {/* FORMATO (NEGRITA, ITÁLICA, SUBRAYADO) */}
                                <div className="w-full md:w-28 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                    Formato
                                  </label>
                                  <div
                                    className="flex items-center h-9 rounded-xl border p-0.5 gap-0.5 shadow-2xs"
                                    style={{
                                      backgroundColor: 'var(--bg-app)',
                                      borderColor: 'var(--border-color)',
                                    }}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => updateSetting('precarga_button_font_weight', settings.precarga_button_font_weight === 'bold' ? 'normal' : 'bold')}
                                      className="flex-1 h-full rounded-lg flex items-center justify-center transition-all cursor-pointer"
                                      style={{
                                        backgroundColor: settings.precarga_button_font_weight === 'bold' ? 'var(--primary-accent)' : 'transparent',
                                        color: settings.precarga_button_font_weight === 'bold' ? '#ffffff' : 'var(--text-muted)',
                                      }}
                                      title="Negrita"
                                    >
                                      <Bold size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateSetting('precarga_button_font_style', settings.precarga_button_font_style === 'italic' ? 'normal' : 'italic')}
                                      className="flex-1 h-full rounded-lg flex items-center justify-center transition-all cursor-pointer"
                                      style={{
                                        backgroundColor: settings.precarga_button_font_style === 'italic' ? 'var(--primary-accent)' : 'transparent',
                                        color: settings.precarga_button_font_style === 'italic' ? '#ffffff' : 'var(--text-muted)',
                                      }}
                                      title="Itálica"
                                    >
                                      <Italic size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateSetting('precarga_button_text_decoration', settings.precarga_button_text_decoration === 'underline' ? 'none' : 'underline')}
                                      className="flex-1 h-full rounded-lg flex items-center justify-center transition-all cursor-pointer"
                                      style={{
                                        backgroundColor: settings.precarga_button_text_decoration === 'underline' ? 'var(--primary-accent)' : 'transparent',
                                        color: settings.precarga_button_text_decoration === 'underline' ? '#ffffff' : 'var(--text-muted)',
                                      }}
                                      title="Subrayado"
                                    >
                                      <Underline size={13} />
                                    </button>
                                  </div>
                                </div>

                                {/* ALINEACIÓN */}
                                <div className="w-full md:w-32 shrink-0">
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Alineación</label>
                                  <div className="flex items-center h-9 rounded-xl border p-0.5 gap-0.5 shadow-2xs" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                    {[
                                      { id: 'left', icon: AlignLeft, title: 'Izquierda' },
                                      { id: 'center', icon: AlignCenter, title: 'Centro' },
                                      { id: 'right', icon: AlignRight, title: 'Derecha' },
                                      { id: 'justify', icon: AlignJustify, title: 'Justificado' },
                                    ].map((align) => {
                                      const AlignIcon = align.icon;
                                      const isAlignActive = (settings.precarga_button_text_align || settings.global_button_text_align || 'center') === align.id;
                                      return (
                                        <button
                                          key={align.id}
                                          type="button"
                                          onClick={() => {
                                            updateSetting('precarga_button_text_align', align.id);
                                            updateSetting('global_button_text_align', align.id);
                                          }}
                                          className="flex-1 h-full rounded-lg flex items-center justify-center transition-all cursor-pointer"
                                          style={{
                                            backgroundColor: isAlignActive ? 'var(--primary-accent)' : 'transparent',
                                            color: isAlignActive ? '#ffffff' : 'var(--text-muted)',
                                          }}
                                          title={align.title}
                                        >
                                          <AlignIcon size={13} />
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* ESTILO DEL TEXTO DEL BOTÓN (StylePickerPopover) */}
                                <div className="w-full md:w-32 shrink-0">
                                  <StylePickerPopover
                                    label={`Estilo (${buttonState === 'hover' ? 'Sobre' : 'Normal'})`}
                                    elementType="text"
                                    eventColors={eventColors.length > 0 ? eventColors : ['#E07A5F', '#F2CC8F', '#52B788', '#E63946', '#0A0A0A', '#1E1B4B']}
                                    eventColorImage={eventColorImage}
                                    styleConfig={{
                                      fillType: 'color',
                                      fillColor: buttonState === 'hover'
                                        ? (settings.precarga_button_hover_font_color || settings.global_button_hover_text || '#ffffff')
                                        : (settings.precarga_button_font_color || settings.global_button_text || '#ffffff'),
                                      strokeActive: buttonState === 'hover' ? (settings.precarga_button_hover_stroke_active || false) : (settings.precarga_button_stroke_active || false),
                                      strokeColor: buttonState === 'hover' ? (settings.precarga_button_hover_stroke_color || '#000000') : (settings.precarga_button_stroke_color || '#000000'),
                                      strokeWidth: parseInt(buttonState === 'hover' ? (settings.precarga_button_hover_stroke_width || '2') : (settings.precarga_button_stroke_width || '2')),
                                      strokeType: buttonState === 'hover' ? (settings.precarga_button_hover_stroke_type || 'OUT') : (settings.precarga_button_stroke_type || 'OUT'),
                                      shadowActive: buttonState === 'hover' ? (settings.precarga_button_hover_shadow_active || false) : (settings.precarga_button_shadow_active || false),
                                      shadowColor: buttonState === 'hover' ? (settings.precarga_button_hover_shadow_color || '#000000') : (settings.precarga_button_shadow_color || '#000000'),
                                      shadowBlur: parseInt(buttonState === 'hover' ? (settings.precarga_button_hover_shadow_blur || '8') : (settings.precarga_button_shadow_blur || '8')),
                                    }}
                                    onChange={(updated) => {
                                      const isH = buttonState === 'hover';
                                      const colorKey = isH ? 'precarga_button_hover_font_color' : 'precarga_button_font_color';
                                      const globalColorKey = isH ? 'global_button_hover_text' : 'global_button_text';
                                      const strokeActiveKey = isH ? 'precarga_button_hover_stroke_active' : 'precarga_button_stroke_active';
                                      const strokeColorKey = isH ? 'precarga_button_hover_stroke_color' : 'precarga_button_stroke_color';
                                      const strokeWidthKey = isH ? 'precarga_button_hover_stroke_width' : 'precarga_button_stroke_width';
                                      const strokeTypeKey = isH ? 'precarga_button_hover_stroke_type' : 'precarga_button_stroke_type';
                                      const shadowActiveKey = isH ? 'precarga_button_hover_shadow_active' : 'precarga_button_shadow_active';
                                      const shadowColorKey = isH ? 'precarga_button_hover_shadow_color' : 'precarga_button_shadow_color';
                                      const shadowBlurKey = isH ? 'precarga_button_hover_shadow_blur' : 'precarga_button_shadow_blur';

                                      if (updated.fillColor) {
                                        updateSetting(colorKey, updated.fillColor);
                                        updateSetting(globalColorKey, updated.fillColor);
                                      }
                                      if (updated.strokeActive !== undefined) updateSetting(strokeActiveKey, updated.strokeActive);
                                      if (updated.strokeColor) updateSetting(strokeColorKey, updated.strokeColor);
                                      if (updated.strokeWidth !== undefined) updateSetting(strokeWidthKey, updated.strokeWidth.toString());
                                      if (updated.strokeType) updateSetting(strokeTypeKey, updated.strokeType);
                                      if (updated.shadowActive !== undefined) updateSetting(shadowActiveKey, updated.shadowActive);
                                      if (updated.shadowColor) updateSetting(shadowColorKey, updated.shadowColor);
                                      if (updated.shadowBlur !== undefined) updateSetting(shadowBlurKey, updated.shadowBlur.toString());
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                          );
                        })()}

                        {/* 2.1.2 SUB-PESTAÑA CONTENEDOR EN PRECARGA / QR (2 COLUMNAS COMO GENERAL) */}
                        {precargaSubTab === 'fondos' && (() => {
                          const activeLeftTarget = precargaContainerTarget === 'boton' ? 'fondo' : precargaContainerTarget;
                          const isFondoTarget = activeLeftTarget === 'fondo';
                          const prefix = isFondoTarget ? 'precarga_screen' : 'precarga_card';
                          const bgTypeKey = isFondoTarget ? 'precarga_bg_type' : 'precarga_card_bg_type';
                          const bgColorKey = isFondoTarget ? 'precarga_bg_color' : 'precarga_card_bg_color';
                          const gradKey = isFondoTarget ? 'precarga_bg_gradient' : 'precarga_card_gradient_data';
                          const imageKey = isFondoTarget ? 'precarga_bg_image_url' : 'precarga_card_image_url';
                          const videoRotateKey = `${prefix}_video_rotate`;
                          const useMediaKey = `${prefix}_use_media`;
                          const useMedia = settings[useMediaKey] ?? true;

                          const imageUrl = settings[imageKey] || (isFondoTarget ? (settings.precarga_bg_image_url || '') : '');
                          const bgType = settings[bgTypeKey] || (isFondoTarget ? (settings.precarga_bg_type || 'color') : 'color');
                          const videoRotate = !!settings[videoRotateKey];

                          const buttonPrefix =
                            buttonTarget === 'barra'
                              ? (buttonState === 'hover' ? 'bar_button_hover' : 'bar_button')
                              : (buttonState === 'hover' ? 'button_hover' : 'button');
                          const buttonImageKey = `${buttonPrefix}_image_url`;
                          const buttonBgTypeKey = `${buttonPrefix}_bg_type`;
                          const buttonVideoRotateKey = `${buttonPrefix}_video_rotate`;
                          const buttonUseMediaKey = `${buttonPrefix}_use_media`;
                          const buttonUseMedia = settings[buttonUseMediaKey] ?? true;
                          const buttonImageUrl = settings[buttonImageKey] || '';
                          const buttonBgType = settings[buttonBgTypeKey] || 'color';
                          const buttonVideoRotate = !!settings[buttonVideoRotateKey];

                          return (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                              {/* COLUMNA IZQUIERDA: CONTENEDORES (FONDO / MENSAJE) */}
                              <div className="rounded-2xl p-3 border space-y-3 shadow-sm flex flex-col justify-between" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                <div>
                                  <div className="pb-2 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                    <div className="flex items-center gap-2">
                                      <Palette size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                      <div className="flex flex-col leading-tight">
                                        <h3 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-main)' }}>
                                          Contenedores ({activeLeftTarget === 'fondo' ? 'Fondo' : 'Mensaje'})
                                        </h3>
                                        <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                          Estilos y fondos de pantalla de precarga
                                        </span>
                                      </div>
                                    </div>

                                    {/* PESTAÑAS FONDO / MENSAJES */}
                                    <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                      {[
                                        { id: 'fondo', label: 'Fondo' },
                                        { id: 'mensaje', label: 'Mensajes' },
                                      ].map((cTarget) => {
                                        const isCTargetActive = activeLeftTarget === cTarget.id;
                                        return (
                                          <button
                                            key={cTarget.id}
                                            type="button"
                                            onClick={() => setPrecargaContainerTarget(cTarget.id as any)}
                                            className="botab-item"
                                            style={{
                                              backgroundColor: isCTargetActive ? 'var(--primary-accent)' : 'transparent',
                                              color: isCTargetActive ? '#ffffff' : 'var(--text-muted)',
                                            }}
                                          >
                                            {cTarget.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  <div className="space-y-3 pt-2">
                                    {/* SUBIR IMAGEN / VIDEO DEL CONTENEDOR */}
                                    <div className="space-y-1.5">
                                      <div className="flex items-center justify-between">
                                        <label className="block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                                          Imagen / Video ({isFondoTarget ? 'Fondo General' : 'Recuadro Central'})
                                        </label>
                                        <div className="flex items-center gap-3">
                                          <label className="flex items-center gap-1 text-[10px] font-bold cursor-pointer select-none" style={{ color: 'var(--text-muted)' }} title="Rotar orientación de video 90° en la pantalla del teléfono">
                                            <input
                                              type="checkbox"
                                              checked={videoRotate}
                                              onChange={(e) => updateSetting(videoRotateKey, e.target.checked)}
                                              className="rounded border-gray-400 focus:ring-0 h-3 w-3 cursor-pointer"
                                              style={{ accentColor: 'var(--primary-accent)' }}
                                            />
                                            <span>Rotar</span>
                                          </label>
                                          <label className="flex items-center gap-1 text-[10px] font-bold cursor-pointer select-none" style={{ color: 'var(--text-muted)' }} title="Habilitar o deshabilitar el uso de la imagen/video">
                                            <input
                                              type="checkbox"
                                              checked={useMedia}
                                              onChange={(e) => updateSetting(useMediaKey, e.target.checked)}
                                              className="rounded border-gray-400 focus:ring-0 h-3 w-3 cursor-pointer"
                                              style={{ accentColor: 'var(--primary-accent)' }}
                                            />
                                            <span>Utilizar</span>
                                          </label>
                                        </div>
                                      </div>
                                      
                                      <div
                                        className="border-2 border-dashed rounded-2xl p-2 text-center flex flex-col items-center justify-center transition-all relative overflow-hidden group h-[120px] min-h-[120px]"
                                        style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                                      >
                                        {imageUrl ? (
                                          <div className="relative w-full h-full rounded-xl overflow-hidden group bg-black/40 flex items-center justify-center">
                                            {bgType === 'video' || String(imageUrl).startsWith('data:video') || String(imageUrl).match(/\.(mp4|webm|ogg)$/i) ? (
                                              <video
                                                src={imageUrl}
                                                autoPlay
                                                loop
                                                muted
                                                playsInline
                                                className="w-full h-full object-contain"
                                              />
                                            ) : (
                                              <img
                                                src={imageUrl}
                                                alt="Imagen de fondo"
                                                className="w-full h-full object-contain"
                                              />
                                            )}
                                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                              <label className="p-2 bg-white/20 rounded-lg text-white hover:bg-white/40 cursor-pointer transition-colors" title="Cambiar archivo">
                                                <Upload size={16} />
                                                <input
                                                  type="file"
                                                  accept="image/*,video/*"
                                                  className="hidden"
                                                  onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) {
                                                      const isVideo = file.type.startsWith('video/');
                                                      const reader = new FileReader();
                                                      reader.onload = (ev) => {
                                                        updateSetting(imageKey, ev.target?.result);
                                                        updateSetting(bgTypeKey, isVideo ? 'video' : 'image');
                                                        if (isFondoTarget) updateSetting('precarga_bg_type', isVideo ? 'video' : 'image');
                                                      };
                                                      reader.readAsDataURL(file);
                                                    }
                                                  }}
                                                />
                                              </label>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  updateSetting(imageKey, '');
                                                  if (isFondoTarget) updateSetting('precarga_bg_image_url', '');
                                                }}
                                                className="p-2 bg-red-500/80 rounded-lg text-white hover:bg-red-600 transition-colors"
                                                title="Eliminar archivo"
                                              >
                                                <Trash2 size={16} />
                                              </button>
                                            </div>
                                          </div>
                                        ) : (
                                          <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer p-4">
                                            <div className="p-2.5 rounded-full mb-1.5" style={{ backgroundColor: 'var(--primary-accent-light)', color: 'var(--primary-accent)' }}>
                                              <Upload size={18} />
                                            </div>
                                            <span className="text-xs font-bold" style={{ color: 'var(--text-main)' }}>Subir Imagen / Video</span>
                                            <span className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>PNG, JPG, MP4 o WEBM</span>
                                            <input
                                              type="file"
                                              accept="image/*,video/*"
                                              className="hidden"
                                              onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                  const isVideo = file.type.startsWith('video/');
                                                  const reader = new FileReader();
                                                  reader.onload = (ev) => {
                                                    updateSetting(imageKey, ev.target?.result);
                                                    updateSetting(bgTypeKey, isVideo ? 'video' : 'image');
                                                    if (isFondoTarget) {
                                                      updateSetting('precarga_bg_image_url', ev.target?.result);
                                                      updateSetting('precarga_bg_type', isVideo ? 'video' : 'image');
                                                    }
                                                  };
                                                  reader.readAsDataURL(file);
                                                }
                                              }}
                                            />
                                          </label>
                                        )}
                                      </div>
                                    </div>

                                    {/* CONTROLES IZQUIERDA: ESTILO, REDONDEZ, GLASS */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end pt-1">
                                      {/* Estilo */}
                                      <div>
                                        <StylePickerPopover
                                          label="Estilo"
                                          elementType="box"
                                          eventColors={eventColors.length > 0 ? eventColors : ['#E07A5F', '#F2CC8F', '#52B788', '#E63946', '#0A0A0A', '#1E1B4B']}
                                          eventColorImage={eventColorImage}
                                          styleConfig={{
                                            backgroundColor: settings[bgTypeKey] === 'gradient' && settings[gradKey]
                                              ? (typeof settings[gradKey] === 'string' ? settings[gradKey] : settings[bgColorKey] || (isFondoTarget ? '#0f172a' : '#000000'))
                                              : (settings[bgColorKey] || (isFondoTarget ? '#0f172a' : '#000000')),
                                            borderWidth: settings[`${prefix}_border_width`] ?? 0,
                                            borderStyle: settings[`${prefix}_border_style`] || 'solid',
                                            borderColor: settings[`${prefix}_border_color`] || '#E07A5F',
                                            borderRadius: settings[`${prefix}_border_radius`] ?? (isFondoTarget ? 0 : 16),
                                            shadowColor: settings[`${prefix}_shadow_color`] || '#000000',
                                            shadowBlur: settings[`${prefix}_shadow_blur`] ?? 0,
                                            shadowOffsetX: settings[`${prefix}_shadow_offset_x`] ?? 0,
                                            shadowOffsetY: settings[`${prefix}_shadow_offset_y`] ?? 0,
                                          }}
                                          onChange={(updated) => {
                                            const selectedColor = updated.backgroundColor || updated.fillColor;
                                            const selectedGradient = updated.fillGradient;

                                            if (updated.fillType === 'gradient' && selectedGradient) {
                                              updateSetting(bgTypeKey, 'gradient');
                                              updateSetting(gradKey, selectedGradient);
                                              if (isFondoTarget) {
                                                updateSetting('precarga_bg_type', 'gradient');
                                                updateSetting('precarga_bg_gradient', selectedGradient);
                                              }
                                            } else if (selectedColor) {
                                              if (typeof selectedColor === 'string' && selectedColor.includes('gradient')) {
                                                updateSetting(bgTypeKey, 'gradient');
                                                updateSetting(gradKey, selectedColor);
                                                if (isFondoTarget) {
                                                  updateSetting('precarga_bg_type', 'gradient');
                                                  updateSetting('precarga_bg_gradient', selectedColor);
                                                }
                                              } else {
                                                updateSetting(bgTypeKey, 'color');
                                                updateSetting(bgColorKey, selectedColor);
                                                if (isFondoTarget) {
                                                  updateSetting('precarga_bg_type', 'color');
                                                  updateSetting('precarga_bg_color', selectedColor);
                                                }
                                              }
                                            }

                                            if (updated.borderWidth !== undefined) updateSetting(`${prefix}_border_width`, updated.borderWidth);
                                            if (updated.borderStyle !== undefined) updateSetting(`${prefix}_border_style`, updated.borderStyle);
                                            if (updated.borderColor !== undefined) updateSetting(`${prefix}_border_color`, updated.borderColor);
                                            if (updated.borderRadius !== undefined) updateSetting(`${prefix}_border_radius`, updated.borderRadius);
                                            if (updated.shadowColor !== undefined) updateSetting(`${prefix}_shadow_color`, updated.shadowColor);
                                            if (updated.shadowBlur !== undefined) updateSetting(`${prefix}_shadow_blur`, updated.shadowBlur);
                                            if (updated.shadowOffsetX !== undefined) updateSetting(`${prefix}_shadow_offset_x`, updated.shadowOffsetX);
                                            if (updated.shadowOffsetY !== undefined) updateSetting(`${prefix}_shadow_offset_y`, updated.shadowOffsetY);
                                          }}
                                        />
                                      </div>

                                      {/* Redondez */}
                                      <div>
                                        <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                          Redondez
                                        </label>
                                        <div
                                          className="flex items-center h-9 rounded-xl border overflow-hidden transition-all focus-within:ring-1 focus-within:ring-[var(--primary-accent)] w-full shadow-2xs"
                                          style={{
                                            backgroundColor: 'var(--bg-app)',
                                            borderColor: 'var(--border-color)',
                                          }}
                                        >
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const key = `${prefix}_border_radius`;
                                              const curr = parseInt(settings[key] ?? (isFondoTarget ? '0' : '16'));
                                              const nextVal = Math.max(0, curr - 2);
                                              updateSetting(key, nextVal);
                                            }}
                                            className="w-8 h-full flex items-center justify-center border-r hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                            style={{
                                              backgroundColor: 'var(--bg-card)',
                                              borderColor: 'var(--border-color)',
                                              color: 'var(--primary-accent)',
                                            }}
                                            title="Disminuir redondez"
                                          >
                                            <Minus size={12} />
                                          </button>

                                          <div className="flex-1 flex items-center justify-center px-1">
                                            <input
                                              type="number"
                                              min={0}
                                              max={100}
                                              value={settings[`${prefix}_border_radius`] ?? (isFondoTarget ? 0 : 16)}
                                              onChange={(e) => {
                                                const key = `${prefix}_border_radius`;
                                                updateSetting(key, parseInt(e.target.value) || 0);
                                              }}
                                              className="w-full h-full text-center bg-transparent outline-none font-bold text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                              style={{ color: 'var(--text-main)' }}
                                            />
                                            <span className="text-xs font-extrabold opacity-60 ml-0.5 select-none" style={{ color: 'var(--text-muted)' }}>
                                              px
                                            </span>
                                          </div>

                                          <button
                                            type="button"
                                            onClick={() => {
                                              const key = `${prefix}_border_radius`;
                                              const curr = parseInt(settings[key] ?? (isFondoTarget ? '0' : '16'));
                                              const nextVal = Math.min(100, curr + 2);
                                              updateSetting(key, nextVal);
                                            }}
                                            className="w-8 h-full flex items-center justify-center border-l hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                            style={{
                                              backgroundColor: 'var(--bg-card)',
                                              borderColor: 'var(--border-color)',
                                              color: 'var(--primary-accent)',
                                            }}
                                            title="Aumentar redondez"
                                          >
                                            <Plus size={12} />
                                          </button>
                                        </div>
                                      </div>

                                      {/* Glass / Cristal */}
                                      <div>
                                        <div className="flex items-center justify-between mb-1">
                                          <label className="block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                                            Glass (Blur)
                                          </label>
                                          <label className="relative flex items-center cursor-pointer shrink-0 select-none">
                                            <input
                                              type="checkbox"
                                              checked={
                                                isFondoTarget
                                                  ? (settings.precarga_screen_glass_enabled ?? false)
                                                  : (settings.precarga_card_glass_enabled ?? true)
                                              }
                                              onChange={(e) => {
                                                const key = isFondoTarget ? 'precarga_screen_glass_enabled' : 'precarga_card_glass_enabled';
                                                updateSetting(key, e.target.checked);
                                              }}
                                              className="sr-only peer"
                                            />
                                            <div
                                              className="w-4 h-4 rounded border flex items-center justify-center transition-all peer-checked:border-[var(--primary-accent)] peer-checked:bg-[var(--primary-accent)]"
                                              style={{
                                                borderColor: (isFondoTarget ? (settings.precarga_screen_glass_enabled ?? false) : (settings.precarga_card_glass_enabled ?? true)) ? 'var(--primary-accent)' : 'var(--border-color)',
                                                backgroundColor: (isFondoTarget ? (settings.precarga_screen_glass_enabled ?? false) : (settings.precarga_card_glass_enabled ?? true)) ? 'var(--primary-accent)' : 'var(--bg-card)',
                                              }}
                                            >
                                              {(isFondoTarget ? (settings.precarga_screen_glass_enabled ?? false) : (settings.precarga_card_glass_enabled ?? true)) && (
                                                <Check size={11} className="text-white stroke-[3]" />
                                              )}
                                            </div>
                                          </label>
                                        </div>

                                        <div
                                          className={`flex items-center h-9 rounded-xl border px-3 transition-opacity ${
                                            !(isFondoTarget ? (settings.precarga_screen_glass_enabled ?? false) : (settings.precarga_card_glass_enabled ?? true)) ? 'opacity-40 pointer-events-none' : ''
                                          }`}
                                          style={{
                                            backgroundColor: 'var(--bg-app)',
                                            borderColor: 'var(--border-color)',
                                          }}
                                        >
                                          <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            step="1"
                                            value={settings[`${prefix}_bg_opacity`] ?? 100}
                                            onChange={(e) => updateSetting(`${prefix}_bg_opacity`, parseInt(e.target.value))}
                                            className="w-full accent-[var(--primary-accent)] cursor-pointer h-1.5 bg-gray-300 dark:bg-gray-700 rounded-lg appearance-none"
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* COLUMNA DERECHA: BOTONES (NORMAL / SOBRE) */}
                              <div className="rounded-2xl p-3 border space-y-3 shadow-sm flex flex-col justify-between" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                <div>
                                  <div className="pb-2 border-b flex flex-wrap items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                    <div className="flex items-center gap-2">
                                      <MousePointerClick size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                      <div className="flex flex-col leading-tight">
                                        <h3 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-main)' }}>
                                          Botones ({buttonTarget === 'barra' ? 'Barra' : 'Mensaje'} · {buttonState === 'hover' ? 'Sobre' : 'Normal'})
                                        </h3>
                                        <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                          {buttonTarget === 'barra' ? 'Botones de la barra de cámara' : 'Botones de contenedores de mensaje'}
                                        </span>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                      {/* PESTAÑAS MENSAJE / BARRA */}
                                      <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                        {[
                                          { id: 'mensaje', label: 'Mensaje' },
                                          { id: 'barra', label: 'Barra' },
                                        ].map((bTarget) => {
                                          const isBTargetActive = buttonTarget === bTarget.id;
                                          return (
                                            <button
                                              key={bTarget.id}
                                              type="button"
                                              onClick={() => {
                                                setButtonTarget(bTarget.id as any);
                                                if (bTarget.id === 'barra') {
                                                  setPreviewView('camera');
                                                } else if (previewView === 'camera') {
                                                  setPreviewView('welcome');
                                                }
                                              }}
                                              className="botab-item"
                                              style={{
                                                backgroundColor: isBTargetActive ? 'var(--primary-accent)' : 'transparent',
                                                color: isBTargetActive ? '#ffffff' : 'var(--text-muted)',
                                              }}
                                            >
                                              {bTarget.label}
                                            </button>
                                          );
                                        })}
                                      </div>

                                      {/* PESTAÑAS NORMAL / SOBRE */}
                                      <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                        {[
                                          { id: 'normal', label: 'Normal' },
                                          { id: 'hover', label: 'Sobre' },
                                        ].map((modeItem) => {
                                          const isModeActive = buttonState === modeItem.id;
                                          return (
                                            <button
                                              key={modeItem.id}
                                              type="button"
                                              onClick={() => setButtonState(modeItem.id as any)}
                                              className="botab-item"
                                              style={{
                                                backgroundColor: isModeActive ? 'var(--primary-accent)' : 'transparent',
                                                color: isModeActive ? '#ffffff' : 'var(--text-muted)',
                                              }}
                                            >
                                              {modeItem.label}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="space-y-3 pt-2">
                                    {/* SUBIR IMAGEN / VIDEO DEL BOTÓN */}
                                    <div className="space-y-1.5">
                                      <div className="flex items-center justify-between">
                                        <label className="block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                                          Imagen / Video ({buttonState === 'hover' ? 'Sobre' : 'Normal'})
                                        </label>
                                        <div className="flex items-center gap-3">
                                          <label className="flex items-center gap-1 text-[10px] font-bold cursor-pointer select-none" style={{ color: 'var(--text-muted)' }} title="Rotar orientación de video 90° en el botón">
                                            <input
                                              type="checkbox"
                                              checked={buttonVideoRotate}
                                              onChange={(e) => updateSetting(buttonVideoRotateKey, e.target.checked)}
                                              className="rounded border-gray-400 focus:ring-0 h-3 w-3 cursor-pointer"
                                              style={{ accentColor: 'var(--primary-accent)' }}
                                            />
                                            <span>Rotar</span>
                                          </label>
                                          <label className="flex items-center gap-1 text-[10px] font-bold cursor-pointer select-none" style={{ color: 'var(--text-muted)' }} title="Habilitar o deshabilitar el uso de la imagen/video en el botón">
                                            <input
                                              type="checkbox"
                                              checked={buttonUseMedia}
                                              onChange={(e) => updateSetting(buttonUseMediaKey, e.target.checked)}
                                              className="rounded border-gray-400 focus:ring-0 h-3 w-3 cursor-pointer"
                                              style={{ accentColor: 'var(--primary-accent)' }}
                                            />
                                            <span>Utilizar</span>
                                          </label>
                                        </div>
                                      </div>
                                      
                                      <div
                                        className="border-2 border-dashed rounded-2xl p-2 text-center flex flex-col items-center justify-center transition-all relative overflow-hidden group h-[120px] min-h-[120px]"
                                        style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                                      >
                                        {buttonImageUrl ? (
                                          <div className="relative w-full h-full rounded-xl overflow-hidden group bg-black/40 flex items-center justify-center">
                                            {buttonBgType === 'video' || String(buttonImageUrl).startsWith('data:video') || String(buttonImageUrl).match(/\.(mp4|webm|ogg)$/i) ? (
                                              <video
                                                src={buttonImageUrl}
                                                autoPlay
                                                loop
                                                muted
                                                playsInline
                                                className="w-full h-full object-contain"
                                              />
                                            ) : (
                                              <img
                                                src={buttonImageUrl}
                                                alt="Imagen del botón"
                                                className="w-full h-full object-contain"
                                              />
                                            )}
                                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                              <label className="p-2 bg-white/20 rounded-lg text-white hover:bg-white/40 cursor-pointer transition-colors" title="Cambiar archivo">
                                                <Upload size={16} />
                                                <input
                                                  type="file"
                                                  accept="image/*,video/*"
                                                  className="hidden"
                                                  onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) {
                                                      const isVideo = file.type.startsWith('video/');
                                                      const reader = new FileReader();
                                                      reader.onload = (ev) => {
                                                        updateSetting(buttonImageKey, ev.target?.result);
                                                        updateSetting(buttonBgTypeKey, isVideo ? 'video' : 'image');
                                                      };
                                                      reader.readAsDataURL(file);
                                                    }
                                                  }}
                                                />
                                              </label>
                                              <button
                                                type="button"
                                                onClick={() => updateSetting(buttonImageKey, '')}
                                                className="p-2 bg-red-500/80 rounded-lg text-white hover:bg-red-600 transition-colors"
                                                title="Eliminar archivo"
                                              >
                                                <Trash2 size={16} />
                                              </button>
                                            </div>
                                          </div>
                                        ) : (
                                          <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer p-4">
                                            <div className="p-2.5 rounded-full mb-1.5" style={{ backgroundColor: 'var(--primary-accent-light)', color: 'var(--primary-accent)' }}>
                                              <Upload size={18} />
                                            </div>
                                            <span className="text-xs font-bold" style={{ color: 'var(--text-main)' }}>Subir Imagen / Video</span>
                                            <span className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>PNG, JPG, MP4 o WEBM</span>
                                            <input
                                              type="file"
                                              accept="image/*,video/*"
                                              className="hidden"
                                              onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                  const isVideo = file.type.startsWith('video/');
                                                  const reader = new FileReader();
                                                  reader.onload = (ev) => {
                                                    updateSetting(buttonImageKey, ev.target?.result);
                                                    updateSetting(buttonBgTypeKey, isVideo ? 'video' : 'image');
                                                  };
                                                  reader.readAsDataURL(file);
                                                }
                                              }}
                                            />
                                          </label>
                                        )}
                                      </div>
                                    </div>

                                    {/* CONTROLES DERECHA: ESTILO, REDONDEZ, GLASS */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end pt-1">
                                      {/* Estilo */}
                                      <div>
                                        <StylePickerPopover
                                          label={`Estilo (${buttonState === 'hover' ? 'Sobre' : 'Normal'})`}
                                          elementType="box"
                                          eventColors={eventColors.length > 0 ? eventColors : ['#E07A5F', '#F2CC8F', '#52B788', '#E63946', '#0A0A0A', '#1E1B4B']}
                                          eventColorImage={eventColorImage}
                                          styleConfig={{
                                            backgroundColor: settings[`${buttonPrefix}_bg_type`] === 'gradient' && settings[`${buttonPrefix}_gradient_data`]
                                              ? (typeof settings[`${buttonPrefix}_gradient_data`] === 'string' ? settings[`${buttonPrefix}_gradient_data`] : settings[`${buttonPrefix}_bg_color`] || settings.global_button_bg || '#6366F1')
                                              : (settings[`${buttonPrefix}_bg_color`] || (buttonState === 'hover' ? (settings.global_button_hover_bg || settings.global_button_bg) : settings.global_button_bg) || '#6366F1'),
                                            borderWidth: settings[`${buttonPrefix}_border_width`] ?? 0,
                                            borderStyle: settings[`${buttonPrefix}_border_style`] || 'solid',
                                            borderColor: settings[`${buttonPrefix}_border_color`] || (buttonState === 'hover' ? (settings.global_button_hover_bg || settings.global_button_bg) : settings.global_button_bg) || '#6366F1',
                                            borderRadius: settings[`${buttonPrefix}_border_radius`] ?? settings.global_button_radius ?? 12,
                                            shadowColor: settings[`${buttonPrefix}_shadow_color`] || '#000000',
                                            shadowBlur: settings[`${buttonPrefix}_shadow_blur`] ?? 0,
                                            shadowOffsetX: settings[`${buttonPrefix}_shadow_offset_x`] ?? 0,
                                            shadowOffsetY: settings[`${buttonPrefix}_shadow_offset_y`] ?? 0,
                                          }}
                                          onChange={(updated) => {
                                            const prefix = buttonPrefix;
                                            const bgPrefix = `${prefix}_bg`;
                                            const gradKey = `${prefix}_gradient_data`;

                                            const selectedColor = updated.backgroundColor || updated.fillColor;
                                            const selectedGradient = updated.fillGradient;

                                            if (updated.fillType === 'gradient' && selectedGradient) {
                                              updateSetting(`${bgPrefix}_type`, 'gradient');
                                              updateSetting(gradKey, selectedGradient);
                                            } else if (selectedColor) {
                                              if (typeof selectedColor === 'string' && selectedColor.includes('gradient')) {
                                                updateSetting(`${bgPrefix}_type`, 'gradient');
                                                updateSetting(gradKey, selectedColor);
                                              } else {
                                                updateSetting(`${bgPrefix}_type`, 'color');
                                                updateSetting(`${bgPrefix}_color`, selectedColor);
                                              }
                                            }

                                            if (updated.borderWidth !== undefined) updateSetting(`${prefix}_border_width`, updated.borderWidth);
                                            if (updated.borderStyle !== undefined) updateSetting(`${prefix}_border_style`, updated.borderStyle);
                                            if (updated.borderColor !== undefined) updateSetting(`${prefix}_border_color`, updated.borderColor);
                                            if (updated.borderRadius !== undefined) updateSetting(`${prefix}_border_radius`, updated.borderRadius);
                                            if (updated.shadowColor !== undefined) updateSetting(`${prefix}_shadow_color`, updated.shadowColor);
                                            if (updated.shadowBlur !== undefined) updateSetting(`${prefix}_shadow_blur`, updated.shadowBlur);
                                            if (updated.shadowOffsetX !== undefined) updateSetting(`${prefix}_shadow_offset_x`, updated.shadowOffsetX);
                                            if (updated.shadowOffsetY !== undefined) updateSetting(`${prefix}_shadow_offset_y`, updated.shadowOffsetY);
                                          }}
                                        />
                                      </div>

                                      {/* Redondez */}
                                      <div>
                                        <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                          Redondez
                                        </label>
                                        <div
                                          className="flex items-center h-9 rounded-xl border overflow-hidden transition-all focus-within:ring-1 focus-within:ring-[var(--primary-accent)] w-full shadow-2xs"
                                          style={{
                                            backgroundColor: 'var(--bg-app)',
                                            borderColor: 'var(--border-color)',
                                          }}
                                        >
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const key = `${buttonPrefix}_border_radius`;
                                              const curr = parseInt(settings[key] ?? '12');
                                              const nextVal = Math.max(0, curr - 2);
                                              updateSetting(key, nextVal);
                                            }}
                                            className="w-8 h-full flex items-center justify-center border-r hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                            style={{
                                              backgroundColor: 'var(--bg-card)',
                                              borderColor: 'var(--border-color)',
                                              color: 'var(--primary-accent)',
                                            }}
                                            title="Disminuir redondez"
                                          >
                                            <Minus size={12} />
                                          </button>

                                          <div className="flex-1 flex items-center justify-center px-1">
                                            <input
                                              type="number"
                                              min={0}
                                              max={100}
                                              value={settings[`${buttonPrefix}_border_radius`] ?? 12}
                                              onChange={(e) => {
                                                const key = `${buttonPrefix}_border_radius`;
                                                updateSetting(key, parseInt(e.target.value) || 0);
                                              }}
                                              className="w-full h-full text-center bg-transparent outline-none font-bold text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                              style={{ color: 'var(--text-main)' }}
                                            />
                                            <span className="text-xs font-extrabold opacity-60 ml-0.5 select-none" style={{ color: 'var(--text-muted)' }}>
                                              px
                                            </span>
                                          </div>

                                          <button
                                            type="button"
                                            onClick={() => {
                                              const key = `${buttonPrefix}_border_radius`;
                                              const curr = parseInt(settings[key] ?? '12');
                                              const nextVal = Math.min(100, curr + 2);
                                              updateSetting(key, nextVal);
                                            }}
                                            className="w-8 h-full flex items-center justify-center border-l hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                            style={{
                                              backgroundColor: 'var(--bg-card)',
                                              borderColor: 'var(--border-color)',
                                              color: 'var(--primary-accent)',
                                            }}
                                            title="Aumentar redondez"
                                          >
                                            <Plus size={12} />
                                          </button>
                                        </div>
                                      </div>

                                      {/* Glass */}
                                      <div>
                                        <div className="flex items-center justify-between mb-1">
                                          <label className="block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                                            Glass ({settings[`${buttonPrefix}_bg_opacity`] ?? 100}%)
                                          </label>
                                          <label className="relative flex items-center cursor-pointer shrink-0 select-none">
                                            <input
                                              type="checkbox"
                                              checked={settings[`${buttonPrefix}_glass_enabled`] ?? true}
                                              onChange={(e) => {
                                                const key = `${buttonPrefix}_glass_enabled`;
                                                updateSetting(key, e.target.checked);
                                              }}
                                              className="sr-only peer"
                                            />
                                            <div
                                              className="w-4 h-4 rounded border flex items-center justify-center transition-all peer-checked:border-[var(--primary-accent)] peer-checked:bg-[var(--primary-accent)]"
                                              style={{
                                                borderColor: (settings[`${buttonPrefix}_glass_enabled`] ?? true) ? 'var(--primary-accent)' : 'var(--border-color)',
                                                backgroundColor: (settings[`${buttonPrefix}_glass_enabled`] ?? true) ? 'var(--primary-accent)' : 'var(--bg-card)',
                                              }}
                                            >
                                              {(settings[`${buttonPrefix}_glass_enabled`] ?? true) && (
                                                <Check size={11} className="text-white stroke-[3]" />
                                              )}
                                            </div>
                                          </label>
                                        </div>

                                        <div
                                          className={`flex items-center h-9 rounded-xl border px-3 transition-opacity ${
                                            !(settings[`${buttonPrefix}_glass_enabled`] ?? true) ? 'opacity-40 pointer-events-none' : ''
                                          }`}
                                          style={{
                                            backgroundColor: 'var(--bg-app)',
                                            borderColor: 'var(--border-color)',
                                          }}
                                        >
                                          <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            step="1"
                                            value={settings[`${buttonPrefix}_bg_opacity`] ?? 100}
                                            onChange={(e) => {
                                              const key = `${buttonPrefix}_bg_opacity`;
                                              updateSetting(key, parseInt(e.target.value));
                                            }}
                                            className="w-full h-1.5 rounded-lg cursor-pointer"
                                            style={{
                                              accentColor: 'var(--primary-accent)',
                                            }}
                                            title="Opacidad del vidrio"
                                            disabled={!(settings[`${buttonPrefix}_glass_enabled`] ?? true)}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* 2.1.3 SUB-PESTAÑA LOGOS EN PRECARGA / QR (EXCLUSIVAMENTE LOGO DEL PROYECTO) */}
                        {precargaSubTab === 'logos' && (() => {
                          const displayProjectLogo = settings.project_logo_precarga_url || '/dinvited.png';

                          // Estado activo del logo en Precarga/QR: 'precarga' o 'qr'
                          const activePrecargaState = precargaLogoState;

                          // Helper para Partner/Project Logo en Precarga o QR
                          const getPrecargaPartnerVal = (field: string, defaultVal: any) => {
                            const statePrefix = activePrecargaState === 'qr' ? 'qr_' : '';
                            const key = `partner_logo_${statePrefix}precarga_${field}`;
                            if (settings[key] !== undefined) return settings[key];
                            // Fallback al valor general de precarga si es QR
                            if (activePrecargaState === 'qr' && settings[`partner_logo_precarga_${field}`] !== undefined) {
                              return settings[`partner_logo_precarga_${field}`];
                            }
                            return defaultVal;
                          };

                          const updatePrecargaPartnerLogo = (field: string, value: any) => {
                            const statePrefix = activePrecargaState === 'qr' ? 'qr_' : '';
                            updateSetting(`partner_logo_${statePrefix}precarga_${field}`, value);
                          };

                          const partnerV = getPrecargaPartnerVal('position_v', 'bottom');
                          const partnerH = getPrecargaPartnerVal('position_h', 'center');
                          const partnerSize = getPrecargaPartnerVal('size', 40);
                          const partnerUnit = getPrecargaPartnerVal('unit', 'px');

                          const precargaVisible = settings.precarga_show_logo ?? settings.partner_logo_show_precarga ?? true;
                          const qrVisible = settings.qr_show_logo ?? settings.partner_logo_show_qr ?? true;
                          const isCurrentVisible = activePrecargaState === 'qr' ? qrVisible : precargaVisible;

                          const stateLabels: Record<string, string> = { precarga: 'Precarga', qr: 'QR' };

                          return (
                            <div className="w-full">
                              {/* BLOQUE: LOGO DEL PROYECTO (POWERED BY) EN PRECARGA / QR */}
                              <div className="rounded-2xl p-3 border shadow-sm flex flex-col justify-between" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                <div>
                                  <div className="pb-2 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                    <div className="flex items-center gap-2">
                                      <ImageIcon size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                      <div className="flex flex-col leading-tight">
                                        <h3 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-main)' }}>
                                          <span>Logo del Programa</span>
                                          <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase text-white shadow-2xs" style={{ backgroundColor: 'var(--primary-accent)' }}>
                                            {stateLabels[activePrecargaState]}
                                          </span>
                                        </h3>
                                        <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                          Logo dInvited del pie de pantalla de {stateLabels[activePrecargaState].toLowerCase()}
                                        </span>
                                      </div>
                                    </div>

                                    {/* CONTROLES DE PANTALLA (PRECARGA / QR) Y VISIBILIDAD EN CADA BOTAB */}
                                     <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                       {[
                                         { id: 'precarga', label: 'Precarga', icon: Hourglass, showKey: 'precarga_show_logo', partnerKey: 'partner_logo_show_precarga' },
                                         { id: 'qr', label: 'QR', icon: QrCode, showKey: 'qr_show_logo', partnerKey: 'partner_logo_show_qr' },
                                       ].map((st) => {
                                         const Icon = st.icon;
                                         const isSelected = activePrecargaState === st.id;
                                         const isVisible = st.id === 'qr' ? qrVisible : precargaVisible;
                                         return (
                                           <div
                                             key={st.id}
                                             onClick={() => {
                                               setPrecargaLogoState(st.id as any);
                                               setPreviewView(st.id);
                                             }}
                                             className="botab-item select-none cursor-pointer"
                                             style={{
                                               backgroundColor: isSelected ? 'var(--primary-accent)' : 'transparent',
                                               color: isSelected ? '#ffffff' : 'var(--text-muted)',
                                             }}
                                           >
                                             {/* CHECK / VISIBILIDAD A LA IZQUIERDA DEL BOTAB */}
                                             <button
                                               type="button"
                                               onClick={(e) => {
                                                 e.stopPropagation();
                                                 updateSetting(st.showKey, !isVisible);
                                                 updateSetting(st.partnerKey, !isVisible);
                                               }}
                                               className="flex items-center justify-center transition-all cursor-pointer opacity-90 hover:opacity-100 mr-0.5"
                                               style={{
                                                 color: isSelected ? '#ffffff' : isVisible ? 'var(--primary-accent)' : 'var(--text-muted)',
                                               }}
                                               title={isVisible ? `Visible en ${st.label} (Clic para ocultar)` : `Oculto en ${st.label} (Clic para mostrar)`}
                                             >
                                               {isVisible ? <Check size={12} className="stroke-[3]" /> : <EyeOff size={11} className="opacity-40" />}
                                             </button>

                                             <Icon size={12} />
                                             <span>{st.label}</span>
                                           </div>
                                         );
                                       })}
                                     </div>
                                   </div>

                                   {/* GRID INTERNO: VISTA PREVIA Y CONTROLES */}
                                   <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2">
                                     {/* VISTA PREVIA */}
                                     <div className="md:col-span-4 flex flex-col items-center justify-center">
                                       <div
                                         className="relative w-full h-full min-h-[85px] rounded-xl border overflow-hidden flex flex-col items-center justify-center p-2 shrink-0"
                                         style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                                       >
                                         {(() => {
                                           const statePrefix = activePrecargaState === 'qr' ? 'qr_' : '';
                                           const poweredPos = settings[`${statePrefix}powered_by_position`] || settings[`partner_logo_${statePrefix}precarga_powered_by_position`] || settings.precarga_powered_by_position || 'top';
                                           let flexDirClass = 'flex-col';
                                           if (poweredPos === 'bottom') flexDirClass = 'flex-col-reverse';
                                           else if (poweredPos === 'left') flexDirClass = 'flex-row items-center';
                                           else if (poweredPos === 'right') flexDirClass = 'flex-row-reverse items-center';

                                           const poweredText = settings[`${statePrefix}powered_by_text`] || settings.precarga_powered_by_text || 'Powered by';

                                           return (
                                             <div className={`flex ${flexDirClass} items-center justify-center gap-1.5`}>
                                               <span
                                                 className="tracking-widest uppercase select-none text-[9px] font-extrabold opacity-80 shrink-0"
                                                 style={{
                                                   fontFamily: settings.precarga_powered_by_font_family || 'Inter',
                                                   color: settings.precarga_powered_by_font_color || 'var(--text-main)',
                                                 }}
                                               >
                                                 {poweredText}
                                               </span>
                                               {displayProjectLogo ? (
                                                 <img src={displayProjectLogo} alt="Logo del Programa" className="max-h-10 max-w-full object-contain drop-shadow-md shrink-0" />
                                               ) : (
                                                 <div className="flex flex-col items-center justify-center text-center p-2 shrink-0">
                                                   <ImageIcon size={20} className="opacity-40 mb-1" style={{ color: 'var(--text-muted)' }} />
                                                   <span className="text-xs font-bold opacity-75" style={{ color: 'var(--text-main)' }}>Sin logo</span>
                                                 </div>
                                               )}
                                             </div>
                                           );
                                         })()}
                                       </div>
                                     </div>

                                     {/* CONTROLES LOGO PROGRAMA */}
                                     <div className="md:col-span-8 space-y-2.5">
                                       <div className="grid grid-cols-2 gap-2">
                                         {/* Vert */}
                                         <div>
                                           <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Alineación Vertical</label>
                                           <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                             {[
                                               { id: 'top', label: 'Arriba', icon: AlignVerticalJustifyStart },
                                               { id: 'center', label: 'Centro', icon: AlignVerticalJustifyCenter },
                                               { id: 'bottom', label: 'Abajo', icon: AlignVerticalJustifyEnd },
                                             ].map((pos) => {
                                               const Icon = pos.icon;
                                               return (
                                                 <button
                                                   key={pos.id}
                                                   type="button"
                                                   onClick={() => updatePrecargaPartnerLogo('position_v', pos.id)}
                                                   className="botab-item flex-1"
                                                   style={{
                                                     backgroundColor: partnerV === pos.id ? 'var(--primary-accent)' : 'transparent',
                                                     color: partnerV === pos.id ? '#ffffff' : 'var(--text-muted)',
                                                   }}
                                                   title={pos.label}
                                                 >
                                                   <Icon size={14} />
                                                 </button>
                                               );
                                             })}
                                           </div>
                                         </div>

                                         {/* Horiz */}
                                         <div>
                                           <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Alineación Horizontal</label>
                                           <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                             {[
                                               { id: 'left', label: 'Izquierda', icon: AlignLeft },
                                               { id: 'center', label: 'Centro', icon: AlignCenter },
                                               { id: 'right', label: 'Derecha', icon: AlignRight },
                                             ].map((pos) => {
                                               const Icon = pos.icon;
                                               return (
                                                 <button
                                                   key={pos.id}
                                                   type="button"
                                                   onClick={() => updatePrecargaPartnerLogo('position_h', pos.id)}
                                                   className="botab-item flex-1"
                                                   style={{
                                                     backgroundColor: partnerH === pos.id ? 'var(--primary-accent)' : 'transparent',
                                                     color: partnerH === pos.id ? '#ffffff' : 'var(--text-muted)',
                                                   }}
                                                   title={pos.label}
                                                 >
                                                   <Icon size={14} />
                                                 </button>
                                               );
                                             })}
                                           </div>
                                         </div>
                                       </div>

                                       {/* Tamaño y Ubicación Texto Powered By */}
                                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                         <div>
                                           <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Tamaño / Ancho Máximo</label>
                                           <CtrlPixelPorcentage
                                             value={partnerSize}
                                             unit={partnerUnit}
                                             onChangeValue={(v) => updatePrecargaPartnerLogo('size', v)}
                                             onChangeUnit={(u) => updatePrecargaPartnerLogo('unit', u)}
                                             min={10}
                                             max={partnerUnit === '%' ? 100 : 300}
                                           />
                                         </div>

                                         <div>
                                           <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Ubicación Texto</label>
                                           <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                             {[
                                               { id: 'top', label: 'Arriba' },
                                               { id: 'bottom', label: 'Abajo' },
                                               { id: 'left', label: 'Izq' },
                                               { id: 'right', label: 'Der' },
                                             ].map((posItem) => {
                                               const statePrefix = activePrecargaState === 'qr' ? 'qr_' : '';
                                               const currentPos = settings[`${statePrefix}powered_by_position`] || settings[`partner_logo_${statePrefix}precarga_powered_by_position`] || settings.precarga_powered_by_position || 'top';
                                               const isPosActive = currentPos === posItem.id;
                                               return (
                                                 <button
                                                   key={posItem.id}
                                                   type="button"
                                                   onClick={() => {
                                                     updateSetting(`${statePrefix}powered_by_position`, posItem.id);
                                                     updateSetting(`partner_logo_${statePrefix}precarga_powered_by_position`, posItem.id);
                                                   }}
                                                   className="botab-item flex-1 text-center"
                                                   style={{
                                                     backgroundColor: isPosActive ? 'var(--primary-accent)' : 'transparent',
                                                     color: isPosActive ? '#ffffff' : 'var(--text-muted)',
                                                   }}
                                                 >
                                                   {posItem.label}
                                                 </button>
                                               );
                                             })}
                                           </div>
                                         </div>
                                       </div>

                                       {/* Márgenes */}
                                       <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--border-color)' }}>
                                         <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Márgenes</label>
                                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                           {[
                                             { field: 'margin_top', unitField: 'margin_top_unit', label: 'Arriba' },
                                             { field: 'margin_bottom', unitField: 'margin_bottom_unit', label: 'Abajo' },
                                             { field: 'margin_left', unitField: 'margin_left_unit', label: 'Izquierda' },
                                             { field: 'margin_right', unitField: 'margin_right_unit', label: 'Derecha' },
                                           ].map((m) => {
                                             const val = getPrecargaPartnerVal(m.field, 0);
                                             const currentUnit = getPrecargaPartnerVal(m.unitField, 'px');
                                             return (
                                               <div key={m.field} className="flex flex-col gap-0.5">
                                                 <span className="text-[9px] font-bold" style={{ color: 'var(--text-muted)' }}>{m.label}</span>
                                                 <CtrlPixelPorcentage
                                                   value={val}
                                                   unit={currentUnit}
                                                   onChangeValue={(v) => updatePrecargaPartnerLogo(m.field, v)}
                                                   onChangeUnit={(u) => updatePrecargaPartnerLogo(m.unitField, u)}
                                                 />
                                               </div>
                                             );
                                           })}
                                         </div>
                                       </div>
                                     </div>
                                   </div>
                                 </div>
                               </div>
                             </div>
                         );
                       })()}
                     </div>



                   
                  </div>
                )}

                {/* 2. PANTALLAS ESPECÍFICAS (BIENVENIDA, GPS, REGISTRO, CÁMARA, GALERÍA) */}
                {mobileActiveView !== 'general' && (
                  <div className="space-y-4">
                    {/* CONTENIDO DE PANTALLAS (INFORMACIÓN Y TEXTOS) */}
                    <div className="space-y-4">
                        {true && (
                          <div className="rounded-2xl p-5 border space-y-4 shadow-sm" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                            {infoScreenTarget !== 'gallery' && (
                              <div className="pb-3 border-b flex items-center justify-between gap-3" style={{ borderColor: 'var(--border-color)' }}>
                              <h3 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-2" style={{ color: 'var(--text-main)' }}>
                                {infoScreenTarget === 'camera' ? (
                                  <>
                                    <Camera size={16} style={{ color: 'var(--primary-accent)' }} /> Ajustes de Cámara Móvil
                                  </>
                                ) : infoScreenTarget === 'gallery' ? (
                                  <>
                                    <ImageIcon size={16} style={{ color: 'var(--primary-accent)' }} /> Configuración de Galería
                                  </>
                                ) : infoScreenTarget === 'gps' ? (
                                  <>
                                    <MapPin size={16} style={{ color: 'var(--primary-accent)' }} /> Verificación GPS
                                  </>
                                ) : infoScreenTarget === 'registro' ? (
                                  <>
                                    <UserPlus size={16} style={{ color: 'var(--primary-accent)' }} /> Registro de Asistente
                                  </>
                                ) : (
                                  <>
                                    <Info size={16} style={{ color: 'var(--primary-accent)' }} /> Información y Textos de Bienvenida
                                  </>
                                )}
                              </h3>
                              </div>
                            )}

                            {/* CONTENIDO 1: BIENVENIDA */}
                            {infoScreenTarget === 'bienvenida' && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Titulo</label>
                                  <input
                                    type="text"
                                    value={settings.welcome_title ?? '¡Bienvenido al evento!'}
                                    onChange={(e) => updateSetting('welcome_title', e.target.value)}
                                    className="w-full rounded-xl px-3 py-2 border outline-none text-xs font-medium"
                                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Contenido</label>
                                  <input
                                    type="text"
                                    value={settings.welcome_subtitle ?? 'Prepárate para capturar los mejores momentos'}
                                    onChange={(e) => updateSetting('welcome_subtitle', e.target.value)}
                                    className="w-full rounded-xl px-3 py-2 border outline-none text-xs font-medium"
                                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Nombre del Evento</label>
                                  <input
                                    type="text"
                                    readOnly
                                    disabled
                                    value={eventData?.event_name || eventData?.name || eventData?.title || settings.welcome_event || settings.event_name || 'Evento'}
                                    className="w-full rounded-xl px-3 py-2 border outline-none text-xs font-medium opacity-70 cursor-not-allowed select-none"
                                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Texto Boton</label>
                                  <input
                                    type="text"
                                    value={settings.welcome_button_text ?? 'Ingresar'}
                                    onChange={(e) => updateSetting('welcome_button_text', e.target.value)}
                                    className="w-full rounded-xl px-3 py-2 border outline-none text-xs font-medium"
                                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                  />
                                </div>
                              </div>
                            )}

                            {/* CONTENIDO 2: GPS */}
                            {infoScreenTarget === 'gps' && (() => {
                              const eventAddress =
                                eventData?.location ||
                                eventData?.address ||
                                eventData?.itinerary?.[0]?.address ||
                                eventData?.itinerary?.[0]?.location_name ||
                                'Ubicación no especificada en el evento';

                              const activeEventColor =
                                eventData?.theme_color ||
                                (Array.isArray(eventColors) && eventColors.length > 0 ? eventColors[0] : null) ||
                                '#E07A5F';

                              const baseStyle =
                                settings.gps_map_base_style ??
                                (settings.gps_map_theme === 'dark' || settings.gps_map_theme === 'event_dark'
                                  ? 'dark'
                                  : settings.gps_map_theme === 'natural'
                                  ? 'standard'
                                  : 'light');
                              const isStandardOSM = baseStyle === 'standard';
                              const isDarkOSM = baseStyle === 'dark';

                              // Colores individuales de cada elemento
                              const mapBgColor = settings.gps_map_bg_color ?? (isDarkOSM ? '#0f172a' : '#fafaf9');
                              const mapRoadsColor = settings.gps_map_roads_color ?? activeEventColor;
                              const mapBuildingsColor = settings.gps_map_buildings_color ?? (isDarkOSM ? '#1e293b' : '#e2e8f0');
                              const mapParksColor = settings.gps_map_parks_color ?? (isDarkOSM ? '#064e3b' : '#dcfce7');
                              const mapWaterColor = settings.gps_map_water_color ?? (isDarkOSM ? '#082f49' : '#bfdbfe');

                              // Efectos fotométricos y ajustes de luz
                              const mapBrightness = typeof settings.gps_map_brightness === 'number' ? settings.gps_map_brightness : 100;
                              const mapContrast = typeof settings.gps_map_contrast === 'number' ? settings.gps_map_contrast : 100;
                              const mapSaturation = typeof settings.gps_map_saturation === 'number' ? settings.gps_map_saturation : 100;
                              const mapSepia = typeof settings.gps_map_sepia === 'number' ? settings.gps_map_sepia : 0;
                              const mapInvert = !!settings.gps_map_invert;

                              // Pin y Radio
                              const mapPinColor = settings.gps_map_pin_color ?? mapRoadsColor ?? activeEventColor;
                              const mapCircleColor = settings.gps_map_circle_color ?? mapRoadsColor ?? activeEventColor;
                              const mapCircleOpacity = typeof settings.gps_map_circle_opacity === 'number' ? settings.gps_map_circle_opacity : 18;
                              const mapCircleWeight = typeof settings.gps_map_circle_weight === 'number' ? settings.gps_map_circle_weight : 2;
                              const mapCircleDashed = !!settings.gps_map_circle_dashed;

                              const hexToRgb01 = (hex: string): [number, number, number] => {
                                let c = (hex || '').replace('#', '');
                                if (c.length === 3) c = c.split('').map((x) => x + x).join('');
                                const num = parseInt(c, 16);
                                if (isNaN(num)) return [1, 1, 1];
                                return [
                                  ((num >> 16) & 255) / 255,
                                  ((num >> 8) & 255) / 255,
                                  (num & 255) / 255,
                                ];
                              };

                              const [rBg, gBg, bBg] = hexToRgb01(mapBgColor);
                              const [rRoads, gRoads, bRoads] = hexToRgb01(mapRoadsColor);
                              const [rBld, gBld, bBld] = hexToRgb01(mapBuildingsColor);
                              const [rParks, gParks, bParks] = hexToRgb01(mapParksColor);
                              const [rWater, gWater, bWater] = hexToRgb01(mapWaterColor);

                              // Mapeo en 5 puntos para el filtro SVG
                              const tableR = isDarkOSM
                                ? `${rBg.toFixed(3)} ${rWater.toFixed(3)} ${rParks.toFixed(3)} ${rBld.toFixed(3)} ${rRoads.toFixed(3)}`
                                : `${rRoads.toFixed(3)} ${rBld.toFixed(3)} ${rParks.toFixed(3)} ${rWater.toFixed(3)} ${rBg.toFixed(3)}`;

                              const tableG = isDarkOSM
                                ? `${gBg.toFixed(3)} ${gWater.toFixed(3)} ${gParks.toFixed(3)} ${gBld.toFixed(3)} ${gRoads.toFixed(3)}`
                                : `${gRoads.toFixed(3)} ${gBld.toFixed(3)} ${gParks.toFixed(3)} ${gWater.toFixed(3)} ${gBg.toFixed(3)}`;

                              const tableB = isDarkOSM
                                ? `${bBg.toFixed(3)} ${bWater.toFixed(3)} ${bParks.toFixed(3)} ${bBld.toFixed(3)} ${bRoads.toFixed(3)}`
                                : `${bRoads.toFixed(3)} ${bBld.toFixed(3)} ${bParks.toFixed(3)} ${bWater.toFixed(3)} ${bBg.toFixed(3)}`;

                              const tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
                              const tileAttribution =
                                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

                              const rawGpsLat = settings.welcome_gps_latitude ?? eventData?.latitude ?? eventData?.itinerary?.[0]?.latitude;
                              const rawGpsLng = settings.welcome_gps_longitude ?? eventData?.longitude ?? eventData?.itinerary?.[0]?.longitude;
                              const gpsCurrentLat = rawGpsLat !== null && rawGpsLat !== undefined && rawGpsLat !== '' ? Number(rawGpsLat) : null;
                              const gpsCurrentLng = rawGpsLng !== null && rawGpsLng !== undefined && rawGpsLng !== '' ? Number(rawGpsLng) : null;
                              const gpsHasCoords = gpsCurrentLat !== null && gpsCurrentLng !== null && !isNaN(gpsCurrentLat) && !isNaN(gpsCurrentLng);
                              const gpsMapCenter: [number, number] = gpsHasCoords ? [gpsCurrentLat, gpsCurrentLng] : [10.4806, -66.9036];

                              return (
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                                  {/* COLUMNA IZQUIERDA: Formulario */}
                                  <div className="space-y-3">
                                    {/* FILA 1: Titulo y Contenido */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                      <div>
                                        <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Titulo</label>
                                        <input
                                          type="text"
                                          value={settings.gps_title ?? 'Verificación GPS'}
                                          onChange={(e) => updateSetting('gps_title', e.target.value)}
                                          className="w-full rounded-xl px-3 py-2 border outline-none text-xs font-medium"
                                          style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                        />
                                      </div>

                                      <div>
                                        <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Contenido</label>
                                        <input
                                          type="text"
                                          value={settings.gps_subtitle ?? 'Debes estar en el lugar del evento para ingresar'}
                                          onChange={(e) => updateSetting('gps_subtitle', e.target.value)}
                                          className="w-full rounded-xl px-3 py-2 border outline-none text-xs font-medium"
                                          style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                        />
                                      </div>
                                    </div>

                                    {/* FILA 2: Evento (2/6) y Mensaje de Error (4/6) */}
                                    <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                                      <div className="sm:col-span-2">
                                        <label className="block text-xs font-bold mb-1.5 truncate" style={{ color: 'var(--text-muted)' }}>Evento</label>
                                        <input
                                          type="text"
                                          readOnly
                                          disabled
                                          value={eventData?.event_name || eventData?.name || eventData?.title || settings.welcome_event || settings.event_name || 'Evento'}
                                          className="w-full rounded-xl px-3 py-2 border outline-none text-xs font-medium opacity-70 cursor-not-allowed select-none"
                                          style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                        />
                                      </div>

                                      <div className="sm:col-span-4">
                                        <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Mensaje de Error</label>
                                        <input
                                          type="text"
                                          value={settings.welcome_gps_error_msg ?? 'Debes estar en el lugar del evento para continuar'}
                                          onChange={(e) => updateSetting('welcome_gps_error_msg', e.target.value)}
                                          className="w-full rounded-xl px-3 py-2 border outline-none text-xs font-medium"
                                          style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                        />
                                      </div>
                                    </div>

                                    {/* FILA 3: Dirección del Evento */}
                                    <div>
                                      <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                        Dirección del Evento
                                      </label>
                                      <div className="relative flex items-center">
                                        <MapPin size={15} className="absolute left-3 text-primary-500 pointer-events-none" />
                                        <input
                                          type="text"
                                          value={settings.welcome_gps_address ?? eventAddress}
                                          onChange={(e) => updateSetting('welcome_gps_address', e.target.value)}
                                          placeholder="Dirección o lugar del evento..."
                                          className="w-full rounded-xl pl-9 pr-3 py-2 border outline-none text-xs font-medium"
                                          style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                        />
                                      </div>
                                    </div>

                                    {/* FILA 4: Rango y Suiche de Activación */}
                                    <div className="flex items-end justify-between gap-3 pt-1">
                                      <div className="flex-1 min-w-0">
                                        <label className="block text-xs font-bold mb-1.5 truncate" style={{ color: 'var(--text-muted)' }}>Radio (Metros)</label>
                                        <div
                                          className="flex items-center h-9 rounded-xl border overflow-hidden transition-all focus-within:ring-1 focus-within:ring-[var(--primary-accent)] w-full shadow-2xs"
                                          style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                                        >
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const curr = parseFloat(settings.welcome_gps_radius ?? '500') || 500;
                                              const nextVal = Math.max(10, Math.round(curr - 50));
                                              updateSetting('welcome_gps_radius', nextVal.toString());
                                            }}
                                            className="w-8 h-full flex items-center justify-center border-r hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                                            title="Disminuir radio"
                                          >
                                            <Minus size={12} />
                                          </button>

                                          <div className="flex-1 flex items-center justify-center px-1">
                                            <input
                                              type="number"
                                              min={10}
                                              max={10000}
                                              step={50}
                                              value={settings.welcome_gps_radius ?? '500'}
                                              onChange={(e) => updateSetting('welcome_gps_radius', e.target.value)}
                                              className="w-full h-full text-center bg-transparent outline-none font-bold text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                              style={{ color: 'var(--text-main)' }}
                                            />
                                            <span className="text-xs font-extrabold opacity-60 ml-0.5 select-none" style={{ color: 'var(--text-muted)' }}>m</span>
                                          </div>

                                          <button
                                            type="button"
                                            onClick={() => {
                                              const curr = parseFloat(settings.welcome_gps_radius ?? '500') || 500;
                                              const nextVal = Math.min(10000, Math.round(curr + 50));
                                              updateSetting('welcome_gps_radius', nextVal.toString());
                                            }}
                                            className="w-8 h-full flex items-center justify-center border-l hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-colors cursor-pointer shrink-0"
                                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                                            title="Aumentar radio"
                                          >
                                            <Plus size={12} />
                                          </button>
                                        </div>
                                      </div>

                                      <div className="shrink-0 flex flex-col items-center">
                                        <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Activar GPS</label>
                                        <div className="h-9 flex items-center gap-2">
                                          <button
                                            type="button"
                                            role="switch"
                                            aria-checked={settings.welcome_gps_enabled ?? false}
                                            onClick={() => updateSetting('welcome_gps_enabled', !(settings.welcome_gps_enabled ?? false))}
                                            className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none"
                                            style={{
                                              backgroundColor: settings.welcome_gps_enabled ? 'var(--primary-accent)' : 'rgba(150, 150, 150, 0.3)',
                                            }}
                                            title={settings.welcome_gps_enabled ? 'GPS Activado (Clic para desactivar)' : 'GPS Desactivado (Clic para activar)'}
                                          >
                                            <span
                                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                                settings.welcome_gps_enabled ? 'translate-x-5' : 'translate-x-0'
                                              }`}
                                            />
                                          </button>
                                          <span className="text-[11px] font-bold select-none" style={{ color: settings.welcome_gps_enabled ? 'var(--primary-accent)' : 'var(--text-muted)' }}>
                                            {settings.welcome_gps_enabled ? 'Sí' : 'No'}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* COLUMNA DERECHA: Mapa Interactivo */}
                                  <div className="space-y-3">

                                    {/* Mapa interactivo con tamaño generoso y tinte en vivo */}
                                    <div className="flex flex-col gap-1.5 w-full">
                                      <div
                                        className="h-72 sm:h-80 w-full rounded-xl overflow-hidden border z-0 relative shadow-inner"
                                        style={{ borderColor: 'var(--border-color)', backgroundColor: mapBgColor }}
                                      >
                                        <style>{`
                                          .osm-custom-tile-filter {
                                            filter: url(#osmCustomColorFilter)
                                                    brightness(${mapBrightness}%)
                                                    contrast(${mapContrast}%)
                                                    saturate(${mapSaturation}%)
                                                    sepia(${mapSepia}%)
                                                    ${mapInvert ? 'invert(100%) hue-rotate(180deg)' : ''} !important;
                                          }
                                        `}</style>
                                        <svg className="absolute w-0 h-0 overflow-hidden pointer-events-none" aria-hidden="true">
                                          <filter id="osmCustomColorFilter" colorInterpolationFilters="sRGB">
                                            <feColorMatrix
                                              type="matrix"
                                              values="
                                                0.33 0.33 0.33 0 0
                                                0.33 0.33 0.33 0 0
                                                0.33 0.33 0.33 0 0
                                                0 0 0 1 0"
                                              result="gray"
                                            />
                                            <feComponentTransfer in="gray">
                                              <feFuncR type="table" tableValues={tableR} />
                                              <feFuncG type="table" tableValues={tableG} />
                                              <feFuncB type="table" tableValues={tableB} />
                                            </feComponentTransfer>
                                          </filter>
                                        </svg>

                                        <MapContainer
                                          key={`${tileUrl}-${baseStyle}`}
                                          center={gpsMapCenter}
                                          zoom={gpsHasCoords ? 15 : 13}
                                          style={{ height: '100%', width: '100%', zIndex: 0 }}
                                        >
                                          <TileLayer
                                            key={`${tileUrl}-${baseStyle}`}
                                            attribution={tileAttribution}
                                            url={tileUrl}
                                            className={isStandardOSM ? '' : 'osm-custom-tile-filter'}
                                          />

                                          <GpsMapController coords={gpsHasCoords ? [gpsCurrentLat!, gpsCurrentLng!] : null} />
                                          <GpsMapEvents
                                            setCoordinates={(lat, lng) => {
                                              updateSetting('welcome_gps_latitude', lat);
                                              updateSetting('welcome_gps_longitude', lng);
                                            }}
                                          />
                                          {gpsHasCoords && (
                                            <>
                                              <Marker
                                                position={[gpsCurrentLat!, gpsCurrentLng!]}
                                                icon={createGpsCustomIcon(mapPinColor)}
                                                draggable={true}
                                                eventHandlers={{
                                                  dragend(e) {
                                                    const marker = e.target;
                                                    const pos = marker.getLatLng();
                                                    updateSetting('welcome_gps_latitude', pos.lat);
                                                    updateSetting('welcome_gps_longitude', pos.lng);
                                                  },
                                                }}
                                              />
                                              <Circle
                                                center={[gpsCurrentLat!, gpsCurrentLng!]}
                                                radius={Number(settings.welcome_gps_radius) || 500}
                                                pathOptions={{
                                                  color: mapCircleColor,
                                                  fillColor: mapCircleColor,
                                                  fillOpacity: (Number(mapCircleOpacity) || 18) / 100,
                                                  weight: Number(mapCircleWeight) || 2,
                                                  dashArray: mapCircleDashed ? '6, 6' : undefined,
                                                }}
                                              />
                                            </>
                                          )}
                                        </MapContainer>
                                      </div>

                                      {gpsHasCoords ? (
                                        <div className="flex items-center justify-between text-[11px] px-1" style={{ color: 'var(--text-muted)' }}>
                                          <span>Coordenadas GPS:</span>
                                          <span
                                            className="font-mono px-1.5 py-0.5 rounded border text-[10px]"
                                            style={{
                                              backgroundColor: 'var(--bg-app)',
                                              borderColor: 'var(--border-color)',
                                              color: 'var(--text-main)',
                                            }}
                                          >
                                            {gpsCurrentLat!.toFixed(5)}, {gpsCurrentLng!.toFixed(5)}
                                          </span>
                                        </div>
                                      ) : (
                                        <p className="text-[11px] text-amber-600 dark:text-amber-400 px-1">
                                          Haz clic en el mapa para marcar la ubicación GPS.
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}

                            {/* CONTENIDO 3: REGISTRO */}
                            {infoScreenTarget === 'registro' && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Titulo</label>
                                  <input
                                    type="text"
                                    value={settings.registro_title ?? 'Registro de Asistente'}
                                    onChange={(e) => updateSetting('registro_title', e.target.value)}
                                    className="w-full rounded-xl px-3 py-2 border outline-none text-xs font-medium"
                                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Contenido</label>
                                  <input
                                    type="text"
                                    value={settings.registro_subtitle ?? 'Ingresa tus datos para continuar'}
                                    onChange={(e) => updateSetting('registro_subtitle', e.target.value)}
                                    className="w-full rounded-xl px-3 py-2 border outline-none text-xs font-medium"
                                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                  />
                                </div>
                              </div>
                            )}

                            {/* CONTENIDO 4: CÁMARA */}
                            {infoScreenTarget === 'camera' && (() => {
                              const displayEventLogo = settings.event_logo_url || eventData?.logo_url || (eventData?.logo ? `/storage/${eventData.logo}` : null);
                              const getLogoSettingVal = (field: string, defaultVal: any) => {
                                const cameraKey = `event_logo_camera_${field}`;
                                if (settings[cameraKey] !== undefined) return settings[cameraKey];
                                const welcomeKey = `event_logo_welcome_${field}`;
                                if (settings[welcomeKey] !== undefined) return settings[welcomeKey];
                                if (settings[`event_logo_${field}`] !== undefined) return settings[`event_logo_${field}`];
                                return defaultVal;
                              };

                              const updateCameraLogoSetting = (field: string, value: any) => {
                                updateSetting(`event_logo_camera_${field}`, value);
                              };

                              const displayPartnerLogo = settings.project_logo_precarga_url || settings.partner_logo_precarga_url || settings.partner_logo_url || eventData?.partner_logo_url || eventData?.partner?.logo_url || "/dinvited.png";
                              const getPartnerLogoSettingVal = (field: string, defaultVal: any) => {
                                const cameraKey = `partner_logo_camera_${field}`;
                                if (settings[cameraKey] !== undefined) return settings[cameraKey];
                                const welcomeKey = `partner_logo_welcome_${field}`;
                                if (settings[welcomeKey] !== undefined) return settings[welcomeKey];
                                if (settings[`partner_logo_${field}`] !== undefined) return settings[`partner_logo_${field}`];
                                return defaultVal;
                              };

                              const updateCameraPartnerLogoSetting = (field: string, value: any) => {
                                updateSetting(`partner_logo_camera_${field}`, value);
                              };

                              const eventShow = settings['event_logo_show_camera'] ?? settings['event_logo_camera_show'] ?? (settings['event_logo_show_welcome'] ?? true);
                              const eventV = getLogoSettingVal('position_v', 'top');
                              const eventH = getLogoSettingVal('position_h', 'center');
                              const eventSize = getLogoSettingVal('size', 60);
                              const eventUnit = getLogoSettingVal('unit', 'px');

                              const partnerShow = settings['partner_logo_show_camera'] ?? settings['partner_logo_camera_show'] ?? (settings['partner_logo_show_welcome'] ?? true);
                              const partnerV = getPartnerLogoSettingVal('position_v', 'bottom');
                              const partnerH = getPartnerLogoSettingVal('position_h', 'center');
                              const partnerSize = getPartnerLogoSettingVal('size', 40);
                              const partnerUnit = getPartnerLogoSettingVal('unit', 'px');

                              return (
                                <div className="space-y-4">
                                  {/* AJUSTES BÁSICOS DE CÁMARA */}
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Instrucciones en Pantalla de Cámara</label>
                                      <input
                                        type="text"
                                        value={settings.camera_instructions}
                                        onChange={(e) => updateSetting('camera_instructions', e.target.value)}
                                        className="w-full rounded-xl px-3 py-2 border outline-none text-xs font-medium"
                                        style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                      />
                                    </div>

                                    <div className="flex items-center justify-between p-3 rounded-xl border self-end" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                      <div>
                                        <p className="text-xs font-bold" style={{ color: 'var(--text-main)' }}>Rejilla de Composición (Grid Overlay)</p>
                                        <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Muestra la rejilla de los tercios en el visor de cámara</p>
                                      </div>
                                      <input
                                        type="checkbox"
                                        checked={settings.camera_show_grid}
                                        onChange={(e) => updateSetting('camera_show_grid', e.target.checked)}
                                        className="w-4 h-4 rounded cursor-pointer"
                                      />
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    {/* SECCIÓN: LOGO DEL EVENTO EN CÁMARA */}
                                    <div className="rounded-2xl p-4 border shadow-sm flex flex-col justify-between" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                    <div>
                                      <div className="pb-2 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                        <div className="flex items-center gap-2">
                                          <ImageIcon size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                          <div className="flex flex-col leading-tight">
                                            <h3 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-main)' }}>
                                              <span>Logo del Evento</span>
                                              <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase text-white shadow-2xs" style={{ backgroundColor: 'var(--primary-accent)' }}>
                                                Cámara
                                              </span>
                                            </h3>
                                            <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                              Configurando la pantalla de Cámara
                                            </span>
                                          </div>
                                        </div>

                                        {/* VISIBILIDAD DE LOGO EVENTO EN CÁMARA */}
                                        <div className="flex items-center gap-2">
                                          <span className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                                            {eventShow ? 'Visible' : 'Oculto'}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const nextVal = !eventShow;
                                              updateSetting('event_logo_show_camera', nextVal);
                                              updateSetting('event_logo_camera_show', nextVal);
                                            }}
                                            className="h-7 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                                            style={{
                                              backgroundColor: eventShow ? 'var(--primary-accent)' : 'var(--bg-app)',
                                              color: eventShow ? '#ffffff' : 'var(--text-muted)',
                                              border: '1px solid var(--border-color)',
                                            }}
                                            title={eventShow ? 'Ocultar en cámara' : 'Mostrar en cámara'}
                                          >
                                            {eventShow ? <Check size={13} className="stroke-[3]" /> : <EyeOff size={13} />}
                                            <span>{eventShow ? 'Mostrar' : 'Ocultar'}</span>
                                          </button>
                                        </div>
                                      </div>

                                      {/* GRID INTERNO: IZQ = VISTA PREVIA, DER = CONTROLES */}
                                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3">
                                        {/* VISTA PREVIA LOGO EVENTO */}
                                        <div className="md:col-span-4 flex flex-col items-center justify-center">
                                          <div
                                            className="relative w-full h-full min-h-[140px] rounded-xl border overflow-hidden flex flex-col items-center justify-center p-3"
                                            style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                                          >
                                            {displayEventLogo ? (
                                              <div className="relative w-full h-full flex flex-col items-center justify-center">
                                                <img src={displayEventLogo} alt="Logo Evento" className="max-h-24 max-w-full object-contain drop-shadow-md" />
                                              </div>
                                            ) : (
                                              <div className="flex flex-col items-center justify-center text-center p-2">
                                                <ImageIcon size={20} className="opacity-40 mb-1" style={{ color: 'var(--text-muted)' }} />
                                                <span className="text-xs font-bold opacity-75" style={{ color: 'var(--text-main)' }}>
                                                  Sin logo registrado
                                                </span>
                                                <span className="text-[10px] opacity-60 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                                  El evento en BD no tiene un logo cargado
                                                </span>
                                              </div>
                                            )}
                                          </div>
                                        </div>

                                        {/* CONTROLES LOGO EVENTO */}
                                        <div className="md:col-span-8 space-y-2.5">
                                          <div className="grid grid-cols-2 gap-2">
                                            {/* Alineación Vertical */}
                                            <div>
                                              <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                                Alineación Vertical
                                              </label>
                                              <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                                {[
                                                  { id: 'top', label: 'Arriba', icon: AlignVerticalJustifyStart },
                                                  { id: 'center', label: 'Centro', icon: AlignVerticalJustifyCenter },
                                                  { id: 'bottom', label: 'Abajo', icon: AlignVerticalJustifyEnd },
                                                ].map((pos) => {
                                                  const Icon = pos.icon;
                                                  const isActive = eventV === pos.id;
                                                  return (
                                                    <button
                                                      key={pos.id}
                                                      type="button"
                                                      onClick={() => updateCameraLogoSetting('position_v', pos.id)}
                                                      className="botab-item flex-1"
                                                      style={{
                                                        backgroundColor: isActive ? 'var(--primary-accent)' : 'transparent',
                                                        color: isActive ? '#ffffff' : 'var(--text-muted)',
                                                        cursor: 'pointer',
                                                      }}
                                                      title={pos.label}
                                                    >
                                                      <Icon size={14} />
                                                    </button>
                                                  );
                                                })}
                                              </div>
                                            </div>

                                            {/* Alineación Horizontal */}
                                            <div>
                                              <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                                Alineación Horizontal
                                              </label>
                                              <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                                {[
                                                  { id: 'left', label: 'Izquierda', icon: AlignLeft },
                                                  { id: 'center', label: 'Centro', icon: AlignCenter },
                                                  { id: 'right', label: 'Derecha', icon: AlignRight },
                                                ].map((pos) => {
                                                  const Icon = pos.icon;
                                                  const isActive = eventH === pos.id;
                                                  return (
                                                    <button
                                                      key={pos.id}
                                                      type="button"
                                                      onClick={() => updateCameraLogoSetting('position_h', pos.id)}
                                                      className="botab-item flex-1"
                                                      style={{
                                                        backgroundColor: isActive ? 'var(--primary-accent)' : 'transparent',
                                                        color: isActive ? '#ffffff' : 'var(--text-muted)',
                                                        cursor: 'pointer',
                                                      }}
                                                      title={pos.label}
                                                    >
                                                      <Icon size={14} />
                                                    </button>
                                                  );
                                                })}
                                              </div>
                                            </div>
                                          </div>

                                          {/* Tamaño / Ancho Máximo */}
                                          <div>
                                            <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                              Tamaño / Ancho Máximo
                                            </label>
                                            <CtrlPixelPorcentage
                                              value={eventSize}
                                              unit={eventUnit}
                                              onChangeValue={(v) => updateCameraLogoSetting('size', v)}
                                              onChangeUnit={(u) => updateCameraLogoSetting('unit', u)}
                                              min={10}
                                              max={eventUnit === '%' ? 100 : 300}
                                            />
                                          </div>

                                          {/* Márgenes independientes */}
                                          <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--border-color)' }}>
                                            <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                              Márgenes
                                            </label>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                              {[
                                                { field: 'margin_top', unitField: 'margin_top_unit', label: 'Arriba' },
                                                { field: 'margin_bottom', unitField: 'margin_bottom_unit', label: 'Abajo' },
                                                { field: 'margin_left', unitField: 'margin_left_unit', label: 'Izquierda' },
                                                { field: 'margin_right', unitField: 'margin_right_unit', label: 'Derecha' },
                                              ].map((m) => {
                                                const val = getLogoSettingVal(m.field, 0);
                                                const currentUnit = getLogoSettingVal(m.unitField, getLogoSettingVal('margin_unit', 'px'));
                                                return (
                                                  <div key={m.field} className="flex flex-col gap-0.5">
                                                    <span className="text-[9px] font-bold" style={{ color: 'var(--text-muted)' }}>{m.label}</span>
                                                    <CtrlPixelPorcentage
                                                      value={val}
                                                      unit={currentUnit}
                                                      onChangeValue={(v) => updateCameraLogoSetting(m.field, v)}
                                                      onChangeUnit={(u) => updateCameraLogoSetting(m.unitField, u)}
                                                      min={-100}
                                                      max={currentUnit === '%' ? 100 : 200}
                                                    />
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* SECCIÓN: LOGO DEL PARTNER EN CÁMARA */}
                                  <div className="rounded-2xl p-4 border shadow-sm flex flex-col justify-between" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                    <div>
                                      <div className="pb-2 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                        <div className="flex items-center gap-2">
                                          <Smartphone size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                          <div className="flex flex-col leading-tight">
                                            <h3 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-main)' }}>
                                              <span>Logo del Partner / Programa</span>
                                              <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase text-white shadow-2xs" style={{ backgroundColor: 'var(--primary-accent)' }}>
                                                Cámara
                                              </span>
                                            </h3>
                                            <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                              Configurando logo del partner en Cámara
                                            </span>
                                          </div>
                                        </div>

                                        {/* VISIBILIDAD DE LOGO PARTNER EN CÁMARA */}
                                        <div className="flex items-center gap-2">
                                          <span className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                                            {partnerShow ? 'Visible' : 'Oculto'}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const nextVal = !partnerShow;
                                              updateSetting('partner_logo_show_camera', nextVal);
                                              updateSetting('partner_logo_camera_show', nextVal);
                                            }}
                                            className="h-7 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                                            style={{
                                              backgroundColor: partnerShow ? 'var(--primary-accent)' : 'var(--bg-app)',
                                              color: partnerShow ? '#ffffff' : 'var(--text-muted)',
                                              border: '1px solid var(--border-color)',
                                            }}
                                            title={partnerShow ? 'Ocultar en cámara' : 'Mostrar en cámara'}
                                          >
                                            {partnerShow ? <Check size={13} className="stroke-[3]" /> : <EyeOff size={13} />}
                                            <span>{partnerShow ? 'Mostrar' : 'Ocultar'}</span>
                                          </button>
                                        </div>
                                      </div>

                                      {/* GRID INTERNO: IZQ = VISTA PREVIA, DER = CONTROLES */}
                                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3">
                                        <div className="md:col-span-4 flex flex-col items-center justify-center">
                                          <div
                                            className="relative w-full h-full min-h-[140px] rounded-xl border overflow-hidden flex flex-col items-center justify-center p-3"
                                            style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                                          >
                                            {displayPartnerLogo ? (
                                              <div className="relative w-full h-full flex flex-col items-center justify-center">
                                                <img src={displayPartnerLogo} alt="Logo Partner" className="max-h-24 max-w-full object-contain drop-shadow-md" />
                                              </div>
                                            ) : (
                                              <div className="flex flex-col items-center justify-center text-center p-2">
                                                <Smartphone size={20} className="opacity-40 mb-1" style={{ color: 'var(--text-muted)' }} />
                                                <span className="text-xs font-bold opacity-75" style={{ color: 'var(--text-main)' }}>
                                                  Sin logo partner
                                                </span>
                                              </div>
                                            )}
                                          </div>
                                        </div>

                                        <div className="md:col-span-8 space-y-2.5">
                                          <div className="grid grid-cols-2 gap-2">
                                            {/* Alineación Vertical Partner */}
                                            <div>
                                              <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                                Alineación Vertical
                                              </label>
                                              <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                                {[
                                                  { id: 'top', label: 'Arriba', icon: AlignVerticalJustifyStart },
                                                  { id: 'center', label: 'Centro', icon: AlignVerticalJustifyCenter },
                                                  { id: 'bottom', label: 'Abajo', icon: AlignVerticalJustifyEnd },
                                                ].map((pos) => {
                                                  const Icon = pos.icon;
                                                  const isActive = partnerV === pos.id;
                                                  return (
                                                    <button
                                                      key={pos.id}
                                                      type="button"
                                                      onClick={() => updateCameraPartnerLogoSetting('position_v', pos.id)}
                                                      className="botab-item flex-1"
                                                      style={{
                                                        backgroundColor: isActive ? 'var(--primary-accent)' : 'transparent',
                                                        color: isActive ? '#ffffff' : 'var(--text-muted)',
                                                        cursor: 'pointer',
                                                      }}
                                                      title={pos.label}
                                                    >
                                                      <Icon size={14} />
                                                    </button>
                                                  );
                                                })}
                                              </div>
                                            </div>

                                            {/* Alineación Horizontal Partner */}
                                            <div>
                                              <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                                Alineación Horizontal
                                              </label>
                                              <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                                {[
                                                  { id: 'left', label: 'Izquierda', icon: AlignLeft },
                                                  { id: 'center', label: 'Centro', icon: AlignCenter },
                                                  { id: 'right', label: 'Derecha', icon: AlignRight },
                                                ].map((pos) => {
                                                  const Icon = pos.icon;
                                                  const isActive = partnerH === pos.id;
                                                  return (
                                                    <button
                                                      key={pos.id}
                                                      type="button"
                                                      onClick={() => updateCameraPartnerLogoSetting('position_h', pos.id)}
                                                      className="botab-item flex-1"
                                                      style={{
                                                        backgroundColor: isActive ? 'var(--primary-accent)' : 'transparent',
                                                        color: isActive ? '#ffffff' : 'var(--text-muted)',
                                                        cursor: 'pointer',
                                                      }}
                                                      title={pos.label}
                                                    >
                                                      <Icon size={14} />
                                                    </button>
                                                  );
                                                })}
                                              </div>
                                            </div>
                                          </div>

                                          {/* Tamaño */}
                                          <div>
                                            <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                              Tamaño / Ancho Máximo
                                            </label>
                                            <CtrlPixelPorcentage
                                              value={partnerSize}
                                              unit={partnerUnit}
                                              onChangeValue={(v) => updateCameraPartnerLogoSetting('size', v)}
                                              onChangeUnit={(u) => updateCameraPartnerLogoSetting('unit', u)}
                                              min={10}
                                              max={partnerUnit === '%' ? 100 : 300}
                                            />
                                          </div>

                                          {/* Márgenes */}
                                          <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--border-color)' }}>
                                            <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>
                                              Márgenes
                                            </label>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                              {[
                                                { field: 'margin_top', unitField: 'margin_top_unit', label: 'Arriba' },
                                                { field: 'margin_bottom', unitField: 'margin_bottom_unit', label: 'Abajo' },
                                                { field: 'margin_left', unitField: 'margin_left_unit', label: 'Izquierda' },
                                                { field: 'margin_right', unitField: 'margin_right_unit', label: 'Derecha' },
                                              ].map((m) => {
                                                const val = getPartnerLogoSettingVal(m.field, 0);
                                                const currentUnit = getPartnerLogoSettingVal(m.unitField, getPartnerLogoSettingVal('margin_unit', 'px'));
                                                return (
                                                  <div key={m.field} className="flex flex-col gap-0.5">
                                                    <span className="text-[9px] font-bold" style={{ color: 'var(--text-muted)' }}>{m.label}</span>
                                                    <CtrlPixelPorcentage
                                                      value={val}
                                                      unit={currentUnit}
                                                      onChangeValue={(v) => updateCameraPartnerLogoSetting(m.field, v)}
                                                      onChangeUnit={(u) => updateCameraPartnerLogoSetting(m.unitField, u)}
                                                      min={-100}
                                                      max={currentUnit === '%' ? 100 : 200}
                                                    />
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}

                            {/* CONTENIDO 5: GALERÍA */}
                            {infoScreenTarget === 'gallery' && (() => {
                              const displayEventLogo = settings.event_logo_url || eventData?.logo_url || (eventData?.logo ? `/storage/${eventData.logo}` : null);
                              const displayPartnerLogo = settings.project_logo_precarga_url || settings.partner_logo_precarga_url || settings.partner_logo_url || eventData?.partner_logo_url || eventData?.partner?.logo_url || "/dinvited.png";

                              const getGallerySettingVal = (type: 'event' | 'partner', field: string, defaultVal: any) => {
                                const galleryKey = `${type}_logo_gallery_${field}`;
                                if (settings[galleryKey] !== undefined) return settings[galleryKey];
                                const welcomeKey = `${type}_logo_welcome_${field}`;
                                if (settings[welcomeKey] !== undefined) return settings[welcomeKey];
                                if (settings[`${type}_logo_${field}`] !== undefined) return settings[`${type}_logo_${field}`];
                                return defaultVal;
                              };

                              const updateGalleryLogoSetting = (type: 'event' | 'partner', field: string, value: any) => {
                                updateSetting(`${type}_logo_gallery_${field}`, value);
                              };

                              const eventShow = settings['event_logo_show_gallery'] ?? settings['event_logo_gallery_show'] ?? (settings['event_logo_show_welcome'] ?? true);
                              const eventV = getGallerySettingVal('event', 'position_v', 'top');
                              const eventH = getGallerySettingVal('event', 'position_h', 'center');
                              const eventSize = getGallerySettingVal('event', 'size', 60);
                              const eventUnit = getGallerySettingVal('event', 'unit', 'px');

                              const partnerShow = settings['partner_logo_show_gallery'] ?? settings['partner_logo_gallery_show'] ?? (settings['partner_logo_show_welcome'] ?? true);
                              const partnerV = getGallerySettingVal('partner', 'position_v', 'bottom');
                              const partnerH = getGallerySettingVal('partner', 'position_h', 'center');
                              const partnerSize = getGallerySettingVal('partner', 'size', 40);
                              const partnerUnit = getGallerySettingVal('partner', 'unit', 'px');

                              return (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Título del Muro de Fotos</label>
                                      <input
                                        type="text"
                                        value={settings.gallery_title}
                                        onChange={(e) => updateSetting('gallery_title', e.target.value)}
                                        className="w-full rounded-xl px-3 py-2 border outline-none text-xs font-medium"
                                        style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                      />
                                    </div>

                                    <div>
                                      <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>Mensaje de Muro Vacío</label>
                                      <input
                                        type="text"
                                        value={settings.gallery_empty_text}
                                        onChange={(e) => updateSetting('gallery_empty_text', e.target.value)}
                                        className="w-full rounded-xl px-3 py-2 border outline-none text-xs font-medium"
                                        style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                      />
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    {/* LOGO EVENTO EN GALERÍA */}
                                    <div className="rounded-2xl p-4 border shadow-sm flex flex-col justify-between" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                      <div>
                                        <div className="pb-2 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                          <div className="flex items-center gap-2">
                                            <ImageIcon size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                            <div className="flex flex-col leading-tight">
                                              <h3 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-main)' }}>
                                                <span>Logo del Evento</span>
                                                <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase text-white shadow-2xs" style={{ backgroundColor: 'var(--primary-accent)' }}>
                                                  Galería
                                                </span>
                                              </h3>
                                              <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                                Configurando logo del evento en Galería
                                              </span>
                                            </div>
                                          </div>

                                          <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                                              {eventShow ? 'Visible' : 'Oculto'}
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const nextVal = !eventShow;
                                                updateSetting('event_logo_show_gallery', nextVal);
                                                updateSetting('event_logo_gallery_show', nextVal);
                                              }}
                                              className="h-7 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                                              style={{
                                                backgroundColor: eventShow ? 'var(--primary-accent)' : 'var(--bg-app)',
                                                color: eventShow ? '#ffffff' : 'var(--text-muted)',
                                                border: '1px solid var(--border-color)',
                                              }}
                                              title={eventShow ? 'Ocultar en galería' : 'Mostrar en galería'}
                                            >
                                              {eventShow ? <Check size={13} className="stroke-[3]" /> : <EyeOff size={13} />}
                                              <span>{eventShow ? 'Mostrar' : 'Ocultar'}</span>
                                            </button>
                                          </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3">
                                          <div className="md:col-span-4 flex flex-col items-center justify-center">
                                            <div
                                              className="relative w-full h-full min-h-[140px] rounded-xl border overflow-hidden flex flex-col items-center justify-center p-3"
                                              style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                                            >
                                              {displayEventLogo ? (
                                                <div className="relative w-full h-full flex flex-col items-center justify-center">
                                                  <img src={displayEventLogo} alt="Logo Evento" className="max-h-24 max-w-full object-contain drop-shadow-md" />
                                                </div>
                                              ) : (
                                                <div className="flex flex-col items-center justify-center text-center p-2">
                                                  <ImageIcon size={20} className="opacity-40 mb-1" style={{ color: 'var(--text-muted)' }} />
                                                  <span className="text-xs font-bold opacity-75" style={{ color: 'var(--text-main)' }}>Sin logo</span>
                                                </div>
                                              )}
                                            </div>
                                          </div>

                                          <div className="md:col-span-8 space-y-2.5">
                                            <div className="grid grid-cols-2 gap-2">
                                              <div>
                                                <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Alineación Vertical</label>
                                                <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                                  {[
                                                    { id: 'top', label: 'Arriba', icon: AlignVerticalJustifyStart },
                                                    { id: 'center', label: 'Centro', icon: AlignVerticalJustifyCenter },
                                                    { id: 'bottom', label: 'Abajo', icon: AlignVerticalJustifyEnd },
                                                  ].map((pos) => {
                                                    const Icon = pos.icon;
                                                    const isActive = eventV === pos.id;
                                                    return (
                                                      <button
                                                        key={pos.id}
                                                        type="button"
                                                        onClick={() => updateGalleryLogoSetting('event', 'position_v', pos.id)}
                                                        className="botab-item flex-1"
                                                        style={{
                                                          backgroundColor: isActive ? 'var(--primary-accent)' : 'transparent',
                                                          color: isActive ? '#ffffff' : 'var(--text-muted)',
                                                          cursor: 'pointer',
                                                        }}
                                                        title={pos.label}
                                                      >
                                                        <Icon size={14} />
                                                      </button>
                                                    );
                                                  })}
                                                </div>
                                              </div>

                                              <div>
                                                <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Alineación Horizontal</label>
                                                <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                                  {[
                                                    { id: 'left', label: 'Izquierda', icon: AlignLeft },
                                                    { id: 'center', label: 'Centro', icon: AlignCenter },
                                                    { id: 'right', label: 'Derecha', icon: AlignRight },
                                                  ].map((pos) => {
                                                    const Icon = pos.icon;
                                                    const isActive = eventH === pos.id;
                                                    return (
                                                      <button
                                                        key={pos.id}
                                                        type="button"
                                                        onClick={() => updateGalleryLogoSetting('event', 'position_h', pos.id)}
                                                        className="botab-item flex-1"
                                                        style={{
                                                          backgroundColor: isActive ? 'var(--primary-accent)' : 'transparent',
                                                          color: isActive ? '#ffffff' : 'var(--text-muted)',
                                                          cursor: 'pointer',
                                                        }}
                                                        title={pos.label}
                                                      >
                                                        <Icon size={14} />
                                                      </button>
                                                    );
                                                  })}
                                                </div>
                                              </div>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                                              <div>
                                                <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Tamaño / Ancho</label>
                                                <CtrlPixelPorcentage
                                                  value={eventSize}
                                                  unit={eventUnit}
                                                  onChangeValue={(v) => updateGalleryLogoSetting('event', 'size', v)}
                                                  onChangeUnit={(u) => updateGalleryLogoSetting('event', 'unit', u)}
                                                  min={10}
                                                  max={eventUnit === '%' ? 100 : 300}
                                                />
                                              </div>

                                              <div>
                                                <div className="flex items-center justify-between mb-1">
                                                  <label className="block text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>Redondez curvas</label>
                                                  <span className="text-[10px] font-bold" style={{ color: 'var(--text-main)' }}>
                                                    {getGallerySettingVal('event', 'bar_curve_radius', 18)} px
                                                  </span>
                                                </div>
                                                <input
                                                  type="range"
                                                  min={4}
                                                  max={36}
                                                  value={getGallerySettingVal('event', 'bar_curve_radius', 18)}
                                                  onChange={(e) => updateGalleryLogoSetting('event', 'bar_curve_radius', Number(e.target.value))}
                                                  className="w-full accent-[var(--primary-accent)] cursor-pointer"
                                                />
                                              </div>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                                              <div>
                                                <div className="flex items-center justify-between mb-1">
                                                  <label className="block text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>Espacio lateral</label>
                                                  <span className="text-[10px] font-bold" style={{ color: 'var(--text-main)' }}>
                                                    {getGallerySettingVal('event', 'bar_gap_x', getGallerySettingVal('event', 'bar_gap', 6))} px
                                                  </span>
                                                </div>
                                                <input
                                                  type="range"
                                                  min={0}
                                                  max={30}
                                                  value={getGallerySettingVal('event', 'bar_gap_x', getGallerySettingVal('event', 'bar_gap', 6))}
                                                  onChange={(e) => updateGalleryLogoSetting('event', 'bar_gap_x', Number(e.target.value))}
                                                  className="w-full accent-[var(--primary-accent)] cursor-pointer"
                                                />
                                              </div>

                                              <div>
                                                <div className="flex items-center justify-between mb-1">
                                                  <label className="block text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>Espacio inferior</label>
                                                  <span className="text-[10px] font-bold" style={{ color: 'var(--text-main)' }}>
                                                    {getGallerySettingVal('event', 'bar_gap_y', getGallerySettingVal('event', 'bar_gap', 6))} px
                                                  </span>
                                                </div>
                                                <input
                                                  type="range"
                                                  min={0}
                                                  max={30}
                                                  value={getGallerySettingVal('event', 'bar_gap_y', getGallerySettingVal('event', 'bar_gap', 6))}
                                                  onChange={(e) => updateGalleryLogoSetting('event', 'bar_gap_y', Number(e.target.value))}
                                                  className="w-full accent-[var(--primary-accent)] cursor-pointer"
                                                />
                                              </div>
                                            </div>

                                            <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--border-color)' }}>
                                              <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Márgenes</label>
                                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                {[
                                                  { field: 'margin_top', unitField: 'margin_top_unit', label: 'Arriba' },
                                                  { field: 'margin_bottom', unitField: 'margin_bottom_unit', label: 'Abajo' },
                                                  { field: 'margin_left', unitField: 'margin_left_unit', label: 'Izquierda' },
                                                  { field: 'margin_right', unitField: 'margin_right_unit', label: 'Derecha' },
                                                ].map((m) => {
                                                  const val = getGallerySettingVal('event', m.field, 0);
                                                  const currentUnit = getGallerySettingVal('event', m.unitField, getGallerySettingVal('event', 'margin_unit', 'px'));
                                                  return (
                                                    <div key={m.field} className="flex flex-col gap-0.5">
                                                      <span className="text-[9px] font-bold" style={{ color: 'var(--text-muted)' }}>{m.label}</span>
                                                      <CtrlPixelPorcentage
                                                        value={val}
                                                        unit={currentUnit}
                                                        onChangeValue={(v) => updateGalleryLogoSetting('event', m.field, v)}
                                                        onChangeUnit={(u) => updateGalleryLogoSetting('event', m.unitField, u)}
                                                        min={-100}
                                                        max={currentUnit === '%' ? 100 : 200}
                                                      />
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>

                                    {/* LOGO PARTNER EN GALERÍA */}
                                    <div className="rounded-2xl p-4 border shadow-sm flex flex-col justify-between" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                      <div>
                                        <div className="pb-2 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                          <div className="flex items-center gap-2">
                                            <Smartphone size={20} style={{ color: 'var(--primary-accent)' }} className="shrink-0" />
                                            <div className="flex flex-col leading-tight">
                                              <h3 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-main)' }}>
                                                <span>Logo Partner / Programa</span>
                                                <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase text-white shadow-2xs" style={{ backgroundColor: 'var(--primary-accent)' }}>
                                                  Galería
                                                </span>
                                              </h3>
                                              <span className="text-[10px] font-semibold opacity-75 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                                Configurando logo partner en Galería
                                              </span>
                                            </div>
                                          </div>

                                          <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                                              {partnerShow ? 'Visible' : 'Oculto'}
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const nextVal = !partnerShow;
                                                updateSetting('partner_logo_show_gallery', nextVal);
                                                updateSetting('partner_logo_gallery_show', nextVal);
                                              }}
                                              className="h-7 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                                              style={{
                                                backgroundColor: partnerShow ? 'var(--primary-accent)' : 'var(--bg-app)',
                                                color: partnerShow ? '#ffffff' : 'var(--text-muted)',
                                                border: '1px solid var(--border-color)',
                                              }}
                                              title={partnerShow ? 'Ocultar en galería' : 'Mostrar en galería'}
                                            >
                                              {partnerShow ? <Check size={13} className="stroke-[3]" /> : <EyeOff size={13} />}
                                              <span>{partnerShow ? 'Mostrar' : 'Ocultar'}</span>
                                            </button>
                                          </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3">
                                          <div className="md:col-span-4 flex flex-col items-center justify-center">
                                            <div
                                              className="relative w-full h-full min-h-[140px] rounded-xl border overflow-hidden flex flex-col items-center justify-center p-3"
                                              style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                                            >
                                              {displayPartnerLogo ? (
                                                <div className="relative w-full h-full flex flex-col items-center justify-center">
                                                  <img src={displayPartnerLogo} alt="Logo Partner" className="max-h-24 max-w-full object-contain drop-shadow-md" />
                                                </div>
                                              ) : (
                                                <div className="flex flex-col items-center justify-center text-center p-2">
                                                  <Smartphone size={20} className="opacity-40 mb-1" style={{ color: 'var(--text-muted)' }} />
                                                  <span className="text-xs font-bold opacity-75" style={{ color: 'var(--text-main)' }}>Sin logo</span>
                                                </div>
                                              )}
                                            </div>
                                          </div>

                                          <div className="md:col-span-8 space-y-2.5">
                                            <div className="grid grid-cols-2 gap-2">
                                              <div>
                                                <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Alineación Vertical</label>
                                                <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                                  {[
                                                    { id: 'top', label: 'Arriba', icon: AlignVerticalJustifyStart },
                                                    { id: 'center', label: 'Centro', icon: AlignVerticalJustifyCenter },
                                                    { id: 'bottom', label: 'Abajo', icon: AlignVerticalJustifyEnd },
                                                  ].map((pos) => {
                                                    const Icon = pos.icon;
                                                    const isActive = partnerV === pos.id;
                                                    return (
                                                      <button
                                                        key={pos.id}
                                                        type="button"
                                                        onClick={() => updateGalleryLogoSetting('partner', 'position_v', pos.id)}
                                                        className="botab-item flex-1"
                                                        style={{
                                                          backgroundColor: isActive ? 'var(--primary-accent)' : 'transparent',
                                                          color: isActive ? '#ffffff' : 'var(--text-muted)',
                                                          cursor: 'pointer',
                                                        }}
                                                        title={pos.label}
                                                      >
                                                        <Icon size={14} />
                                                      </button>
                                                    );
                                                  })}
                                                </div>
                                              </div>

                                              <div>
                                                <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Alineación Horizontal</label>
                                                <div className="botab-container" style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}>
                                                  {[
                                                    { id: 'left', label: 'Izquierda', icon: AlignLeft },
                                                    { id: 'center', label: 'Centro', icon: AlignCenter },
                                                    { id: 'right', label: 'Derecha', icon: AlignRight },
                                                  ].map((pos) => {
                                                    const Icon = pos.icon;
                                                    const isActive = partnerH === pos.id;
                                                    return (
                                                      <button
                                                        key={pos.id}
                                                        type="button"
                                                        onClick={() => updateGalleryLogoSetting('partner', 'position_h', pos.id)}
                                                        className="botab-item flex-1"
                                                        style={{
                                                          backgroundColor: isActive ? 'var(--primary-accent)' : 'transparent',
                                                          color: isActive ? '#ffffff' : 'var(--text-muted)',
                                                          cursor: 'pointer',
                                                        }}
                                                        title={pos.label}
                                                      >
                                                        <Icon size={14} />
                                                      </button>
                                                    );
                                                  })}
                                                </div>
                                              </div>
                                            </div>

                                            <div>
                                              <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Tamaño / Ancho</label>
                                              <CtrlPixelPorcentage
                                                value={partnerSize}
                                                unit={partnerUnit}
                                                onChangeValue={(v) => updateGalleryLogoSetting('partner', 'size', v)}
                                                onChangeUnit={(u) => updateGalleryLogoSetting('partner', 'unit', u)}
                                                min={10}
                                                max={partnerUnit === '%' ? 100 : 300}
                                              />
                                            </div>

                                            <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--border-color)' }}>
                                              <label className="block text-[10px] font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Márgenes</label>
                                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                {[
                                                  { field: 'margin_top', unitField: 'margin_top_unit', label: 'Arriba' },
                                                  { field: 'margin_bottom', unitField: 'margin_bottom_unit', label: 'Abajo' },
                                                  { field: 'margin_left', unitField: 'margin_left_unit', label: 'Izquierda' },
                                                  { field: 'margin_right', unitField: 'margin_right_unit', label: 'Derecha' },
                                                ].map((m) => {
                                                  const val = getGallerySettingVal('partner', m.field, 0);
                                                  const currentUnit = getGallerySettingVal('partner', m.unitField, getGallerySettingVal('partner', 'margin_unit', 'px'));
                                                  return (
                                                    <div key={m.field} className="flex flex-col gap-0.5">
                                                      <span className="text-[9px] font-bold" style={{ color: 'var(--text-muted)' }}>{m.label}</span>
                                                      <CtrlPixelPorcentage
                                                        value={val}
                                                        unit={currentUnit}
                                                        onChangeValue={(v) => updateGalleryLogoSetting('partner', m.field, v)}
                                                        onChangeUnit={(u) => updateGalleryLogoSetting('partner', m.unitField, u)}
                                                        min={-100}
                                                        max={currentUnit === '%' ? 100 : 200}
                                                      />
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      {/* TÓTEMS SUB-TAB */}
      {subTab === 'totem' && (
        <div
          className="rounded-2xl p-6 border space-y-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center gap-3">
            <Sliders size={24} style={{ color: 'var(--primary-accent)' }} />
            <div>
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-main)' }}>
                Gestión de Tótems & Kioscos Interactivos
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Asocia tótems físicos o pantallas táctiles para la toma de fotografías y registro en puerta.
              </p>
            </div>
          </div>

          <div
            className="p-8 text-center rounded-xl border border-dashed space-y-3"
            style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
          >
            <Sliders size={36} className="mx-auto opacity-50 text-primary-500" />
            <h4 className="text-sm font-bold" style={{ color: 'var(--text-main)' }}>
              No hay tótems asociados a este evento
            </h4>
            <p className="text-xs max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
              Puedes vincular un tótem ingresando el código del dispositivo para sincronizar el software de captura.
            </p>
            <button
              type="button"
              className="px-4 py-2 rounded-xl text-xs font-bold text-white shadow-sm transition-all cursor-pointer"
              style={{ backgroundColor: 'var(--primary-accent)' }}
            >
              Vincular Nuevo Tótem
            </button>
          </div>
        </div>
      )}

      {/* AUXILIARY MODALS MIGRATED FROM DPHOTOS */}
      <FontPickerModal
        isOpen={showFontModal}
        onClose={() => setShowFontModal(false)}
        currentFont={textTarget === 'global_title' ? settings.global_title_font_family : settings.global_text_font_family}
        onSelect={(fontName) => {
          if (textTarget === 'global_title') {
            updateSetting('global_title_font_family', fontName);
          } else {
            updateSetting('global_text_font_family', fontName);
          }
          setShowFontModal(false);
        }}
      />

      <GradientPickerModal
        isOpen={showGradientModal}
        initialGradient={{ type: 'linear', angle: 180, colors: ['#6366f1', '#a855f7'] }}
        onOpenColorPicker={() => {}}
        onClose={() => setShowGradientModal(false)}
        onSelect={(gradient) => {
          setShowGradientModal(false);
        }}
      />
    </div>
  );
}
