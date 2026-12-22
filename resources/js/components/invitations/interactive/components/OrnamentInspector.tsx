import { useRef, useState } from 'react';
import { FlipHorizontal, FlipVertical, Upload, X } from 'lucide-react';
import { invitationApi } from '../lib/apiClient';
import type {
  BotanicalOrnamentId,
  InvitationElement,
  OrnamentAnimation,
  OrnamentElement,
  OrnamentSourceType,
  OrnamentVideoKeyMode,
} from '../types/invitation';
import { BOTANICAL_ORNAMENT_LABELS, BotanicalArt } from './BotanicalArt';

interface OrnamentInspectorProps {
  element: OrnamentElement;
  onUpdate: (patch: Partial<InvitationElement>) => void;
}

const SOURCE_TABS: { value: OrnamentSourceType; label: string }[] = [
  { value: 'preset', label: 'Galería' },
  { value: 'svg', label: 'SVG' },
  { value: 'image', label: 'PNG' },
  { value: 'video', label: 'Video' },
];

const CHROMA_PRESETS: { label: string; hex: string }[] = [
  { label: 'Verde', hex: '#00ff00' },
  { label: 'Azul', hex: '#0047ff' },
  { label: 'Negro', hex: '#000000' },
  { label: 'Blanco', hex: '#ffffff' },
];

export function OrnamentInspector({ element, onUpdate }: OrnamentInspectorProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);

  const sourceType: OrnamentSourceType = element.sourceType ?? 'preset';
  const videoKeyMode: OrnamentVideoKeyMode = element.videoKeyMode ?? 'chroma';
  const acceptAttr =
    sourceType === 'svg'
      ? '.svg,image/svg+xml'
      : sourceType === 'image'
        ? 'image/png,image/webp,image/*'
        : 'video/mp4,video/webm,video/*';

  const handleFileSelected = async (file: File) => {
    setUploading(true);
    setUploadNote(null);
    try {
      // Avoid blowing localStorage quota when previewing large local video files without a backend
      if (sourceType === 'video' && file.size > 2_500_000) {
        const objectUrl = URL.createObjectURL(file);
        onUpdate({ customSrc: objectUrl });
        setUploadNote('Video grande cargado para vista previa (se recomienda URL o backend al publicar).');
        return;
      }
      const asset = await invitationApi.uploadAsset(file);
      onUpdate({ customSrc: asset.url });
      if (sourceType === 'svg' && element.recolorCustom === undefined) {
        onUpdate({ customSrc: asset.url, recolorCustom: true });
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3 pt-3 border-t border-[#d9c078]/12">
      <p className="text-[11px] font-medium text-[#d9c078]">Adorno (SVG / PNG / Video)</p>

      {/* Source Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-md bg-[#0b100f] border border-[#d9c078]/14 text-[10px]">
        {SOURCE_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setUploadNote(null);
              onUpdate({ sourceType: tab.value });
            }}
            className={`h-7 rounded transition-colors cursor-pointer ${
              sourceType === tab.value
                ? 'bg-[#d9c078]/20 text-[#f3e3b0] font-medium'
                : 'text-[#8fa29b] hover:text-[#e5dcc6]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Built-in Visual Thumbnail Grid */}
      {sourceType === 'preset' && (
        <div className="grid grid-cols-4 gap-1.5">
          {(Object.entries(BOTANICAL_ORNAMENT_LABELS) as [BotanicalOrnamentId, string][]).map(
            ([id, label]) => {
              const active = element.ornamentId === id;
              return (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => onUpdate({ ornamentId: id })}
                  className={`aspect-square p-1.5 rounded border transition-colors cursor-pointer flex items-center justify-center ${
                    active
                      ? 'border-[#d9c078] bg-[#d9c078]/15'
                      : 'border-[#d9c078]/16 bg-[#0c1110] hover:border-[#d9c078]/45'
                  }`}
                >
                  <BotanicalArt id={id} color={active ? '#f0df9e' : '#c8b377'} strokeWidth={1.1} />
                </button>
              );
            }
          )}
        </div>
      )}

      {/* Custom Upload / URL for SVG, PNG/WebP, or Video */}
      {sourceType !== 'preset' && (
        <div className="space-y-2 p-2.5 rounded border border-[#d9c078]/16 bg-[#0b110f]">
          <input
            ref={fileRef}
            type="file"
            accept={acceptAttr}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFileSelected(file);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="w-full h-8 rounded border border-[#d9c078]/35 text-[#ebd798] hover:bg-[#d9c078]/10 flex items-center justify-center gap-1.5 text-[11px] cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            {uploading
              ? 'Subiendo...'
              : sourceType === 'svg'
                ? 'Subir archivo SVG'
                : sourceType === 'image'
                  ? 'Subir PNG / WebP'
                  : 'Subir MP4 / WebM'}
          </button>

          <div className="flex items-center gap-1.5">
            <input
              type="url"
              value={element.customSrc?.startsWith('data:') || element.customSrc?.startsWith('blob:') ? '' : (element.customSrc ?? '')}
              placeholder={
                element.customSrc?.startsWith('data:')
                  ? 'Archivo subido (pega URL para reemplazar)'
                  : element.customSrc?.startsWith('blob:')
                    ? 'Video local cargado'
                    : 'O pega una URL directa...'
              }
              onChange={(e) => onUpdate({ customSrc: e.target.value })}
              className="flex-1 min-w-0 h-7 px-2 rounded bg-[#141d1a] border border-[#d9c078]/18 text-[10px] text-[#f4efe2] placeholder:text-[#7c9089]"
            />
            {element.customSrc && (
              <button
                type="button"
                onClick={() => onUpdate({ customSrc: undefined })}
                className="h-7 w-7 rounded border border-[#d9c078]/18 flex items-center justify-center text-[#9eb0a9] hover:text-rose-300 cursor-pointer shrink-0"
                title="Quitar archivo"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {uploadNote && <p className="text-[10px] text-amber-300/90 leading-snug">{uploadNote}</p>}

          {sourceType === 'svg' && (
            <label className="flex items-center gap-2 text-[11px] text-[#d6cbb0] cursor-pointer pt-0.5">
              <input
                type="checkbox"
                checked={element.recolorCustom !== false}
                onChange={(e) => onUpdate({ recolorCustom: e.target.checked })}
                className="accent-[#d9c078]"
              />
              Teñir SVG con el color elegido
            </label>
          )}

          {sourceType === 'video' && (
            <div className="space-y-2.5 pt-2 border-t border-[#d9c078]/12">
              <label className="block space-y-1">
                <span className="text-[10px] text-[#9eb0a9]">Modo de transparencia</span>
                <select
                  value={videoKeyMode}
                  onChange={(e) =>
                    onUpdate({ videoKeyMode: e.target.value as OrnamentVideoKeyMode })
                  }
                  className="w-full h-7 px-2 rounded bg-[#141d1a] border border-[#d9c078]/18 text-[10px] text-[#f4efe2]"
                >
                  <option value="chroma">Chroma Key (quitar color de fondo)</option>
                  <option value="screen">Fondo negro (fusión Pantalla)</option>
                  <option value="alpha">Transparencia nativa (WebM Alfa)</option>
                </select>
              </label>

              {videoKeyMode === 'chroma' && (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={
                          /^#[0-9a-fA-F]{6}$/.test(element.chromaColor ?? '')
                            ? element.chromaColor
                            : '#00ff00'
                        }
                        onChange={(e) => onUpdate({ chromaColor: e.target.value })}
                        className="w-6 h-6 border-0 bg-transparent cursor-pointer shrink-0 p-0"
                      />
                      <span className="text-[10px] text-[#c8d4ce]">Color a eliminar</span>
                      <span className="ml-auto text-[10px] font-mono text-[#9eb0a9]">
                        {(element.chromaColor ?? '#00ff00').toUpperCase()}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {CHROMA_PRESETS.map((p) => (
                        <button
                          key={p.hex}
                          type="button"
                          onClick={() => onUpdate({ chromaColor: p.hex })}
                          className={`h-6 rounded border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer ${
                            (element.chromaColor ?? '#00ff00').toLowerCase() === p.hex
                              ? 'border-[#d9c078] bg-[#d9c078]/14 text-[#ebd798]'
                              : 'border-[#d9c078]/16 bg-[#141d1a] text-[#9eb0a9]'
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-full ring-1 ring-white/25"
                            style={{ backgroundColor: p.hex }}
                          />
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-[#9eb0a9]">Tolerancia</span>
                      <span className="font-mono tabular-nums text-[#ebd798]">
                        {element.chromaSimilarity ?? 38}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={100}
                      value={element.chromaSimilarity ?? 38}
                      onChange={(e) => onUpdate({ chromaSimilarity: Number(e.target.value) })}
                      className="w-full accent-[#d9c078] cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-[#9eb0a9]">Suavizado de borde</span>
                      <span className="font-mono tabular-nums text-[#ebd798]">
                        {element.chromaSmoothness ?? 20}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={element.chromaSmoothness ?? 20}
                      onChange={(e) => onUpdate({ chromaSmoothness: Number(e.target.value) })}
                      className="w-full accent-[#d9c078] cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-[#9eb0a9]">Reducir halo (despill)</span>
                      <span className="font-mono tabular-nums text-[#ebd798]">
                        {element.chromaSpill ?? 40}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={element.chromaSpill ?? 40}
                      onChange={(e) => onUpdate({ chromaSpill: Number(e.target.value) })}
                      className="w-full accent-[#d9c078] cursor-pointer"
                    />
                  </div>
                </>
              )}

              <div className="space-y-1">
                <div className="flex justify-between text-[10px]">
                  <span className="text-[#9eb0a9]">Velocidad del video</span>
                  <span className="font-mono tabular-nums text-[#ebd798]">
                    {(element.videoSpeed ?? 1).toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={2.0}
                  step={0.1}
                  value={element.videoSpeed ?? 1}
                  onChange={(e) => onUpdate({ videoSpeed: Number(e.target.value) })}
                  className="w-full accent-[#d9c078] cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Common Styling Controls */}
      <div className="grid grid-cols-2 gap-2">
        {(sourceType === 'preset' || (sourceType === 'svg' && element.recolorCustom !== false)) && (
          <label className="space-y-1">
            <span className="text-[11px] text-[#9eb0a9]">
              {sourceType === 'preset' ? 'Color de línea' : 'Color de tinte'}
            </span>
            <div className="flex items-center gap-1.5 h-8 px-1.5 rounded bg-[#0c1110] border border-[#d9c078]/18">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(element.color) ? element.color : '#d9c078'}
                onChange={(e) => onUpdate({ color: e.target.value })}
                className="w-5 h-5 bg-transparent border-0 cursor-pointer"
              />
              <span className="text-[10px] font-mono text-[#d6cbb0]">{element.color}</span>
            </div>
          </label>
        )}

        <label className="space-y-1">
          <span className="text-[11px] text-[#9eb0a9]">Escala</span>
          <input
            type="number"
            step="0.05"
            min={0.25}
            max={2.5}
            value={element.scale}
            onChange={(e) => onUpdate({ scale: Number(e.target.value) })}
            className="w-full h-8 px-2 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[#f4efe2] font-mono tabular-nums"
          />
        </label>
      </div>

      {sourceType === 'preset' && (
        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#9eb0a9]">Grosor de línea</span>
            <span className="font-mono tabular-nums text-[#ebd798]">
              {(element.strokeWidth ?? 0.9).toFixed(1)}
            </span>
          </div>
          <input
            type="range"
            min={0.4}
            max={2.4}
            step={0.1}
            value={element.strokeWidth ?? 0.9}
            onChange={(e) => onUpdate({ strokeWidth: Number(e.target.value) })}
            className="w-full accent-[#d9c078] cursor-pointer"
          />
        </div>
      )}

      {/* Flip & Subtle Animation */}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <span className="text-[10px] text-[#9eb0a9]">Espejo</span>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => onUpdate({ flipX: !element.flipX })}
              className={`h-7 rounded border flex items-center justify-center gap-1 text-[10px] cursor-pointer ${
                element.flipX
                  ? 'border-[#d9c078] bg-[#d9c078]/18 text-[#ebd798]'
                  : 'border-[#d9c078]/18 bg-[#0c1110] text-[#9eb0a9]'
              }`}
              title="Voltear horizontal"
            >
              <FlipHorizontal className="w-3 h-3" />H
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ flipY: !element.flipY })}
              className={`h-7 rounded border flex items-center justify-center gap-1 text-[10px] cursor-pointer ${
                element.flipY
                  ? 'border-[#d9c078] bg-[#d9c078]/18 text-[#ebd798]'
                  : 'border-[#d9c078]/18 bg-[#0c1110] text-[#9eb0a9]'
              }`}
              title="Voltear vertical"
            >
              <FlipVertical className="w-3 h-3" />V
            </button>
          </div>
        </div>

        <label className="space-y-1">
          <span className="text-[10px] text-[#9eb0a9]">Animación sutil</span>
          <select
            value={element.animation ?? 'none'}
            onChange={(e) => onUpdate({ animation: e.target.value as OrnamentAnimation })}
            className="w-full h-7 px-1.5 rounded bg-[#0c1110] border border-[#d9c078]/18 text-[10px] text-[#f4efe2]"
          >
            <option value="none">Estática</option>
            <option value="sway">Balanceo</option>
            <option value="float">Flotación</option>
            <option value="pulse">Pulso suave</option>
          </select>
        </label>
      </div>
    </div>
  );
}
