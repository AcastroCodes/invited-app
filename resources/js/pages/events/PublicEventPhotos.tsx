import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import MobileSimulator from '../../components/events/MobileSimulator';

type ScreenStep = 'precarga' | 'welcome' | 'gps' | 'registro' | 'camera' | 'share' | 'gallery';

export default function PublicEventPhotos() {
    const { id } = useParams<{ id: string }>();
    const [step, setStep] = useState<ScreenStep>('precarga');
    const [eventData, setEventData] = useState<any>(null);
    const [settings, setSettings] = useState<Record<string, any>>({});
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let mounted = true;
        setStep('precarga');
        fetch(`/api/public/events/${id}/photos-config`)
            .then((res) => {
                if (!res.ok) throw new Error('No se pudo cargar la configuración del evento');
                return res.json();
            })
            .then(async (json) => {
                if (!mounted) return;
                const rawSettings = json.settings || {};
                const loadedSettings: Record<string, any> = {};
                const origin = window.location.origin;
                for (const [k, v] of Object.entries(rawSettings)) {
                    if (typeof v === 'string' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(v)) {
                        loadedSettings[k] = v.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, origin);
                    } else {
                        loadedSettings[k] = v;
                    }
                }
                setEventData(json.event);
                setSettings(loadedSettings);

                // Precargar imágenes clave antes de pasar de precarga a bienvenida
                const urlsToPreload = [
                    loadedSettings.screen_image_url,
                    loadedSettings.global_bg_image,
                    loadedSettings.event_logo_url,
                    loadedSettings.partner_logo_url,
                    json.event?.logo_url,
                ].filter((u): u is string => typeof u === 'string' && u.length > 0);

                if (urlsToPreload.length > 0) {
                    const preloadAll = Promise.all(
                        urlsToPreload.map(
                            (url) =>
                                new Promise<void>((resolve) => {
                                    const img = new Image();
                                    img.onload = () => resolve();
                                    img.onerror = () => resolve();
                                    img.src = url;
                                })
                        )
                    );
                    const timeout = new Promise<void>((resolve) => setTimeout(resolve, 2000));
                    await Promise.race([preloadAll, timeout]);
                }

                if (mounted) {
                    setStep('welcome');
                }
            })
            .catch((err) => {
                if (!mounted) return;
                setError(err.message || 'Error al cargar el evento');
            });

        return () => {
            mounted = false;
        };
    }, [id]);

    if (error) {
        return (
            <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-slate-950 text-white p-6 text-center">
                <p className="text-sm font-bold text-rose-400 mb-2">No se pudo abrir el evento</p>
                <p className="text-xs text-slate-400">{error}</p>
            </div>
        );
    }

    return (
        <div className="h-[100dvh] w-full max-w-md mx-auto overflow-hidden bg-black">
            <MobileSimulator
                data={{ settings }}
                event={{ ...eventData, title: settings.welcome_title || eventData?.name || eventData?.title }}
                previewView={step}
                onNavigate={(nextView) => setStep(nextView as ScreenStep)}
            />
        </div>
    );
}
