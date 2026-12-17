import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Maximize2, Minimize2 } from 'lucide-react';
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
    const [bootingFadingOut, setBootingFadingOut] = useState(false);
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
    const [isFullScreen, setIsFullScreen] = useState(false);

    useEffect(() => {
        const onFsChange = () => {
            const doc = document as any;
            setIsFullScreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement));
        };
        document.addEventListener('fullscreenchange', onFsChange);
        document.addEventListener('webkitfullscreenchange', onFsChange);
        return () => {
            document.removeEventListener('fullscreenchange', onFsChange);
            document.removeEventListener('webkitfullscreenchange', onFsChange);
        };
    }, []);

    const toggleFullScreen = (e: React.MouseEvent) => {
        e.stopPropagation();
        try {
            const doc = document as any;
            const active = doc.fullscreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement;
            if (active) {
                if (doc.exitFullscreen) doc.exitFullscreen().catch(() => {});
                else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
                else if (doc.msExitFullscreen) doc.msExitFullscreen();
            } else {
                ensureFullScreen();
            }
        } catch {}
    };

    const goNextFromWelcome = () => {
        const isRegistered = eventData?.id
            ? Boolean(localStorage.getItem(`invited_guest_${eventData.id}`))
            : false;
        if (settings.register_enabled !== false && !isRegistered) {
            transitionToStep('registro');
        } else {
            transitionToStep('camera');
        }
    };

    useEffect(() => {
        if (step !== 'welcome') return;
        const t = setTimeout(() => {
            goNextFromWelcome();
        }, 3500);
        return () => clearTimeout(t);
    }, [step, eventData?.id, settings.register_enabled]);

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
                        loadedSettings.precarga_bg_image_url,
                        loadedSettings.precarga_card_image_url,
                        loadedSettings.welcome_card_image_url,
                        loadedSettings.container_image_url,
                        loadedSettings.project_logo_precarga_url,
                        loadedSettings.partner_logo_precarga_url,
                        loadedSettings.partner_logo_url,
                        loadedSettings.event_logo_url,
                    ].filter((u): u is string => typeof u === 'string' && u.length > 0 && !/\.(mp4|webm|ogg|mov)$/i.test(u));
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
                            new Promise<void>((resolve) => setTimeout(resolve, 3500)),
                        ]);
                    }
                    if (!mounted) return;
                    setStep('qr');
                    setBootingFadingOut(true);
                    setTimeout(() => {
                        if (mounted) setBooting(false);
                    }, 500);
                    ensureFullScreen();
                })
                .catch(() => {
                    if (!mounted) return;
                    setStep('qr');
                    setBootingFadingOut(true);
                    setTimeout(() => {
                        if (mounted) setBooting(false);
                    }, 500);
                    ensureFullScreen();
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
                    setStep('qr');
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

    const verifyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const verifyNextActionRef = useRef<(() => void) | null>(null);

    const scheduleVerifyAction = (action: () => void, delayMs: number) => {
        if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current);
        verifyNextActionRef.current = action;
        verifyTimeoutRef.current = setTimeout(() => {
            verifyTimeoutRef.current = null;
            verifyNextActionRef.current = null;
            action();
        }, delayMs);
    };

    const handleVerifyContinue = () => {
        if (verifyTimeoutRef.current) {
            clearTimeout(verifyTimeoutRef.current);
            verifyTimeoutRef.current = null;
        }
        const action = verifyNextActionRef.current;
        verifyNextActionRef.current = null;
        if (action) action();
    };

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
                scheduleVerifyAction(() => setStep('qr'), 2200);
                return;
            }
            const json = await res.json();
            const ev = json.event;
            if (ev?.status === 'inactive' || ev?.status === 'cancelled') {
                setVerifyTitle('Evento inactivo');
                setVerifySubtitle('Este evento no se encuentra disponible actualmente');
                scheduleVerifyAction(() => setStep('qr'), 2500);
                return;
            }
            if (ev?.event_date) {
                const evDate = new Date(ev.event_date);
                const today = new Date(new Date().toDateString());
                if (!Number.isNaN(evDate.getTime()) && evDate < today) {
                    setVerifyTitle('Evento caducado');
                    setVerifySubtitle('La fecha de este evento ya finalizó');
                    scheduleVerifyAction(() => setStep('qr'), 2500);
                    return;
                }
            }
            setEventData(ev);
            const loadedEventSettings = normalizeSettingsUrls(json.settings || {});
            setSettings(loadedEventSettings);

            // 4. Volver a precarga para cargar recursos de la interfaz del evento
            setStep('precarga');
            const eventUrls = [
                loadedEventSettings.screen_image_url,
                loadedEventSettings.global_bg_image,
                loadedEventSettings.event_logo_url,
                loadedEventSettings.partner_logo_url,
                ev?.logo_url,
            ].filter((u): u is string => typeof u === 'string' && u.length > 0);

            if (eventUrls.length > 0) {
                await Promise.race([
                    Promise.all(
                        eventUrls.map(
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

            // 5. Pasar a GPS (si está habilitado) o directo a Bienvenida
            setTimeout(() => {
                if (loadedEventSettings.gps_enabled) {
                    setStep('gps');
                } else {
                    setStep('welcome');
                }
            }, 900);
        } catch {
            setVerifyTitle('Error de conexión');
            setVerifySubtitle(`No se pudo verificar el código ${code}`);
            scheduleVerifyAction(() => setStep('qr'), 2200);
        }
    };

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
            {booting && (
                <div
                    className={`fixed inset-0 z-[100] h-[100dvh] w-full bg-black flex flex-col items-center justify-between pt-10 pb-2.5 px-4 text-white transition-opacity duration-500 ease-out ${
                        bootingFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
                    }`}
                >
                    <div className="h-8" />
                    <div className="flex flex-col items-center text-center gap-1.5">
                        <p className="text-lg font-extrabold tracking-wide text-white">Cargando</p>
                        <p className="text-xs font-medium text-white/75">Por favor espere...</p>
                    </div>
                    {(() => {
                        const poweredPos =
                            settings.partner_logo_qr_precarga_powered_by_position ||
                            settings.precarga_powered_by_position ||
                            settings.partner_logo_precarga_powered_by_position ||
                            'top';
                        let flexDirClass = 'flex-col';
                        if (poweredPos === 'bottom') flexDirClass = 'flex-col-reverse';
                        else if (poweredPos === 'left') flexDirClass = 'flex-row items-center';
                        else if (poweredPos === 'right') flexDirClass = 'flex-row-reverse items-center';

                        const getQrVal = (field: string, def: any) =>
                            settings[`partner_logo_qr_precarga_${field}`] ??
                            settings[`partner_logo_precarga_${field}`] ??
                            def;
                        const logoSize = getQrVal('size', 40);
                        const logoUnit = getQrVal('unit', 'px');

                        return (
                            <div className={`w-full flex ${flexDirClass} items-center justify-center gap-1.5 shrink-0 pb-0.5`}>
                                <span
                                    className="tracking-widest uppercase select-none drop-shadow-xs shrink-0"
                                    style={{
                                        fontFamily: settings.precarga_powered_by_font_family || 'Inter',
                                        fontSize: settings.precarga_powered_by_font_size ? `${settings.precarga_powered_by_font_size}px` : '8.5px',
                                        color: settings.precarga_powered_by_font_color || 'rgba(255, 255, 255, 0.75)',
                                        fontWeight: settings.precarga_powered_by_font_weight === 'normal' ? 'normal' : 'extrabold',
                                        fontStyle: settings.precarga_powered_by_font_style === 'italic' ? 'italic' : 'normal',
                                        textDecoration: settings.precarga_powered_by_text_decoration === 'underline' ? 'underline' : 'none',
                                        WebkitTextStroke: settings.precarga_powered_by_stroke_active && settings.precarga_powered_by_stroke_color ? `${settings.precarga_powered_by_stroke_width || 1}px ${settings.precarga_powered_by_stroke_color}` : undefined,
                                        textShadow: settings.precarga_powered_by_shadow_active && settings.precarga_powered_by_shadow_color ? `0 0 ${settings.precarga_powered_by_shadow_blur || 4}px ${settings.precarga_powered_by_shadow_color}` : undefined,
                                    }}
                                >
                                    {settings.precarga_powered_by_text || 'Powered by'}
                                </span>
                                <img
                                    src={settings.partner_logo_precarga_url || settings.project_logo_precarga_url || settings.partner_logo_url || '/dinvited.png'}
                                    alt="Logo del Proyecto dInvited"
                                    className="object-contain drop-shadow-[0_0_10px_rgba(255,255,255,0.4)] opacity-95 shrink-0"
                                    style={{
                                        width: logoUnit === '%' ? `${logoSize}%` : `${logoSize}px`,
                                        height: 'auto',
                                        maxHeight: logoUnit === '%' ? '140px' : undefined,
                                        marginTop: `${getQrVal('margin_top', 0)}${getQrVal('margin_top_unit', 'px')}`,
                                        marginBottom: `${getQrVal('margin_bottom', 0)}${getQrVal('margin_bottom_unit', 'px')}`,
                                        marginLeft: `${getQrVal('margin_left', 0)}${getQrVal('margin_left_unit', 'px')}`,
                                        marginRight: `${getQrVal('margin_right', 0)}${getQrVal('margin_right_unit', 'px')}`,
                                    }}
                                />
                            </div>
                        );
                    })()}
                </div>
            )}
            <style>{`
                @keyframes viewFadeIn {
                    from { opacity: 0.35; }
                    to { opacity: 1; }
                }
                .view-transition-enter {
                    animation: viewFadeIn 260ms ease-out forwards;
                }
            `}</style>
            {(step === 'qr' || step === 'verificar') && !booting && (
                <button
                    type="button"
                    onClick={toggleFullScreen}
                    className="fixed top-3 right-3 z-[90] w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 text-white/90 flex items-center justify-center backdrop-blur-sm border border-white/15 transition cursor-pointer"
                    title={isFullScreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                >
                    {isFullScreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                </button>
            )}
            {step === 'qr' && lastScannedQr && (
                <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[9999] px-3 py-1.5 rounded-full bg-emerald-600/95 text-white text-xs font-bold shadow-lg">
                    QR detectado: {lastScannedQr}
                </div>
            )}
            <div className="w-full h-full">
                <MobileSimulator
                    data={{ settings }}
                    event={{ ...eventData, title: settings.welcome_title || eventData?.name || eventData?.title }}
                    previewView={step}
                    onVerifyContinue={handleVerifyContinue}
                    onNavigate={(nextView) => {
                        if (nextView === 'welcome_next') {
                            goNextFromWelcome();
                        } else {
                            transitionToStep(nextView as ScreenStep);
                        }
                    }}
                    onQrScanned={handleQrScanned}
                    verifyTitle={verifyTitle}
                    verifySubtitle={verifySubtitle}
                />
            </div>
        </div>
    );
}
