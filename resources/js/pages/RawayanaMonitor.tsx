import { useEffect, useState } from 'react';
import { RefreshCw, ExternalLink, Pause, Play, AlertCircle, CheckCircle2, X, Map as MapIcon, FileDown } from 'lucide-react';

interface FuncionZone {
  FuncionId: number;
  EventoId: number;
  EventoNombre: string;
  Fecha: string;
  Extra: string;
  MenorPrecio: number;
  MenorPrecioUsd: number;
  Agotado: boolean;
  CantidadDisponible: number;
  MonedaSimbolo: string;
}

interface ApiResultItem {
  id: string;
  ok: boolean;
  status?: number;
  error?: string;
  data?: {
    Funciones?: FuncionZone[];
  };
}

const OFFICIAL_ZONES = [
  { key: 'high', name: 'High', price: '$31', match: (s: string) => s.includes('high') || s.includes('higth') },
  { key: 'break', name: 'Dame un Break', price: '$55', match: (s: string) => s.includes('break') || s.includes('breack') },
  { key: 'conga', name: 'Conga / Playa Pantaleta', price: '$99', match: (s: string) => s.includes('conga') || s.includes('pantaleta') },
  { key: 'coronando', name: 'Coronando', price: '$179', match: (s: string) => s.includes('coronando') },
  {
    key: 'bendito',
    name: 'Bendito / Primer Piso / Gradas',
    price: '$194.71 - $221',
    match: (s: string) => s.includes('bendito') || s.includes('primer piso') || s.includes('gradas'),
  },
];

export default function RawayanaMonitor() {
  const [idsInput, setIdsInput] = useState('3274, 3286, 3287, 3292');
  const [results, setResults] = useState<ApiResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [pasteJson, setPasteJson] = useState('');
  const [reservasByZone, setReservasByZone] = useState<Record<number, string>>({});

  const checkReservas = async (funcionId: number) => {
    setReservasByZone((prev) => ({ ...prev, [funcionId]: 'Consultando...' }));
    try {
      const res = await fetch(`/api/rawayana/reservas/${funcionId}`);
      const json = await res.json();
      if (!json.ok) {
        setReservasByZone((prev) => ({ ...prev, [funcionId]: `No disponible (${json.status || 'error'})` }));
        return;
      }
      const d = json.data || {};
      const v = Array.isArray(d.vendidos) ? d.vendidos.length : 0;
      const r = Array.isArray(d.reservados) ? d.reservados.length : 0;
      const l = Array.isArray(d.liberados) ? d.liberados.length : 0;
      const b = Array.isArray(d.bloqueados) ? d.bloqueados.length : 0;
      setReservasByZone((prev) => ({
        ...prev,
        [funcionId]: `${v} vendidos · ${r} reservados · ${l} liberados${b > 0 ? ` · ${b} bloq.` : ''}`,
      }));
    } catch {
      setReservasByZone((prev) => ({ ...prev, [funcionId]: 'Error al consultar' }));
    }
  };
  const [mapModal, setMapModal] = useState<{
    id: string;
    title: string;
    svg: string;
    loading: boolean;
    error?: string;
    funciones: FuncionZone[];
  } | null>(null);

  const openMapModal = async (id: string, title: string, funciones: FuncionZone[]) => {
    setMapModal({ id, title, svg: '', loading: true, funciones });
    try {
      const res = await fetch(`/api/rawayana/mapa/${id}`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = await res.text();
      setMapModal({ id, title, svg: text, loading: false, funciones });
    } catch (e: any) {
      setMapModal({ id, title, svg: '', loading: false, error: e.message || 'No se pudo cargar el mapa', funciones });
    }
  };

  const fetchFunciones = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/rawayana/funciones?ids=${encodeURIComponent(idsInput)}`);
      const json = await res.json();
      setResults(json.results || []);
      setLastUpdated(new Date().toLocaleTimeString('es-ES'));
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const discoverFunciones = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/rawayana/discover?from=3270&to=3315');
      const json = await res.json();
      const found: ApiResultItem[] = json.results || [];
      if (found.length > 0) {
        setResults(found);
        setIdsInput(found.map((r) => r.id).join(', '));
      } else {
        await fetchFunciones();
      }
      setLastUpdated(new Date().toLocaleTimeString('es-ES'));
    } catch {
      await fetchFunciones();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    discoverFunciones();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(fetchFunciones, 30000);
    return () => clearInterval(timer);
  }, [autoRefresh, idsInput]);

  const handleParsePasted = () => {
    try {
      const parsed = JSON.parse(pasteJson);
      if (!Array.isArray(parsed?.Funciones) || parsed.Funciones.length === 0) {
        alert('El JSON no contiene "Funciones".');
        return;
      }
      const evId = String(parsed.Funciones[0].EventoId || 'manual');
      setResults((prev) => [{ id: evId, ok: true, data: parsed }, ...prev.filter((r) => r.id !== evId)]);
      setPasteJson('');
      setLastUpdated(new Date().toLocaleTimeString('es-ES'));
    } catch (e: any) {
      alert('JSON inválido: ' + e.message);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-main)' }}>
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: 'var(--primary-accent)' }}>
              Rawayana 2027 · Monitor en Tiempo Real
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Consulta en tiempo real las zonas oficiales y disponibilidad por función.
              {lastUpdated && ` · Última actualización: ${lastUpdated}`}
            </p>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)', color: 'var(--primary-accent)' }}
            >
              <FileDown className="w-3.5 h-3.5" />
              Generar PDF
            </button>
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className="px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
            >
              {autoRefresh ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {autoRefresh ? 'Auto (30s) activo' : 'Auto pausado'}
            </button>
            <button
              type="button"
              onClick={fetchFunciones}
              disabled={loading}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: 'var(--primary-accent)' }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualizar ahora
            </button>
          </div>
        </div>

        <div
          className="p-4 rounded-xl border flex flex-col md:flex-row gap-3 items-stretch md:items-center print:hidden"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        >
          <input
            type="text"
            value={idsInput}
            onChange={(e) => setIdsInput(e.target.value)}
            placeholder="IDs de función separados por coma (ej: 3274, 3286, 3287, 3292)"
            className="flex-1 px-3 py-2 rounded-lg border text-sm"
            style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
          />
          <button
            type="button"
            onClick={fetchFunciones}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--primary-accent)' }}
          >
            Consultar IDs
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map((item) => {
            const funciones = item.data?.Funciones || [];
            const first = funciones[0];
            return (
              <div
                key={item.id}
                className="p-4 rounded-xl border space-y-3"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold" style={{ color: 'var(--primary-accent)' }}>
                      {first?.EventoNombre || `Función ${item.id}`}
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      EventoId: <b>{item.id}</b>
                      {first?.Fecha &&
                        ` · ${new Date(first.Fecha).toLocaleDateString('es-ES', {
                          weekday: 'short',
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openMapModal(item.id, first?.EventoNombre || `Función ${item.id}`, funciones)}
                      className="px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      style={{ borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
                    >
                      <MapIcon className="w-3 h-3" /> Ver mapa
                    </button>
                    <a
                      href={`https://ticketsve.ticketmundo.com.ve/event/preselection/${item.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1"
                      style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {!item.ok ? (
                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p>Bloqueado por Cloudflare desde el servidor ({item.error}).</p>
                      <a
                        href={`https://api.ticketmundo.com/api/FuncionSkin/${item.id}/es`}
                        target="_blank"
                        rel="noreferrer"
                        className="underline font-semibold"
                      >
                        Abrir JSON en el navegador
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                    {OFFICIAL_ZONES.map((oz) => {
                      const matches = funciones.filter((f) => oz.match((f.Extra || '').toLowerCase()));
                      const totalAvail = matches.reduce((sum, f) => sum + (f.Agotado ? 0 : f.CantidadDisponible || 0), 0);
                      const isTarget = oz.key === 'high' || oz.key === 'break';
                      return (
                        <div
                          key={oz.key}
                          className={`py-2.5 flex items-center justify-between gap-2 ${
                            isTarget && totalAvail > 0 ? 'px-2 rounded bg-emerald-500/15' : ''
                          }`}
                        >
                          <div>
                            <div className="text-sm font-semibold">
                              {oz.name}{' '}
                              <span className="text-xs font-normal" style={{ color: 'var(--primary-accent)' }}>
                                ({oz.price})
                              </span>
                            </div>
                            <div className="text-[11px] space-y-1 mt-1" style={{ color: 'var(--text-muted)' }}>
                              {matches.length > 0 ? (
                                matches.map((m) => (
                                  <div key={m.FuncionId} className="leading-snug">
                                    • <b>{m.Extra}</b>:{' '}
                                    <b style={{ color: m.Agotado ? '#fca5a5' : '#86efac' }}>
                                      {m.Agotado ? 0 : m.CantidadDisponible} asientos disp.
                                    </b>{' '}
                                    <span className="opacity-80">
                                      (ID: {m.FuncionId} ·{' '}
                                      {m.MenorPrecioUsd > 0 ? `$${m.MenorPrecioUsd} USD` : `${m.MenorPrecio} ${m.MonedaSimbolo || 'Bs.S'}`})
                                    </span>
                                    {!m.Agotado && (
                                      <button
                                        type="button"
                                        onClick={() => checkReservas(m.FuncionId)}
                                        className="ml-1.5 underline text-[10px] cursor-pointer"
                                        style={{ color: 'var(--primary-accent)' }}
                                      >
                                        {reservasByZone[m.FuncionId] || 'Ver reservas'}
                                      </button>
                                    )}
                                  </div>
                                ))
                              ) : (
                                <div>Sin asientos habilitados en esta función</div>
                              )}
                            </div>
                          </div>
                          {totalAvail > 0 ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> {totalAvail} disp.
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300">
                              Agotado
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div
          className="p-4 rounded-xl border space-y-2 print:hidden"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Si Cloudflare bloquea la consulta del servidor, pega aquí el JSON abierto en tu navegador:
            </span>
            <button
              type="button"
              onClick={handleParsePasted}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
              style={{ borderColor: 'var(--border-color)', color: 'var(--primary-accent)' }}
            >
              Analizar JSON pegado
            </button>
          </div>
          <textarea
            value={pasteJson}
            onChange={(e) => setPasteJson(e.target.value)}
            rows={3}
            placeholder="Pega aquí el JSON de https://api.ticketmundo.com/api/FuncionSkin/3274/es ..."
            className="w-full p-2.5 rounded-lg border font-mono text-xs"
            style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
          />
        </div>
      </div>

      {mapModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setMapModal(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[90vh] rounded-xl border flex flex-col overflow-hidden"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="px-4 py-3 border-b flex items-center justify-between gap-2"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div>
                <h3 className="text-sm font-bold" style={{ color: 'var(--primary-accent)' }}>
                  {mapModal.title} — Mapa de Zonas (ID: {mapModal.id})
                </h3>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Azul: High ($31) · Verde: Dame un Break ($55) · Rojo: Bendito ($221) · Amarillo: Coronando ($179)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMapModal(null)}
                className="p-1.5 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              className="px-4 py-2 border-b flex flex-wrap gap-2"
              style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
            >
              {mapModal.funciones.map((f) => {
                const avail = f.Agotado ? 0 : f.CantidadDisponible || 0;
                return (
                  <span
                    key={f.FuncionId}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      avail > 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {f.Extra}: {avail > 0 ? `${avail} disp.` : 'Agotado'}
                  </span>
                );
              })}
            </div>
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-white/95">
              {mapModal.loading ? (
                <p className="text-sm text-gray-600">Cargando mapa SVG...</p>
              ) : mapModal.error ? (
                <p className="text-sm text-rose-600">Error al cargar mapa: {mapModal.error}</p>
              ) : (
                <div
                  className="w-full max-w-3xl [&_svg]:w-full [&_svg]:h-auto"
                  dangerouslySetInnerHTML={{ __html: mapModal.svg }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
