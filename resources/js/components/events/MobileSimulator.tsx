import React from "react";
import jsQR from "jsqr";
import {
    Camera,
    GalleryHorizontal,
    Aperture,
    ImageIcon,
    ArrowLeft,
    Zap,
    RefreshCw,
    Heart,
    Smile,
    Star,
    ZapOff,
    Timer,
    Fingerprint,
    Presentation,
    LayoutGrid,
    MessageCircle,
    UserCircle,
    Search,
    Video,
    ZoomIn,
    Loader2,
    Hourglass,
    Tv,
    MapPin,
    UserPlus,
    SwitchCamera,
    Download,
    Send,
    Share2,
    RotateCcw
} from "lucide-react";

interface MobileSimulatorProps {
    data: any;
    event?: any;
    previewView: string;
    previewOrientation?: string;
    previewButtonState?: "normal" | "hover";
    getButtonStyles?: (hover?: boolean, type?: string) => React.CSSProperties;
    generateGradientString?: (data: any) => string;
    onSelectElement?: (subTab: 'fuentes' | 'fondos' | 'logos', target?: string) => void;
    onNavigate?: (view: string) => void;
    onQrScanned?: (code: string) => void;
    verifyTitle?: string;
    verifySubtitle?: string;
    onVerifyContinue?: () => void;
    authSession?: {
        authenticated: boolean;
        mode: 'none' | 'guest' | 'google';
        name?: string;
        email?: string;
        has_passkey?: boolean;
    };
    onAuthGuest?: () => void;
    onAuthGoogle?: () => void;
    onAuthPasskey?: () => void;
    onAuthContinue?: () => void;
    onAuthSwitchUser?: () => void;
}

export default function MobileSimulator({
    data,
    event,
    previewView,
    previewOrientation = "vertical",
    previewButtonState,
    getButtonStyles,
    generateGradientString,
    onSelectElement,
    onNavigate,
    onQrScanned,
    verifyTitle,
    verifySubtitle,
    onVerifyContinue,
    authSession,
    onAuthGuest,
    onAuthGoogle,
    onAuthPasskey,
    onAuthContinue,
    onAuthSwitchUser,
}: MobileSimulatorProps) {
    const isInvitedSubpath = typeof window !== 'undefined' && window.location.pathname.startsWith('/invited');
    const resolveSubpathUrl = (val: any) => {
        if (!isInvitedSubpath || typeof val !== 'string') return val;
        if (val.startsWith('/') && !val.startsWith('/invited/') && !val.startsWith('//')) {
            return `/invited${val}`;
        }
        return val;
    };
    const rawSettings = data?.settings || {};
    const settings = React.useMemo(() => {
        if (!isInvitedSubpath) return rawSettings;
        const out: any = { ...rawSettings };
        for (const k of Object.keys(out)) {
            if (typeof out[k] === 'string' && out[k].startsWith('/') && !out[k].startsWith('/invited/') && !out[k].startsWith('//')) {
                out[k] = `/invited${out[k]}`;
            }
        }
        return out;
    }, [rawSettings, isInvitedSubpath]);
    const [previewCodeInput, setPreviewCodeInput] = React.useState("");
    React.useEffect(() => {
        if (event?.code) {
            setPreviewCodeInput(String(event.code).toUpperCase());
        }
    }, [event?.code]);
    const [galleryLogoRatio, setGalleryLogoRatio] = React.useState<number>(1);
    const [galleryViewMode, setGalleryViewMode] = React.useState<'grid' | 'slider'>('grid');
    const [qrIntroExpanded, setQrIntroExpanded] = React.useState(false);
    const [qrCurveFlat, setQrCurveFlat] = React.useState(false);
    const [qrMoveToCenter, setQrMoveToCenter] = React.useState(false);
    const [qrResizeCard, setQrResizeCard] = React.useState(false);
    const [qrCameraHidden, setQrCameraHidden] = React.useState(false);
    const [qrCameraDenied, setQrCameraDenied] = React.useState(false);
    const [qrScannerBoxVisible, setQrScannerBoxVisible] = React.useState(true);
    const [qrContentMode, setQrContentMode] = React.useState<'qr' | 'verify' | 'none'>('qr');
    const [poweredLogoLoaded, setPoweredLogoLoaded] = React.useState(false);
    const [cameraFlashOn, setCameraFlashOn] = React.useState(false);
    const [cameraFacingMode, setCameraFacingMode] = React.useState<'environment' | 'user'>('environment');
    const [cameraZoom, setCameraZoom] = React.useState<number>(1);
    const [showZoomMenu, setShowZoomMenu] = React.useState(false);

    React.useEffect(() => {
        if (!onNavigate) return;
        const stopAllCameras = () => {
            try {
                if ((document as any).pictureInPictureElement && (document as any).exitPictureInPicture) {
                    (document as any).exitPictureInPicture().catch(() => {});
                }
            } catch {}
            [cameraVideoRef.current, qrVideoRef.current].forEach((vid) => {
                if (!vid) return;
                try { vid.pause(); } catch {}
                const s = vid.srcObject as MediaStream | null;
                if (s) {
                    s.getTracks().forEach((t) => t.stop());
                }
                vid.srcObject = null;
            });
        };
        const handleVisibility = async () => {
            if (document.hidden) {
                stopAllCameras();
            } else if (previewView === 'camera' && cameraVideoRef.current && !cameraVideoRef.current.srcObject) {
                try {
                    const s = await navigator.mediaDevices?.getUserMedia({ video: { facingMode: cameraFacingMode }, audio: false });
                    if (s && cameraVideoRef.current) {
                        cameraVideoRef.current.srcObject = s;
                        cameraVideoRef.current.play().catch(() => {});
                    }
                } catch {}
            } else if (previewView === 'qr' && qrVideoRef.current && !qrVideoRef.current.srcObject) {
                try {
                    const s = await navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
                    if (s && qrVideoRef.current) {
                        qrVideoRef.current.srcObject = s;
                        qrVideoRef.current.play().catch(() => {});
                    }
                } catch {}
            }
        };
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('pagehide', stopAllCameras);
        window.addEventListener('blur', stopAllCameras);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('pagehide', stopAllCameras);
            window.removeEventListener('blur', stopAllCameras);
        };
    }, [onNavigate, previewView, cameraFacingMode]);
    React.useEffect(() => {
        setPoweredLogoLoaded(false);
    }, [settings.project_logo_precarga_url]);
    const prevPreviewViewRef = React.useRef(previewView);
    React.useEffect(() => {
        const prev = prevPreviewViewRef.current;
        prevPreviewViewRef.current = previewView;

        if (previewView === 'qr') {
            if (prev === 'verificar') {
                setQrContentMode('none');
                setQrScannerBoxVisible(false);
                const t0 = setTimeout(() => setQrMoveToCenter(false), 50);
                const t1 = setTimeout(() => setQrResizeCard(false), 300);
                const t2 = setTimeout(() => setQrCurveFlat(false), 450);
                const t3 = setTimeout(() => setQrCameraHidden(false), 600);
                const t4 = setTimeout(() => {
                    setQrScannerBoxVisible(true);
                    setQrContentMode('qr');
                }, 950);
                return () => { clearTimeout(t0); clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); };
            }
            setQrCameraHidden(false);
            setQrScannerBoxVisible(true);
            setQrContentMode('qr');
            setQrCurveFlat(false);
            setQrMoveToCenter(false);
            setQrResizeCard(false);
            setQrIntroExpanded(true);
            const t = setTimeout(() => setQrIntroExpanded(false), 60);
            return () => clearTimeout(t);
        }
        if (previewView === 'verificar' || previewView === 'precarga') {
            setQrIntroExpanded(false);
            setQrContentMode('none');
            setQrScannerBoxVisible(false);
            setQrCameraHidden(true);
            setQrCurveFlat(true);
            setQrMoveToCenter(true);
            const t1 = setTimeout(() => setQrResizeCard(true), 100);
            const t2 = setTimeout(() => setQrContentMode('verify'), 850);
            return () => { clearTimeout(t1); clearTimeout(t2); };
        }
        setQrIntroExpanded(false);
        setQrCurveFlat(false);
        setQrMoveToCenter(false);
        setQrResizeCard(false);
        setQrCameraHidden(false);
        setQrScannerBoxVisible(true);
        setQrContentMode('qr');
    }, [previewView]);
    const qrVideoRef = React.useRef<HTMLVideoElement | null>(null);
    const cameraVideoRef = React.useRef<HTMLVideoElement | null>(null);
    const onQrScannedRef = React.useRef(onQrScanned);
    onQrScannedRef.current = onQrScanned;

    React.useEffect(() => {
        if ((previewView !== 'qr' && previewView !== 'camera') || !onNavigate) return;
        let stream: MediaStream | null = null;
        let cancelled = false;
        let scanTimer: ReturnType<typeof setInterval> | null = null;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        navigator.mediaDevices
            ?.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
            .then((s) => {
                if (cancelled) {
                    s.getTracks().forEach((t) => t.stop());
                    return;
                }
                stream = s;
                setQrCameraDenied(false);
                if (previewView === 'qr' && qrVideoRef.current) {
                    qrVideoRef.current.srcObject = s;
                    qrVideoRef.current.play().catch(() => {});
                    if (onQrScannedRef.current) {
                        scanTimer = setInterval(() => {
                            const video = qrVideoRef.current;
                            if (!video || video.readyState < 2 || !ctx || video.videoWidth === 0) return;
                            canvas.width = video.videoWidth;
                            canvas.height = video.videoHeight;
                            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                            const qr = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'attemptBoth' });
                            if (qr?.data) {
                                const raw = qr.data.trim();
                                const match = raw.match(/\/(?:photos|e)\/([^/?#]+)/i);
                                const code = match ? match[1] : raw;
                                if (code && onQrScannedRef.current) {
                                    if (scanTimer) clearInterval(scanTimer);
                                    onQrScannedRef.current(code);
                                }
                            }
                        }, 300);
                    }
                }
                if (previewView === 'camera' && cameraVideoRef.current) {
                    cameraVideoRef.current.srcObject = s;
                    cameraVideoRef.current.play().catch(() => {});
                }
            })
            .catch(() => {
                if (!cancelled) setQrCameraDenied(true);
            });
        return () => {
            cancelled = true;
            if (scanTimer) clearInterval(scanTimer);
            if (stream) stream.getTracks().forEach((t) => t.stop());
        };
    }, [previewView]);
    const [sharePhotoOverride, setSharePhotoOverride] = React.useState<{ user: string; time: string; likes: number; img: string; grad: string } | null>(null);
    const [sharePhotoScale, setSharePhotoScale] = React.useState(1);
    const pinchStartDistRef = React.useRef<number | null>(null);
    const pinchStartScaleRef = React.useRef<number>(1);

    React.useEffect(() => {
        if (previewView !== 'share') {
            setSharePhotoOverride(null);
            setSharePhotoScale(1);
        }
    }, [previewView]);

    const isLandscape = previewOrientation === "horizontal";

    React.useEffect(() => {
        const fontsToLoad = [
            settings.global_title_font_family,
            settings.global_text_font_family,
            settings.global_button_font_family,
            settings.title_font_family,
            settings.subtitle_font_family,
            settings.precarga_title_font_family,
            settings.precarga_subtitle_font_family,
            settings.precarga_button_font_family,
            settings.precarga_powered_by_font_family,
            settings.qr_input_font_family,
        ].filter(Boolean);

        fontsToLoad.forEach(fontName => {
            if (!fontName || fontName === 'Inter' || fontName === 'system-ui') return;
            const fontId = `google-font-${fontName.replace(/\s+/g, '-').toLowerCase()}`;
            if (!document.getElementById(fontId)) {
                const link = document.createElement('link');
                link.id = fontId;
                link.rel = 'stylesheet';
                link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontName)}:ital,wght@0,300;0,400;0,600;0,700;0,800;0,900;1,400;1,700&display=swap`;
                document.head.appendChild(link);
            }
        });
    }, [
        settings.global_title_font_family,
        settings.global_text_font_family,
        settings.global_button_font_family,
        settings.title_font_family,
        settings.subtitle_font_family,
        settings.precarga_title_font_family,
        settings.precarga_subtitle_font_family,
        settings.precarga_button_font_family,
        settings.precarga_powered_by_font_family,
        settings.qr_input_font_family,
    ]);

    /** Applies an external opacity percentage (0-100) and optional multiplier on top of any CSS color, preserving existing alpha on rgba/#RRGGBBAA. */
    const applyColorOpacity = (rawColor: string, opacityPercent: number | string = 100, multiplier = 1): string => {
        if (!rawColor || rawColor === 'transparent') return 'transparent';
        const op = Math.max(0, Math.min(100, parseFloat(String(opacityPercent)) || 0)) / 100;
        const trimmed = rawColor.trim();
        if (trimmed.startsWith('#')) {
            let hex = trimmed.slice(1);
            if (hex.length === 3 || hex.length === 4) {
                hex = hex.split('').map((c) => c + c).join('');
            }
            if (hex.length >= 6) {
                const r = parseInt(hex.slice(0, 2), 16) || 0;
                const g = parseInt(hex.slice(2, 4), 16) || 0;
                const b = parseInt(hex.slice(4, 6), 16) || 0;
                const baseAlpha = hex.length >= 8 ? (parseInt(hex.slice(6, 8), 16) ?? 255) / 255 : 1;
                const finalAlpha = Number(Math.max(0, Math.min(1, baseAlpha * op * multiplier)).toFixed(3));
                return finalAlpha < 1 ? `rgba(${r}, ${g}, ${b}, ${finalAlpha})` : `#${hex.slice(0, 6)}`;
            }
            return trimmed;
        }
        const rgbMatch = trimmed.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
        if (rgbMatch) {
            const baseAlpha = rgbMatch[4] !== undefined ? parseFloat(rgbMatch[4]) : 1;
            const finalAlpha = Number(Math.max(0, Math.min(1, baseAlpha * op * multiplier)).toFixed(3));
            return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${finalAlpha})`;
        }
        if (trimmed.startsWith('var(')) {
            const pct = Math.round(op * multiplier * 100);
            return pct < 100 ? `color-mix(in srgb, ${trimmed} ${pct}%, transparent)` : trimmed;
        }
        return trimmed;
    };

    const defaultButtonStyles = (hover?: boolean, type?: string): React.CSSProperties => {
        const isHover = hover || previewButtonState === "hover";
        const prefix = isHover ? "button_hover" : "button";

        const bgType = settings[`${prefix}_bg_type`] || (isHover ? (settings.button_bg_type || "color") : "color");
        const rawBgColor = settings[`${prefix}_bg_color`]
            || (isHover ? (settings.button_bg_color || settings.global_button_hover_bg || settings.global_button_bg) : (settings.button_bg_color || settings.global_button_bg))
            || "var(--primary-accent)";
        const bgOpacity = settings[`${prefix}_bg_opacity`] ?? (isHover ? (settings.button_bg_opacity ?? 100) : 100);
        const borderRadius = settings[`${prefix}_border_radius`] ?? (isHover ? (settings.button_border_radius ?? settings.global_button_radius ?? 16) : (settings.button_border_radius ?? settings.global_button_radius ?? 16));
        const isGlass = settings[`${prefix}_glass_enabled`] ?? (isHover ? (settings.button_glass_enabled ?? false) : false);

        let background: string | undefined = undefined;
        let backgroundImage: string | undefined = undefined;

        if (bgType === "color") {
            background = applyColorOpacity(rawBgColor, bgOpacity);
        } else if (bgType === "gradient") {
            background = 'transparent';
            const gradData = settings[`${prefix}_gradient_data`] || (isHover ? settings.button_gradient_data : undefined);
            if (gradData) {
                backgroundImage = activeGenerateGradient(gradData);
            }
        } else if (bgType === "image" || bgType === "video" || (settings[`${prefix}_image_url`] && bgType !== "gradient")) {
            const useButtonMedia = settings[`${prefix}_use_media`] ?? (isHover ? (settings.button_use_media ?? true) : true);
            const imgUrl = useButtonMedia ? (settings[`${prefix}_image_url`] || (isHover ? settings.button_image_url : undefined)) : undefined;
            if (imgUrl && !String(imgUrl).startsWith('data:video') && !String(imgUrl).match(/\.(mp4|webm|ogg)$/i)) {
                backgroundImage = `url(${imgUrl})`;
            }
        }

        const borderWidth = settings[`${prefix}_border_width`] ?? (isHover ? (settings.button_border_width ?? 0) : 0);
        const borderStyle = settings[`${prefix}_border_style`] || (isHover ? (settings.button_border_style || "solid") : "solid");
        const borderColor = settings[`${prefix}_border_color`] || (isHover ? (settings.button_border_color || "#E07A5F") : "#E07A5F");
        const shadowBlur = settings[`${prefix}_shadow_blur`] ?? (isHover ? (settings.button_shadow_blur ?? 0) : 0);
        const shadowColor = settings[`${prefix}_shadow_color`] || (isHover ? (settings.button_shadow_color || "#000000") : "#000000");
        const shadowX = settings[`${prefix}_shadow_offset_x`] ?? (isHover ? (settings.button_shadow_offset_x ?? 0) : 0);
        const shadowY = settings[`${prefix}_shadow_offset_y`] ?? (isHover ? (settings.button_shadow_offset_y ?? 0) : 0);

        const btnColor = isHover
            ? (settings.welcome_button_hover_font_color || settings.global_button_hover_text || '#ffffff')
            : (settings.welcome_button_font_color || settings.global_button_text || '#ffffff');
        const btnFontFamily = settings.welcome_button_font_family || settings.global_button_font_family || 'Inter';

        return {
            backgroundColor: background,
            backgroundImage,
            backgroundSize: "cover",
            backgroundPosition: "center",
            color: btnColor,
            fontFamily: btnFontFamily,
            borderRadius: `${borderRadius}px`,
            borderWidth: borderWidth > 0 && borderStyle !== "none" ? `${borderWidth}px` : undefined,
            borderStyle: borderWidth > 0 && borderStyle !== "none" ? borderStyle : undefined,
            borderColor: borderWidth > 0 && borderStyle !== "none" ? borderColor : undefined,
            boxShadow: (shadowBlur || shadowX || shadowY) ? `${shadowX}px ${shadowY}px ${shadowBlur}px ${shadowColor}` : undefined,
            backdropFilter: isGlass ? 'blur(12px)' : undefined,
            WebkitBackdropFilter: isGlass ? 'blur(12px)' : undefined,
        };
    };

    const activeGetButtonStyles = getButtonStyles || defaultButtonStyles;

    const defaultGenerateGradient = (gData: any) => {
        if (!gData) return "linear-gradient(180deg, #F7B731, #D49D2B)";
        if (typeof gData === 'string' && gData.includes('gradient')) return gData;
        if (gData.stops && Array.isArray(gData.stops)) {
            const stops = gData.stops.map((s: any) => `${s.color} ${s.position}%`).join(", ");
            return `linear-gradient(${gData.angle || 180}deg, ${stops})`;
        }
        return typeof gData === 'string' ? gData : "linear-gradient(180deg, #F7B731, #D49D2B)";
    };

    const activeGenerateGradient = generateGradientString || defaultGenerateGradient;

    // --- Reproduce getBrandingStyles() from EventLogin.tsx ---
    const getBrandingStyles = (): React.CSSProperties => {
        const bgType = settings.screen_bg_type || "color";
        const bgColor = settings.screen_bg_color || data?.branding?.secondary || "#000000";
        const bgOpacity = settings.screen_bg_opacity !== undefined ? settings.screen_bg_opacity : "100";

        let background = "transparent";
        let backgroundImage = "none";

        if (bgType === "color") {
            background = applyColorOpacity(bgColor, bgOpacity);
        } else if (bgType === "gradient") {
            background = applyColorOpacity(bgColor, bgOpacity);
            const gradientData = settings.screen_gradient_data;
            if (gradientData) {
                backgroundImage = activeGenerateGradient(gradientData);
            } else {
                const gradientAngle = settings.screen_gradient_angle || "180";
                const gradientFrom = settings.screen_gradient_from || "#0A0A0A";
                const gradientTo = settings.screen_gradient_to || "#171717";
                const gOpacityHex = Math.round((parseInt(settings.screen_gradient_opacity || "100") || 0) * 2.55).toString(16).padStart(2, "0");
                backgroundImage = `linear-gradient(${gradientAngle}deg, ${gradientFrom}${gOpacityHex}, ${gradientTo}${gOpacityHex})`;
            }
        } else if (bgType === "image") {
            const useScreenMedia = (settings.welcome_screen_use_media ?? settings.screen_use_media ?? true);
            if (useScreenMedia && settings.screen_image_url) {
                backgroundImage = `url(${settings.screen_image_url})`;
                background = "transparent";
            } else if (useScreenMedia && event?.background_image) {
                backgroundImage = `url(/storage/${event.background_image})`;
                background = "transparent";
            }
        }

        if (background === "transparent" && backgroundImage === "none" && data?.branding_colors) {
            const colors = data.branding_colors;
            if (colors.length === 1) {
                background = colors[0];
            } else if (colors.length > 1) {
                backgroundImage = `linear-gradient(135deg, ${colors.join(", ")})`;
            }
        }

        return {
            backgroundColor: background !== "transparent" ? background : undefined,
            backgroundImage: backgroundImage !== "none" ? backgroundImage : undefined,
            backgroundSize: bgType === "image" ? "cover" : undefined,
            backgroundPosition: bgType === "image" ? "center" : undefined,
            opacity: bgType === "image" ? (parseInt(bgOpacity) || 100) / 100 : undefined,
        };
    };

    // --- Reproduce getContainerStyles() from EventLogin.tsx ---
    const getContainerStyles = (): React.CSSProperties => {
        const useCardMedia = (settings.welcome_card_use_media ?? settings.container_use_media ?? true);
        const bgImg = useCardMedia ? (settings.welcome_card_image_url || settings.container_image_url) : '';
        const bgType = settings.welcome_card_bg_type || settings.container_bg_type || (bgImg ? "image" : "color");
        const bgColor = settings.welcome_card_bg_color || settings.container_bg_color || "#0f172a";
        const bgOpacity = settings.welcome_card_bg_opacity !== undefined
            ? settings.welcome_card_bg_opacity
            : (settings.container_bg_opacity !== undefined ? settings.container_bg_opacity : (bgImg ? 30 : 75));
        const borderRadius = settings.welcome_card_border_radius !== undefined
            ? settings.welcome_card_border_radius
            : (settings.container_border_radius !== undefined ? settings.container_border_radius : 24);
        const isGlass = settings.welcome_card_glass_enabled ?? settings.container_glass_enabled ?? true;

        let innerBackground = "transparent";
        let innerBackgroundImage = "none";

        if (bgType === "color") {
            innerBackground = applyColorOpacity(bgColor, bgOpacity, isGlass ? 0.4 : 1);
        } else if (bgType === "gradient") {
            const gradData = settings.welcome_card_gradient_data || settings.container_gradient_data;
            if (gradData) {
                innerBackgroundImage = activeGenerateGradient(gradData);
            } else {
                const angle = settings.welcome_card_gradient_angle || settings.container_gradient_angle || "180";
                const from = settings.welcome_card_gradient_from || settings.container_gradient_from || "#000000";
                const to = settings.welcome_card_gradient_to || settings.container_gradient_to || "#ffffff";
                const opacityHex = Math.round((parseInt(settings.welcome_card_gradient_opacity || settings.container_gradient_opacity || "100") || 0) * 2.55).toString(16).padStart(2, "0");
                innerBackgroundImage = `linear-gradient(${angle}deg, ${from}${opacityHex}, ${to}${opacityHex})`;
            }
        } else if (bgType === "image" || bgType === "video" || (bgImg && bgType !== "gradient")) {
            if (bgImg && !String(bgImg).startsWith('data:video') && !String(bgImg).match(/\.(mp4|webm|ogg)$/i)) {
                innerBackgroundImage = `url(${bgImg})`;
            }
        }

        const borderWidth = settings.welcome_card_border_width ?? settings.container_border_width ?? 0;
        const borderStyle = settings.welcome_card_border_style || settings.container_border_style || "solid";
        const borderColor = settings.welcome_card_border_color || settings.container_border_color || "#E07A5F";
        const shadowBlur = settings.welcome_card_shadow_blur ?? settings.container_shadow_blur ?? 0;
        const shadowColor = settings.welcome_card_shadow_color || settings.container_shadow_color || "#000000";
        const shadowX = settings.welcome_card_shadow_offset_x ?? settings.container_shadow_offset_x ?? 0;
        const shadowY = settings.welcome_card_shadow_offset_y ?? settings.container_shadow_offset_y ?? 0;

        const styles: React.CSSProperties = {
            borderRadius: `${borderRadius}px`,
            backgroundColor: bgImg ? undefined : innerBackground,
            backgroundImage: bgImg ? undefined : (innerBackgroundImage !== "none" ? innerBackgroundImage : undefined),
            borderWidth: borderWidth > 0 && borderStyle !== "none" ? `${borderWidth}px` : 0,
            borderStyle: borderWidth > 0 && borderStyle !== "none" ? borderStyle : 'none',
            borderColor: borderWidth > 0 && borderStyle !== "none" ? borderColor : 'transparent',
            boxShadow: (shadowBlur || shadowX || shadowY) ? `${shadowX}px ${shadowY}px ${shadowBlur}px ${shadowColor}` : undefined,
            backdropFilter: isGlass ? 'blur(12px)' : undefined,
            WebkitBackdropFilter: isGlass ? 'blur(12px)' : undefined,
            backgroundClip: 'padding-box',
            isolation: 'isolate',
            fontFamily: settings.global_text_font_family || "Inter",
        };

        if (bgType === "image") {
            styles.backgroundSize = "cover";
            styles.backgroundPosition = "center";
        }

        return styles;
    };

    const getBarStyles = (): React.CSSProperties => {
        const bgType = settings.bar_bg_type || "color";
        const bgColor = settings.bar_bg_color || "#1e293b";
        const bgOpacity = settings.bar_bg_opacity ?? 85;
        const borderRadius = settings.bar_border_radius ?? 12;

        let innerBackground = "transparent";
        let innerBackgroundImage = "none";

        if (bgType === "color") {
            innerBackground = applyColorOpacity(bgColor, bgOpacity);
        } else if (bgType === "gradient") {
            if (settings.bar_gradient_data) {
                innerBackgroundImage = activeGenerateGradient(settings.bar_gradient_data);
            } else {
                const angle = settings.bar_gradient_angle || "180";
                const from = settings.bar_gradient_from || "#000000";
                const to = settings.bar_gradient_to || "#ffffff";
                const opacityHex = Math.round((parseInt(settings.bar_gradient_opacity || "100") || 0) * 2.55).toString(16).padStart(2, "0");
                innerBackgroundImage = `linear-gradient(${angle}deg, ${from}${opacityHex}, ${to}${opacityHex})`;
            }
        } else if (bgType === "image" || bgType === "video" || (settings.bar_image_url && bgType !== "gradient")) {
            if (settings.bar_image_url && !String(settings.bar_image_url).startsWith('data:video') && !String(settings.bar_image_url).match(/\.(mp4|webm|ogg)$/i)) {
                innerBackgroundImage = `url(${settings.bar_image_url})`;
            }
        }

        const borderWidth = settings.bar_border_width ?? 0;
        const borderStyle = settings.bar_border_style || "solid";
        const borderColor = settings.bar_border_color || "#E07A5F";
        const shadowBlur = settings.bar_shadow_blur ?? 0;
        const shadowColor = settings.bar_shadow_color || "#000000";
        const shadowX = settings.bar_shadow_offset_x ?? 0;
        const shadowY = settings.bar_shadow_offset_y ?? 0;

        return {
            borderRadius: `${borderRadius}px`,
            backgroundColor: innerBackground,
            backgroundImage: innerBackgroundImage !== "none" ? innerBackgroundImage : undefined,
            borderWidth: borderWidth > 0 && borderStyle !== "none" ? `${borderWidth}px` : undefined,
            borderStyle: borderWidth > 0 && borderStyle !== "none" ? borderStyle : undefined,
            borderColor: borderWidth > 0 && borderStyle !== "none" ? borderColor : undefined,
            boxShadow: (shadowBlur || shadowX || shadowY) ? `${shadowX}px ${shadowY}px ${shadowBlur}px ${shadowColor}` : undefined,
        };
    };

    const brandingStyles = getBrandingStyles();
    const containerStyles = getContainerStyles();
    const barStyles = getBarStyles();

    const getGalleryGradientColors = () => {
        let colors = ["#D6293A", "#F59218"];
        const bgType = settings.bar_bg_type || settings.container_bg_type || "color";
        const gradData = settings.bar_gradient_data || settings.container_gradient_data;
        if (bgType === "gradient") {
            if (gradData) {
                try {
                    const parsed = typeof gradData === 'string'
                        ? JSON.parse(gradData)
                        : gradData;

                    if (parsed && Array.isArray(parsed.stops)) {
                        const visibleStops = parsed.stops.filter((s: any) => !s.hidden).sort((a: any, b: any) => a.position - b.position);
                        if (visibleStops.length > 0) {
                            colors = visibleStops.map((s: any) => s.color);
                        }
                    } else if (parsed && Array.isArray(parsed) && parsed.length > 0) {
                        colors = parsed.map((p: any) => p.color || p);
                    } else if (parsed && parsed.colors && Array.isArray(parsed.colors)) {
                        colors = parsed.colors;
                    }
                } catch(e) {
                    console.error("Error parsing gallery simulator gradient:", e);
                }
            } else {
                colors = [
                    settings.bar_gradient_from || settings.container_gradient_from || "#000000",
                    settings.bar_gradient_to || settings.container_gradient_to || "#ffffff"
                ];
            }
        } else {
            const solidColor = settings.bar_bg_color || settings.container_bg_color || "#ffffff";
            colors = [solidColor, solidColor];
        }
        return colors;
    };

    const galleryGradientColors = getGalleryGradientColors();
    const galleryHasGradient = (settings.bar_bg_type || settings.container_bg_type || "color") === "gradient";
    const gallerySolidColor = settings.bar_bg_color || settings.container_bg_color || "#ffffff";
    const galleryDockFill = galleryHasGradient ? "url(#previewGalleryDockGradient)" : gallerySolidColor;

    // Logo resolution
    const rawLogo = event?.logo_url || event?.logo || event?.logo_path || event?.cover_image || event?.banner_image || event?.image_url;
    const eventLogoUrl = rawLogo
        ? (typeof rawLogo === 'string' && (rawLogo.startsWith("http") || rawLogo.startsWith("/")))
            ? rawLogo
            : `/storage/${rawLogo}`
        : null;

    const rawPartnerLogo = event?.partner_logo_url
        || event?.partner_logo
        || event?.partner?.logo_url
        || event?.partner?.logo
        || data?.branding?.logo;

    const partnerLogoUrl = rawPartnerLogo
        ? (typeof rawPartnerLogo === 'string' && (rawPartnerLogo.startsWith("http") || rawPartnerLogo.startsWith("/")))
            ? rawPartnerLogo
            : `/storage/${rawPartnerLogo}`
        : null;

    const activeEventLogoUrl = settings.event_logo_url || eventLogoUrl;
    const activePartnerLogoUrl = settings.partner_logo_source === 'program'
        ? (settings.project_logo_precarga_url || resolveSubpathUrl("/dinvited.png"))
        : (settings.partner_logo_url || partnerLogoUrl || settings.partner_logo_precarga_url || settings.project_logo_precarga_url || settings.event_icon_url || resolveSubpathUrl("/dinvited.png"));

    const getLogoConfig = (type: 'event' | 'partner', view: string) => {
        const isEvent = type === 'event';
        const logoUrl = isEvent ? activeEventLogoUrl : activePartnerLogoUrl;

        const showKey1 = `${type}_logo_show_${view}`;
        const showKey2 = `${type}_logo_${view}_show`;
        const showKeyLegacy = `${type}_logo_enabled`;
        const welcomeShow = settings[`${type}_logo_show_welcome`] ?? true;
        const isShowSetting = settings[showKey1] ?? settings[showKey2] ?? (view !== 'welcome' ? welcomeShow : settings[showKeyLegacy]) ?? true;
        const show = isShowSetting && !!logoUrl;

        const getValue = (field: string, legacyField: string, defaultVal: any) => {
            const viewKey = `${type}_logo_${view}_${field}`;
            if (settings[viewKey] !== undefined) return settings[viewKey];
            if (view !== 'welcome') {
                const welcomeKey = `${type}_logo_welcome_${field}`;
                if (settings[welcomeKey] !== undefined) return settings[welcomeKey];
            }
            if (settings[legacyField] !== undefined) return settings[legacyField];
            return defaultVal;
        };

        const vPos = getValue('position_v', `${type}_logo_position_v`, isEvent ? 'top' : 'bottom');
        const hPos = getValue('position_h', `${type}_logo_position_h`, 'center');
        const size = getValue('size', `${type}_logo_size`, isEvent ? 60 : 40);
        const unit = getValue('unit', `${type}_logo_unit`, 'px');
        const mTop = getValue('margin_top', `${type}_logo_margin_top`, 0);
        const mBottom = getValue('margin_bottom', `${type}_logo_margin_bottom`, 0);
        const mLeft = getValue('margin_left', `${type}_logo_margin_left`, 0);
        const mRight = getValue('margin_right', `${type}_logo_margin_right`, 0);
        const mTopUnit = getValue('margin_top_unit', `${type}_logo_margin_top_unit`, getValue('margin_unit', `${type}_logo_margin_unit`, 'px'));
        const mBottomUnit = getValue('margin_bottom_unit', `${type}_logo_margin_bottom_unit`, getValue('margin_unit', `${type}_logo_margin_unit`, 'px'));
        const mLeftUnit = getValue('margin_left_unit', `${type}_logo_margin_left_unit`, getValue('margin_unit', `${type}_logo_margin_unit`, 'px'));
        const mRightUnit = getValue('margin_right_unit', `${type}_logo_margin_right_unit`, getValue('margin_unit', `${type}_logo_margin_unit`, 'px'));

        const style = getLogoStyle(
            vPos, hPos, size, unit,
            mTop, mBottom, mLeft, mRight,
            mTopUnit, mBottomUnit, mLeftUnit, mRightUnit,
            view
        );

        return { show, style, logoUrl };
    };

    const getLogoStyle = (
        vPos = 'top',
        hPos = 'center',
        size = 60,
        unit = 'px',
        mTop = 0,
        mBottom = 0,
        mLeft = 0,
        mRight = 0,
        mTopUnit = 'px',
        mBottomUnit = 'px',
        mLeftUnit = 'px',
        mRightUnit = 'px',
        view = 'welcome'
    ): React.CSSProperties => {
        const isPercent = unit === '%';
        const style: React.CSSProperties = {
            position: 'absolute',
            objectFit: 'contain',
            zIndex: 45,
            pointerEvents: 'none',
        };

        if (isPercent) {
            style.width = `${Math.min(Math.max(size, 10), 100)}%`;
            style.maxHeight = '50%';
        } else {
            style.maxHeight = `${size}px`;
            style.maxWidth = '85%';
        }

        const topVal = vPos === 'top' ? 12 : 0;
        let bottomVal = vPos === 'bottom' ? 12 : 0;
        if (vPos === 'bottom') {
            if (view === 'camera') {
                bottomVal = 62;
            } else if (view === 'gallery') {
                bottomVal = 70;
            }
        }
        const leftVal = hPos === 'left' ? 12 : 0;
        const rightVal = hPos === 'right' ? 12 : 0;

        if (vPos === 'top') style.top = `calc(${topVal}px + ${mTop}${mTopUnit} - ${mBottom}${mBottomUnit})`;
        else if (vPos === 'bottom') style.bottom = `calc(${bottomVal}px + ${mBottom}${mBottomUnit} - ${mTop}${mTopUnit})`;
        else {
            style.top = `calc(50% + ${mTop}${mTopUnit} - ${mBottom}${mBottomUnit})`;
            style.transform = (hPos === 'center') ? 'translate(-50%, -50%)' : 'translateY(-50%)';
        }

        if (hPos === 'left') style.left = `calc(${leftVal}px + ${mLeft}${mLeftUnit} - ${mRight}${mRightUnit})`;
        else if (hPos === 'right') style.right = `calc(${rightVal}px + ${mRight}${mRightUnit} - ${mLeft}${mLeftUnit})`;
        else {
            style.left = `calc(50% + ${mLeft}${mLeftUnit} - ${mRight}${mRightUnit})`;
            if (vPos !== 'center') style.transform = 'translateX(-50%)';
        }

        return style;
    };

    // El contenedor MobileSimulator tiene 296px de ancho real (320px - 24px de bordes)
    const winWidth = 296;
    const dockWidth = 236; // 296 (winWidth) - 54 (left) - 6 (right) = 236
    const dockHeight = 42; // Height of the dock

    const cxDock = 199;
    const R = 30;
    const r = 10;
    const dy = 0;
    const val = Math.pow(R + r, 2) - Math.pow(r + dy, 2);
    const dx = val > 0 ? Math.sqrt(val) : 0;
    const cxf_left = cxDock - dx;
    const cxf_right = cxDock + dx;
    const Tx_left = cxDock - (R * dx) / (R + r);
    const Ty_left = -dy + (R * (r + dy)) / (R + r);
    const Tx_right = cxDock + (R * dx) / (R + r);
    const Ty_right = -dy + (R * (r + dy)) / (R + r);

    const franjaWidth = (winWidth * 0.65) - 54;
    const numSlots = 3;
    const highlightIndex = 0;
    const slotWidth = (franjaWidth - 16) / numSlots;
    const mountainCx = 8 + slotWidth * highlightIndex + slotWidth / 2 + 4;

    const h_R = 19;
    const h_r = 9;
    const h_dy = -1;

    const h_val = Math.pow(h_R + h_r, 2) - Math.pow(h_r + h_dy, 2);
    const h_dx = Math.sqrt(h_val > 0 ? h_val : 0);
    const h_cxf_left = mountainCx - h_dx;
    const h_cxf_right = mountainCx + h_dx;
    const h_Tx_left = mountainCx - (h_R * h_dx) / (h_R + h_r);
    const h_Ty_left = -h_dy + (h_R * (h_r + h_dy)) / (h_R + h_r);
    const h_Tx_right = mountainCx + (h_R * h_dx) / (h_R + h_r);
    const h_Ty_right = -h_dy + (h_R * (h_r + h_dy)) / (h_R + h_r);

    const dockMaskSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dockWidth} ${dockHeight}" width="${dockWidth}" height="${dockHeight}">
            <defs>
                <mask id="m">
                    <rect x="0" y="0" width="${dockWidth}" height="${dockHeight}" fill="white" />
                    <path d="M ${cxf_left},0 A ${r},${r} 0 0,1 ${Tx_left},${Ty_left} A ${R},${R} 0 0,0 ${Tx_right},${Ty_right} A ${r},${r} 0 0,1 ${cxf_right},0 Z" fill="black" />
                    <path d="M ${h_cxf_left},0 A ${h_r},${h_r} 0 0,1 ${h_Tx_left},${h_Ty_left} A ${h_R},${h_R} 0 0,0 ${h_Tx_right},${h_Ty_right} A ${h_r},${h_r} 0 0,1 ${h_cxf_right},0 Z" fill="black" />
                </mask>
            </defs>
            <rect x="0" y="0" width="${dockWidth}" height="${dockHeight}" fill="black" mask="url(#m)" />
        </svg>
    `.trim().replace(/\n/g, "").replace(/\s+/g, " ");
    const dockEncodedMask = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(dockMaskSvg)}")`;


    const useScreenMedia = settings.welcome_screen_use_media ?? settings.screen_use_media ?? true;
    const rawScreenMediaUrl = useScreenMedia ? (settings.screen_image_url || settings.welcome_screen_image_url || '') : '';
    const screenMediaUrl = rawScreenMediaUrl
        ? (String(rawScreenMediaUrl).startsWith('data:') || String(rawScreenMediaUrl).startsWith('http') || String(rawScreenMediaUrl).startsWith('/')
            ? rawScreenMediaUrl
            : `/storage/${rawScreenMediaUrl}`)
        : '';
    const screenMediaType = settings.screen_bg_type || settings.welcome_screen_bg_type || 'color';
    const isScreenVideo = !!screenMediaUrl && (
        screenMediaType === 'video' ||
        String(screenMediaUrl).startsWith('data:video') ||
        /\.(mp4|webm|ogg|mov)$/i.test(String(screenMediaUrl))
    );
    const isScreenImage = !!screenMediaUrl && !isScreenVideo;
    const screenVideoRotate = !!(settings.screen_video_rotate ?? settings.welcome_screen_video_rotate);
    const isScreenGlass = settings.screen_glass_enabled ?? settings.welcome_screen_glass_enabled ?? false;
    const screenBgColor = settings.screen_bg_color || settings.welcome_screen_bg_color || "#0a0a0a";
    const screenBgOpacity = settings.screen_bg_opacity ?? settings.welcome_screen_bg_opacity ?? 100;
    const isScreenMediaView = ["precarga", "verificar", "welcome", "gps", "registro", "share", "gallery"].includes(previewView);

    const screenOverlayBg = !isScreenGlass
        ? 'transparent'
        : applyColorOpacity(screenBgColor, screenBgOpacity, 0.5);

    return (
        <div className={`w-full h-full relative flex flex-col overflow-hidden bg-black ${onNavigate ? '' : 'rounded-[10px]'}`}>
            {/* cFondo_App — static background */}
            <div
                className={`absolute inset-0 z-0 bg-cover bg-center ${previewView === "camera" ? "opacity-0" : "opacity-100"}`}
                style={{ backgroundImage: "url('/images/global-bg-vertical.jpg')" }}
            />

            {/* cFondo_Imagen — background image if screen_image_url exists */}
            {isScreenImage && isScreenMediaView && (
                <div
                    className="absolute inset-0 z-[1] bg-cover bg-center transition-opacity duration-300"
                    style={{ backgroundImage: `url(${screenMediaUrl})` }}
                />
            )}

            {/* cFondo_Video — background video if screen media is video */}
            {isScreenVideo && isScreenMediaView && (
                <div className="absolute inset-0 z-[1] w-full h-full overflow-hidden flex items-center justify-center bg-black">
                    <video
                        key={screenMediaUrl}
                        src={screenMediaUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className={`object-cover transition-transform duration-300 ${
                            screenVideoRotate
                                ? 'w-[520px] h-[260px] max-w-none max-h-none rotate-90 scale-[2.2]'
                                : 'w-full h-full'
                        }`}
                    />
                </div>
            )}

            {/* Capa de tinte / color y desenfoque glass sobre el FONDO (screen) de pantalla */}
            {(isScreenImage || isScreenVideo) && isScreenMediaView && isScreenGlass && (
                <div
                    className="absolute inset-0 w-full h-full z-[1] pointer-events-none transition-all backdrop-blur-md"
                    style={{ backgroundColor: screenOverlayBg }}
                />
            )}

            {/* cFondo_Evento — event branding background (used when no image/video media is active) */}
            <div
                className={`absolute inset-0 z-[1] transition-opacity duration-[800ms] ease-in-out ${isScreenMediaView && !isScreenVideo && !isScreenImage ? "opacity-100" : "opacity-0"}`}
                style={brandingStyles}
            />

            {/* Inner content container */}
            <div
                className={`relative z-20 flex flex-col items-center justify-between w-full h-full transition-all duration-300 ${isLandscape ? "rotate-90" : ""}`}
            >
                {/* ===== VISTA PRECARGA / SPLASH (UNIFICADA ABAJO) ===== */}
                {false && previewView === "precarga" && (() => {
                    const eventCfg = getLogoConfig('event', 'precarga');
                    const partnerCfg = getLogoConfig('partner', 'precarga');
                    const precargaTitle = settings.welcome_precarga_text || settings.precarga_title || "Cargando";
                    const precargaSubtitle = settings.precarga_subtitle || "Espere por favor";
                    const showLogo = settings.precarga_show_logo ?? settings.partner_logo_show_precarga ?? true;
                    const precargaBgType = settings.precarga_bg_type || 'color';
                    const useBgMedia = settings.precarga_screen_use_media ?? settings.precarga_bg_use_media ?? true;
                    const precargaBgStyle: React.CSSProperties = {
                        backgroundColor: precargaBgType === 'color' ? (settings.precarga_bg_color || '#0f172a') : undefined,
                        backgroundImage: precargaBgType === 'gradient'
                            ? (settings.precarga_bg_gradient || 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)')
                            : precargaBgType === 'image' && useBgMedia && settings.precarga_bg_image_url
                            ? `url(${settings.precarga_bg_image_url})`
                            : undefined,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                    };

                    const precargaTitleFontFamily = settings.precarga_title_font_family || settings.global_title_font_family || 'Inter';
                    const precargaTitleFontSize = settings.precarga_title_font_size ? `${settings.precarga_title_font_size}px` : '13px';
                    const precargaTitleColor = settings.precarga_title_font_color || '#ffffff';

                    const precargaSubtitleFontFamily = settings.precarga_subtitle_font_family || settings.global_text_font_family || 'Inter';
                    const precargaSubtitleFontSize = settings.precarga_subtitle_font_size ? `${settings.precarga_subtitle_font_size}px` : '10px';
                    const precargaSubtitleColor = settings.precarga_subtitle_font_color || 'rgba(255, 255, 255, 0.8)';

                    const cardBgColor = settings.precarga_card_bg_color || '#000000';
                    const cardBgType = settings.precarga_card_bg_type || 'color';
                    const cardGradient = settings.precarga_card_gradient_data;
                    const isGlass = settings.precarga_card_glass_enabled ?? true;
                    const cardOpacity = (settings.precarga_card_bg_opacity ?? 100) / 100;
                    const cardBorderRadius = settings.precarga_card_border_radius !== undefined ? `${settings.precarga_card_border_radius}px` : '16px';
                    const cardBorderWidth = settings.precarga_card_border_width !== undefined ? `${settings.precarga_card_border_width}px` : '1px';
                    const cardBorderStyle = settings.precarga_card_border_style || 'solid';
                    const cardBorderColor = settings.precarga_card_border_color || 'rgba(255, 255, 255, 0.15)';
                    const cardShadowBlur = settings.precarga_card_shadow_blur || 16;
                    const cardShadowColor = settings.precarga_card_shadow_color || 'rgba(0,0,0,0.4)';

                    const useCardMedia = settings.precarga_card_use_media ?? true;
                    const rawCardImg = useCardMedia ? (settings.precarga_card_image_url || settings.container_image_url) : '';
                    const cardImg = rawCardImg
                        ? (rawCardImg.startsWith('data:') || rawCardImg.startsWith('http') || rawCardImg.startsWith('/') ? rawCardImg : `/storage/${rawCardImg}`)
                        : '';
                    const isCardVideo = (cardBgType === 'video' || String(cardImg || '').startsWith('data:video') || String(cardImg || '').match(/\.(mp4|webm|ogg)$/i)) && cardImg;
                    const cardVideoRotate = settings.precarga_card_video_rotate || settings.container_video_rotate;

                    const cardEffectiveBgColor = cardBgType === 'gradient' && cardGradient
                        ? undefined
                        : applyColorOpacity(cardBgColor, (cardImg && cardOpacity > 0.8 ? 0.35 : cardOpacity) * 100, isGlass ? 0.4 : 1);
                    const cardEffectiveBgImage = cardBgType === 'gradient' && cardGradient ? cardGradient : undefined;

                    return (
                        <div
                            onClick={() => onSelectElement?.('fondos', 'fondo')}
                            className="absolute inset-0 z-30 flex flex-col items-center justify-between p-5 text-center overflow-hidden cursor-pointer"
                            style={precargaBgStyle}
                            title="Clic para editar fondo en panel derecho"
                        >
                            {/* Espaciador superior */}
                            <div className="w-full h-6" />

                            {/* RECUADRO CENTRAL DE CARGA (MENSAJE) */}
                            <div
                                onClick={(e: React.MouseEvent) => {
                                    e.stopPropagation();
                                    onSelectElement?.('fondos', 'mensaje');
                                }}
                                className={`relative p-5 flex flex-col items-center justify-center w-full max-w-[210px] overflow-hidden cursor-pointer hover:ring-1 hover:ring-[var(--primary-accent)] transition-all`}
                                style={{
                                    borderRadius: cardBorderRadius,
                                    borderWidth: cardBorderWidth,
                                    borderStyle: cardBorderStyle,
                                    borderColor: cardBorderColor,
                                    boxShadow: `0 ${cardShadowBlur / 2}px ${cardShadowBlur}px ${cardShadowColor}`,
                                    backgroundColor: cardImg ? undefined : cardEffectiveBgColor,
                                    backgroundImage: cardImg ? undefined : cardEffectiveBgImage,
                                    backdropFilter: isGlass ? 'blur(12px)' : undefined,
                                    WebkitBackdropFilter: isGlass ? 'blur(12px)' : undefined,
                                    backgroundClip: 'padding-box',
                                    isolation: 'isolate',
                                }}
                                title="Clic para editar recuadro de carga en panel derecho"
                            >
                                {/* Video de fondo para el recuadro de cargando */}
                                {isCardVideo ? (
                                    <video
                                        src={cardImg}
                                        autoPlay
                                        loop
                                        muted
                                        playsInline
                                        className={`absolute inset-0 w-full h-full object-cover z-0 pointer-events-none ${cardVideoRotate ? 'scale-[2.2] rotate-90' : ''}`}
                                        style={{ borderRadius: 'inherit' }}
                                    />
                                ) : cardImg ? (
                                    <div
                                        className="absolute inset-0 w-full h-full bg-cover bg-center z-0 pointer-events-none"
                                        style={{ backgroundImage: `url(${cardImg})`, borderRadius: 'inherit' }}
                                    />
                                ) : null}

                                {/* Capa de tinte / gradiente cuando hay imagen o video */}
                                {cardImg ? (
                                    <div
                                        className="absolute inset-0 w-full h-full z-0 pointer-events-none"
                                        style={{
                                            borderRadius: 'inherit',
                                            backgroundColor: cardEffectiveBgColor,
                                            backgroundImage: cardEffectiveBgImage,
                                        }}
                                    />
                                ) : null}

                                {/* CONTENIDO DEL RECUADRO DE CARGA */}
                                <div className="relative z-10 flex flex-col items-center justify-center w-full">
                                    {/* Icono de Cargando */}
                                    <div className="mb-2.5 relative flex items-center justify-center">
                                        <Loader2 size={34} className="animate-spin text-white opacity-95 drop-shadow-md" />
                                    </div>

                                    {/* Título: "Cargando" */}
                                    <h2
                                        onClick={(e: React.MouseEvent) => {
                                            e.stopPropagation();
                                            onSelectElement?.('fuentes', 'title');
                                        }}
                                        className="tracking-wider drop-shadow-md cursor-pointer hover:opacity-80 transition-opacity"
                                        style={{
                                            fontFamily: precargaTitleFontFamily,
                                            fontSize: precargaTitleFontSize,
                                            color: precargaTitleColor,
                                            fontWeight: settings.precarga_title_font_weight === 'normal' ? 'normal' : 'bold',
                                            fontStyle: settings.precarga_title_font_style === 'italic' ? 'italic' : 'normal',
                                            textDecoration: settings.precarga_title_text_decoration === 'underline' ? 'underline' : 'none',
                                            textAlign: (settings.precarga_title_text_align || 'center') as any,
                                            WebkitTextStroke: settings.precarga_title_stroke_active && settings.precarga_title_stroke_color ? `${settings.precarga_title_stroke_width || 1}px ${settings.precarga_title_stroke_color}` : undefined,
                                            textShadow: settings.precarga_title_shadow_active && settings.precarga_title_shadow_color ? `0 0 ${settings.precarga_title_shadow_blur || 4}px ${settings.precarga_title_shadow_color}` : undefined,
                                        }}
                                        title="Clic para editar título en panel derecho"
                                    >
                                        {precargaTitle}
                                    </h2>

                                    {/* Subtítulo: "Espere por favor" */}
                                    <p
                                        onClick={(e: React.MouseEvent) => {
                                            e.stopPropagation();
                                            onSelectElement?.('fuentes', 'subtitle');
                                        }}
                                        className="tracking-wide mt-1 drop-shadow-sm cursor-pointer hover:opacity-80 transition-opacity"
                                        style={{
                                            fontFamily: precargaSubtitleFontFamily,
                                            fontSize: precargaSubtitleFontSize,
                                            color: precargaSubtitleColor,
                                            fontWeight: settings.precarga_subtitle_font_weight === 'bold' ? 'bold' : 'normal',
                                            fontStyle: settings.precarga_subtitle_font_style === 'italic' ? 'italic' : 'normal',
                                            textDecoration: settings.precarga_subtitle_text_decoration === 'underline' ? 'underline' : 'none',
                                            textAlign: (settings.precarga_subtitle_text_align || 'center') as any,
                                            WebkitTextStroke: settings.precarga_subtitle_stroke_active && settings.precarga_subtitle_stroke_color ? `${settings.precarga_subtitle_stroke_width || 1}px ${settings.precarga_subtitle_stroke_color}` : undefined,
                                            textShadow: settings.precarga_subtitle_shadow_active && settings.precarga_subtitle_shadow_color ? `0 0 ${settings.precarga_subtitle_shadow_blur || 4}px ${settings.precarga_subtitle_shadow_color}` : undefined,
                                        }}
                                        title="Clic para editar subtítulo en panel derecho"
                                    >
                                        {precargaSubtitle}
                                    </p>

                                    {/* Contenido adicional (si existe) */}
                                    {settings.precarga_content && (
                                        <p
                                            className="tracking-tight mt-1 opacity-90 drop-shadow-xs"
                                            style={{
                                                fontFamily: settings.precarga_content_font_family || 'Inter',
                                                fontSize: settings.precarga_content_font_size ? `${settings.precarga_content_font_size}px` : '9px',
                                                color: settings.precarga_content_font_color || '#cbd5e1',
                                                fontWeight: settings.precarga_content_font_weight === 'bold' ? 'bold' : 'normal',
                                                fontStyle: settings.precarga_content_font_style === 'italic' ? 'italic' : 'normal',
                                                textDecoration: settings.precarga_content_text_decoration === 'underline' ? 'underline' : 'none',
                                            }}
                                        >
                                            {settings.precarga_content}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* SECCIÓN INFERIOR: POWERED BY & LOGO PROYECTO */}
                            {showLogo ? (() => {
                                const poweredPos = settings.precarga_powered_by_position || settings.partner_logo_precarga_powered_by_position || 'top';
                                let flexDirClass = 'flex-col';
                                if (poweredPos === 'bottom') flexDirClass = 'flex-col-reverse';
                                else if (poweredPos === 'left') flexDirClass = 'flex-row items-center';
                                else if (poweredPos === 'right') flexDirClass = 'flex-row-reverse items-center';

                                const getVal = (field: string, defaultVal: any) => {
                                    const key = `partner_logo_precarga_${field}`;
                                    if (settings[key] !== undefined) return settings[key];
                                    return defaultVal;
                                };

                                const size = getVal('size', 40);
                                const unit = getVal('unit', 'px');
                                const mTop = getVal('margin_top', 0);
                                const mBottom = getVal('margin_bottom', 0);
                                const mLeft = getVal('margin_left', 0);
                                const mRight = getVal('margin_right', 0);
                                const mTopUnit = getVal('margin_top_unit', 'px');
                                const mBottomUnit = getVal('margin_bottom_unit', 'px');
                                const mLeftUnit = getVal('margin_left_unit', 'px');
                                const mRightUnit = getVal('margin_right_unit', 'px');

                                const projectLogoStyle: React.CSSProperties = {
                                    width: unit === '%' ? `${size}%` : `${size}px`,
                                    height: 'auto',
                                    maxHeight: unit === '%' ? '140px' : undefined,
                                    marginTop: `${mTop}${mTopUnit}`,
                                    marginBottom: `${mBottom}${mBottomUnit}`,
                                    marginLeft: `${mLeft}${mLeftUnit}`,
                                    marginRight: `${mRight}${mRightUnit}`,
                                };

                                const displayLogo = settings.project_logo_precarga_url || resolveSubpathUrl("/dinvited.png");

                                return (
                                    <div className={`flex ${flexDirClass} items-center justify-center gap-1.5 mb-2 shrink-0 z-20`}>
                                        <span
                                            onClick={(e: React.MouseEvent) => {
                                                e.stopPropagation();
                                                onSelectElement?.('fuentes', 'powered_by');
                                            }}
                                            className="tracking-widest uppercase select-none drop-shadow-xs shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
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
                                            title="Clic para editar Powered by en panel derecho"
                                        >
                                            {settings.precarga_powered_by_text || 'Powered by'}
                                        </span>
                                        {showLogo && (
                                            <img
                                                src={displayLogo}
                                                alt="Logo del Proyecto dInvited"
                                                onClick={(e: React.MouseEvent) => {
                                                    e.stopPropagation();
                                                    onSelectElement?.('logos', 'precarga');
                                                }}
                                                style={projectLogoStyle}
                                                className="object-contain drop-shadow-[0_0_10px_rgba(255,255,255,0.4)] opacity-95 shrink-0 cursor-pointer hover:opacity-100 transition-opacity"
                                                title="Clic para editar logo en panel derecho"
                                            />
                                        )}
                                    </div>
                                );
                            })() : (
                                <div className="w-full h-6 shrink-0" />
                            )}
                        </div>
                    );
                })()}

                {/* ===== VISTA WELCOME / BIENVENIDA ===== */}
                {previewView === "welcome" && (() => {
                    const eventCfg = getLogoConfig('event', 'welcome');
                    const partnerCfg = getLogoConfig('partner', 'welcome');
                    return (
                        <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
                            <div className={`w-full flex flex-col items-center gap-4 transition-opacity duration-[800ms] ease-in-out opacity-100 mb-8`}>
                                {/* Logo del evento */}
                                {eventCfg.show && (
                                    <img
                                        src={eventCfg.logoUrl!}
                                        alt="Logo Evento"
                                        style={eventCfg.style}
                                        className="drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]"
                                    />
                                )}

                                {/* Logo del Partner / Marca */}
                                {partnerCfg.show && (
                                    <img
                                        src={partnerCfg.logoUrl!}
                                        alt="Logo Partner"
                                        style={partnerCfg.style}
                                        className="drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]"
                                    />
                                )}

                                {/* Contenedor principal — igual que EventLogin */}
                                <div
                                    onClick={() => onSelectElement?.('fondos', 'mensaje')}
                                    className="p-6 flex flex-col items-center justify-center w-full max-w-[320px] relative overflow-hidden cursor-pointer"
                                    style={containerStyles}
                                    title="Clic para editar contenedor de mensaje en panel derecho"
                                >
                                    {/* Video de fondo para el contenedor de Mensaje */}
                                    {(() => {
                                        const useCardMedia = (settings.welcome_card_use_media ?? settings.container_use_media ?? true);
                                        const cardMediaUrl = useCardMedia ? (settings.welcome_card_image_url || settings.container_image_url) : '';
                                        const isCardVideo = (settings.welcome_card_bg_type === 'video' ||
                                            settings.container_bg_type === 'video' ||
                                            String(cardMediaUrl || '').startsWith('data:video') ||
                                            String(cardMediaUrl || '').match(/\.(mp4|webm|ogg)$/i)) && cardMediaUrl;
                                        const cardVideoRotate = settings.welcome_card_video_rotate || settings.container_video_rotate;

                                        return (
                                            <>
                                                {isCardVideo ? (
                                                    <video
                                                        src={cardMediaUrl}
                                                        autoPlay
                                                        loop
                                                        muted
                                                        playsInline
                                                        className={`absolute inset-0 w-full h-full object-cover z-0 pointer-events-none ${cardVideoRotate ? 'scale-[2.2] rotate-90' : ''}`}
                                                    />
                                                ) : cardMediaUrl ? (
                                                    <div
                                                        className="absolute inset-0 w-full h-full bg-cover bg-center z-0 pointer-events-none"
                                                        style={{ backgroundImage: `url(${cardMediaUrl})` }}
                                                    />
                                                ) : null}

                                                {/* Capa de tinte / color y desenfoque glass sobre la imagen o video */}
                                                {cardMediaUrl && (
                                                    <div
                                                        className="absolute inset-0 w-full h-full z-[1] pointer-events-none"
                                                        style={{
                                                            backgroundColor: applyColorOpacity(
                                                                settings.welcome_card_bg_color || settings.container_bg_color || "#0f172a",
                                                                settings.welcome_card_bg_opacity ?? settings.container_bg_opacity ?? 75,
                                                                (settings.welcome_card_glass_enabled ?? settings.container_glass_enabled ?? true) ? 0.4 : 1
                                                            ),
                                                            backdropFilter: (settings.welcome_card_glass_enabled ?? settings.container_glass_enabled ?? true) ? 'blur(12px)' : undefined,
                                                            WebkitBackdropFilter: (settings.welcome_card_glass_enabled ?? settings.container_glass_enabled ?? true) ? 'blur(12px)' : undefined,
                                                        }}
                                                    />
                                                )}
                                            </>
                                        );
                                    })()}

                                    <div className="relative z-10 w-full flex flex-col items-center justify-center">
                                    {/* 1. TÍTULO PRINCIPAL */}
                                    <h1
                                        className="text-xl drop-shadow-md leading-none uppercase mt-1 mb-1.5"
                                        style={{
                                            color: settings.welcome_title_font_color || settings.global_title_font_color || settings.title_font_color || "#ffffff",
                                            fontFamily: settings.welcome_title_font_family || settings.global_title_font_family || settings.title_font_family || "Inter",
                                            fontSize: (settings.welcome_title_font_size || settings.global_title_font_size) ? `${Math.min(26, parseFloat(settings.welcome_title_font_size || settings.global_title_font_size) * 0.7)}px` : undefined,
                                            fontWeight: (settings.welcome_title_font_weight || settings.global_title_font_weight) as any || "bold",
                                            fontStyle: (settings.welcome_title_font_style || settings.global_title_font_style) as any || "normal",
                                            textDecoration: (settings.welcome_title_text_decoration || settings.global_title_text_decoration) as any || "none",
                                            textAlign: (settings.welcome_title_text_align || settings.global_title_text_align) as any || "center",
                                        }}
                                    >
                                        {settings.welcome_title || "¡Bienvenido al evento!"}
                                    </h1>

                                    {/* 2. NOMBRE DEL EVENTO */}
                                    <h2
                                        className="text-sm font-bold drop-shadow-sm uppercase mb-2 opacity-95"
                                        style={{
                                            color: settings.welcome_event_font_color || settings.global_title_font_color || "#ffffff",
                                            fontFamily: settings.welcome_event_font_family || settings.global_title_font_family || "Inter",
                                            fontSize: (settings.welcome_event_font_size) ? `${Math.min(20, parseFloat(settings.welcome_event_font_size) * 0.7)}px` : undefined,
                                            fontWeight: (settings.welcome_event_font_weight) as any || "bold",
                                            fontStyle: (settings.welcome_event_font_style) as any || "normal",
                                            textDecoration: (settings.welcome_event_text_decoration) as any || "none",
                                            textAlign: (settings.welcome_event_text_align) as any || "center",
                                        }}
                                    >
                                        {settings.welcome_event || event?.event_name || event?.name || event?.title || "Boda Laura & David"}
                                    </h2>

                                    {/* 3. TEXTO DE CONTENIDO */}
                                    <p
                                        className="text-[11px] leading-tight mt-1 mb-5 opacity-90"
                                        style={{
                                            color: settings.welcome_subtitle_font_color || settings.global_text_font_color || settings.subtitle_font_color || "#ffffff",
                                            fontFamily: settings.welcome_subtitle_font_family || settings.global_text_font_family || "Inter",
                                            fontSize: (settings.welcome_subtitle_font_size || settings.global_text_font_size) ? `${Math.min(14, parseFloat(settings.welcome_subtitle_font_size || settings.global_text_font_size) * 0.75)}px` : undefined,
                                            fontWeight: (settings.welcome_subtitle_font_weight || settings.global_text_font_weight) as any || "normal",
                                            fontStyle: (settings.welcome_subtitle_font_style || settings.global_text_font_style) as any || "normal",
                                            textDecoration: (settings.welcome_subtitle_text_decoration || settings.global_text_text_decoration) as any || "none",
                                            textAlign: (settings.welcome_subtitle_text_align || settings.global_text_text_align) as any || "center",
                                        }}
                                    >
                                        {settings.welcome_subtitle || "Prepárate para capturar los mejores momentos"}
                                    </p>

                                    {/* Botón Continuar */}
                                    <button
                                        type="button"
                                        className="w-4/5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                                        style={activeGetButtonStyles()}
                                    >
                                        {settings.welcome_button_text || "Continuar"} <ArrowLeft className="w-3 h-3 rotate-180" />
                                    </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })()}

                {/* ===== VISTA GPS / VERIFICACIÓN UBICACIÓN ===== */}
                {previewView === "gps" && (() => {
                    const eventCfg = getLogoConfig('event', 'gps');
                    const partnerCfg = getLogoConfig('partner', 'gps');
                    return (
                        <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
                            <div className="w-full flex flex-col items-center gap-4 transition-opacity duration-[800ms] ease-in-out opacity-100 mb-8">
                                {/* Logo del evento */}
                                {eventCfg.show && (
                                    <img
                                        src={eventCfg.logoUrl!}
                                        alt="Logo Evento"
                                        style={eventCfg.style}
                                        className="drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]"
                                    />
                                )}

                                {/* Logo del Partner / Marca */}
                                {partnerCfg.show && (
                                    <img
                                        src={partnerCfg.logoUrl!}
                                        alt="Logo Partner"
                                        style={partnerCfg.style}
                                        className="drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]"
                                    />
                                )}

                                {/* Contenedor principal */}
                                <div
                                    onClick={() => onSelectElement?.('fondos', 'mensaje')}
                                    className="p-6 flex flex-col items-center justify-center w-full max-w-[320px] relative overflow-hidden cursor-pointer"
                                    style={containerStyles}
                                    title="Clic para editar contenedor de mensaje en panel derecho"
                                >
                                    {/* Video / Imagen de fondo para el contenedor */}
                                    {(() => {
                                        const useCardMedia = (settings.welcome_card_use_media ?? settings.container_use_media ?? true);
                                        const cardMediaUrl = useCardMedia ? (settings.welcome_card_image_url || settings.container_image_url) : '';
                                        const isCardVideo = (settings.welcome_card_bg_type === 'video' ||
                                            settings.container_bg_type === 'video' ||
                                            String(cardMediaUrl || '').startsWith('data:video') ||
                                            String(cardMediaUrl || '').match(/\.(mp4|webm|ogg)$/i)) && cardMediaUrl;
                                        const cardVideoRotate = settings.welcome_card_video_rotate || settings.container_video_rotate;

                                        return (
                                            <>
                                                {isCardVideo ? (
                                                    <video
                                                        src={cardMediaUrl}
                                                        autoPlay
                                                        loop
                                                        muted
                                                        playsInline
                                                        className={`absolute inset-0 w-full h-full object-cover z-0 pointer-events-none ${cardVideoRotate ? 'scale-[2.2] rotate-90' : ''}`}
                                                    />
                                                ) : cardMediaUrl ? (
                                                    <div
                                                        className="absolute inset-0 w-full h-full bg-cover bg-center z-0 pointer-events-none"
                                                        style={{ backgroundImage: `url(${cardMediaUrl})` }}
                                                    />
                                                ) : null}

                                                {/* Capa de tinte / color y desenfoque glass */}
                                                {cardMediaUrl && (
                                                    <div
                                                        className="absolute inset-0 w-full h-full z-[1] pointer-events-none"
                                                        style={{
                                                            backgroundColor: applyColorOpacity(
                                                                settings.welcome_card_bg_color || settings.container_bg_color || "#0f172a",
                                                                settings.welcome_card_bg_opacity ?? settings.container_bg_opacity ?? 75,
                                                                (settings.welcome_card_glass_enabled ?? settings.container_glass_enabled ?? true) ? 0.4 : 1
                                                            ),
                                                            backdropFilter: (settings.welcome_card_glass_enabled ?? settings.container_glass_enabled ?? true) ? 'blur(12px)' : undefined,
                                                            WebkitBackdropFilter: (settings.welcome_card_glass_enabled ?? settings.container_glass_enabled ?? true) ? 'blur(12px)' : undefined,
                                                        }}
                                                    />
                                                )}
                                            </>
                                        );
                                    })()}

                                    <div className="relative z-10 w-full flex flex-col items-center justify-center text-center">
                                        <div className="w-11 h-11 rounded-full flex items-center justify-center mb-2.5 shadow-md bg-white/10 border border-white/20 text-white">
                                            <MapPin className="w-5 h-5 text-emerald-400" />
                                        </div>

                                        {/* TÍTULO PRINCIPAL */}
                                        <h1
                                            className="text-lg drop-shadow-md leading-none uppercase mt-1 mb-1.5"
                                            style={{
                                                color: settings.welcome_title_font_color || settings.global_title_font_color || settings.title_font_color || "#ffffff",
                                                fontFamily: settings.welcome_title_font_family || settings.global_title_font_family || settings.title_font_family || "Inter",
                                                fontWeight: (settings.welcome_title_font_weight || settings.global_title_font_weight) as any || "bold",
                                            }}
                                        >
                                            {settings.gps_title || "Verificación GPS"}
                                        </h1>

                                        {/* NOMBRE DEL EVENTO */}
                                        <h2
                                            className="text-xs font-bold drop-shadow-sm uppercase mb-2 opacity-95"
                                            style={{
                                                color: settings.welcome_event_font_color || settings.global_title_font_color || "#ffffff",
                                                fontFamily: settings.welcome_event_font_family || settings.global_title_font_family || "Inter",
                                            }}
                                        >
                                            {settings.welcome_event || event?.event_name || event?.name || event?.title || "Evento"}
                                        </h2>

                                        {/* TEXTO DE CONTENIDO */}
                                        <p
                                            className="text-[11px] leading-tight mt-1 mb-3 opacity-90"
                                            style={{
                                                color: settings.welcome_subtitle_font_color || settings.global_text_font_color || settings.subtitle_font_color || "#ffffff",
                                                fontFamily: settings.welcome_subtitle_font_family || settings.global_text_font_family || "Inter",
                                            }}
                                        >
                                            {settings.gps_subtitle || "Debes estar en el lugar del evento para ingresar"}
                                        </p>

                                        {/* Radio de distancia */}
                                        <div className="w-full py-1.5 px-3 rounded-xl bg-white/10 border border-white/15 text-[10px] text-white/90 mb-4 flex items-center justify-center gap-1.5">
                                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                                            <span>Radio permitido: {settings.welcome_gps_radius || 500} m</span>
                                        </div>

                                        {/* Botón Verificar */}
                                        <button
                                            type="button"
                                            className="w-4/5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                                            style={activeGetButtonStyles()}
                                        >
                                            Verificar Ubicación
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })()}

                {/* ===== VISTA REGISTRO / ASISTENTE ===== */}
                {previewView === "registro" && (() => {
                    const eventCfg = getLogoConfig('event', 'registro');
                    const partnerCfg = getLogoConfig('partner', 'registro');
                    return (
                        <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
                            <div className="w-full flex flex-col items-center gap-4 transition-opacity duration-[800ms] ease-in-out opacity-100 mb-8">
                                {/* Logo del evento */}
                                {eventCfg.show && (
                                    <img
                                        src={eventCfg.logoUrl!}
                                        alt="Logo Evento"
                                        style={eventCfg.style}
                                        className="drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]"
                                    />
                                )}

                                {/* Logo del Partner / Marca */}
                                {partnerCfg.show && (
                                    <img
                                        src={partnerCfg.logoUrl!}
                                        alt="Logo Partner"
                                        style={partnerCfg.style}
                                        className="drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]"
                                    />
                                )}

                                {/* Contenedor principal */}
                                <div
                                    onClick={() => onSelectElement?.('fondos', 'mensaje')}
                                    className="p-5 flex flex-col items-center justify-center w-full max-w-[320px] relative overflow-hidden cursor-pointer"
                                    style={containerStyles}
                                    title="Clic para editar contenedor de mensaje en panel derecho"
                                >
                                    {/* Video / Imagen de fondo */}
                                    {(() => {
                                        const useCardMedia = (settings.welcome_card_use_media ?? settings.container_use_media ?? true);
                                        const cardMediaUrl = useCardMedia ? (settings.welcome_card_image_url || settings.container_image_url) : '';
                                        const isCardVideo = (settings.welcome_card_bg_type === 'video' ||
                                            settings.container_bg_type === 'video' ||
                                            String(cardMediaUrl || '').startsWith('data:video') ||
                                            String(cardMediaUrl || '').match(/\.(mp4|webm|ogg)$/i)) && cardMediaUrl;
                                        const cardVideoRotate = settings.welcome_card_video_rotate || settings.container_video_rotate;

                                        return (
                                            <>
                                                {isCardVideo ? (
                                                    <video
                                                        src={cardMediaUrl}
                                                        autoPlay
                                                        loop
                                                        muted
                                                        playsInline
                                                        className={`absolute inset-0 w-full h-full object-cover z-0 pointer-events-none ${cardVideoRotate ? 'scale-[2.2] rotate-90' : ''}`}
                                                    />
                                                ) : cardMediaUrl ? (
                                                    <div
                                                        className="absolute inset-0 w-full h-full bg-cover bg-center z-0 pointer-events-none"
                                                        style={{ backgroundImage: `url(${cardMediaUrl})` }}
                                                    />
                                                ) : null}

                                                {/* Capa de tinte / color y desenfoque glass */}
                                                {cardMediaUrl && (
                                                    <div
                                                        className="absolute inset-0 w-full h-full z-[1] pointer-events-none"
                                                        style={{
                                                            backgroundColor: applyColorOpacity(
                                                                settings.welcome_card_bg_color || settings.container_bg_color || "#0f172a",
                                                                settings.welcome_card_bg_opacity ?? settings.container_bg_opacity ?? 75,
                                                                (settings.welcome_card_glass_enabled ?? settings.container_glass_enabled ?? true) ? 0.4 : 1
                                                            ),
                                                            backdropFilter: (settings.welcome_card_glass_enabled ?? settings.container_glass_enabled ?? true) ? 'blur(12px)' : undefined,
                                                            WebkitBackdropFilter: (settings.welcome_card_glass_enabled ?? settings.container_glass_enabled ?? true) ? 'blur(12px)' : undefined,
                                                        }}
                                                    />
                                                )}
                                            </>
                                        );
                                    })()}

                                    <div className="relative z-10 w-full flex flex-col items-center justify-center text-center">
                                        <div className="w-10 h-10 rounded-full flex items-center justify-center mb-2 shadow-md bg-white/10 border border-white/20 text-white">
                                            <UserPlus className="w-5 h-5 text-indigo-300" />
                                        </div>

                                        {/* TÍTULO PRINCIPAL */}
                                        <h1
                                            className="text-base drop-shadow-md leading-none uppercase mt-1 mb-1.5"
                                            style={{
                                                color: settings.welcome_title_font_color || settings.global_title_font_color || settings.title_font_color || "#ffffff",
                                                fontFamily: settings.welcome_title_font_family || settings.global_title_font_family || settings.title_font_family || "Inter",
                                                fontWeight: (settings.welcome_title_font_weight || settings.global_title_font_weight) as any || "bold",
                                            }}
                                        >
                                            {authSession?.mode === 'google'
                                                ? 'Sesión activa'
                                                : authSession?.mode === 'guest'
                                                ? '¿Cómo quieres continuar?'
                                                : (settings.registro_title || '¿Cómo quieres identificarte?')}
                                        </h1>

                                        {/* TEXTO DE CONTENIDO */}
                                        <p
                                            className="text-[10px] leading-tight mt-0.5 mb-3 opacity-90"
                                            style={{
                                                color: settings.welcome_subtitle_font_color || settings.global_text_font_color || settings.subtitle_font_color || "#ffffff",
                                                fontFamily: settings.welcome_subtitle_font_family || settings.global_text_font_family || "Inter",
                                            }}
                                        >
                                            {authSession?.mode === 'google'
                                                ? (authSession.email || authSession.name || 'Cuenta de Google conectada')
                                                : authSession?.mode === 'guest'
                                                ? 'Vincula tu cuenta Google para no perder tus fotos o sigue como invitado'
                                                : (settings.registro_subtitle || 'Elige cómo acceder a las fotos del evento')}
                                        </p>

                                        {/* Botones de Autenticación */}
                                        <div className="w-full space-y-2 mb-2">
                                            {authSession?.mode === 'google' ? (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => onAuthContinue?.()}
                                                        className="w-full py-2.5 px-3 rounded-xl text-[11px] font-black uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                                                        style={activeGetButtonStyles()}
                                                    >
                                                        Continuar como {authSession.name || 'Usuario'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onAuthSwitchUser?.()}
                                                        className="w-full py-2 px-3 rounded-xl text-[11px] font-bold bg-white/15 hover:bg-white/25 text-white border border-white/25 cursor-pointer transition-all active:scale-95"
                                                    >
                                                        Entrar con otro usuario
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => onAuthGoogle?.()}
                                                        className="w-full py-2.5 px-3 rounded-xl text-[11px] font-black tracking-wide shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                                                        style={activeGetButtonStyles()}
                                                    >
                                                        Autentificarse con Google
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => (authSession?.mode === 'guest' ? onAuthContinue?.() : onAuthGuest?.())}
                                                        className="w-full py-2 px-3 rounded-xl text-[11px] font-bold bg-white/15 hover:bg-white/25 text-white border border-white/25 cursor-pointer transition-all active:scale-95"
                                                    >
                                                        {authSession?.mode === 'guest' ? 'Seguir como invitado' : 'Entrar como invitado'}
                                                    </button>
                                                    {authSession?.has_passkey && (
                                                        <button
                                                            type="button"
                                                            onClick={() => onAuthPasskey?.()}
                                                            className="w-full py-2 px-3 rounded-xl text-[11px] font-bold bg-emerald-500/25 hover:bg-emerald-500/35 text-white border border-emerald-300/30 flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
                                                        >
                                                            <Fingerprint size={14} />
                                                            <span>Entrar con Huella / Face ID</span>
                                                        </button>
                                                    )}
                                                </>
                                            )}
                                        </div>

                                        {/* Botón Regresar → Escáner QR */}
                                        <button
                                            type="button"
                                            onClick={() => onNavigate?.('qr')}
                                            className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-white/75 hover:text-white cursor-pointer transition"
                                        >
                                            <ArrowLeft size={12} />
                                            <span>Regresar a Escáner QR</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })()}

                {/* ===== VISTA ESCÁNER QR ===== */}
                {/* ===== VISTA QR / MENSAJE / CARGA (TRANSICIÓN UNIFICADA) ===== */}
                {(previewView === "qr" || previewView === "verificar" || previewView === "precarga") && (() => {
                    const isVerify = previewView === "verificar";
                    const isPrecarga = previewView === "precarga";
                    const showLogo = settings.precarga_show_logo ?? settings.partner_logo_show_precarga ?? true;
                    const poweredPos = settings.precarga_powered_by_position || settings.partner_logo_precarga_powered_by_position || 'top';
                    let flexDirClass = 'flex-col';
                    if (poweredPos === 'bottom') flexDirClass = 'flex-col-reverse';
                    else if (poweredPos === 'left') flexDirClass = 'flex-row items-center';
                    else if (poweredPos === 'right') flexDirClass = 'flex-row-reverse items-center';

                    const getVal = (field: string, defaultVal: any) => {
                        const qrKey = `partner_logo_qr_precarga_${field}`;
                        if (settings[qrKey] !== undefined) return settings[qrKey];
                        const key = `partner_logo_precarga_${field}`;
                        if (settings[key] !== undefined) return settings[key];
                        return defaultVal;
                    };

                    const size = getVal('size', 40);
                    const unit = getVal('unit', 'px');
                    const mTop = getVal('margin_top', 0);
                    const mBottom = getVal('margin_bottom', 0);
                    const mLeft = getVal('margin_left', 0);
                    const mRight = getVal('margin_right', 0);
                    const mTopUnit = getVal('margin_top_unit', 'px');
                    const mBottomUnit = getVal('margin_bottom_unit', 'px');
                    const mLeftUnit = getVal('margin_left_unit', 'px');
                    const mRightUnit = getVal('margin_right_unit', 'px');

                    const projectLogoStyle: React.CSSProperties = {
                        width: unit === '%' ? `${size}%` : `${size}px`,
                        height: 'auto',
                        maxHeight: unit === '%' ? '140px' : undefined,
                        marginTop: `${mTop}${mTopUnit}`,
                        marginBottom: `${mBottom}${mBottomUnit}`,
                        marginLeft: `${mLeft}${mLeftUnit}`,
                        marginRight: `${mRight}${mRightUnit}`,
                    };

                    const displayLogo = settings.project_logo_precarga_url || resolveSubpathUrl("/dinvited.png");

                    return (
                        <div className="absolute inset-0 z-[2] flex flex-col justify-between overflow-hidden bg-transparent">
                            {/* FONDO DE CÁMARA (CÁMARA EN VIVO EN MÓVIL O IMAGEN REFERENCIAL EN PREVIEW) */}
                            <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none bg-transparent">
                                {onNavigate ? (
                                    <video
                                        ref={qrVideoRef}
                                        autoPlay
                                        playsInline
                                        muted
                                        disablePictureInPicture
                                        className={`w-full h-full object-cover bg-transparent transition-opacity duration-500 ease-in-out ${qrCameraHidden ? 'opacity-0' : 'opacity-100'}`}
                                    />
                                ) : (
                                    <img
                                        src={resolveSubpathUrl("/party_camera_blur.jpg")}
                                        alt="Vista previa de cámara en vivo"
                                        className={`w-full h-full object-cover blur-[1.5px] scale-105 transition-opacity duration-500 ease-in-out ${qrCameraHidden ? 'opacity-0' : 'opacity-90'}`}
                                    />
                                )}
                                <div className={`absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60 transition-opacity duration-500 ease-in-out ${qrCameraHidden ? 'opacity-0' : 'opacity-100'}`} />
                            </div>

                            {(settings.precarga_bg_image_url || settings.screen_image_url) && (
                                <div
                                    className="absolute inset-0 z-0 bg-cover bg-center pointer-events-none"
                                    style={{ backgroundImage: `url("${settings.precarga_bg_image_url || settings.screen_image_url}")` }}
                                />
                            )}
                            {/* ZONA SUPERIOR: ESCÁNER CÁMARA (3/5 del alto) */}
                            {qrScannerBoxVisible && !isVerify && (() => {
                                const qrCornersColor = settings.qr_frame_border_color
                                    || settings.precarga_card_border_color
                                    || settings.welcome_card_border_color
                                    || settings.container_border_color
                                    || 'var(--primary-accent)';
                                const qrCornersWidth = settings.qr_frame_border_width
                                    ?? settings.precarga_card_border_width
                                    ?? 2;
                                const qrCornersStyle = settings.qr_frame_border_style
                                    || settings.precarga_card_border_style
                                    || 'solid';
                                const qrCornersRadius = settings.qr_frame_corner_radius ?? 6;
                                const qrCornerSize = settings.qr_frame_corner_size ?? 20;

                                const cornerBaseStyle: React.CSSProperties = {
                                    borderColor: qrCornersColor,
                                    borderStyle: qrCornersStyle,
                                    width: `${qrCornerSize}px`,
                                    height: `${qrCornerSize}px`,
                                    filter: qrCornersColor.startsWith('#') && qrCornersColor.length === 7
                                        ? `drop-shadow(0 0 3px ${qrCornersColor}80)`
                                        : `drop-shadow(0 0 3px ${qrCornersColor})`,
                                };

                                return (
                                    <div className="relative z-10 h-[55%] shrink-0 flex flex-col items-center justify-center p-4">
                                        {/* Marco / Visor de la Cámara con esquinas animadas vinculadas a Contenedores */}
                                        <div
                                            onClick={() => onSelectElement?.('fondos', 'visor')}
                                            className="relative w-48 h-48 rounded-2xl border-2 border-white/30 flex flex-col items-center justify-center shadow-[0_0_30px_rgba(0,0,0,0.7)] bg-black/30 backdrop-blur-xs overflow-hidden cursor-pointer transition-all hover:scale-[1.01] hover:border-white/50"
                                            title="Clic para editar esquinas y estilo del visor QR en Contenedores"
                                        >
                                            {/* Esquinas destacadas del visor QR con color y estilo de Contenedor */}
                                            <div
                                                className="absolute top-2 left-2"
                                                style={{
                                                    ...cornerBaseStyle,
                                                    borderTopWidth: `${qrCornersWidth}px`,
                                                    borderLeftWidth: `${qrCornersWidth}px`,
                                                    borderRightWidth: 0,
                                                    borderBottomWidth: 0,
                                                    borderTopLeftRadius: `${qrCornersRadius}px`,
                                                }}
                                            />
                                            <div
                                                className="absolute top-2 right-2"
                                                style={{
                                                    ...cornerBaseStyle,
                                                    borderTopWidth: `${qrCornersWidth}px`,
                                                    borderRightWidth: `${qrCornersWidth}px`,
                                                    borderLeftWidth: 0,
                                                    borderBottomWidth: 0,
                                                    borderTopRightRadius: `${qrCornersRadius}px`,
                                                }}
                                            />
                                            <div
                                                className="absolute bottom-2 left-2"
                                                style={{
                                                    ...cornerBaseStyle,
                                                    borderBottomWidth: `${qrCornersWidth}px`,
                                                    borderLeftWidth: `${qrCornersWidth}px`,
                                                    borderTopWidth: 0,
                                                    borderRightWidth: 0,
                                                    borderBottomLeftRadius: `${qrCornersRadius}px`,
                                                }}
                                            />
                                            <div
                                                className="absolute bottom-2 right-2"
                                                style={{
                                                    ...cornerBaseStyle,
                                                    borderBottomWidth: `${qrCornersWidth}px`,
                                                    borderRightWidth: `${qrCornersWidth}px`,
                                                    borderTopWidth: 0,
                                                    borderLeftWidth: 0,
                                                    borderBottomRightRadius: `${qrCornersRadius}px`,
                                                }}
                                            />

                                            {/* Línea de escaneo animada con el color del Contenedor */}
                                            <div
                                                className="w-full h-0.5 animate-pulse"
                                                style={{
                                                    background: `linear-gradient(to right, transparent, ${qrCornersColor}, transparent)`,
                                                    boxShadow: `0 0 8px ${qrCornersColor}`,
                                                }}
                                            />

                                            <div className="flex flex-col items-center gap-1.5 opacity-90 mt-2">
                                                <Camera
                                                    strokeWidth={settings.precarga_icon_stroke_active ? parseFloat(settings.precarga_icon_stroke_width || '2') : 2}
                                                    style={{
                                                        color: settings.precarga_icon_color || '#ffffff',
                                                        width: settings.precarga_icon_size ? `${settings.precarga_icon_size}px` : '32px',
                                                        height: settings.precarga_icon_size ? `${settings.precarga_icon_size}px` : '32px',
                                                        filter: [
                                                            settings.precarga_icon_stroke_active && settings.precarga_icon_stroke_color
                                                                ? `drop-shadow(0 0 ${settings.precarga_icon_stroke_width || 1}px ${settings.precarga_icon_stroke_color})`
                                                                : '',
                                                            settings.precarga_icon_shadow_active && settings.precarga_icon_shadow_color
                                                                ? `drop-shadow(0 0 ${settings.precarga_icon_shadow_blur || 4}px ${settings.precarga_icon_shadow_color})`
                                                                : '',
                                                        ].filter(Boolean).join(' ') || 'drop-shadow(0 2px 4px rgba(0,0,0,0.45))',
                                                    }}
                                                />
                                                <span className="text-[10px] text-white font-medium tracking-wide drop-shadow-md text-center px-3">
                                                    {onNavigate && qrCameraDenied
                                                        ? 'Para poder usar la app debes darle permiso a la cámara'
                                                        : 'Apunta al código QR'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* ZONA INFERIOR: CONTENEDOR UNIFICADO CON LÍNEA SUPERIOR EN MEDIALUNA CÓNCAVA (MEDIALUNA + RECUADRO COMO UN SOLO OBJETO) */}
                            {(() => {
                                const qrUseMedia = (settings.precarga_card_use_media ?? settings.welcome_card_use_media ?? settings.container_use_media ?? true);
                                const rawQrCardImg = qrUseMedia ? (settings.precarga_card_image_url || settings.welcome_card_image_url || settings.container_image_url) : '';
                                const qrCardImg = rawQrCardImg
                                    ? (rawQrCardImg.startsWith('data:') || rawQrCardImg.startsWith('http') || rawQrCardImg.startsWith('/') ? rawQrCardImg : `/storage/${rawQrCardImg}`)
                                    : '';
                                const qrCardType = settings.precarga_card_bg_type || settings.welcome_card_bg_type || settings.container_bg_type || (qrCardImg ? 'image' : 'color');
                                const cardBgColor = settings.precarga_card_bg_color || settings.welcome_card_bg_color || settings.container_bg_color || '#0f172a';
                                const rawOpacity = settings.precarga_card_bg_opacity ?? settings.welcome_card_bg_opacity ?? settings.container_bg_opacity;
                                const opacityVal = rawOpacity !== undefined
                                    ? (qrCardImg && Number(rawOpacity) > 80 ? 0.35 : Number(rawOpacity) / 100)
                                    : (qrCardImg ? 0.35 : 0.95);
                                const isVideo = (qrCardType === 'video' || String(qrCardImg || '').startsWith('data:video') || String(qrCardImg || '').match(/\.(mp4|webm|ogg)$/i)) && qrCardImg;
                                const qrCardRotate = settings.precarga_card_video_rotate || settings.welcome_card_video_rotate || settings.container_video_rotate;
                                const qrCardGlass = settings.precarga_card_glass_enabled ?? settings.welcome_card_glass_enabled ?? settings.container_glass_enabled ?? true;
                                const qrCardBorderColor = settings.precarga_card_border_color || settings.welcome_card_border_color || settings.container_border_color || 'rgba(255, 255, 255, 0.25)';

                                const resolvedBgColor = applyColorOpacity(cardBgColor, opacityVal * 100);

                                const qrMaskSvg = `
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                                        <path d="M 0 0 Q 50 12 100 0 L 100 100 L 0 100 Z" fill="white" />
                                    </svg>
                                `.trim().replace(/\n/g, "").replace(/\s+/g, " ");
                                const qrEncodedMask = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrMaskSvg)}")`;

                                return (
                                    <>
                                    <div
                                        onClick={() => {
                                            if (!onNavigate) onSelectElement?.('fondos', 'mensaje');
                                        }}
                                        className={`absolute left-1/2 -translate-x-1/2 flex flex-col justify-center shrink-0 select-none z-10 drop-shadow-[0_-8px_20px_rgba(0,0,0,0.5)] cursor-pointer ${
                                            qrMoveToCenter ? 'bottom-1/2 translate-y-1/2' : 'bottom-0 translate-y-0'
                                        } ${
                                            qrResizeCard
                                                ? 'w-[88%] h-auto min-h-[140px] py-5 rounded-2xl'
                                                : `w-full ${qrIntroExpanded ? 'h-full' : 'h-[45%]'}`
                                        }`}
                                        style={{
                                            transition: 'bottom 700ms ease-in-out, transform 700ms ease-in-out, width 1000ms ease-in-out, height 1000ms ease-in-out, border-radius 700ms ease-in-out',
                                            ...(isVerify || isPrecarga ? {
                                                borderWidth: `${settings.precarga_card_border_width ?? 1}px`,
                                                borderStyle: 'solid',
                                                borderColor: settings.precarga_card_border_color || 'rgba(255, 255, 255, 0.2)',
                                            } : {}),
                                        }}
                                        title="Clic para editar contenedor de contenido en panel derecho"
                                    >
                                        {/* CAPA DE FONDO UNIFICADA: CUBRE TANTO LA MEDIALUNA COMO EL RECUADRO INFERIOR COMO UN SOLO OBJETO */}
                                        <div
                                            className={`absolute inset-0 w-full h-full pointer-events-none z-0 overflow-hidden transition-all duration-700 ease-in-out ${qrResizeCard ? 'rounded-2xl' : ''}`}
                                            style={{
                                                WebkitMaskImage: (qrIntroExpanded || qrCurveFlat || isVerify || isPrecarga) ? undefined : qrEncodedMask,
                                                maskImage: (qrIntroExpanded || qrCurveFlat || isVerify || isPrecarga) ? undefined : qrEncodedMask,
                                                WebkitMaskSize: "100% 100%",
                                                maskSize: "100% 100%",
                                                WebkitMaskRepeat: "no-repeat",
                                                maskRepeat: "no-repeat",
                                            }}
                                        >
                                            {/* Video de fondo unificado */}
                                            {isVideo ? (
                                                <video
                                                    src={qrCardImg}
                                                    autoPlay
                                                    loop
                                                    muted
                                                    playsInline
                                                    className={`absolute inset-0 w-full h-full object-cover z-0 pointer-events-none ${qrCardRotate ? 'scale-[2.2] rotate-90' : ''}`}
                                                />
                                            ) : qrCardImg ? (
                                                <div
                                                    className="absolute inset-0 w-full h-full bg-cover bg-center z-0 pointer-events-none"
                                                    style={{ backgroundImage: `url(${qrCardImg})` }}
                                                />
                                            ) : null}

                                            {/* Capa de color / gradiente y desenfoque glass unificado sobre toda la forma */}
                                            <div
                                                className={`absolute inset-0 w-full h-full z-0 pointer-events-none ${
                                                    qrCardGlass ? 'backdrop-blur-xl' : ''
                                                }`}
                                                style={{
                                                    backgroundColor: qrCardType === 'gradient'
                                                        ? undefined
                                                        : resolvedBgColor,
                                                    backgroundImage: qrCardType === 'gradient'
                                                        ? (settings.precarga_card_gradient_data || settings.welcome_card_gradient_data || settings.container_gradient_data)
                                                        : undefined,
                                                }}
                                            />

                                            {/* Borde superior trazado exactamente sobre la curvatura cóncava de la medialuna (anima de curva a línea recta) */}
                                            <svg
                                                className={`absolute top-0 left-0 w-full pointer-events-none z-10 transition-opacity duration-500 ${qrMoveToCenter ? 'opacity-0' : 'opacity-100'}`}
                                                style={{ height: '12%' }}
                                                viewBox="0 0 100 12"
                                                preserveAspectRatio="none"
                                            >
                                                <path
                                                    d={qrIntroExpanded || qrCurveFlat || isVerify ? "M 0 0 Q 50 0 100 0" : "M 0 0 Q 50 12 100 0"}
                                                    fill="none"
                                                    stroke={qrCardBorderColor}
                                                    strokeWidth="1.2"
                                                    style={{ transition: 'd 350ms ease-in-out' }}
                                                />
                                            </svg>
                                        </div>

                                        {/* CONTENIDO INTERNO: CENTRADO VERTICALMENTE ENTRE LA MEDIA LUNA Y EL LOGO */}
                                        <div className={`relative z-10 w-full h-full px-4 ${(isVerify || isPrecarga) ? 'pb-2.5' : 'pb-12'} flex flex-col items-center`}>
                                            {/* ZONA CENTRAL DEL CONTENEDOR: CENTRADO ENTRE LA PARTE DE ARRIBA DE LA MEDIA LUNA Y EL LOGO */}
                                            <div className="w-full flex-1 flex flex-col items-center justify-center gap-2.5 my-auto">
                                                {isPrecarga ? (
                                                    <div className="flex flex-col items-center text-center gap-2 px-2 animate-[fadeIn_350ms_ease-out]">
                                                        <Loader2
                                                            className="animate-spin opacity-90"
                                                            strokeWidth={settings.precarga_icon_stroke_active ? parseFloat(settings.precarga_icon_stroke_width || '2') : 2}
                                                            style={{
                                                                color: settings.precarga_icon_color || '#ffffff',
                                                                width: settings.precarga_icon_size ? `${settings.precarga_icon_size}px` : '28px',
                                                                height: settings.precarga_icon_size ? `${settings.precarga_icon_size}px` : '28px',
                                                                filter: [
                                                                    settings.precarga_icon_stroke_active && settings.precarga_icon_stroke_color
                                                                        ? `drop-shadow(0 0 ${settings.precarga_icon_stroke_width || 1}px ${settings.precarga_icon_stroke_color})`
                                                                        : '',
                                                                    settings.precarga_icon_shadow_active && settings.precarga_icon_shadow_color
                                                                        ? `drop-shadow(0 0 ${settings.precarga_icon_shadow_blur || 4}px ${settings.precarga_icon_shadow_color})`
                                                                        : '',
                                                                ].filter(Boolean).join(' ') || undefined,
                                                            }}
                                                        />
                                                        <p
                                                            className="tracking-wide"
                                                            style={{
                                                                fontFamily: settings.precarga_title_font_family || settings.global_title_font_family || 'Inter',
                                                                fontSize: settings.precarga_title_font_size ? `${settings.precarga_title_font_size}px` : '14px',
                                                                color: settings.precarga_title_font_color || '#ffffff',
                                                                fontWeight: settings.precarga_title_font_weight || 'bold',
                                                                fontStyle: settings.precarga_title_font_style || 'normal',
                                                                textDecoration: settings.precarga_title_text_decoration || 'none',
                                                            }}
                                                        >
                                                            {settings.welcome_precarga_text || settings.precarga_title || 'Cargando'}
                                                        </p>
                                                        <p
                                                            style={{
                                                                fontFamily: settings.precarga_subtitle_font_family || settings.global_text_font_family || 'Inter',
                                                                fontSize: settings.precarga_subtitle_font_size ? `${settings.precarga_subtitle_font_size}px` : '10px',
                                                                color: settings.precarga_subtitle_font_color || '#e2e8f0',
                                                                fontWeight: settings.precarga_subtitle_font_weight || 'normal',
                                                                fontStyle: settings.precarga_subtitle_font_style || 'normal',
                                                                textDecoration: settings.precarga_subtitle_text_decoration || 'none',
                                                            }}
                                                        >
                                                            {settings.precarga_subtitle || 'Espere por favor'}
                                                        </p>
                                                    </div>
                                                ) : qrContentMode === 'verify' ? (
                                                    <div className="flex flex-col items-center text-center gap-2.5 px-2 animate-[fadeIn_350ms_ease-out]">
                                                        <p
                                                            className="tracking-wide"
                                                            style={{
                                                                fontFamily: settings.precarga_title_font_family || settings.global_title_font_family || 'Inter',
                                                                fontSize: settings.precarga_title_font_size ? `${settings.precarga_title_font_size}px` : '14px',
                                                                color: settings.precarga_title_font_color || '#ffffff',
                                                                fontWeight: settings.precarga_title_font_weight || 'bold',
                                                                fontStyle: settings.precarga_title_font_style || 'normal',
                                                                textDecoration: settings.precarga_title_text_decoration || 'none',
                                                                WebkitTextStroke: settings.precarga_title_stroke_active && settings.precarga_title_stroke_color ? `${settings.precarga_title_stroke_width || 1}px ${settings.precarga_title_stroke_color}` : undefined,
                                                                textShadow: settings.precarga_title_shadow_active && settings.precarga_title_shadow_color ? `0 0 ${settings.precarga_title_shadow_blur || 4}px ${settings.precarga_title_shadow_color}` : undefined,
                                                            }}
                                                        >
                                                            {verifyTitle || 'Verificando evento'}
                                                        </p>
                                                        <p
                                                            style={{
                                                                fontFamily: settings.precarga_subtitle_font_family || settings.global_text_font_family || 'Inter',
                                                                fontSize: settings.precarga_subtitle_font_size ? `${settings.precarga_subtitle_font_size}px` : '10px',
                                                                color: settings.precarga_subtitle_font_color || '#e2e8f0',
                                                                fontWeight: settings.precarga_subtitle_font_weight || 'normal',
                                                                fontStyle: settings.precarga_subtitle_font_style || 'normal',
                                                                textDecoration: settings.precarga_subtitle_text_decoration || 'none',
                                                                WebkitTextStroke: settings.precarga_subtitle_stroke_active && settings.precarga_subtitle_stroke_color ? `${settings.precarga_subtitle_stroke_width || 1}px ${settings.precarga_subtitle_stroke_color}` : undefined,
                                                                textShadow: settings.precarga_subtitle_shadow_active && settings.precarga_subtitle_shadow_color ? `0 0 ${settings.precarga_subtitle_shadow_blur || 4}px ${settings.precarga_subtitle_shadow_color}` : undefined,
                                                            }}
                                                        >
                                                            {verifySubtitle || 'Comprobando código y disponibilidad...'}
                                                        </p>
                                                        {(onVerifyContinue || !onNavigate) && (() => {
                                                            const isBtnHover = previewButtonState === "hover";
                                                            const btnColor = isBtnHover
                                                                ? (settings.precarga_button_hover_font_color || settings.global_button_hover_text || '#ffffff')
                                                                : (settings.precarga_button_font_color || settings.global_button_text || '#ffffff');
                                                            const btnFontFamily = settings.precarga_button_font_family || settings.global_button_font_family || 'Inter';
                                                            const btnFontSize = settings.precarga_button_font_size ? `${settings.precarga_button_font_size}px` : '10px';
                                                            const btnFontWeight = settings.precarga_button_font_weight || 'bold';
                                                            const btnFontStyle = settings.precarga_button_font_style || 'normal';
                                                            const btnTextDecoration = settings.precarga_button_text_decoration || 'none';
                                                            const btnTextAlign = settings.precarga_button_text_align || 'center';
                                                            const btnStrokeActive = isBtnHover ? settings.precarga_button_hover_stroke_active : settings.precarga_button_stroke_active;
                                                            const btnStrokeColor = isBtnHover ? settings.precarga_button_hover_stroke_color : settings.precarga_button_stroke_color;
                                                            const btnStrokeWidth = isBtnHover ? settings.precarga_button_hover_stroke_width : settings.precarga_button_stroke_width;
                                                            const btnShadowActive = isBtnHover ? settings.precarga_button_hover_shadow_active : settings.precarga_button_shadow_active;
                                                            const btnShadowColor = isBtnHover ? settings.precarga_button_hover_shadow_color : settings.precarga_button_shadow_color;
                                                            const btnShadowBlur = isBtnHover ? settings.precarga_button_hover_shadow_blur : settings.precarga_button_shadow_blur;
                                                            const baseStyles = activeGetButtonStyles(isBtnHover);

                                                            return (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e: React.MouseEvent) => {
                                                                        e.stopPropagation();
                                                                        onSelectElement?.('fuentes', 'button');
                                                                        onVerifyContinue?.();
                                                                    }}
                                                                    className="mt-1 w-full max-w-[210px] py-1.5 uppercase tracking-wider shadow-md cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1.5"
                                                                    style={{
                                                                        ...baseStyles,
                                                                        color: btnColor,
                                                                        fontFamily: btnFontFamily,
                                                                        fontSize: btnFontSize,
                                                                        fontWeight: btnFontWeight as any,
                                                                        fontStyle: btnFontStyle as any,
                                                                        textDecoration: btnTextDecoration,
                                                                        textAlign: btnTextAlign as any,
                                                                        WebkitTextStroke: btnStrokeActive && btnStrokeColor ? `${btnStrokeWidth || 1}px ${btnStrokeColor}` : undefined,
                                                                        textShadow: btnShadowActive && btnShadowColor ? `0 0 ${btnShadowBlur || 4}px ${btnShadowColor}` : undefined,
                                                                    }}
                                                                >
                                                                    Continuar
                                                                </button>
                                                            );
                                                        })()}
                                                    </div>
                                                ) : qrContentMode === 'qr' ? (
                                                <>
                                                {/* Cuadro de Texto de Entrada */}
                                                <input
                                                    type="text"
                                                    value={previewCodeInput}
                                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                                        setPreviewCodeInput(e.target.value.toUpperCase());
                                                    }}
                                                    onClick={(e: React.MouseEvent) => {
                                                        e.stopPropagation();
                                                        onSelectElement?.('fuentes', 'code');
                                                    }}
                                                    onFocus={(e: React.FocusEvent<HTMLInputElement>) => {
                                                        onSelectElement?.('fuentes', 'code');
                                                        if (onNavigate) {
                                                            const el = e.currentTarget;
                                                            setTimeout(() => {
                                                                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                            }, 300);
                                                        }
                                                    }}
                                                    onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                                                        if (e.key === 'Enter') {
                                                            e.currentTarget.blur();
                                                            if (onQrScanned && previewCodeInput.trim()) {
                                                                onQrScanned(previewCodeInput.trim().toUpperCase());
                                                            }
                                                        }
                                                    }}
                                                    placeholder={settings.welcome_qr_placeholder || "CÓDIGO"}
                                                    className="w-full max-w-[210px] py-1.5 px-3 text-center uppercase tracking-wider outline-none shadow-inner transition-all cursor-text hover:ring-1 hover:ring-[var(--primary-accent)] focus:ring-1 focus:ring-[var(--primary-accent)]"
                                                    title="Escribe un código de prueba o haz clic para configurar el texto"
                                                    style={{
                                                        backgroundColor: (() => {
                                                            const rawColor = settings.qr_input_bg_color || 'rgba(0, 0, 0, 0.6)';
                                                            const opacity = settings.qr_input_bg_opacity !== undefined ? Number(settings.qr_input_bg_opacity) : 60;
                                                            if (!rawColor || rawColor === 'transparent') return 'transparent';
                                                            const alpha = Math.max(0, Math.min(100, isNaN(opacity) ? 60 : opacity)) / 100;
                                                            if (rawColor.startsWith('#')) {
                                                                let hex = rawColor.slice(1);
                                                                if (hex.length === 3) hex = hex.split('').map((c: string) => c + c).join('');
                                                                if (hex.length >= 6) {
                                                                    const r = parseInt(hex.slice(0, 2), 16) || 0;
                                                                    const g = parseInt(hex.slice(2, 4), 16) || 0;
                                                                    const b = parseInt(hex.slice(4, 6), 16) || 0;
                                                                    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
                                                                }
                                                            } else if (rawColor.startsWith('rgba(')) {
                                                                return rawColor.replace(/rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/, `rgba($1,$2,$3, ${alpha})`);
                                                            } else if (rawColor.startsWith('rgb(')) {
                                                                return rawColor.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
                                                            }
                                                            return rawColor;
                                                        })(),
                                                        color: settings.qr_input_font_color || '#ffffff',
                                                        fontFamily: settings.qr_input_font_family || settings.global_text_font_family || 'Inter',
                                                        fontSize: settings.qr_input_font_size ? `${settings.qr_input_font_size}px` : '11px',
                                                        fontWeight: (settings.qr_input_font_weight || 'bold') as any,
                                                        fontStyle: (settings.qr_input_font_style || 'normal') as any,
                                                        textDecoration: (settings.qr_input_text_decoration || 'none') as any,
                                                        textAlign: (settings.qr_input_text_align || 'center') as any,
                                                        borderRadius: settings.qr_input_border_radius !== undefined ? `${settings.qr_input_border_radius}px` : '8px',
                                                        borderWidth: settings.qr_input_border_width !== undefined ? `${settings.qr_input_border_width}px` : '1px',
                                                        borderStyle: settings.qr_input_border_style || 'solid',
                                                        borderColor: settings.qr_input_border_color || 'rgba(255, 255, 255, 0.2)',
                                                        backdropFilter: (settings.qr_input_glass_enabled ?? true) ? `blur(${settings.qr_input_glass_blur !== undefined ? settings.qr_input_glass_blur : 4}px)` : undefined,
                                                        WebkitTextStroke: settings.qr_input_stroke_active && settings.qr_input_stroke_color ? `${settings.qr_input_stroke_width || 1}px ${settings.qr_input_stroke_color}` : undefined,
                                                        textShadow: settings.qr_input_shadow_active && settings.qr_input_shadow_color ? `0 0 ${settings.qr_input_shadow_blur || 4}px ${settings.qr_input_shadow_color}` : undefined,
                                                    }}
                                                />

                                                {/* Botón Entrar */}
                                                {(() => {
                                                    const isBtnHover = previewButtonState === "hover";
                                                    const btnColor = isBtnHover
                                                        ? (settings.precarga_button_hover_font_color || settings.global_button_hover_text || '#ffffff')
                                                        : (settings.precarga_button_font_color || settings.global_button_text || '#ffffff');
                                                    const btnFontFamily = settings.precarga_button_font_family || settings.global_button_font_family || 'Inter';
                                                    const btnFontSize = settings.precarga_button_font_size ? `${settings.precarga_button_font_size}px` : '10px';
                                                    const btnFontWeight = settings.precarga_button_font_weight || 'bold';
                                                    const btnFontStyle = settings.precarga_button_font_style || 'normal';
                                                    const btnTextDecoration = settings.precarga_button_text_decoration || 'none';
                                                    const btnTextAlign = settings.precarga_button_text_align || 'center';

                                                    const btnStrokeActive = isBtnHover ? settings.precarga_button_hover_stroke_active : settings.precarga_button_stroke_active;
                                                    const btnStrokeColor = isBtnHover ? settings.precarga_button_hover_stroke_color : settings.precarga_button_stroke_color;
                                                    const btnStrokeWidth = isBtnHover ? settings.precarga_button_hover_stroke_width : settings.precarga_button_stroke_width;

                                                    const btnShadowActive = isBtnHover ? settings.precarga_button_hover_shadow_active : settings.precarga_button_shadow_active;
                                                    const btnShadowColor = isBtnHover ? settings.precarga_button_hover_shadow_color : settings.precarga_button_shadow_color;
                                                    const btnShadowBlur = isBtnHover ? settings.precarga_button_hover_shadow_blur : settings.precarga_button_shadow_blur;

                                                    const baseStyles = activeGetButtonStyles(isBtnHover);

                                                    return (
                                                        <button
                                                            type="button"
                                                            onClick={(e: React.MouseEvent) => {
                                                                e.stopPropagation();
                                                                onSelectElement?.('fuentes', 'button');
                                                                const codeToUse = (previewCodeInput || event?.code || '').trim().toUpperCase();
                                                                if (onQrScanned && codeToUse) {
                                                                    onQrScanned(codeToUse);
                                                                }
                                                            }}
                                                            className="w-full max-w-[210px] py-1.5 uppercase tracking-wider shadow-md cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1.5"
                                                            style={{
                                                                ...baseStyles,
                                                                color: btnColor,
                                                                fontFamily: btnFontFamily,
                                                                fontSize: btnFontSize,
                                                                fontWeight: btnFontWeight as any,
                                                                fontStyle: btnFontStyle as any,
                                                                textDecoration: btnTextDecoration as any,
                                                                textAlign: btnTextAlign as any,
                                                                WebkitTextStroke: btnStrokeActive && btnStrokeColor ? `${btnStrokeWidth || 1}px ${btnStrokeColor}` : undefined,
                                                                textShadow: btnShadowActive && btnShadowColor ? `0 0 ${btnShadowBlur || 4}px ${btnShadowColor}` : undefined,
                                                            }}
                                                            title="Clic para editar botón en panel derecho"
                                                        >
                                                            {settings.welcome_button_text || "Entrar"}
                                                        </button>
                                                    );
                                                })()}
                                                </>
                                                ) : null}
                                            </div>
                                        </div>
                                    </div>

                                    {/* PIE DE PÁGINA: LOGO DEL PROYECTO + POWERED BY (POR ENCIMA DE LA SECCIÓN CONTENIDO) */}
                                    {showLogo && (
                                        <div className={`absolute inset-x-0 bottom-2.5 z-30 pointer-events-none w-full flex ${flexDirClass} items-center justify-center gap-1.5`}>
                                            <span
                                                onClick={(e: React.MouseEvent) => {
                                                    e.stopPropagation();
                                                    onSelectElement?.('fuentes', 'powered_by');
                                                }}
                                                className="pointer-events-auto tracking-widest uppercase select-none drop-shadow-xs shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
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
                                                title="Clic para editar Powered by en panel derecho"
                                            >
                                                {settings.precarga_powered_by_text || 'Powered by'}
                                            </span>
                                            <img
                                                src={displayLogo}
                                                alt="Logo del Proyecto dInvited"
                                                onClick={(e: React.MouseEvent) => {
                                                    e.stopPropagation();
                                                    onSelectElement?.('logos', 'qr');
                                                }}
                                                style={projectLogoStyle}
                                                className="pointer-events-auto object-contain drop-shadow-[0_0_10px_rgba(255,255,255,0.4)] opacity-95 shrink-0 cursor-pointer hover:opacity-100 transition-opacity"
                                                title="Clic para editar logo en panel derecho"
                                            />
                                        </div>
                                    )}
                                </>
                                );
                            })()}
                        </div>
                    );
                })()}

                {/* ===== VISTA CÁMARA ===== */}
                {(previewView === "camera" || (previewView === "share" && !!onNavigate)) && (() => {
                    const eventCfg = getLogoConfig('event', 'camera');
                    const partnerCfg = getLogoConfig('partner', 'camera');

                    const barUseMedia = settings.bar_use_media ?? true;
                    const rawBarImg = barUseMedia ? (settings.bar_image_url || '') : '';
                    const barMediaUrl = rawBarImg
                        ? (String(rawBarImg).startsWith('data:') || String(rawBarImg).startsWith('http') || String(rawBarImg).startsWith('/')
                            ? rawBarImg
                            : `/storage/${rawBarImg}`)
                        : '';
                    const barBgType = settings.bar_bg_type || 'color';
                    const isBarVideo = !!barMediaUrl && (barBgType === 'video' || String(barMediaUrl).startsWith('data:video') || /\.(mp4|webm|ogg|mov)$/i.test(String(barMediaUrl)));
                    const isBarImage = !!barMediaUrl && !isBarVideo;
                    const barVideoRotate = !!settings.bar_video_rotate;
                    const barIsGlass = settings.bar_glass_enabled ?? false;
                    const barBgColor = settings.bar_bg_color || '#ffffff';
                    const barBgOpacity = settings.bar_bg_opacity ?? 100;
                    const barBorderRadius = settings.bar_border_radius ?? 8;
                    const barBorderWidth = settings.bar_border_width ?? 0;
                    const barBorderStyle = settings.bar_border_style || 'solid';
                    const barBorderColor = settings.bar_border_color || '#E07A5F';
                    const barShadowBlur = settings.bar_shadow_blur ?? 0;
                    const barShadowColor = settings.bar_shadow_color || 'rgba(0,0,0,0.08)';
                    const barShadowX = settings.bar_shadow_offset_x ?? 0;
                    const barShadowY = settings.bar_shadow_offset_y ?? -4;
                    const hasCustomShadow =
                        settings.bar_shadow_blur !== undefined ||
                        settings.bar_shadow_offset_x !== undefined ||
                        settings.bar_shadow_offset_y !== undefined;

                    const barGradientCss = barBgType === 'gradient' && settings.bar_gradient_data
                        ? activeGenerateGradient(settings.bar_gradient_data)
                        : undefined;
                    const barSolidBg = (isBarImage || isBarVideo)
                        ? (barIsGlass ? applyColorOpacity(barBgColor, barBgOpacity, 0.4) : 'transparent')
                        : (barBgType === 'gradient'
                            ? undefined
                            : applyColorOpacity(barBgColor, barBgOpacity, barIsGlass ? 0.4 : 1));

                    const scoopW = 94;
                    const scoopRx = 33;
                    const scoopRy = 33;
                    const scoopHalf = scoopW / 2;
                    const wingMaskWidth = `calc(50% - ${scoopHalf - 0.5}px)`;
                    const scoopPathD = `M 0,48 L 0,0 L 4.3,0 A 11,11 0 0,1 15.0,8.4 A ${scoopRx},${scoopRy} 0 0,0 ${scoopW - 15.0},8.4 A 11,11 0 0,1 ${scoopW - 4.3},0 L ${scoopW},0 L ${scoopW},48 Z`;
                    const scoopBorderD = `M 0,0 L 4.3,0 A 11,11 0 0,1 15.0,8.4 A ${scoopRx},${scoopRy} 0 0,0 ${scoopW - 15.0},8.4 A 11,11 0 0,1 ${scoopW - 4.3},0 L ${scoopW},0`;

                    const scoopMaskSvg = `
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${scoopW} 48" width="${scoopW}" height="48">
                            <path d="${scoopPathD}" fill="white" />
                        </svg>
                    `.trim().replace(/\n/g, '').replace(/\s+/g, ' ');
                    const scoopMaskUrl = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(scoopMaskSvg)}")`;
                    const wingMask = 'linear-gradient(white, white)';
                    const dockCombinedMask = `${scoopMaskUrl}, ${wingMask}, ${wingMask}`;

                    const isDarkBar = (() => {
                        if (isBarVideo || isBarImage) return true;
                        const targetColor = barGradientCss
                            ? (barGradientCss.match(/(#[a-fA-F0-9]{3,8}|rgba?\([^)]+\))/)?.[1] || barBgColor)
                            : barBgColor;
                        if (!targetColor || targetColor === 'transparent') return true;
                        const trimmed = targetColor.trim();
                        let r = 255, g = 255, b = 255, a = 1;
                        if (trimmed.startsWith('#')) {
                            let hex = trimmed.slice(1);
                            if (hex.length === 3 || hex.length === 4) hex = hex.split('').map((c: string) => c + c).join('');
                            r = parseInt(hex.slice(0, 2), 16) || 0;
                            g = parseInt(hex.slice(2, 4), 16) || 0;
                            b = parseInt(hex.slice(4, 6), 16) || 0;
                            if (hex.length >= 8) a = (parseInt(hex.slice(6, 8), 16) ?? 255) / 255;
                        } else {
                            const m = trimmed.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
                            if (m) {
                                r = parseFloat(m[1]);
                                g = parseFloat(m[2]);
                                b = parseFloat(m[3]);
                                if (m[4] !== undefined) a = parseFloat(m[4]);
                            }
                        }
                        const effectiveOpacity = a * ((parseFloat(String(barBgOpacity)) || 100) / 100) * (barIsGlass ? 0.4 : 1);
                        if (effectiveOpacity < 0.35) return true;
                        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
                        return luminance < 0.55;
                    })();
                    const dockIconColor = isDarkBar ? '#f8fafc' : '#374151';
                    const dockTextColor = isDarkBar ? '#ffffff' : '#1f2937';

                    const barBtnPrefix = previewButtonState === 'hover' ? 'bar_button_hover' : 'bar_button';
                    const barBtnStrokeActive = settings[`${barBtnPrefix}_stroke_active`] ?? settings.bar_button_stroke_active;
                    const barBtnStrokeColor = settings[`${barBtnPrefix}_stroke_color`] || settings.bar_button_stroke_color || '#000000';
                    const barBtnStrokeWidth = settings[`${barBtnPrefix}_stroke_width`] || settings.bar_button_stroke_width || '1';
                    const barBtnTextAboveBorder = settings[`${barBtnPrefix}_text_above_border`] ?? settings.bar_button_text_above_border ?? false;
                    const barBtnShadowActive = settings[`${barBtnPrefix}_shadow_active`] ?? settings.bar_button_shadow_active;
                    const barBtnShadowColor = settings[`${barBtnPrefix}_shadow_color`] || settings.bar_button_shadow_color || '#000000';
                    const barBtnShadowBlur = settings[`${barBtnPrefix}_shadow_blur`] || settings.bar_button_shadow_blur || '4';

                    const barBtnLabelStyle: React.CSSProperties = {
                        color: settings[`${barBtnPrefix}_font_color`] || settings.bar_button_font_color || dockTextColor,
                        fontFamily: settings.bar_button_font_family || undefined,
                        fontSize: settings.bar_button_font_size ? `${settings.bar_button_font_size}px` : undefined,
                        fontWeight: (settings.bar_button_font_weight as any) || undefined,
                        fontStyle: (settings.bar_button_font_style as any) || undefined,
                        textDecoration: settings.bar_button_text_decoration || undefined,
                        textAlign: (settings.bar_button_text_align as any) || undefined,
                        WebkitTextStroke: barBtnStrokeActive ? `${barBtnStrokeWidth}px ${barBtnStrokeColor}` : undefined,
                        paintOrder: barBtnTextAboveBorder ? 'stroke fill' : undefined,
                        textShadow: barBtnShadowActive ? `0 0 ${barBtnShadowBlur}px ${barBtnShadowColor}` : undefined,
                    };
                    const barBtnShowText = settings.bar_button_show_text ?? true;
                    const barBtnTextPos = settings.bar_button_text_position || 'bottom';
                    const barBtnActiveIconColor = settings[`${barBtnPrefix}_icon_color`] || settings.bar_button_icon_color || dockIconColor;
                    const barBtnIconStrokeActive = settings[`${barBtnPrefix}_icon_stroke_active`] ?? settings.bar_button_icon_stroke_active;
                    const barBtnIconStrokeColor = settings[`${barBtnPrefix}_icon_stroke_color`] || settings.bar_button_icon_stroke_color || '#000000';
                    const barBtnIconStrokeWidth = settings[`${barBtnPrefix}_icon_stroke_width`] || settings.bar_button_icon_stroke_width || '1';
                    const barBtnIconShadowActive = settings[`${barBtnPrefix}_icon_shadow_active`] ?? settings.bar_button_icon_shadow_active;
                    const barBtnIconShadowColor = settings[`${barBtnPrefix}_icon_shadow_color`] || settings.bar_button_icon_shadow_color || '#000000';
                    const barBtnIconShadowBlur = settings[`${barBtnPrefix}_icon_shadow_blur`] || settings.bar_button_icon_shadow_blur || '4';

                    const barBtnIconFilter = [
                        barBtnIconStrokeActive ? `drop-shadow(0 0 ${barBtnIconStrokeWidth}px ${barBtnIconStrokeColor})` : '',
                        barBtnIconShadowActive ? `drop-shadow(0 0 ${barBtnIconShadowBlur}px ${barBtnIconShadowColor})` : '',
                    ]
                        .filter(Boolean)
                        .join(' ') || undefined;
                    const barBtnIconStyle: React.CSSProperties = {
                        color: barBtnActiveIconColor,
                        filter: barBtnIconFilter,
                    };
                    const hasBarBtnStyle =
                        settings[`${barBtnPrefix}_bg_color`] !== undefined ||
                        settings[`${barBtnPrefix}_gradient_data`] !== undefined ||
                        settings[`${barBtnPrefix}_border_width`] > 0 ||
                        settings[`${barBtnPrefix}_shadow_blur`] > 0;
                    const barBtnStyle: React.CSSProperties = hasBarBtnStyle
                        ? {
                              backgroundColor:
                                  settings[`${barBtnPrefix}_bg_type`] === 'gradient'
                                      ? 'transparent'
                                      : applyColorOpacity(
                                            settings[`${barBtnPrefix}_bg_color`] || settings.bar_button_bg_color || 'transparent',
                                            settings[`${barBtnPrefix}_bg_opacity`] ?? 100
                                        ),
                              backgroundImage:
                                  settings[`${barBtnPrefix}_bg_type`] === 'gradient' && settings[`${barBtnPrefix}_gradient_data`]
                                      ? activeGenerateGradient(settings[`${barBtnPrefix}_gradient_data`])
                                      : undefined,
                              borderRadius: `${settings[`${barBtnPrefix}_border_radius`] ?? settings.bar_button_border_radius ?? 10}px`,
                              borderWidth:
                                  (settings[`${barBtnPrefix}_border_width`] ?? 0) > 0 &&
                                  (settings[`${barBtnPrefix}_border_style`] || 'solid') !== 'none'
                                      ? `${settings[`${barBtnPrefix}_border_width`]}px`
                                      : undefined,
                              borderStyle:
                                  (settings[`${barBtnPrefix}_border_width`] ?? 0) > 0 &&
                                  (settings[`${barBtnPrefix}_border_style`] || 'solid') !== 'none'
                                      ? settings[`${barBtnPrefix}_border_style`] || 'solid'
                                      : undefined,
                              borderColor:
                                  (settings[`${barBtnPrefix}_border_width`] ?? 0) > 0
                                      ? settings[`${barBtnPrefix}_border_color`] || '#E07A5F'
                                      : undefined,
                              boxShadow:
                                  (settings[`${barBtnPrefix}_shadow_blur`] ?? 0) > 0 ||
                                  (settings[`${barBtnPrefix}_shadow_offset_x`] ?? 0) !== 0 ||
                                  (settings[`${barBtnPrefix}_shadow_offset_y`] ?? 0) !== 0
                                      ? `${settings[`${barBtnPrefix}_shadow_offset_x`] ?? 0}px ${settings[`${barBtnPrefix}_shadow_offset_y`] ?? 0}px ${settings[`${barBtnPrefix}_shadow_blur`] ?? 0}px ${settings[`${barBtnPrefix}_shadow_color`] || '#000000'}`
                                      : undefined,
                              backdropFilter: settings[`${barBtnPrefix}_glass_enabled`] ? 'blur(8px)' : undefined,
                          }
                        : {};

                    return (
                    <div
                        className="absolute inset-0 z-[2] bg-cover bg-center overflow-hidden flex flex-col"
                        style={{ backgroundColor: "#111", backgroundImage: "linear-gradient(180deg, #131038 0%, #1c1566 40%, #2b1bd7 100%)" }}
                    >
                        {onNavigate && (
                            <video
                                ref={cameraVideoRef}
                                autoPlay
                                playsInline
                                muted
                                disablePictureInPicture
                                style={{
                                    transform: cameraZoom > 1 ? `scale(${cameraZoom})` : undefined,
                                    transition: 'transform 200ms ease-out',
                                }}
                                className="absolute inset-0 w-full h-full object-cover z-0"
                            />
                        )}
                        {/* Logos en Cámara */}
                        {eventCfg.show && (
                            <img
                                src={eventCfg.logoUrl!}
                                alt="Logo Evento"
                                style={eventCfg.style}
                                className="drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]"
                            />
                        )}
                        {partnerCfg.show && (
                            <img
                                src={partnerCfg.logoUrl!}
                                alt="Logo Partner"
                                style={partnerCfg.style}
                                className="drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]"
                            />
                        )}

                        {/* GUÍA DE ENCUADRE 9:16 (ZONA SEGURA) */}
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 overflow-hidden">
                            <div
                                className="h-full border-x border-white/20 bg-black/5 relative"
                                style={{
                                    aspectRatio: isLandscape ? "16/9" : "9/16",
                                    maxHeight: "100%",
                                    maxWidth: "100%",
                                }}
                            >
                                <div className="absolute top-1/2 left-0 right-0 border-t border-white/10" />
                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border-l border-white/10 h-full" />
                                <div className="absolute top-[80px] left-1/2 -translate-x-1/2 text-[8px] font-black text-white/50 uppercase tracking-widest bg-black/20 px-2 py-0.5 rounded backdrop-blur-sm shadow-md">
                                    Safe Zone {isLandscape ? "16:9" : "9:16"}
                                </div>
                            </div>
                        </div>

                        {/* Top Controls: Botón de regresar (cambia a la izquierda si el logo del evento está arriba a la derecha) */}
                        <div className={`w-full flex ${eventCfg.show && eventCfg.style.top !== undefined && eventCfg.style.right !== undefined ? 'justify-start' : 'justify-end'} pt-2 px-2 z-30`}>
                            <div
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onNavigate?.('registro');
                                }}
                                className="w-7 h-7 flex items-center justify-center backdrop-blur-md border border-white/15 shadow-lg cursor-pointer active:scale-95 transition-transform"
                                style={{
                                    ...getContainerStyles(),
                                    borderRadius: "10px",
                                    ...barBtnStyle,
                                }}
                                title="Regresar"
                            >
                                <ArrowLeft size={14} style={hasBarBtnStyle ? barBtnIconStyle : { color: "#ffffff" }} />
                            </div>
                        </div>

                        <div className="flex-1" />

                        {/* Bottom Dock Area (Matches User Reference Image with True Concentric Cradle & Bar Settings) */}
                        <div
                            onClick={() => onSelectElement?.('fondos', 'barra')}
                            className="w-full relative z-30 h-[76px] cursor-pointer"
                            title="Clic para editar barra inferior de cámara"
                        >
                            {/* Seamless Background Wrapper with Single Unified Drop Shadow */}
                            <div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                    filter: hasCustomShadow
                                        ? `drop-shadow(${barShadowX}px ${barShadowY}px ${barShadowBlur}px ${barShadowColor})`
                                        : 'drop-shadow(0 -4px 12px rgba(0,0,0,0.08))',
                                }}
                            >
                                {/* Unified 48px-tall bar silhouette (wings + exact 100px non-distorted center scoop) */}
                                <div
                                    className={`absolute inset-x-0 bottom-0 top-[28px] overflow-hidden ${barIsGlass ? 'backdrop-blur-md' : ''}`}
                                    style={{
                                        borderTopLeftRadius: `${barBorderRadius}px`,
                                        borderTopRightRadius: `${barBorderRadius}px`,
                                        backgroundColor: !(isBarImage || isBarVideo) ? barSolidBg : undefined,
                                        backgroundImage: !isBarVideo && !isBarImage ? barGradientCss : undefined,
                                        maskImage: dockCombinedMask,
                                        WebkitMaskImage: dockCombinedMask,
                                        maskPosition: 'center top, left top, right top',
                                        WebkitMaskPosition: 'center top, left top, right top',
                                        maskSize: `${scoopW}px 48px, ${wingMaskWidth} 48px, ${wingMaskWidth} 48px`,
                                        WebkitMaskSize: `${scoopW}px 48px, ${wingMaskWidth} 48px, ${wingMaskWidth} 48px`,
                                        maskRepeat: 'no-repeat',
                                        WebkitMaskRepeat: 'no-repeat',
                                    }}
                                >
                                    {isBarVideo ? (
                                        <video
                                            key={barMediaUrl}
                                            src={barMediaUrl}
                                            autoPlay
                                            loop
                                            muted
                                            playsInline
                                            disablePictureInPicture
                                            className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${barVideoRotate ? 'scale-[2.2] rotate-90' : ''}`}
                                        />
                                    ) : isBarImage ? (
                                        <div
                                            className="absolute inset-0 w-full h-full bg-cover bg-center pointer-events-none"
                                            style={{ backgroundImage: `url(${barMediaUrl})` }}
                                        />
                                    ) : null}

                                    {(isBarImage || isBarVideo) && barIsGlass && (
                                        <div
                                            className="absolute inset-0 w-full h-full pointer-events-none backdrop-blur-md"
                                            style={{ backgroundColor: barSolidBg }}
                                        />
                                    )}
                                </div>

                                {/* Optional Top Border Stroke centered on the top line of the bar (Wings & Center Scoop) */}
                                {barBorderWidth > 0 && barBorderStyle !== 'none' && (
                                    <>
                                        <div
                                            className="absolute left-0 bottom-0 pointer-events-none"
                                            style={{
                                                right: `calc(50% + ${scoopHalf}px)`,
                                                top: `${28 - barBorderWidth / 2}px`,
                                                borderTopWidth: `${barBorderWidth}px`,
                                                borderTopStyle: barBorderStyle as any,
                                                borderTopColor: barBorderColor,
                                                borderTopLeftRadius: `${barBorderRadius + barBorderWidth / 2}px`,
                                            }}
                                        />
                                        <svg
                                            viewBox={`0 0 ${scoopW} 48`}
                                            className="absolute left-1/2 -translate-x-1/2 top-[28px] h-[48px] pointer-events-none overflow-visible"
                                            style={{ width: `${scoopW}px` }}
                                        >
                                            <path
                                                d={scoopBorderD}
                                                fill="none"
                                                stroke={barBorderColor}
                                                strokeWidth={barBorderWidth}
                                                strokeLinecap="butt"
                                                strokeDasharray={
                                                    barBorderStyle === 'dashed'
                                                        ? '4,3'
                                                        : barBorderStyle === 'dotted'
                                                        ? '1.5,2.5'
                                                        : undefined
                                                }
                                            />
                                        </svg>
                                        <div
                                            className="absolute right-0 bottom-0 pointer-events-none"
                                            style={{
                                                left: `calc(50% + ${scoopHalf}px)`,
                                                top: `${28 - barBorderWidth / 2}px`,
                                                borderTopWidth: `${barBorderWidth}px`,
                                                borderTopStyle: barBorderStyle as any,
                                                borderTopColor: barBorderColor,
                                                borderTopRightRadius: `${barBorderRadius + barBorderWidth / 2}px`,
                                            }}
                                        />
                                    </>
                                )}
                            </div>

                            {/* Floating Shutter Button in the Scoop (Center) */}
                            <div
                                onClick={async (e) => {
                                    e.stopPropagation();
                                    let capturedUrl: string | null = null;
                                    try {
                                        const vid = cameraVideoRef.current;
                                        const stream = vid?.srcObject as MediaStream | null;
                                        const track = stream?.getVideoTracks?.()[0];
                                        if (track && typeof (window as any).ImageCapture === 'function') {
                                            try {
                                                const ic = new (window as any).ImageCapture(track);
                                                const blob: Blob = await ic.takePhoto();
                                                capturedUrl = await new Promise<string>((resolve) => {
                                                    const reader = new FileReader();
                                                    reader.onloadend = () => resolve(String(reader.result || ''));
                                                    reader.readAsDataURL(blob);
                                                });
                                            } catch {}
                                        }
                                        if (!capturedUrl && vid && vid.videoWidth > 0 && vid.videoHeight > 0) {
                                            const canvas = document.createElement('canvas');
                                            canvas.width = vid.videoWidth;
                                            canvas.height = vid.videoHeight;
                                            const ctx = canvas.getContext('2d');
                                            if (ctx) {
                                                if (cameraFacingMode === 'user') {
                                                    ctx.translate(canvas.width, 0);
                                                    ctx.scale(-1, 1);
                                                }
                                                ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
                                                capturedUrl = canvas.toDataURL('image/jpeg', 0.95);
                                            }
                                        }
                                        if (capturedUrl) {
                                            setSharePhotoOverride({
                                                user: authSession?.name || 'Tú',
                                                time: 'Ahora',
                                                likes: 0,
                                                img: capturedUrl,
                                                grad: 'from-indigo-500 to-purple-600',
                                                isNewCapture: true,
                                            } as any);
                                        }
                                    } catch {}
                                    onNavigate?.('share');
                                }}
                                className="absolute left-1/2 -translate-x-1/2 z-50 flex flex-col items-center select-none"
                                style={{ top: "3px" }}
                            >
                                <div
                                    className="w-[50px] h-[50px] rounded-full flex items-center justify-center shadow-lg bg-white cursor-pointer active:scale-95 transition-transform overflow-hidden relative"
                                    style={{
                                        border: "3.5px solid var(--primary-accent, #4338ca)",
                                    }}
                                >
                                    <svg viewBox="0 0 100 100" className="w-[30px] h-[30px]">
                                        <defs>
                                            <mask id="aperture-shutter-mask-bottom">
                                                <rect width="100" height="100" fill="white" />
                                                <circle cx="50" cy="50" r="14" fill="black" />
                                                <g stroke="black" strokeWidth="4.5" strokeLinecap="square">
                                                    <line x1="50" y1="41" x2="100" y2="41" transform="rotate(0, 50, 50)" />
                                                    <line x1="50" y1="41" x2="100" y2="41" transform="rotate(60, 50, 50)" />
                                                    <line x1="50" y1="41" x2="100" y2="41" transform="rotate(120, 50, 50)" />
                                                    <line x1="50" y1="41" x2="100" y2="41" transform="rotate(180, 50, 50)" />
                                                    <line x1="50" y1="41" x2="100" y2="41" transform="rotate(240, 50, 50)" />
                                                    <line x1="50" y1="41" x2="100" y2="41" transform="rotate(300, 50, 50)" />
                                                </g>
                                            </mask>
                                        </defs>
                                        <circle
                                            cx="50"
                                            cy="50"
                                            r="46"
                                            fill="var(--primary-accent, #4338ca)"
                                            mask="url(#aperture-shutter-mask-bottom)"
                                        />
                                    </svg>
                                </div>
                            </div>

                            {/* 7-Slot Navigation Content: Galería, Cambio Cámara, [Espacio], [Botón Captura], [Espacio], Flash, Zoom */}
                            <div className="absolute inset-x-0 bottom-0 top-[28px] flex items-center px-1 z-40">
                                {/* Actions Row: 7 columns matching the reference spacing */}
                                <div className="grid grid-cols-7 items-center w-full">
                                    {/* 1. Galería */}
                                    <div
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onNavigate?.('gallery');
                                        }}
                                        className={`flex ${barBtnTextPos === 'top' ? 'flex-col-reverse' : 'flex-col'} items-center justify-center cursor-pointer transition-transform active:scale-95 select-none`}
                                    >
                                        <div className="w-7 h-7 flex items-center justify-center" style={barBtnStyle}>
                                            <ImageIcon size={20} style={barBtnIconStyle} strokeWidth={1.8} />
                                        </div>
                                        {barBtnShowText && (
                                            <span className={`text-[7.5px] font-bold tracking-tight ${barBtnTextPos === 'top' ? 'mb-0.5' : 'mt-0.5'}`} style={barBtnLabelStyle}>
                                                Galería
                                            </span>
                                        )}
                                    </div>

                                    {/* 2. Cambio de cámara (SwitchCamera) */}
                                    <div
                                        onClick={async (e) => {
                                            e.stopPropagation();
                                            const nextFacing = cameraFacingMode === 'environment' ? 'user' : 'environment';
                                            setCameraFacingMode(nextFacing);
                                            try {
                                                const stream = cameraVideoRef.current?.srcObject as MediaStream | null;
                                                stream?.getTracks().forEach((t) => t.stop());
                                                if (navigator.mediaDevices?.getUserMedia && cameraVideoRef.current) {
                                                    const newStream = await navigator.mediaDevices.getUserMedia({
                                                        video: { facingMode: nextFacing },
                                                        audio: false,
                                                    });
                                                    cameraVideoRef.current.srcObject = newStream;
                                                    cameraVideoRef.current.play().catch(() => {});
                                                }
                                            } catch {}
                                        }}
                                        className={`flex ${barBtnTextPos === 'top' ? 'flex-col-reverse' : 'flex-col'} items-center justify-center cursor-pointer transition-transform active:scale-95 select-none translate-x-2`}
                                    >
                                        <div className="w-7 h-7 flex items-center justify-center" style={barBtnStyle}>
                                            <SwitchCamera size={20} style={barBtnIconStyle} strokeWidth={1.8} />
                                        </div>
                                        {barBtnShowText && (
                                            <span className={`text-[7.5px] font-bold tracking-tight ${barBtnTextPos === 'top' ? 'mb-0.5' : 'mt-0.5'}`} style={barBtnLabelStyle}>
                                                Girar
                                            </span>
                                        )}
                                    </div>

                                    {/* 3. Espacio (deja respirar la curva izquierda) */}
                                    <div className="pointer-events-none" />

                                    {/* 4. Espacio central (coincide con el botón de captura flotante) */}
                                    <div className="pointer-events-none" />

                                    {/* 5. Espacio (deja respirar la curva derecha) */}
                                    <div className="pointer-events-none" />

                                    {/* 6. Flash */}
                                    <div
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            const next = !cameraFlashOn;
                                            setCameraFlashOn(next);
                                            try {
                                                const stream = cameraVideoRef.current?.srcObject as MediaStream | null;
                                                const track = stream?.getVideoTracks?.()[0];
                                                if (track && typeof track.applyConstraints === 'function') {
                                                    track.applyConstraints({ advanced: [{ torch: next } as any] }).catch(() => {});
                                                }
                                            } catch {}
                                        }}
                                        className={`flex ${barBtnTextPos === 'top' ? 'flex-col-reverse' : 'flex-col'} items-center justify-center cursor-pointer transition-transform active:scale-95 select-none -translate-x-2`}
                                    >
                                        <div className="w-7 h-7 flex items-center justify-center" style={barBtnStyle}>
                                            {cameraFlashOn ? (
                                                <Zap size={20} style={{ ...barBtnIconStyle, color: '#facc15' }} strokeWidth={2} />
                                            ) : (
                                                <ZapOff size={20} style={barBtnIconStyle} strokeWidth={1.8} />
                                            )}
                                        </div>
                                        {barBtnShowText && (
                                            <span className={`text-[7.5px] font-bold tracking-tight ${barBtnTextPos === 'top' ? 'mb-0.5' : 'mt-0.5'}`} style={barBtnLabelStyle}>
                                                Flash
                                            </span>
                                        )}
                                    </div>

                                    {/* 7. Zoom */}
                                    <div
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setShowZoomMenu((prev) => !prev);
                                        }}
                                        className={`relative flex ${barBtnTextPos === 'top' ? 'flex-col-reverse' : 'flex-col'} items-center justify-center cursor-pointer transition-transform active:scale-95 select-none`}
                                    >
                                        {showZoomMenu && (
                                            <div
                                                onClick={(e) => e.stopPropagation()}
                                                className="absolute bottom-12 right-0 flex flex-col gap-1 p-1.5 rounded-xl bg-black/80 backdrop-blur-md border border-white/20 shadow-xl z-50"
                                            >
                                                {[1, 1.5, 2, 3].map((z) => (
                                                    <button
                                                        key={z}
                                                        type="button"
                                                        onClick={() => {
                                                            setCameraZoom(z);
                                                            setShowZoomMenu(false);
                                                            try {
                                                                const stream = cameraVideoRef.current?.srcObject as MediaStream | null;
                                                                const track = stream?.getVideoTracks?.()[0];
                                                                if (track && typeof track.applyConstraints === 'function') {
                                                                    track.applyConstraints({ advanced: [{ zoom: z } as any] }).catch(() => {});
                                                                }
                                                            } catch {}
                                                        }}
                                                        className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition cursor-pointer ${
                                                            cameraZoom === z ? 'bg-white text-black' : 'text-white hover:bg-white/15'
                                                        }`}
                                                    >
                                                        {z}x
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        <div className="w-7 h-7 flex items-center justify-center" style={barBtnStyle}>
                                            <ZoomIn size={20} style={barBtnIconStyle} strokeWidth={1.8} />
                                        </div>
                                        {barBtnShowText && (
                                            <span className={`text-[7.5px] font-bold tracking-tight ${barBtnTextPos === 'top' ? 'mb-0.5' : 'mt-0.5'}`} style={barBtnLabelStyle}>
                                                Zoom
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    );
                })()}

                {/* ===== VISTA COMPARTIR (MODAL SOBRE CÁMARA / GALERÍA) ===== */}
                {(previewView === "share" || sharePhotoOverride !== null) && (() => {
                    const accentBg = settings.button_bg_color || settings.global_button_bg || "#6366F1";
                    const textFont = settings.global_text_font_family || "Inter";
                    const titleFont = settings.welcome_title_font_family || settings.global_title_font_family || "Inter";

                    return (
                    <div className="absolute inset-0 z-30 flex flex-col justify-center p-2.5 overflow-hidden">
                        {/* Fondo simulado detrás del modal (solo en preview cuando no hay cámara detrás) */}
                        {!onNavigate && (
                            <div
                                className="absolute inset-0 bg-cover bg-center"
                                style={{
                                    backgroundColor: "#111",
                                    backgroundImage: "linear-gradient(180deg, #131038 0%, #1c1566 40%, #2b1bd7 100%)",
                                }}
                            />
                        )}
                        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

                        {/* Modal de Compartir */}
                        <div
                            className="relative z-20 w-full h-[88%] max-h-[92%] flex flex-col overflow-hidden border border-white/20 shadow-2xl"
                            style={{
                                ...getContainerStyles(),
                                borderRadius: "20px",
                            }}
                        >
                            {/* 1. Arriba: Foto tomada (con pinch-to-zoom táctil de 2 dedos) */}
                            <div
                                className="relative w-full flex-1 min-h-[280px] overflow-hidden bg-black touch-none"
                                onTouchStart={(e) => {
                                    if (e.touches.length === 2) {
                                        const dx = e.touches[0].clientX - e.touches[1].clientX;
                                        const dy = e.touches[0].clientY - e.touches[1].clientY;
                                        pinchStartDistRef.current = Math.hypot(dx, dy);
                                        pinchStartScaleRef.current = sharePhotoScale;
                                    }
                                }}
                                onTouchMove={(e) => {
                                    if (e.touches.length === 2 && pinchStartDistRef.current) {
                                        e.preventDefault();
                                        const dx = e.touches[0].clientX - e.touches[1].clientX;
                                        const dy = e.touches[0].clientY - e.touches[1].clientY;
                                        const dist = Math.hypot(dx, dy);
                                        const nextScale = Math.min(4, Math.max(1, pinchStartScaleRef.current * (dist / pinchStartDistRef.current)));
                                        setSharePhotoScale(nextScale);
                                    }
                                }}
                                onTouchEnd={() => {
                                    pinchStartDistRef.current = null;
                                }}
                            >
                                <img
                                    src={sharePhotoOverride?.img || "/images/global-bg-vertical.jpg"}
                                    alt="Foto tomada"
                                    style={{
                                        transform: `scale(${sharePhotoScale})`,
                                        transition: pinchStartDistRef.current ? 'none' : 'transform 150ms ease-out',
                                    }}
                                    className="w-full h-full object-cover origin-center"
                                />
                                {sharePhotoOverride && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSharePhotoOverride(null);
                                            if (previewView === 'share') onNavigate?.('camera');
                                        }}
                                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center text-xs font-bold backdrop-blur-sm cursor-pointer z-30"
                                        title="Volver a Galería"
                                    >
                                        ✕
                                    </button>
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25 pointer-events-none" />
                                <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/50 backdrop-blur-md border border-white/20 flex items-center justify-center text-white text-[10px] font-bold cursor-pointer">
                                    ✕
                                </div>
                            </div>

                            {/* 2. Debajo: Comentarios + Escribir comentario (oculto si es foto recién tomada sin publicar) */}
                            {!(sharePhotoOverride as any)?.isNewCapture && (
                            <div
                                className="flex-1 flex flex-col gap-1.5 p-2.5 overflow-hidden"
                                style={{ fontFamily: textFont }}
                            >
                                <span
                                    className="text-[9px] font-extrabold uppercase tracking-wider text-white/80"
                                    style={{ fontFamily: titleFont }}
                                >
                                    Comentarios
                                </span>

                                {/* Lista de comentarios de muestra */}
                                <div className="flex-1 space-y-1 overflow-y-auto pr-0.5 text-[8px] text-white/85">
                                    <div className="px-2 py-1 rounded-lg bg-white/10 border border-white/10">
                                        <span className="font-bold text-white">Ana:</span> ¡Qué gran recuerdo del evento!
                                    </div>
                                    <div className="px-2 py-1 rounded-lg bg-white/10 border border-white/10">
                                        <span className="font-bold text-white">Carlos:</span> ¡Súper foto!
                                    </div>
                                </div>

                                {/* Campo para escribir comentario */}
                                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/35 border border-white/15">
                                    <MessageCircle size={11} className="text-white/70 shrink-0" />
                                    <span className="text-[8px] text-white/65 truncate">
                                        Escribe un comentario...
                                    </span>
                                </div>
                            </div>
                            )}

                            {/* 3. Abajo: Botones Guardar, Enviar, Compartir (con estilo de Configuración General -> Botones) */}
                            <div className="px-2.5 pb-2.5 pt-1 grid grid-cols-3 gap-1.5 shrink-0">
                                {(() => {
                                    const modalBtnStyle: React.CSSProperties = {
                                        ...defaultButtonStyles(),
                                        fontSize: "8px",
                                    };
                                    return (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const imgSrc = sharePhotoOverride?.img;
                                                    if (imgSrc) {
                                                        const a = document.createElement('a');
                                                        a.href = imgSrc;
                                                        a.download = `foto-${Date.now()}.jpg`;
                                                        a.click();
                                                    }
                                                }}
                                                className="flex items-center justify-center gap-1 py-1.5 px-1 cursor-pointer active:scale-95 transition-transform"
                                                style={modalBtnStyle}
                                            >
                                                <Download size={10} />
                                                <span>Guardar</span>
                                            </button>
                                            <button
                                                type="button"
                                                className="flex items-center justify-center gap-1 py-1.5 px-1 font-extrabold cursor-pointer active:scale-95 transition-transform"
                                                style={modalBtnStyle}
                                            >
                                                <Send size={10} />
                                                <span>Enviar</span>
                                            </button>
                                            <button
                                                type="button"
                                                className="flex items-center justify-center gap-1 py-1.5 px-1 cursor-pointer active:scale-95 transition-transform"
                                                style={modalBtnStyle}
                                            >
                                                <Share2 size={10} />
                                                <span>Compartir</span>
                                            </button>
                                        </>
                                    );
                                })()}
                            </div>
                        </div>
                    </div>
                    );
                })()}

                {/* ===== VISTA GALERÍA ===== */}
                {previewView === "gallery" && (() => {
                    const eventCfg = getLogoConfig('event', 'gallery');
                    const partnerCfg = getLogoConfig('partner', 'gallery');

                    const barUseMedia = settings.bar_use_media ?? true;
                    const rawBarImg = barUseMedia ? (settings.bar_image_url || '') : '';
                    const barMediaUrl = rawBarImg
                        ? (String(rawBarImg).startsWith('data:') || String(rawBarImg).startsWith('http') || String(rawBarImg).startsWith('/')
                            ? rawBarImg
                            : `/storage/${rawBarImg}`)
                        : '';
                    const barBgType = settings.bar_bg_type || 'color';
                    const isBarVideo = !!barMediaUrl && (barBgType === 'video' || String(barMediaUrl).startsWith('data:video') || /\.(mp4|webm|ogg|mov)$/i.test(String(barMediaUrl)));
                    const isBarImage = !!barMediaUrl && !isBarVideo;
                    const barIsGlass = settings.bar_glass_enabled ?? false;
                    const barBgColor = settings.bar_bg_color || '#ffffff';
                    const barBgOpacity = settings.bar_bg_opacity ?? 100;
                    const barBorderRadius = settings.bar_border_radius ?? 8;
                    const barBorderWidth = settings.bar_border_width ?? 0;
                    const barBorderStyle = settings.bar_border_style || 'solid';
                    const barBorderColor = settings.bar_border_color || '#E07A5F';
                    const barShadowBlur = settings.bar_shadow_blur ?? 0;
                    const barShadowColor = settings.bar_shadow_color || 'rgba(0,0,0,0.08)';
                    const barShadowX = settings.bar_shadow_offset_x ?? 0;
                    const barShadowY = settings.bar_shadow_offset_y ?? -4;
                    const hasCustomShadow =
                        settings.bar_shadow_blur !== undefined ||
                        settings.bar_shadow_offset_x !== undefined ||
                        settings.bar_shadow_offset_y !== undefined;
                    const barGradientCss = barBgType === 'gradient' && settings.bar_gradient_data
                        ? activeGenerateGradient(settings.bar_gradient_data)
                        : undefined;
                    const barSolidBg = (isBarImage || isBarVideo)
                        ? (barIsGlass ? applyColorOpacity(barBgColor, barBgOpacity, 0.4) : 'transparent')
                        : (barBgType === 'gradient'
                            ? undefined
                            : applyColorOpacity(barBgColor, barBgOpacity, barIsGlass ? 0.4 : 1));

                    const isDarkBar = (() => {
                        if (isBarVideo || isBarImage) return true;
                        const targetColor = barGradientCss
                            ? (barGradientCss.match(/(#[a-fA-F0-9]{3,8}|rgba?\([^)]+\))/)?.[1] || barBgColor)
                            : barBgColor;
                        if (!targetColor || targetColor === 'transparent') return true;
                        const trimmed = targetColor.trim();
                        let r = 255, g = 255, b = 255, a = 1;
                        if (trimmed.startsWith('#')) {
                            let hex = trimmed.slice(1);
                            if (hex.length === 3 || hex.length === 4) hex = hex.split('').map((c: string) => c + c).join('');
                            r = parseInt(hex.slice(0, 2), 16) || 0;
                            g = parseInt(hex.slice(2, 4), 16) || 0;
                            b = parseInt(hex.slice(4, 6), 16) || 0;
                            if (hex.length >= 8) a = (parseInt(hex.slice(6, 8), 16) ?? 255) / 255;
                        } else {
                            const m = trimmed.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
                            if (m) {
                                r = parseFloat(m[1]);
                                g = parseFloat(m[2]);
                                b = parseFloat(m[3]);
                                if (m[4] !== undefined) a = parseFloat(m[4]);
                            }
                        }
                        const effectiveOpacity = a * ((parseFloat(String(barBgOpacity)) || 100) / 100) * (barIsGlass ? 0.4 : 1);
                        if (effectiveOpacity < 0.35) return true;
                        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
                        return luminance < 0.55;
                    })();
                    const dockIconColor = isDarkBar ? '#f8fafc' : '#374151';
                    const dockTextColor = isDarkBar ? '#ffffff' : '#1f2937';
                    const barBtnPrefix = previewButtonState === 'hover' ? 'bar_button_hover' : 'bar_button';
                    const barBtnShowText = settings.bar_button_show_text ?? true;
                    const barBtnTextPos = settings.bar_button_text_position || 'bottom';
                    const barBtnActiveIconColor = settings[`${barBtnPrefix}_icon_color`] || settings.bar_button_icon_color || dockIconColor;
                    const barBtnIconStrokeActive = settings[`${barBtnPrefix}_icon_stroke_active`] ?? settings.bar_button_icon_stroke_active;
                    const barBtnIconStrokeColor = settings[`${barBtnPrefix}_icon_stroke_color`] || settings.bar_button_icon_stroke_color || '#000000';
                    const barBtnIconStrokeWidth = settings[`${barBtnPrefix}_icon_stroke_width`] || settings.bar_button_icon_stroke_width || '1';
                    const barBtnIconShadowActive = settings[`${barBtnPrefix}_icon_shadow_active`] ?? settings.bar_button_icon_shadow_active;
                    const barBtnIconShadowColor = settings[`${barBtnPrefix}_icon_shadow_color`] || settings.bar_button_icon_shadow_color || '#000000';
                    const barBtnIconShadowBlur = settings[`${barBtnPrefix}_icon_shadow_blur`] || settings.bar_button_icon_shadow_blur || '4';
                    const barBtnIconFilter = [
                        barBtnIconStrokeActive ? `drop-shadow(0 0 ${barBtnIconStrokeWidth}px ${barBtnIconStrokeColor})` : '',
                        barBtnIconShadowActive ? `drop-shadow(0 0 ${barBtnIconShadowBlur}px ${barBtnIconShadowColor})` : '',
                    ]
                        .filter(Boolean)
                        .join(' ') || undefined;
                    const barBtnIconStyle: React.CSSProperties = {
                        color: barBtnActiveIconColor,
                        filter: barBtnIconFilter,
                    };
                    const barBtnStrokeActive = settings[`${barBtnPrefix}_stroke_active`] ?? settings.bar_button_stroke_active;
                    const barBtnStrokeColor = settings[`${barBtnPrefix}_stroke_color`] || settings.bar_button_stroke_color || '#000000';
                    const barBtnStrokeWidth = settings[`${barBtnPrefix}_stroke_width`] || settings.bar_button_stroke_width || '1';
                    const barBtnTextAboveBorder = settings[`${barBtnPrefix}_text_above_border`] ?? settings.bar_button_text_above_border ?? false;
                    const barBtnShadowActive = settings[`${barBtnPrefix}_shadow_active`] ?? settings.bar_button_shadow_active;
                    const barBtnShadowColor = settings[`${barBtnPrefix}_shadow_color`] || settings.bar_button_shadow_color || '#000000';
                    const barBtnShadowBlur = settings[`${barBtnPrefix}_shadow_blur`] || settings.bar_button_shadow_blur || '4';
                    const barBtnLabelStyle: React.CSSProperties = {
                        color: settings[`${barBtnPrefix}_font_color`] || settings.bar_button_font_color || dockTextColor,
                        fontFamily: settings.bar_button_font_family || undefined,
                        fontSize: settings.bar_button_font_size ? `${settings.bar_button_font_size}px` : undefined,
                        fontWeight: (settings.bar_button_font_weight as any) || undefined,
                        fontStyle: (settings.bar_button_font_style as any) || undefined,
                        textDecoration: settings.bar_button_text_decoration || undefined,
                        WebkitTextStroke: barBtnStrokeActive ? `${barBtnStrokeWidth}px ${barBtnStrokeColor}` : undefined,
                        paintOrder: barBtnTextAboveBorder ? 'stroke fill' : undefined,
                        textShadow: barBtnShadowActive ? `0 0 ${barBtnShadowBlur}px ${barBtnShadowColor}` : undefined,
                    };
                    const hasBarBtnStyle =
                        settings[`${barBtnPrefix}_bg_color`] !== undefined ||
                        settings[`${barBtnPrefix}_gradient_data`] !== undefined ||
                        settings[`${barBtnPrefix}_border_width`] > 0 ||
                        settings[`${barBtnPrefix}_shadow_blur`] > 0;
                    const barBtnStyle: React.CSSProperties = hasBarBtnStyle
                        ? {
                              backgroundColor:
                                  settings[`${barBtnPrefix}_bg_type`] === 'gradient'
                                      ? 'transparent'
                                      : applyColorOpacity(
                                            settings[`${barBtnPrefix}_bg_color`] || settings.bar_button_bg_color || 'transparent',
                                            settings[`${barBtnPrefix}_bg_opacity`] ?? 100
                                        ),
                              backgroundImage:
                                  settings[`${barBtnPrefix}_bg_type`] === 'gradient' && settings[`${barBtnPrefix}_gradient_data`]
                                      ? activeGenerateGradient(settings[`${barBtnPrefix}_gradient_data`])
                                      : undefined,
                              borderRadius: `${settings[`${barBtnPrefix}_border_radius`] ?? settings.bar_button_border_radius ?? 10}px`,
                              borderWidth:
                                  (settings[`${barBtnPrefix}_border_width`] ?? 0) > 0 &&
                                  (settings[`${barBtnPrefix}_border_style`] || 'solid') !== 'none'
                                      ? `${settings[`${barBtnPrefix}_border_width`]}px`
                                      : undefined,
                              borderStyle:
                                  (settings[`${barBtnPrefix}_border_width`] ?? 0) > 0 &&
                                  (settings[`${barBtnPrefix}_border_style`] || 'solid') !== 'none'
                                      ? settings[`${barBtnPrefix}_border_style`] || 'solid'
                                      : undefined,
                              borderColor:
                                  (settings[`${barBtnPrefix}_border_width`] ?? 0) > 0
                                      ? settings[`${barBtnPrefix}_border_color`] || '#E07A5F'
                                      : undefined,
                              boxShadow:
                                  (settings[`${barBtnPrefix}_shadow_blur`] ?? 0) > 0 ||
                                  (settings[`${barBtnPrefix}_shadow_offset_x`] ?? 0) !== 0 ||
                                  (settings[`${barBtnPrefix}_shadow_offset_y`] ?? 0) !== 0
                                      ? `${settings[`${barBtnPrefix}_shadow_offset_x`] ?? 0}px ${settings[`${barBtnPrefix}_shadow_offset_y`] ?? 0}px ${settings[`${barBtnPrefix}_shadow_blur`] ?? 0}px ${settings[`${barBtnPrefix}_shadow_color`] || '#000000'}`
                                      : undefined,
                              backdropFilter: settings[`${barBtnPrefix}_glass_enabled`] ? 'blur(8px)' : undefined,
                          }
                        : {};

                    const isRectLogo = galleryLogoRatio > 1.25;
                    const gSize = Number(settings.event_logo_gallery_size ?? settings.event_logo_welcome_size ?? settings.event_logo_size ?? 50) || 50;
                    const gUnit = settings.event_logo_gallery_unit ?? settings.event_logo_welcome_unit ?? settings.event_logo_unit ?? 'px';
                    const effectiveLogoH = gUnit === '%' ? 50 : gSize;
                    const effectiveLogoW = gUnit === '%'
                        ? Math.min(140, Math.max(60, Math.round(280 * (gSize / 100))))
                        : (isRectLogo ? Math.round(effectiveLogoH * Math.min(galleryLogoRatio, 1.75)) : effectiveLogoH);

                    const barGapX = Number(settings.event_logo_gallery_bar_gap_x ?? settings.event_logo_gallery_bar_gap ?? 6) - 12;
                    const barGapY = Number(settings.event_logo_gallery_bar_gap_y ?? settings.event_logo_gallery_bar_gap ?? 6) - 12;
                    const mTop = Number(settings.event_logo_gallery_margin_top ?? settings.event_logo_welcome_margin_top ?? 0) || 0;
                    const mBottom = Number(settings.event_logo_gallery_margin_bottom ?? settings.event_logo_welcome_margin_bottom ?? 0) || 0;
                    const logoOffsetY = mTop - mBottom;
                    const visibleLogoH = isRectLogo ? Math.round(effectiveLogoW / Math.max(galleryLogoRatio, 1.25)) : effectiveLogoH;
                    const localLogoBottom = 3 + logoOffsetY + Math.round((effectiveLogoH + visibleLogoH) / 2) - 28;
                    const rectDepth = Math.min(48, Math.max(2, localLogoBottom + barGapY));
                    const sideSpan = Math.max(4, Math.min(36, Number(settings.event_logo_gallery_bar_curve_radius ?? 18)));
                    const scoopW = isRectLogo
                        ? Math.max(56, Math.min(240, effectiveLogoW + sideSpan * 2 + barGapX * 2))
                        : Math.max(56, Math.min(200, effectiveLogoW + 12 + barGapX * 2));
                    const scoopRx = Math.round((scoopW - 28) / 2);
                    const scoopRy = Math.min(48, Math.max(4, localLogoBottom + barGapY));
                    const scoopHalf = scoopW / 2;
                    const wingMaskWidth = `calc(50% - ${scoopHalf - 0.5}px)`;
                    const logoBoxWidth = effectiveLogoW;
                    const scoopPathD = isRectLogo
                        ? `M 0,48 L 0,0 C ${(sideSpan * 0.55).toFixed(1)},0 ${(sideSpan * 0.45).toFixed(1)},${rectDepth} ${sideSpan},${rectDepth} L ${scoopW - sideSpan},${rectDepth} C ${(scoopW - sideSpan * 0.45).toFixed(1)},${rectDepth} ${(scoopW - sideSpan * 0.55).toFixed(1)},0 ${scoopW},0 L ${scoopW},48 Z`
                        : `M 0,48 L 0,0 L 4.3,0 A 11,11 0 0,1 15.0,8.4 A ${scoopRx},${scoopRy} 0 0,0 ${scoopW - 15.0},8.4 A 11,11 0 0,1 ${scoopW - 4.3},0 L ${scoopW},0 L ${scoopW},48 Z`;
                    const scoopBorderD = isRectLogo
                        ? `M 0,0 C ${(sideSpan * 0.55).toFixed(1)},0 ${(sideSpan * 0.45).toFixed(1)},${rectDepth} ${sideSpan},${rectDepth} L ${scoopW - sideSpan},${rectDepth} C ${(scoopW - sideSpan * 0.45).toFixed(1)},${rectDepth} ${(scoopW - sideSpan * 0.55).toFixed(1)},0 ${scoopW},0`
                        : `M 0,0 L 4.3,0 A 11,11 0 0,1 15.0,8.4 A ${scoopRx},${scoopRy} 0 0,0 ${scoopW - 15.0},8.4 A 11,11 0 0,1 ${scoopW - 4.3},0 L ${scoopW},0`;

                    const scoopMaskSvg = `
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${scoopW} 48" width="${scoopW}" height="48">
                            <path d="${scoopPathD}" fill="white" />
                        </svg>
                    `.trim().replace(/\n/g, '').replace(/\s+/g, ' ');
                    const scoopMaskUrl = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(scoopMaskSvg)}")`;
                    const wingMask = 'linear-gradient(white, white)';
                    const dockCombinedMask = `${scoopMaskUrl}, ${wingMask}, ${wingMask}`;

                    return (
                    <div className="absolute inset-0 z-30 flex flex-col bg-gray-900 overflow-hidden" style={brandingStyles}>
                        {/* Logo Partner en Galería (el logo del evento va en la barra inferior) */}
                        {partnerCfg.show && (
                            <img
                                src={partnerCfg.logoUrl!}
                                alt="Logo Partner"
                                style={partnerCfg.style}
                                className="drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]"
                            />
                        )}

                        <div className="flex-1 w-full px-2.5 overflow-hidden flex flex-col relative z-0 pt-3">
                            {settings.gallery_title && (
                                <div className="flex items-center justify-between px-1 pb-2 shrink-0">
                                    <span className="text-[11px] font-extrabold tracking-tight text-white/95 drop-shadow-sm truncate">
                                        {settings.gallery_title}
                                    </span>
                                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white/15 text-white/90 backdrop-blur-sm">
                                        6 fotos
                                    </span>
                                </div>
                            )}

                            {(() => {
                                const samplePhotos = [
                                    { id: 1, user: 'acastropc', time: 'Hace 2m', likes: 12, img: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=500&q=80', grad: 'from-rose-500/80 to-orange-500/80' },
                                    { id: 2, user: 'mariag', time: 'Hace 5m', likes: 8, img: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=500&q=80', grad: 'from-amber-500/80 to-pink-500/80' },
                                    { id: 3, user: 'carlos_v', time: 'Hace 9m', likes: 15, img: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=500&q=80', grad: 'from-indigo-500/80 to-purple-500/80' },
                                    { id: 4, user: 'sofia.r', time: 'Hace 14m', likes: 6, img: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&q=80', grad: 'from-emerald-500/80 to-teal-500/80' },
                                    { id: 5, user: 'daniel_m', time: 'Hace 21m', likes: 19, img: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=500&q=80', grad: 'from-sky-500/80 to-blue-600/80' },
                                    { id: 6, user: 'lucia.p', time: 'Hace 30m', likes: 4, img: 'https://images.unsplash.com/photo-1527529482837-4698179dc6ce?w=500&q=80', grad: 'from-fuchsia-500/80 to-rose-500/80' },
                                ];

                                if (galleryViewMode === 'slider') {
                                    return (
                                        <div
                                            className="flex items-center gap-3 flex-1 min-h-0 pb-3 overflow-x-auto snap-x snap-mandatory no-scrollbar px-0.5 cursor-grab active:cursor-grabbing select-none"
                                            onMouseDown={(e) => {
                                                const el = e.currentTarget;
                                                el.dataset.dragging = '1';
                                                el.dataset.moved = '0';
                                                el.dataset.startX = String(e.pageX - el.offsetLeft);
                                                el.dataset.scrollLeft = String(el.scrollLeft);
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.dataset.dragging = '0';
                                            }}
                                            onMouseUp={(e) => {
                                                e.currentTarget.dataset.dragging = '0';
                                            }}
                                            onMouseMove={(e) => {
                                                const el = e.currentTarget;
                                                if (el.dataset.dragging !== '1') return;
                                                e.preventDefault();
                                                const x = e.pageX - el.offsetLeft;
                                                const walk = (x - Number(el.dataset.startX || 0)) * 1.4;
                                                if (Math.abs(walk) > 4) el.dataset.moved = '1';
                                                el.scrollLeft = Number(el.dataset.scrollLeft || 0) - walk;
                                            }}
                                        >
                                            {samplePhotos.map((p) => (
                                                <div
                                                    key={p.id}
                                                    onClick={(e) => {
                                                        if (e.currentTarget.parentElement?.dataset.moved === '1') return;
                                                        setSharePhotoOverride(p);
                                                    }}
                                                    className="shrink-0 w-[86%] h-[92%] rounded-2xl overflow-hidden relative shadow-2xl snap-center border border-white/15 cursor-pointer"
                                                    style={{ backgroundColor: settings.gallery_card_bg_color || '#1f1f23' }}
                                                >
                                                    <div className={`absolute inset-0 bg-gradient-to-br ${p.grad}`} />
                                                    <img
                                                        src={p.img}
                                                        alt={p.user}
                                                        draggable={false}
                                                        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                                                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                                                    />
                                                    <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-end justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="text-[10px] font-extrabold text-white tracking-wide truncate">@{p.user}</p>
                                                            <p className="text-[8px] text-white/70 font-medium">{p.time}</p>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 shrink-0">
                                                            <div className="h-6 px-2 rounded-full bg-white/15 backdrop-blur-md flex items-center gap-1 text-white">
                                                                <Heart size={10} className="fill-rose-500 text-rose-500" />
                                                                <span className="text-[9px] font-bold">{p.likes}</span>
                                                            </div>
                                                            <div className="w-6 h-6 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center text-white">
                                                                <MessageCircle size={10} />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    );
                                }

                                return (
                                    <div className="grid grid-cols-2 gap-2 flex-1 min-h-0 overflow-y-auto no-scrollbar pb-4 content-start">
                                        {samplePhotos.map((p) => (
                                            <div
                                                key={p.id}
                                                onClick={() => setSharePhotoOverride(p)}
                                                className="rounded-xl overflow-hidden relative shadow-md border border-white/10 aspect-[4/5] cursor-pointer hover:brightness-110 transition"
                                                style={{ backgroundColor: settings.gallery_card_bg_color || '#1f1f23' }}
                                            >
                                                <div className={`absolute inset-0 bg-gradient-to-br ${p.grad}`} />
                                                <img
                                                    src={p.img}
                                                    alt={p.user}
                                                    className="absolute inset-0 w-full h-full object-cover"
                                                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                                                />
                                                <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-black/45 backdrop-blur-sm flex items-center gap-1">
                                                    <Heart size={8} className="fill-rose-500 text-rose-500" />
                                                    <span className="text-[8px] font-bold text-white">{p.likes}</span>
                                                </div>
                                                <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 via-black/35 to-transparent">
                                                    <span className="text-[8px] font-bold text-white tracking-wide block truncate">@{p.user}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                );
                            })()}
                        </div>

                        {/* Barra inferior estilo cámara con el logo del evento en el círculo central */}
                        <div
                            onClick={() => onSelectElement?.('fondos', 'barra')}
                            className="w-full relative z-40 h-[76px] shrink-0 cursor-pointer"
                            title="Clic para editar barra inferior de galería"
                        >
                            {/* Fondo unificado con muesca central y sombra */}
                            <div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                    filter: hasCustomShadow
                                        ? `drop-shadow(${barShadowX}px ${barShadowY}px ${barShadowBlur}px ${barShadowColor})`
                                        : 'drop-shadow(0 -4px 12px rgba(0,0,0,0.08))',
                                }}
                            >
                                <div
                                    className={`absolute inset-x-0 bottom-0 top-[28px] overflow-hidden ${barIsGlass ? 'backdrop-blur-md' : ''}`}
                                    style={{
                                        borderTopLeftRadius: `${barBorderRadius}px`,
                                        borderTopRightRadius: `${barBorderRadius}px`,
                                        backgroundColor: !(isBarImage || isBarVideo) ? (barSolidBg || '#ffffff') : undefined,
                                        backgroundImage: !isBarVideo && !isBarImage ? barGradientCss : undefined,
                                        maskImage: dockCombinedMask,
                                        WebkitMaskImage: dockCombinedMask,
                                        maskPosition: 'center top, left top, right top',
                                        WebkitMaskPosition: 'center top, left top, right top',
                                        maskSize: `${scoopW}px 48px, ${wingMaskWidth} 48px, ${wingMaskWidth} 48px`,
                                        WebkitMaskSize: `${scoopW}px 48px, ${wingMaskWidth} 48px, ${wingMaskWidth} 48px`,
                                        maskRepeat: 'no-repeat',
                                        WebkitMaskRepeat: 'no-repeat',
                                    }}
                                >
                                    {isBarVideo ? (
                                        <video
                                            key={barMediaUrl}
                                            src={barMediaUrl}
                                            autoPlay
                                            loop
                                            muted
                                            playsInline
                                            disablePictureInPicture
                                            className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${settings.bar_video_rotate ? 'scale-[2.2] rotate-90' : ''}`}
                                        />
                                    ) : isBarImage ? (
                                        <div
                                            className="absolute inset-0 w-full h-full bg-cover bg-center pointer-events-none"
                                            style={{ backgroundImage: `url(${barMediaUrl})` }}
                                        />
                                    ) : null}

                                    {(isBarImage || isBarVideo) && barIsGlass && (
                                        <div
                                            className="absolute inset-0 w-full h-full pointer-events-none backdrop-blur-md"
                                            style={{ backgroundColor: barSolidBg }}
                                        />
                                    )}
                                </div>

                                {barBorderWidth > 0 && barBorderStyle !== 'none' && (
                                    <>
                                        <div
                                            className="absolute left-0 bottom-0 pointer-events-none"
                                            style={{
                                                right: `calc(50% + ${scoopHalf}px)`,
                                                top: `${28 - barBorderWidth / 2}px`,
                                                borderTopWidth: `${barBorderWidth}px`,
                                                borderTopStyle: barBorderStyle as any,
                                                borderTopColor: barBorderColor,
                                                borderTopLeftRadius: `${barBorderRadius + barBorderWidth / 2}px`,
                                            }}
                                        />
                                        <svg
                                            viewBox={`0 0 ${scoopW} 48`}
                                            className="absolute left-1/2 -translate-x-1/2 top-[28px] h-[48px] pointer-events-none overflow-visible"
                                            style={{ width: `${scoopW}px` }}
                                        >
                                            <path
                                                d={scoopBorderD}
                                                fill="none"
                                                stroke={barBorderColor}
                                                strokeWidth={barBorderWidth}
                                                strokeLinecap="butt"
                                                strokeDasharray={
                                                    barBorderStyle === 'dashed'
                                                        ? '4,3'
                                                        : barBorderStyle === 'dotted'
                                                        ? '1.5,2.5'
                                                        : undefined
                                                }
                                            />
                                        </svg>
                                        <div
                                            className="absolute right-0 bottom-0 pointer-events-none"
                                            style={{
                                                left: `calc(50% + ${scoopHalf}px)`,
                                                top: `${28 - barBorderWidth / 2}px`,
                                                borderTopWidth: `${barBorderWidth}px`,
                                                borderTopStyle: barBorderStyle as any,
                                                borderTopColor: barBorderColor,
                                                borderTopRightRadius: `${barBorderRadius + barBorderWidth / 2}px`,
                                            }}
                                        />
                                    </>
                                )}
                            </div>

                            {/* Logo del evento flotante en la muesca central (sin circunferencia, respetando Mostrar, Tamaño, Alineación y Márgenes) */}
                            {eventCfg.show && (() => {
                                const mTop = Number(settings.event_logo_gallery_margin_top ?? settings.event_logo_welcome_margin_top ?? 0) || 0;
                                const mBottom = Number(settings.event_logo_gallery_margin_bottom ?? settings.event_logo_welcome_margin_bottom ?? 0) || 0;
                                const mLeft = Number(settings.event_logo_gallery_margin_left ?? settings.event_logo_welcome_margin_left ?? 0) || 0;
                                const mRight = Number(settings.event_logo_gallery_margin_right ?? settings.event_logo_welcome_margin_right ?? 0) || 0;
                                const hPos = settings.event_logo_gallery_position_h ?? settings.event_logo_welcome_position_h ?? 'center';
                                const baseX = hPos === 'left' ? '-80%' : hPos === 'right' ? '-20%' : '-50%';
                                const gSize = Number(settings.event_logo_gallery_size ?? settings.event_logo_welcome_size ?? settings.event_logo_size ?? 50) || 50;
                                const gUnit = settings.event_logo_gallery_unit ?? settings.event_logo_welcome_unit ?? settings.event_logo_unit ?? 'px';
                                const boxStyle: React.CSSProperties =
                                    gUnit === '%'
                                        ? { width: `${Math.min(Math.max(gSize, 10), 100)}%`, maxHeight: '70px' }
                                        : { width: isRectLogo ? `${Math.round(gSize * Math.min(galleryLogoRatio, 1.75))}px` : `${gSize}px`, height: `${gSize}px` };

                                return (
                            <div
                                className="absolute left-1/2 z-50 flex flex-col items-center justify-center select-none"
                                style={{
                                    top: "3px",
                                    ...boxStyle,
                                    transform: `translate(calc(${baseX} + ${mLeft - mRight}px), ${mTop - mBottom}px)`,
                                }}
                            >
                                {eventCfg.logoUrl ? (
                                    <img
                                        src={eventCfg.logoUrl}
                                        alt="Logo Evento"
                                        onLoad={(e) => {
                                            const img = e.currentTarget;
                                            if (img.naturalWidth && img.naturalHeight) {
                                                const ratio = img.naturalWidth / img.naturalHeight;
                                                if (Math.abs(ratio - galleryLogoRatio) > 0.05) {
                                                    setGalleryLogoRatio(ratio);
                                                }
                                            }
                                        }}
                                        className="w-full h-full object-contain drop-shadow-md"
                                    />
                                ) : (
                                    <ImageIcon size={24} className="text-[var(--primary-accent,#4338ca)] drop-shadow-md" />
                                )}
                            </div>
                            );
                            })()}

                            {/* Botones de Galería: solo 2 botones centrados desde el borde hasta el punto medio entre las 2 curvas */}
                            <div className="absolute inset-x-0 bottom-0 top-[28px] z-40 pointer-events-none">
                                <div
                                    className="absolute left-0 inset-y-0 flex items-center justify-center pointer-events-auto"
                                    style={{ width: `calc(50% - ${scoopHalf - (isRectLogo ? sideSpan / 2 : 7.5)}px)` }}
                                >
                                    <div
                                        onClick={() => onNavigate?.('camera')}
                                        className="w-7 h-7 flex items-center justify-center cursor-pointer transition-transform active:scale-95 select-none"
                                        style={barBtnStyle}
                                        title="Regresar"
                                    >
                                        <ArrowLeft size={20} style={barBtnIconStyle} strokeWidth={1.8} />
                                    </div>
                                </div>

                                <div
                                    className="absolute right-0 inset-y-0 flex items-center justify-center pointer-events-auto"
                                    style={{ width: `calc(50% - ${scoopHalf - (isRectLogo ? sideSpan / 2 : 7.5)}px)` }}
                                >
                                    <div
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setGalleryViewMode((m) => (m === 'grid' ? 'slider' : 'grid'));
                                        }}
                                        className="w-7 h-7 flex items-center justify-center cursor-pointer transition-transform active:scale-95 select-none"
                                        style={barBtnStyle}
                                        title={galleryViewMode === 'grid' ? 'Cambiar a Slider horizontal' : 'Cambiar a Grid'}
                                    >
                                        {galleryViewMode === 'grid' ? (
                                            <GalleryHorizontal size={20} style={barBtnIconStyle} strokeWidth={1.8} />
                                        ) : (
                                            <LayoutGrid size={20} style={barBtnIconStyle} strokeWidth={1.8} />
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    );
                })()}
            </div>
        </div>
    );
}
