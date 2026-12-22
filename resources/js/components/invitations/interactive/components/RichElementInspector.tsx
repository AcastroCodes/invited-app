import { useRef, useState } from 'react';
import { Loader2, Plus, Search, Trash2, Upload } from 'lucide-react';
import { invitationApi } from '../lib/apiClient';
import type {
  CountdownElement,
  GalleryElement,
  InvitationElement,
  MapElement,
  MapStyleMode,
  SwatchesElement,
  TimelineElement,
  VideoElement,
} from '../types/invitation';
import { MAP_STYLE_OPTIONS, geocodeAddress } from './OsmMapView';

interface RichElementInspectorProps {
  element:
    | VideoElement
    | GalleryElement
    | CountdownElement
    | TimelineElement
    | SwatchesElement
    | MapElement;
  onUpdate: (patch: Partial<InvitationElement>) => void;
}

export function RichElementInspector({ element, onUpdate }: RichElementInspectorProps) {
  const galleryFileRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetIdRef = useRef<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [searchingMap, setSearchingMap] = useState(false);
  const [mapSearchMsg, setMapSearchMsg] = useState<string | null>(null);

  const handleGalleryUpload = async (file: File) => {
    if (element.type !== 'gallery' || !uploadTargetIdRef.current) return;
    setUploading(true);
    try {
      const asset = await invitationApi.uploadAsset(file);
      const nextItems = element.items.map((it) =>
        it.id === uploadTargetIdRef.current ? { ...it, src: asset.url } : it
      );
      onUpdate({ items: nextItems });
    } finally {
      uploadTargetIdRef.current = null;
      setUploading(false);
    }
  };

  if (element.type === 'video') {
    return (
      <div className="space-y-3 pt-3 border-t border-[#d9c078]/12">
        <p className="text-[11px] font-medium text-[#d9c078]">Video (MP4 / YouTube / Vimeo)</p>
        <label className="block space-y-1">
          <span className="text-[11px] text-[#9eb0a9]">URL del video</span>
          <input
            type="url"
            value={element.src}
            onChange={(e) => onUpdate({ src: e.target.value })}
            placeholder="https://youtu.be/... o .../video.mp4"
            className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[#f4efe2] text-[11px]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] text-[#9eb0a9]">Imagen de portada (opcional)</span>
          <input
            type="url"
            value={element.posterUrl ?? ''}
            onChange={(e) => onUpdate({ posterUrl: e.target.value })}
            placeholder="https://.../portada.jpg"
            className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[#f4efe2] text-[11px]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] text-[#9eb0a9]">Descripción / pie</span>
          <input
            type="text"
            value={element.caption ?? ''}
            onChange={(e) => onUpdate({ caption: e.target.value })}
            className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[#f4efe2] text-[11px]"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] text-[#9eb0a9]">Proporción</span>
            <select
              value={element.aspectRatio}
              onChange={(e) =>
                onUpdate({ aspectRatio: e.target.value as VideoElement['aspectRatio'] })
              }
              className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[#f4efe2]"
            >
              <option value="16:9">16:9 horizontal</option>
              <option value="9:16">9:16 vertical</option>
              <option value="4:5">4:5 retrato</option>
              <option value="1:1">1:1 cuadrado</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-[#9eb0a9]">Radio borde</span>
            <input
              type="number"
              min={0}
              max={48}
              value={element.borderRadius}
              onChange={(e) => onUpdate({ borderRadius: Number(e.target.value) })}
              className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[#f4efe2] font-mono tabular-nums"
            />
          </label>
        </div>
        <div className="space-y-1.5 text-[11px] text-[#d6cbb0]">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(element.controls ?? true)}
              onChange={(e) => onUpdate({ controls: e.target.checked })}
              className="accent-[#d9c078]"
            />
            Mostrar controles (reproducir / volumen)
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(element.autoplay)}
              onChange={(e) => onUpdate({ autoplay: e.target.checked })}
              className="accent-[#d9c078]"
            />
            Reproducción automática (MP4)
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(element.loop)}
              onChange={(e) => onUpdate({ loop: e.target.checked })}
              className="accent-[#d9c078]"
            />
            Repetir en bucle
          </label>
        </div>
      </div>
    );
  }

  if (element.type === 'gallery') {
    return (
      <div className="space-y-3 pt-3 border-t border-[#d9c078]/12">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium text-[#d9c078]">Galería de fotos</p>
          <button
            type="button"
            onClick={() =>
              onUpdate({
                items: [
                  ...element.items,
                  {
                    id: `ph_${Date.now().toString(36)}`,
                    src: '',
                    caption: `Foto ${element.items.length + 1}`,
                  },
                ],
              })
            }
            className="text-[10px] text-[#ebd798] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            Añadir foto
          </button>
        </div>

        <input
          ref={galleryFileRef}
          type="file"
          accept="image/*,.webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleGalleryUpload(file);
            e.target.value = '';
          }}
        />

        <div className="grid grid-cols-2 gap-1 p-1 rounded bg-[#0c1110] border border-[#d9c078]/15 text-[11px]">
          {(['carousel', 'grid'] as const).map((layout) => (
            <button
              key={layout}
              type="button"
              onClick={() => onUpdate({ layout })}
              className={`h-7 rounded transition-colors cursor-pointer ${
                element.layout === layout
                  ? 'bg-[#d9c078] text-[#10241e] font-semibold'
                  : 'text-[#9eb0a9] hover:text-[#f4efe2]'
              }`}
            >
              {layout === 'carousel' ? 'Carrusel' : 'Cuadrícula'}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {element.items.map((item, idx) => (
            <div
              key={item.id}
              className="p-2 rounded border border-[#d9c078]/14 bg-[#0c1110] space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono text-[#9eb0a9]">
                  Foto {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => {
                      uploadTargetIdRef.current = item.id;
                      galleryFileRef.current?.click();
                    }}
                    className="px-1.5 py-0.5 rounded border border-[#d9c078]/25 text-[10px] text-[#ebd798] hover:bg-[#d9c078]/10 flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-2.5 h-2.5" />
                    Subir
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate({ items: element.items.filter((x) => x.id !== item.id) })
                    }
                    className="p-1 text-[#8fa29b] hover:text-rose-300 cursor-pointer"
                    aria-label="Eliminar foto"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <input
                type="url"
                value={item.src}
                placeholder="URL de imagen..."
                onChange={(e) =>
                  onUpdate({
                    items: element.items.map((x) =>
                      x.id === item.id ? { ...x, src: e.target.value } : x
                    ),
                  })
                }
                className="w-full h-7 px-2 rounded bg-[#121917] border border-[#d9c078]/14 text-[10px] text-[#f4efe2]"
              />
              <input
                type="text"
                value={item.caption ?? ''}
                placeholder="Descripción"
                onChange={(e) =>
                  onUpdate({
                    items: element.items.map((x) =>
                      x.id === item.id ? { ...x, caption: e.target.value } : x
                    ),
                  })
                }
                className="w-full h-7 px-2 rounded bg-[#121917] border border-[#d9c078]/14 text-[10px] text-[#f4efe2]"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (element.type === 'countdown') {
    return (
      <div className="space-y-3 pt-3 border-t border-[#d9c078]/12">
        <p className="text-[11px] font-medium text-[#d9c078]">Cuenta regresiva en vivo</p>
        <label className="block space-y-1">
          <span className="text-[11px] text-[#9eb0a9]">Fecha y hora objetivo</span>
          <input
            type="datetime-local"
            value={element.targetIso.slice(0, 16)}
            onChange={(e) => {
              const val = e.target.value;
              if (val) onUpdate({ targetIso: `${val}:00` });
            }}
            className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[#f4efe2] font-mono text-[11px]"
          />
        </label>
        <label className="flex items-center gap-2 text-[11px] text-[#d6cbb0] cursor-pointer">
          <input
            type="checkbox"
            checked={element.showSeconds}
            onChange={(e) => onUpdate({ showSeconds: e.target.checked })}
            className="accent-[#d9c078]"
          />
          Mostrar segundos
        </label>
      </div>
    );
  }

  if (element.type === 'timeline') {
    return (
      <div className="space-y-3 pt-3 border-t border-[#d9c078]/12">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium text-[#d9c078]">Línea de tiempo / Itinerario</p>
          <button
            type="button"
            onClick={() =>
              onUpdate({
                items: [
                  ...element.items,
                  {
                    id: `ti_${Date.now().toString(36)}`,
                    time: '20:00',
                    title: 'Nuevo momento',
                    detail: '',
                  },
                ],
              })
            }
            className="text-[10px] text-[#ebd798] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            Añadir
          </button>
        </div>
        <div className="space-y-2">
          {element.items.map((item) => (
            <div
              key={item.id}
              className="p-2 rounded border border-[#d9c078]/14 bg-[#0c1110] space-y-1.5"
            >
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={item.time}
                  onChange={(e) =>
                    onUpdate({
                      items: element.items.map((x) =>
                        x.id === item.id ? { ...x, time: e.target.value } : x
                      ),
                    })
                  }
                  className="w-16 h-7 px-1.5 rounded bg-[#121917] border border-[#d9c078]/14 text-[10px] font-mono text-[#ebd798]"
                />
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) =>
                    onUpdate({
                      items: element.items.map((x) =>
                        x.id === item.id ? { ...x, title: e.target.value } : x
                      ),
                    })
                  }
                  className="flex-1 h-7 px-2 rounded bg-[#121917] border border-[#d9c078]/14 text-[11px] text-[#f4efe2]"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({ items: element.items.filter((x) => x.id !== item.id) })
                  }
                  className="p-1 text-[#8fa29b] hover:text-rose-300 cursor-pointer"
                  aria-label="Eliminar hito"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              <input
                type="text"
                value={item.detail ?? ''}
                placeholder="Detalle breve..."
                onChange={(e) =>
                  onUpdate({
                    items: element.items.map((x) =>
                      x.id === item.id ? { ...x, detail: e.target.value } : x
                    ),
                  })
                }
                className="w-full h-7 px-2 rounded bg-[#121917] border border-[#d9c078]/14 text-[10px] text-[#c8b377]"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (element.type === 'swatches') {
    return (
    <div className="space-y-3 pt-3 border-t border-[#d9c078]/12">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-medium text-[#d9c078]">Paleta de colores</p>
        <button
          type="button"
          onClick={() =>
            onUpdate({
              items: [
                ...element.items,
                { id: `sw_${Date.now().toString(36)}`, hex: '#d9c078', label: 'Tono' },
              ],
            })
          }
          className="text-[10px] text-[#ebd798] hover:underline flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Color
        </button>
      </div>
      <input
        type="text"
        value={element.title ?? ''}
        placeholder="Título (ej. PALETA SUGERIDA)"
        onChange={(e) => onUpdate({ title: e.target.value })}
        className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[#f4efe2] text-[11px]"
      />
      <div className="space-y-1.5">
        {element.items.map((item) => (
          <div key={item.id} className="flex items-center gap-2">
            <input
              type="color"
              value={item.hex}
              onChange={(e) =>
                onUpdate({
                  items: element.items.map((x) =>
                    x.id === item.id ? { ...x, hex: e.target.value } : x
                  ),
                })
              }
              className="w-7 h-7 rounded bg-transparent border-0 cursor-pointer shrink-0"
            />
            <input
              type="text"
              value={item.label}
              onChange={(e) =>
                onUpdate({
                  items: element.items.map((x) =>
                    x.id === item.id ? { ...x, label: e.target.value } : x
                  ),
                })
              }
              className="flex-1 h-7 px-2 rounded bg-[#0c1110] border border-[#d9c078]/16 text-[11px] text-[#f4efe2]"
            />
            <button
              type="button"
              onClick={() => onUpdate({ items: element.items.filter((x) => x.id !== item.id) })}
              className="p-1 text-[#8fa29b] hover:text-rose-300 cursor-pointer"
              aria-label="Eliminar color"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
  }

  if (element.type === 'map') {
    const handleGeocode = async () => {
      const query = element.address || element.placeName || '';
      if (!query.trim()) return;
      setSearchingMap(true);
      setMapSearchMsg(null);
      try {
        const res = await geocodeAddress(query);
        if (res) {
          onUpdate({ lat: Number(res.lat.toFixed(6)), lng: Number(res.lng.toFixed(6)) });
          setMapSearchMsg('Ubicación encontrada');
        } else {
          setMapSearchMsg('No se encontró esa dirección');
        }
      } finally {
        setSearchingMap(false);
      }
    };

    return (
      <div className="space-y-3 pt-3 border-t border-[#d9c078]/12">
        <p className="text-[11px] font-medium text-[#d9c078]">Mapa OpenStreetMap</p>

        <label className="block space-y-1">
          <span className="text-[11px] text-[#9eb0a9]">Nombre del lugar</span>
          <input
            type="text"
            value={element.placeName ?? ''}
            onChange={(e) => onUpdate({ placeName: e.target.value })}
            placeholder="Ej. Hacienda Los Rosales"
            className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[#f4efe2] text-[11px]"
          />
        </label>

        <div className="space-y-1">
          <span className="text-[11px] text-[#9eb0a9]">Dirección</span>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={element.address}
              onChange={(e) => onUpdate({ address: e.target.value })}
              placeholder="Ej. Antigua Guatemala"
              className="flex-1 min-w-0 h-8 px-2 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[#f4efe2] text-[11px]"
            />
            <button
              type="button"
              disabled={searchingMap}
              onClick={() => void handleGeocode()}
              title="Buscar coordenadas en OpenStreetMap"
              className="h-8 px-2.5 rounded border border-[#d9c078]/35 text-[#ebd798] hover:bg-[#d9c078]/12 flex items-center gap-1 text-[10px] cursor-pointer shrink-0 disabled:opacity-50"
            >
              {searchingMap ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Search className="w-3 h-3" />
              )}
              Buscar
            </button>
          </div>
          {mapSearchMsg && <p className="text-[10px] text-[#c8b377]">{mapSearchMsg}</p>}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[10px] text-[#9eb0a9]">Latitud</span>
            <input
              type="number"
              step={0.0001}
              value={element.lat}
              onChange={(e) => onUpdate({ lat: Number(e.target.value) })}
              className="w-full h-7 px-2 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[#f4efe2] font-mono text-[10px]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] text-[#9eb0a9]">Longitud</span>
            <input
              type="number"
              step={0.0001}
              value={element.lng}
              onChange={(e) => onUpdate({ lng: Number(e.target.value) })}
              className="w-full h-7 px-2 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[#f4efe2] font-mono text-[10px]"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <div className="flex justify-between text-[10px]">
              <span className="text-[#9eb0a9]">Zoom</span>
              <span className="font-mono tabular-nums text-[#ebd798]">{element.zoom}</span>
            </div>
            <input
              type="range"
              min={10}
              max={18}
              value={element.zoom}
              onChange={(e) => onUpdate({ zoom: Number(e.target.value) })}
              className="w-full accent-[#d9c078] cursor-pointer"
            />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[10px]">
              <span className="text-[#9eb0a9]">Altura</span>
              <span className="font-mono tabular-nums text-[#ebd798]">{element.heightPx} px</span>
            </div>
            <input
              type="range"
              min={160}
              max={420}
              step={10}
              value={element.heightPx}
              onChange={(e) => onUpdate({ heightPx: Number(e.target.value) })}
              className="w-full accent-[#d9c078] cursor-pointer"
            />
          </div>
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] text-[#9eb0a9]">Estilo y colores del mapa</span>
          <select
            value={element.mapStyle}
            onChange={(e) => onUpdate({ mapStyle: e.target.value as MapStyleMode })}
            className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[#f4efe2] text-[11px]"
          >
            {MAP_STYLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        {element.mapStyle === 'custom' && (
          <div className="grid grid-cols-2 gap-1.5">
            <label className="flex items-center gap-2 p-1.5 rounded bg-[#0c1110] border border-[#d9c078]/16 cursor-pointer">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(element.baseColor ?? '') ? element.baseColor : '#132a24'}
                onChange={(e) => onUpdate({ baseColor: e.target.value })}
                className="w-5 h-5 border-0 bg-transparent cursor-pointer shrink-0 p-0"
              />
              <span className="text-[10px] text-[#c8d4ce] truncate">Fondo mapa</span>
            </label>
            <label className="flex items-center gap-2 p-1.5 rounded bg-[#0c1110] border border-[#d9c078]/16 cursor-pointer">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(element.pinColor ?? '') ? element.pinColor : '#d9c078'}
                onChange={(e) => onUpdate({ pinColor: e.target.value })}
                className="w-5 h-5 border-0 bg-transparent cursor-pointer shrink-0 p-0"
              />
              <span className="text-[10px] text-[#c8d4ce] truncate">Pin / acento</span>
            </label>
          </div>
        )}

        {(element.mapStyle === 'theme' || element.mapStyle === 'custom' || element.mapStyle === 'sepia' || element.mapStyle === 'dark') && (
          <div className="space-y-1">
            <div className="flex justify-between text-[10px]">
              <span className="text-[#9eb0a9]">Intensidad del tinte de color</span>
              <span className="font-mono tabular-nums text-[#ebd798]">
                {element.tintStrength ?? 78}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={element.tintStrength ?? 78}
              onChange={(e) => onUpdate({ tintStrength: Number(e.target.value) })}
              className="w-full accent-[#d9c078] cursor-pointer"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label className="flex items-center gap-2 text-[11px] text-[#d6cbb0] cursor-pointer">
            <input
              type="checkbox"
              checked={element.showAddressCard !== false}
              onChange={(e) => onUpdate({ showAddressCard: e.target.checked })}
              className="accent-[#d9c078]"
            />
            Mostrar tarjeta con dirección
          </label>
          <label className="flex items-center gap-2 text-[11px] text-[#d6cbb0] cursor-pointer">
            <input
              type="checkbox"
              checked={element.showOpenButton !== false}
              onChange={(e) => onUpdate({ showOpenButton: e.target.checked })}
              className="accent-[#d9c078]"
            />
            Mostrar botón &ldquo;Abrir&rdquo;
          </label>
        </div>
      </div>
    );
  }

  return null;
}
