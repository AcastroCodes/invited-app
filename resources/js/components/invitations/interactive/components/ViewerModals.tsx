import { useEffect, useState, type FormEvent } from 'react';
import { X, Check, Calendar, MapPin, ExternalLink, Loader2, Navigation } from 'lucide-react';
import { invitationApi } from '../lib/apiClient';
import { buildGoogleCalendarUrl, downloadCalendarIcs, safeExternalUrl } from '../lib/actions';
import { isLightColor } from '../lib/themeStyle';
import type { ElementAction, RsvpSubmission, ThemeConfig } from '../types/invitation';
import {
  OsmMapView,
  buildOsmDirectionsUrl,
  buildOsmViewUrl,
  geocodeAddress,
} from './OsmMapView';

interface RsvpModalProps {
  slug: string;
  coupleTitle: string;
  deadline: string;
  onClose: () => void;
  onSubmitted: (entry: RsvpSubmission) => void;
}

export function RsvpModal({
  slug,
  coupleTitle,
  deadline,
  onClose,
  onSubmitted,
}: RsvpModalProps) {
  const [guestName, setGuestName] = useState('');
  const [email, setEmail] = useState('');
  const [attending, setAttending] = useState<'yes' | 'no' | 'maybe'>('yes');
  const [guestsCount, setGuestsCount] = useState(1);
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<RsvpSubmission | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) {
      setError('Por favor ingresa tu nombre completo.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const entry = await invitationApi.submitRsvp(slug, {
        guestName: guestName.trim(),
        email: email.trim(),
        attending,
        guestsCount: attending === 'yes' ? guestsCount : 0,
        dietaryNotes: dietaryNotes.trim(),
        message: message.trim(),
      });
      setSubmitted(entry);
      onSubmitted(entry);
    } catch {
      setError('No se pudo registrar tu confirmación. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[360px] rounded-xl border border-[#d9c078]/35 bg-[#10211c] text-[#f4efe2] shadow-2xl overflow-hidden max-h-[88dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#d9c078]/18">
          <div>
            <h3
              className="text-lg font-medium text-[#ebd798]"
              style={{ fontFamily: '"Cormorant Garamond", serif' }}
            >
              Confirmar asistencia
            </h3>
            <p className="text-[11px] text-[#c8b377]/80">
              {coupleTitle} · Responder antes del {deadline}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar confirmación"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md text-[#c8b377] hover:bg-[#d9c078]/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll">
          {submitted ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-full border border-[#d9c078]/50 bg-[#d9c078]/12 flex items-center justify-center text-[#ebd798]">
                <Check className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <p
                  className="text-2xl text-[#ebd798]"
                  style={{ fontFamily: '"Great Vibes", cursive' }}
                >
                  Gracias, {submitted.guestName}
                </p>
                <p className="text-xs text-[#d6cbb0] leading-relaxed">
                  {submitted.synced
                    ? 'Tu confirmación fue guardada en el servidor.'
                    : 'Tu confirmación se guardó localmente en cola de sincronización.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[42px] rounded-md bg-[#d9c078] text-[#10241e] text-xs font-semibold tracking-wider uppercase hover:bg-[#e8d493] transition-colors cursor-pointer"
              >
                Volver a la invitación
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[#d9c078] mb-1">Nombre completo</label>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Ej. María González"
                  className="w-full h-10 px-3 rounded-md bg-[#0b1814] border border-[#d9c078]/25 text-[#f4efe2] placeholder:text-[#8fa098] focus:outline-none focus:border-[#d9c078]"
                />
              </div>

              <div>
                <label className="block text-[#d9c078] mb-1">Correo electrónico (opcional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maria@ejemplo.com"
                  className="w-full h-10 px-3 rounded-md bg-[#0b1814] border border-[#d9c078]/25 text-[#f4efe2] placeholder:text-[#8fa098] focus:outline-none focus:border-[#d9c078]"
                />
              </div>

              <div>
                <label className="block text-[#d9c078] mb-1.5">¿Asistirás?</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'yes', label: 'Asistiré' },
                    { value: 'maybe', label: 'Por confirmar' },
                    { value: 'no', label: 'No podré' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAttending(opt.value as 'yes' | 'no' | 'maybe')}
                      className={`h-9 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        attending === opt.value
                          ? 'bg-[#d9c078] text-[#10241e] border-[#d9c078]'
                          : 'bg-[#0b1814] text-[#d6cbb0] border-[#d9c078]/25 hover:border-[#d9c078]/60'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {attending === 'yes' && (
                <div>
                  <label className="block text-[#d9c078] mb-1">Número de invitados</label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4].map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setGuestsCount(count)}
                        className={`flex-1 h-9 rounded-md border text-xs tabular-nums transition-colors cursor-pointer ${
                          guestsCount === count
                            ? 'bg-[#d9c078]/20 text-[#f3e3b0] border-[#d9c078]'
                            : 'bg-[#0b1814] text-[#c4b99d] border-[#d9c078]/20 hover:border-[#d9c078]/50'
                        }`}
                      >
                        {count}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[#d9c078] mb-1">Restricciones alimentarias</label>
                <input
                  type="text"
                  value={dietaryNotes}
                  onChange={(e) => setDietaryNotes(e.target.value)}
                  placeholder="Sin gluten, vegetariano, ninguna..."
                  className="w-full h-9 px-3 rounded-md bg-[#0b1814] border border-[#d9c078]/25 text-[#f4efe2] placeholder:text-[#8fa098] focus:outline-none focus:border-[#d9c078]"
                />
              </div>

              <div>
                <label className="block text-[#d9c078] mb-1">Mensaje para los novios</label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Escribe un deseo especial..."
                  className="w-full p-3 rounded-md bg-[#0b1814] border border-[#d9c078]/25 text-[#f4efe2] placeholder:text-[#8fa098] focus:outline-none focus:border-[#d9c078] resize-none"
                />
              </div>

              {error && <p className="text-[11px] text-rose-300">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[42px] rounded-md bg-[#d9c078] text-[#10241e] text-xs font-semibold tracking-wider uppercase hover:bg-[#e8d493] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Enviando...' : 'Enviar confirmación'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

interface ActionSheetProps {
  action: ElementAction;
  theme: ThemeConfig;
  onClose: () => void;
}

export function ActionInfoSheet({ action, theme, onClose }: ActionSheetProps) {
  const isMap = action.type === 'map';
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    typeof action.lat === 'number' && typeof action.lng === 'number'
      ? { lat: action.lat, lng: action.lng }
      : null
  );
  const [loadingCoords, setLoadingCoords] = useState(false);

  useEffect(() => {
    if (!isMap) return;
    if (typeof action.lat === 'number' && typeof action.lng === 'number') {
      setCoords({ lat: action.lat, lng: action.lng });
      return;
    }
    if (!action.address) return;
    let cancelled = false;
    setLoadingCoords(true);
    void geocodeAddress(action.address).then((res) => {
      if (cancelled) return;
      if (res) setCoords({ lat: res.lat, lng: res.lng });
      setLoadingCoords(false);
    });
    return () => {
      cancelled = true;
    };
  }, [isMap, action.lat, action.lng, action.address]);

  const gCalUrl = buildGoogleCalendarUrl(action);
  const modalBg = theme.backgroundColor || '#10211c';
  const light = isLightColor(modalBg);
  const accent = action.mapStyle === 'custom' && action.mapPinColor ? action.mapPinColor : theme.accentColor;
  const textColor = light ? '#2c261c' : '#f4efe2';
  const mutedColor = light ? '#6d6250' : theme.textMuted || '#c8b377';
  const btnTextColor = isLightColor(accent) ? '#14201b' : '#f8f5ec';

  const osmViewUrl = coords
    ? buildOsmViewUrl(coords.lat, coords.lng, action.zoom ?? 15)
    : action.address
      ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(action.address)}`
      : undefined;
  const osmDirectionsUrl = coords ? buildOsmDirectionsUrl(coords.lat, coords.lng) : undefined;
  const customMapUrl = safeExternalUrl(action.mapUrl);

  return (
    <div
      className="absolute inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className={`w-full ${isMap ? 'max-w-[420px]' : 'max-w-[360px]'} rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]`}
        style={{
          backgroundColor: modalBg,
          border: `1px solid ${accent}55`,
          color: textColor,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-start justify-between gap-3 px-4 py-3.5"
          style={{ borderBottom: `1px solid ${accent}28` }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-md flex items-center justify-center shrink-0"
              style={{ border: `1px solid ${accent}55`, backgroundColor: `${accent}18`, color: accent }}
            >
              {isMap ? <MapPin className="w-4 h-4" /> : <Calendar className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-medium truncate" style={{ color: theme.textPrimary || accent }}>
                {isMap ? action.placeName || 'Ubicación del evento' : 'Agregar al calendario'}
              </h3>
              <p className="text-[11px] truncate" style={{ color: mutedColor }}>
                {isMap ? 'Mapa interactivo · OpenStreetMap' : 'Recordatorio .ics o Google Calendar'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-md hover:opacity-80 cursor-pointer shrink-0"
            style={{ color: mutedColor }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isMap && (
          <div className="relative w-full h-[270px] sm:h-[310px]" style={{ borderBottom: `1px solid ${accent}24` }}>
            {coords ? (
              <OsmMapView
                lat={coords.lat}
                lng={coords.lng}
                zoom={action.zoom ?? 15}
                placeName={action.placeName}
                address={action.address}
                theme={theme}
                mapStyle={action.mapStyle ?? 'theme'}
                baseColor={action.mapBaseColor}
                pinColor={action.mapPinColor}
                tintStrength={action.mapTintStrength ?? 78}
                interactive
              />
            ) : loadingCoords ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-xs" style={{ color: mutedColor }}>
                <Loader2 className="w-5 h-5 animate-spin" style={{ color: accent }} />
                Buscando ubicación en OpenStreetMap...
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 px-6 text-center text-xs" style={{ color: mutedColor }}>
                <MapPin className="w-6 h-6 opacity-60" style={{ color: accent }} />
                No se pudo ubicar automáticamente esta dirección. Usa el botón de abajo para abrirla en OpenStreetMap.
              </div>
            )}
          </div>
        )}

        <div className="p-4 space-y-3">
          <p className="text-xs leading-relaxed" style={{ color: textColor }}>
            {isMap ? action.address || 'Dirección no definida.' : action.eventTitle || 'Evento'}
            {!isMap && action.eventLocation ? (
              <span className="block mt-1" style={{ color: mutedColor }}>
                {action.eventLocation}
              </span>
            ) : null}
          </p>

          <div className="flex flex-col gap-2">
            {isMap ? (
              <div className={`grid ${osmDirectionsUrl ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                {(customMapUrl || osmViewUrl) && (
                  <a
                    href={customMapUrl || osmViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 rounded-md text-[11px] font-semibold tracking-wider uppercase flex items-center justify-center gap-1.5 hover:brightness-110 transition-all"
                    style={{ backgroundColor: accent, color: btnTextColor }}
                  >
                    OpenStreetMap
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {osmDirectionsUrl && (
                  <a
                    href={osmDirectionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 rounded-md text-[11px] font-medium tracking-wider uppercase flex items-center justify-center gap-1.5 hover:opacity-85 transition-opacity"
                    style={{ border: `1px solid ${accent}66`, color: accent }}
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Cómo llegar
                  </a>
                )}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => downloadCalendarIcs(action)}
                  className="w-full min-h-[42px] rounded-md text-xs font-semibold tracking-wider uppercase hover:brightness-110 transition-all cursor-pointer"
                  style={{ backgroundColor: accent, color: btnTextColor }}
                >
                  Descargar archivo .ics
                </button>
                <a
                  href={gCalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[40px] rounded-md text-xs font-medium tracking-wider uppercase flex items-center justify-center gap-2 hover:opacity-85 transition-opacity"
                  style={{ border: `1px solid ${accent}66`, color: accent }}
                >
                  Google Calendar
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
