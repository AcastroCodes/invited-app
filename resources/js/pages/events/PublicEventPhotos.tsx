import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import MobileSimulator from '../../components/events/MobileSimulator';

type ScreenStep = 'precarga' | 'verificar' | 'qr' | 'welcome' | 'gps' | 'registro' | 'camera' | 'share' | 'gallery';

function normalizeSettingsUrls(raw: Record<string, any>): Record<string, any> {
    const out: Record<string, any> = {};
    const origin = window.location.origin;
    for (const [k, v] of Object.entries(raw || {})) {
        if (typeof v === 'string' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(v)) {
            out[k] = v.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, origin);
        } else {
            out[k] = v;
        }
    }
    return out;
}

export default function PublicEventPhotos() {
    const { id } = useParams<{ id: string }>();
    const [booting, setBooting] = useState(true);
    const [viewportHeight, setViewportHeight] = useState<number | null>(null);
    const [viewportTop, setViewportTop] = useState<number>(0);
    const [step, setStep] = useState<ScreenStep>('precarga');
    const [isFadingOut, setIsFadingOut] = useState(false);

    const transitionToStep = (nextStep: ScreenStep) => {
        setStep(nextStep);
    };
    const [eventData, setEventData] = useState<any>(null);
    const [settings, setSettings] = useState<Record<string, any>>(() => {
        try {
            const cached = localStorage.getItem('invited_app_movil_settings');
            return cached ? normalizeSettingsUrls(JSON.parse(cached)) : {};
        } catch {
            return {};
        }
    });
    const [error, setError] = useState<string | null>(null);
    const [lastScannedQr, setLastScannedQr] = useState<string | null>(null);
    const [verifyTitle, setVerifyTitle] = useState<string>('Verificando evento');
    const [verifySubtitle, setVerifySubtitle] = useState<string>('Comprobando código y disponibilidad...');

    useEffect(() => {
        let mounted = true;
        setStep('precarga');

        if (!id) {
            fetch('/api/public/app-movil-config')
                .then((res) => {
                    if (!res.ok) throw new Error('No se pudo cargar la configuración de la App Móvil');
                    return res.json();
                })
                .then(async (json) => {
                    if (!mounted) return;
                    const loadedSettings = normalizeSettingsUrls(json.settings || {});
                    try {
                        localStorage.setItem('invited_app_movil_settings', JSON.stringify(loadedSettings));
                    } catch {}
                    setSettings(loadedSettings);

                    const urls = [
                        loadedSettings.screen_image_url,
                        loadedSettings.global_bg_image,
                        loadedSettings.project_logo_precarga_url,
                        loadedSettings.event_logo_url,
                    ].filter((u): u is string => typeof u === 'string' && u.length > 0);
                    if (urls.length > 0) {
                        await Promise.race([
                            Promise.all(
                                urls.map(
                                    (u) =>
                                        new Promise<void>((resolve) => {
                                            const img = new Image();
                                            img.onload = () => resolve();
                                            img.onerror = () => resolve();
                                            img.src = u;
                                        })
                                )
                            ),
                            new Promise<void>((resolve) => setTimeout(resolve, 2500)),
                        ]);
                    }
                    if (!mounted) return;
                    setBooting(false);
                    setStep('precarga');
                    setTimeout(() => {
                        if (mounted) setStep('qr');
                    }, 1200);
                })
                .catch(() => {
                    if (!mounted) return;
                    setBooting(false);
                    setStep('qr');
                });
            return () => {
                mounted = false;
            };
        }

        fetch(`/api/public/events/${id}/photos-config`)
            .then((res) => {
                if (!res.ok) throw new Error('No se pudo cargar la configuración del evento');
                return res.json();
            })
            .then(async (json) => {
                if (!mounted) return;
                if (json.app_settings) {
                    try {
                        localStorage.setItem(
                            'invited_app_movil_settings',
                            JSON.stringify(normalizeSettingsUrls(json.app_settings))
                        );
                    } catch {}
                }
                const loadedSettings = normalizeSettingsUrls(json.settings || {});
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
                    setBooting(false);
                    setStep('precarga');
                    setTimeout(() => {
                        if (mounted) setStep('qr');
                    }, 1200);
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

    const ensureFullScreen = () => {
        try {
            const doc = document as any;
            const isFullScreen = doc.fullscreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement;
            if (!isFullScreen) {
                const el = document.documentElement as any;
                if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
                else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
                else if (el.msRequestFullscreen) el.msRequestFullscreen();
            }
        } catch {}
    };

    useEffect(() => {
        ensureFullScreen();
        const vv = window.visualViewport;
        if (!vv) return;
        const onResize = () => {
            setViewportHeight(vv.height);
            setViewportTop(vv.offsetTop || 0);
        };
        onResize();
        vv.addEventListener('resize', onResize);
        vv.addEventListener('scroll', onResize);
        return () => {
            vv.removeEventListener('resize', onResize);
            vv.removeEventListener('scroll', onResize);
        };
    }, []);

    const handleQrScanned = async (code: string) => {
        ensureFullScreen();
        setVerifyTitle('Verificando evento');
        setVerifySubtitle(`Comprobando código ${code}...`);
        setStep('verificar');
        try {
            const res = await fetch(`/api/public/events/${encodeURIComponent(code)}/photos-config`);
            if (!res.ok) {
                setVerifyTitle('Evento no encontrado');
                setVerifySubtitle(`El código ${code} no existe o fue eliminado`);
                setTimeout(() => setStep('qr'), 2200);
                return;
            }
            const json = await res.json();
            const ev = json.event;
            if (ev?.status === 'inactive' || ev?.status === 'cancelled') {
                setVerifyTitle('Evento inactivo');
                setVerifySubtitle('Este evento no se encuentra disponible actualmente');
                setTimeout(() => setStep('qr'), 2500);
                return;
            }
            if (ev?.event_date) {
                const evDate = new Date(ev.event_date);
                const today = new Date(new Date().toDateString());
                if (!Number.isNaN(evDate.getTime()) && evDate < today) {
                    setVerifyTitle('Evento caducado');
                    setVerifySubtitle('La fecha de este evento ya finalizó');
                    setTimeout(() => setStep('qr'), 2500);
                    return;
                }
            }
            setEventData(ev);
            setSettings(normalizeSettingsUrls(json.settings || {}));
            setStep('welcome');
        } catch {
            setVerifyTitle('Error de conexión');
            setVerifySubtitle(`No se pudo verificar el código ${code}`);
            setTimeout(() => setStep('qr'), 2200);
        }
    };

    if (booting) {
        return (
            <div
                onClick={ensureFullScreen}
                onTouchStart={ensureFullScreen}
                onPointerDown={ensureFullScreen}
                className="fixed inset-0 h-[100dvh] w-full bg-black flex items-center justify-center text-white"
            >
                <p className="text-sm font-semibold tracking-wide text-white/90">Espere por favor...</p>
            </div>
        );
    }

    return (
        <div
            onClick={ensureFullScreen}
            onTouchStart={() => {
                if (step === 'qr') ensureFullScreen();
            }}
            className="fixed inset-x-0 w-full overflow-hidden bg-black"
            style={{
                top: `${viewportTop}px`,
                height: viewportHeight ? `${viewportHeight}px` : '100dvh',
            }}
        >
            <style>{`
                @keyframes viewFadeIn {
                    from { opacity: 0.35; }
                    to { opacity: 1; }
                }
                .view-transition-enter {
                    animation: viewFadeIn 260ms ease-out forwards;
                }
            `}</style>
            {step === 'qr' && lastScannedQr && (
                <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[9999] px-3 py-1.5 rounded-full bg-emerald-600/95 text-white text-xs font-bold shadow-lg">
                    QR detectado: {lastScannedQr}
                </div>
            )}
            <div
                key={step}
                className="w-full h-full view-transition-enter"
            >
                <MobileSimulator
                    data={{ settings }}
                    event={{ ...eventData, title: settings.welcome_title || eventData?.name || eventData?.title }}
                    previewView={step}
                    onNavigate={(nextView) => transitionToStep(nextView as ScreenStep)}
                    onQrScanned={handleQrScanned}
                    verifyTitle={verifyTitle}
                    verifySubtitle={verifySubtitle}
                />
            </div>
        </div>
    );
}
