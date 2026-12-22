import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, QrCode, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { InvitationEditor } from './interactive/components/InvitationEditor';
import { DEFAULT_INVITATION } from './interactive/data/defaultInvitation';
import type { InvitationSchema, SaveStatus } from './interactive/types/invitation';

interface Props {
  eventId: string;
  invitationId: string;
}

export default function InteractiveInvitationWrapper({ eventId, invitationId }: Props) {
  const navigate = useNavigate();
  const [invitation, setInvitation] = useState<InvitationSchema>(DEFAULT_INVITATION);
  const [loading, setLoading] = useState(true);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [statusMessage, setStatusMessage] = useState('Listo');
  const [title, setTitle] = useState('Invitación Interactiva');
  const [eventInfo, setEventInfo] = useState<any>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([
      api.get(`/events/${eventId}/invitations/${invitationId}`),
      api.get(`/events/${eventId}`).catch(() => ({ data: null })),
    ])
      .then(([invRes, evRes]) => {
        if (!mounted) return;
        const ev = evRes?.data?.event || evRes?.data;
        if (ev) setEventInfo(ev);
        const inv = invRes.data?.invitation || invRes.data;
        if (inv?.title) setTitle(inv.title);
        let parsed = inv?.content;
        if (typeof parsed === 'string') {
          try {
            parsed = JSON.parse(parsed);
          } catch {
            parsed = null;
          }
        }
        if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
          setInvitation(parsed as InvitationSchema);
        } else {
          setInvitation(DEFAULT_INVITATION);
        }
      })
      .catch(() => {
        if (mounted) setInvitation(DEFAULT_INVITATION);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [eventId, invitationId]);

  const handleSave = async (nextData?: InvitationSchema) => {
    const payload = nextData || invitation;
    setSaveStatus('saving');
    setStatusMessage('Guardando en servidor...');
    try {
      await api.put(`/events/${eventId}/invitations/${invitationId}`, {
        content: JSON.stringify(payload),
      });
      setSaveStatus('saved');
      setStatusMessage('Guardado');
    } catch {
      setSaveStatus('error');
      setStatusMessage('Error al guardar');
    }
  };

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center text-sm font-bold"
        style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-main)' }}
      >
        Cargando editor interactivo...
      </div>
    );
  }

  return (
    <div
      className="h-full flex flex-col"
      style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-main)' }}
    >
      {/* Cabecera del evento idéntica a EventConfig */}
      <div
        className="my-5 rounded-none shadow-sm relative flex items-stretch shrink-0"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderTop: '3px solid var(--primary-accent)',
          borderBottom: '3px solid var(--primary-accent)',
          zIndex: 10,
        }}
      >
        {/* Cabecera del evento */}

        {/* Botón Volver tipo < ocupando todo el alto a la izquierda */}
        <button
          type="button"
          onClick={() => navigate(`/events/${eventId}/config`)}
          className="flex w-12 shrink-0 items-center justify-center text-white transition-opacity hover:opacity-80 rounded-none z-10 cursor-pointer"
          style={{ backgroundColor: 'var(--primary-accent)' }}
          title="Volver a configuración del evento"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="py-3 px-6 flex-1 min-w-0">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold truncate" style={{ color: 'var(--text-main)' }}>
                {eventInfo?.name || eventInfo?.title || title}
              </h1>

              <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm" style={{ color: 'var(--text-muted)' }}>
                {eventInfo?.code && (
                  <div className="flex items-center gap-1.5">
                    <QrCode size={15} style={{ color: 'var(--primary-accent)' }} />
                    <span className="font-bold tracking-wider uppercase" style={{ color: 'var(--text-main)' }}>
                      {eventInfo.code}
                    </span>
                  </div>
                )}
                {eventInfo?.event_date && (
                  <div className="flex items-center gap-1.5">
                    <Calendar size={15} style={{ color: 'var(--primary-accent)' }} />
                    <span>
                      {(() => {
                        const raw = String(eventInfo.event_date).slice(0, 10);
                        const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
                        const dateObj = match
                          ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
                          : new Date(eventInfo.event_date);
                        if (Number.isNaN(dateObj.getTime())) return raw;
                        const formatted = dateObj.toLocaleDateString('es-ES', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        });
                        return formatted.charAt(0).toUpperCase() + formatted.slice(1);
                      })()}
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                <Sparkles size={13} style={{ color: 'var(--primary-accent)' }} />
                <span className="uppercase">Invitación Interactiva</span>
              </div>
            </div>

            {(eventInfo?.logo_url || eventInfo?.logo) && (
              <div className="shrink-0 self-center relative z-30 -my-6 mx-6 md:mx-10">
                <img
                  src={
                    eventInfo.logo_url ||
                    (String(eventInfo.logo).startsWith('/') || String(eventInfo.logo).startsWith('http')
                      ? eventInfo.logo
                      : `/storage/${eventInfo.logo}`)
                  }
                  alt="logo"
                  className="h-32 max-w-[300px] object-contain drop-shadow-xl"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden invited-theme-editor">
        <style>{`
          .invited-theme-editor > div { height: 100% !important; }
          .invited-theme-editor > div > div:first-child { display: none !important; }
          .invited-theme-editor [class*="bg-[#0"],
          .invited-theme-editor .bg-slate-950 { background-color: var(--bg-app) !important; }

          .invited-theme-editor [class*="bg-[#1"],
          .invited-theme-editor [class*="bg-[#2"],
          .invited-theme-editor .bg-slate-900 { background-color: var(--bg-card) !important; }

          .invited-theme-editor [class*="border-[#d9c078"],
          .invited-theme-editor [class*="border-[#"],
          .invited-theme-editor [class*="border-white/"],
          .invited-theme-editor .border-slate-800 { border-color: var(--border-color) !important; }

          .invited-theme-editor [class*="text-[#f4efe2"],
          .invited-theme-editor [class*="text-[#ebd798"],
          .invited-theme-editor .text-white { color: var(--text-main) !important; }

          .invited-theme-editor [class*="text-[#8"],
          .invited-theme-editor [class*="text-[#9"],
          .invited-theme-editor [class*="text-[#5"],
          .invited-theme-editor [class*="text-[#7"] { color: var(--text-muted) !important; }

          .invited-theme-editor [class*="bg-[#d9c078"] { background-color: var(--primary-accent) !important; color: #ffffff !important; }
          .invited-theme-editor [class*="text-[#d9c078"] { color: var(--primary-accent) !important; }
        `}</style>
        <InvitationEditor
          invitation={invitation}
          saveStatus={saveStatus}
          statusMessage={statusMessage}
          activeSceneIndex={activeSceneIndex}
          onSelectScene={setActiveSceneIndex}
          onChangeInvitation={(updater) => {
            setInvitation((prev) => (typeof updater === 'function' ? updater(prev) : updater));
            setSaveStatus('unsaved');
            setStatusMessage('Cambios sin guardar');
          }}
          onRetrySync={() => handleSave()}
          onSave={() => handleSave()}
          onPreview={() => {
            const base = window.location.pathname.startsWith('/invited') ? '/invited' : '';
            window.open(`${base}/invitations/${invitationId}`, '_blank');
          }}
          onResetDefault={() => {
            setInvitation(DEFAULT_INVITATION);
            setSaveStatus('unsaved');
          }}
        />
      </div>
    </div>
  );
}
