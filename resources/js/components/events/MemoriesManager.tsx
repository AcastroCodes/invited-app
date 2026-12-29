import { useEffect, useRef, useState } from 'react';
import { Mic, Play, Square, RotateCcw, Send, Volume2, Trash2, Download, Check, Loader2, Sparkles, Save, Image as ImageIcon } from 'lucide-react';
import { ColorPickerPopover } from '../ColorPickerPopover';
import { SliderPicker } from '../SliderPicker';
import { invitationApi } from '../invitations/interactive/lib/apiClient';
import api from '../../lib/api';

interface MemoriesManagerProps {
  eventId: number;
  event?: any;
  activeSubTab?: 'screens' | 'audios' | 'install';
  onSubTabChange?: (tab: 'screens' | 'audios' | 'install') => void;
}

interface MemoryMessage {
  id: number;
  url: string;
  original_name?: string;
  size_bytes?: number;
  duration_sec?: number;
  created_at?: string;
}

export default function MemoriesManager({ eventId, event, activeSubTab, onSubTabChange }: MemoriesManagerProps) {
  const [subTabInternal, setSubTabInternal] = useState<'screens' | 'audios' | 'install'>('screens');
  const [selectedScreen, setSelectedScreen] = useState<'fondo' | 'texto' | 'botones' | 'logo' | 'config'>('fondo');
  const subTab = activeSubTab ?? subTabInternal;
  const setSubTab = (tab: 'screens' | 'audios' | 'install') => {
    setSubTabInternal(tab);
    onSubTabChange?.(tab);
  };
  const [bgMode, setBgMode] = useState<'solid' | 'gradient' | 'image'>('solid');
  const [bgColor, setBgColor] = useState('#0D1117');
  const [bgGradStart, setBgGradStart] = useState('#1A1A2E');
  const [bgGradEnd, setBgGradEnd] = useState('#16213E');
  const [bgGradDir, setBgGradDir] = useState<'vertical' | 'horizontal'>('vertical');
  const [bgImageUrl, setBgImageUrl] = useState<string | null>(null);
  const [bgImageScale, setBgImageScale] = useState<number>(100);
  const [bgImagePosX, setBgImagePosX] = useState<number>(50);
  const [bgImagePosY, setBgImagePosY] = useState<number>(50);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [textTitleColor, setTextTitleColor] = useState('#FFFFFF');
  const [textSubtitleColor, setTextSubtitleColor] = useState('#CBD5E1');
  const [textBodyColor, setTextBodyColor] = useState('#94A3B8');
  const [iconColor, setIconColor] = useState('#E91E63');
  const [waveColor, setWaveColor] = useState('#E91E63');
  const [waveSecondaryColor, setWaveSecondaryColor] = useState('#CBD5E1');
  const [btnState, setBtnState] = useState<'normal' | 'hover'>('normal');
  const [btnColor, setBtnColor] = useState('#E91E63');
  const [btnMode, setBtnMode] = useState<'solid' | 'gradient' | 'image'>('solid');
  const [btnGradStart, setBtnGradStart] = useState('#E91E63');
  const [btnGradEnd, setBtnGradEnd] = useState('#9C27B0');
  const [btnGradDir, setBtnGradDir] = useState<'vertical' | 'horizontal'>('horizontal');
  const [btnImageUrl, setBtnImageUrl] = useState<string | null>(null);
  const [btnHoverColor, setBtnHoverColor] = useState('#C2185B');
  const [btnHoverMode, setBtnHoverMode] = useState<'solid' | 'gradient' | 'image'>('solid');
  const [btnHoverGradStart, setBtnHoverGradStart] = useState('#C2185B');
  const [btnHoverGradEnd, setBtnHoverGradEnd] = useState('#7B1FA2');
  const [btnHoverGradDir, setBtnHoverGradDir] = useState<'vertical' | 'horizontal'>('horizontal');
  const [btnHoverImageUrl, setBtnHoverImageUrl] = useState<string | null>(null);
  const [uploadingBtnBg, setUploadingBtnBg] = useState(false);
  const [btnTextColor, setBtnTextColor] = useState('#FFFFFF');
  const [btnTextHoverColor, setBtnTextHoverColor] = useState('#FFFFFF');
  const [btnSecColor, setBtnSecColor] = useState('#334155');
  const [btnSecBorderColor, setBtnSecBorderColor] = useState('#64748b');
  const [btnSecTextColor, setBtnSecTextColor] = useState('#FFFFFF');
  const [btnSecState, setBtnSecState] = useState<'normal' | 'hover'>('normal');
  const [btnSecMode, setBtnSecMode] = useState<'solid' | 'gradient' | 'image'>('solid');
  const [btnSecGradStart, setBtnSecGradStart] = useState('#334155');
  const [btnSecGradEnd, setBtnSecGradEnd] = useState('#1E293B');
  const [btnSecGradDir, setBtnSecGradDir] = useState<'vertical' | 'horizontal'>('horizontal');
  const [btnSecImageUrl, setBtnSecImageUrl] = useState<string | null>(null);
  const [btnSecHoverColor, setBtnSecHoverColor] = useState('#475569');
  const [btnSecHoverMode, setBtnSecHoverMode] = useState<'solid' | 'gradient' | 'image'>('solid');
  const [btnSecHoverGradStart, setBtnSecHoverGradStart] = useState('#475569');
  const [btnSecHoverGradEnd, setBtnSecHoverGradEnd] = useState('#334155');
  const [btnSecHoverGradDir, setBtnSecHoverGradDir] = useState<'vertical' | 'horizontal'>('horizontal');
  const [btnSecHoverImageUrl, setBtnSecHoverImageUrl] = useState<string | null>(null);
  const [btnBorderEnabled, setBtnBorderEnabled] = useState<boolean>(false);
  const [btnBorderWidth, setBtnBorderWidth] = useState<number>(0);
  const [btnBorderColor, setBtnBorderColor] = useState('#FFFFFF');
  const [btnBorderOpa, setBtnBorderOpa] = useState<number>(100);
  const [btnRadius, setBtnRadius] = useState<number>(12);
  const [btnShadowEnabled, setBtnShadowEnabled] = useState<boolean>(false);
  const [btnShadowColor, setBtnShadowColor] = useState('#E91E63');
  const [btnShadowWidth, setBtnShadowWidth] = useState<number>(12);
  const [btnShadowOpa, setBtnShadowOpa] = useState<number>(40);
  const [btnSecRadius, setBtnSecRadius] = useState<number>(12);
  const [btnSecBorderEnabled, setBtnSecBorderEnabled] = useState<boolean>(true);
  const [btnSecBorderWidth, setBtnSecBorderWidth] = useState<number>(1);
  const [btnSecBorderOpa, setBtnSecBorderOpa] = useState<number>(100);
  const [btnSecShadowEnabled, setBtnSecShadowEnabled] = useState<boolean>(false);
  const [btnSecShadowColor, setBtnSecShadowColor] = useState('#334155');
  const [btnSecShadowWidth, setBtnSecShadowWidth] = useState<number>(12);
  const [btnSecShadowOpa, setBtnSecShadowOpa] = useState<number>(40);
  const [primAcc, setPrimAcc] = useState<{ bg: boolean; border: boolean; shadow: boolean }>({
    bg: true,
    border: false,
    shadow: false,
  });
  const [secAcc, setSecAcc] = useState<{ bg: boolean; border: boolean; shadow: boolean }>({
    bg: true,
    border: false,
    shadow: false,
  });
  const [font, setFont] = useState('modern');
  const [logoScale, setLogoScale] = useState<number>(100);
  const [logoOffsetX, setLogoOffsetX] = useState<number>(0);
  const [logoOffsetY, setLogoOffsetY] = useState<number>(0);
  const [screensaverEnabled, setScreensaverEnabled] = useState<boolean>(false);
  const [screensaverTimeoutSec, setScreensaverTimeoutSec] = useState<number>(30);
  const [sleepEnabled, setSleepEnabled] = useState<boolean>(false);
  const [sleepTimeoutSec, setSleepTimeoutSec] = useState<number>(120);
  const [maxRecordSec, setMaxRecordSec] = useState<number>(240);
  const [voicePromptUrl, setVoicePromptUrl] = useState<string | null>(null);
  const [uploadingVoicePrompt, setUploadingVoicePrompt] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  const [audios, setAudios] = useState<MemoryMessage[]>([]);
  const [loadingAudios, setLoadingAudios] = useState(false);
  const [playingAudioId, setPlayingAudioId] = useState<number | null>(null);
  const audioRefs = useRef<Record<number, HTMLAudioElement | null>>({});

  const previewGridRef = useRef<HTMLDivElement | null>(null);
  const [previewLayout, setPreviewLayout] = useState<{ cols: 2 | 4; scale: number }>({
    cols: 2,
    scale: 0.72,
  });

  useEffect(() => {
    const el = previewGridRef.current;
    if (!el) return;

    const computeLayout = () => {
      const availW = el.clientWidth || 380;
      const rectTop = el.getBoundingClientRect().top;
      const availH = Math.max(380, window.innerHeight - Math.max(0, rectTop) - 12);
      const pad = 24;
      const gap = 12;
      const labelH = 0;

      const scale4W = (availW - pad - gap * 3) / (4 * 240);
      const scale4H = (availH - pad - labelH) / 320;
      const scale4 = Math.min(scale4W, scale4H);

      if (scale4 >= 0.58) {
        setPreviewLayout({
          cols: 4,
          scale: Math.max(0.58, Math.min(1, scale4)),
        });
      } else {
        const scale2W = (availW - pad - gap) / (2 * 240);
        const scale2H = (availH - pad - gap - labelH * 2) / (2 * 320);
        setPreviewLayout({
          cols: 2,
          scale: Math.max(0.5, Math.min(1, Math.min(scale2W, scale2H))),
        });
      }
    };

    computeLayout();
    const ro = new ResizeObserver(computeLayout);
    ro.observe(el);
    window.addEventListener('resize', computeLayout);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', computeLayout);
    };
  }, [subTab]);

  useEffect(() => {
    const ms = event?.mobile_settings || {};
    if (ms.bg_mode) setBgMode(ms.bg_mode);
    if (ms.bg_color) setBgColor(ms.bg_color);
    if (ms.bg_grad_start) setBgGradStart(ms.bg_grad_start);
    if (ms.bg_grad_end) setBgGradEnd(ms.bg_grad_end);
    if (ms.bg_grad_dir) setBgGradDir(ms.bg_grad_dir);
    if (ms.bg_image_url) setBgImageUrl(ms.bg_image_url);
    if (ms.bg_image_scale !== undefined) setBgImageScale(Number(ms.bg_image_scale) || 100);
    if (ms.bg_image_pos_x !== undefined) setBgImagePosX(Number(ms.bg_image_pos_x));
    if (ms.bg_image_pos_y !== undefined) setBgImagePosY(Number(ms.bg_image_pos_y));
    if (ms.text_color) setTextColor(ms.text_color);
    if (ms.text_title_color) setTextTitleColor(ms.text_title_color);
    if (ms.text_subtitle_color) setTextSubtitleColor(ms.text_subtitle_color);
    if (ms.text_body_color) setTextBodyColor(ms.text_body_color);
    if (ms.icon_color) setIconColor(ms.icon_color);
    if (ms.wave_color) setWaveColor(ms.wave_color);
    if (ms.wave_secondary_color) setWaveSecondaryColor(ms.wave_secondary_color);
    if (ms.btn_color) setBtnColor(ms.btn_color);
    if (ms.btn_mode) setBtnMode(ms.btn_mode);
    if (ms.btn_grad_start) setBtnGradStart(ms.btn_grad_start);
    if (ms.btn_grad_end) setBtnGradEnd(ms.btn_grad_end);
    if (ms.btn_grad_dir) setBtnGradDir(ms.btn_grad_dir);
    if (ms.btn_image_url) setBtnImageUrl(ms.btn_image_url);
    if (ms.btn_hover_color) setBtnHoverColor(ms.btn_hover_color);
    if (ms.btn_hover_mode) setBtnHoverMode(ms.btn_hover_mode);
    if (ms.btn_hover_grad_start) setBtnHoverGradStart(ms.btn_hover_grad_start);
    if (ms.btn_hover_grad_end) setBtnHoverGradEnd(ms.btn_hover_grad_end);
    if (ms.btn_hover_grad_dir) setBtnHoverGradDir(ms.btn_hover_grad_dir);
    if (ms.btn_hover_image_url) setBtnHoverImageUrl(ms.btn_hover_image_url);
    if (ms.btn_text_color) setBtnTextColor(ms.btn_text_color);
    if (ms.btn_text_hover_color) setBtnTextHoverColor(ms.btn_text_hover_color);
    if (ms.btn_sec_color) setBtnSecColor(ms.btn_sec_color);
    if (ms.btn_sec_border_color) setBtnSecBorderColor(ms.btn_sec_border_color);
    if (ms.btn_sec_text_color) setBtnSecTextColor(ms.btn_sec_text_color);
    if (ms.btn_border_width !== undefined) setBtnBorderWidth(Number(ms.btn_border_width) || 0);
    if (ms.btn_border_color) setBtnBorderColor(ms.btn_border_color);
    if (ms.btn_border_opa !== undefined) setBtnBorderOpa(Number(ms.btn_border_opa));
    if (ms.btn_radius !== undefined) setBtnRadius(Number(ms.btn_radius));
    if (ms.btn_shadow_enabled !== undefined) setBtnShadowEnabled(Boolean(ms.btn_shadow_enabled));
    if (ms.btn_shadow_color) setBtnShadowColor(ms.btn_shadow_color);
    if (ms.btn_shadow_width !== undefined) setBtnShadowWidth(Number(ms.btn_shadow_width));
    if (ms.btn_shadow_opa !== undefined) setBtnShadowOpa(Number(ms.btn_shadow_opa));
    if (ms.btn_sec_radius !== undefined) setBtnSecRadius(Number(ms.btn_sec_radius));
    if (ms.btn_sec_border_enabled !== undefined) setBtnSecBorderEnabled(Boolean(ms.btn_sec_border_enabled));
    if (ms.btn_sec_border_width !== undefined) setBtnSecBorderWidth(Number(ms.btn_sec_border_width));
    if (ms.btn_sec_border_opa !== undefined) setBtnSecBorderOpa(Number(ms.btn_sec_border_opa));
    if (ms.btn_sec_shadow_enabled !== undefined) setBtnSecShadowEnabled(Boolean(ms.btn_sec_shadow_enabled));
    if (ms.btn_sec_shadow_color) setBtnSecShadowColor(ms.btn_sec_shadow_color);
    if (ms.btn_sec_shadow_width !== undefined) setBtnSecShadowWidth(Number(ms.btn_sec_shadow_width));
    if (ms.btn_sec_shadow_opa !== undefined) setBtnSecShadowOpa(Number(ms.btn_sec_shadow_opa));
    if (ms.font) setFont(ms.font);
    if (ms.logo_scale !== undefined) setLogoScale(Number(ms.logo_scale) || 100);
    if (ms.logo_offset_x !== undefined) setLogoOffsetX(Number(ms.logo_offset_x) || 0);
    if (ms.logo_offset_y !== undefined) setLogoOffsetY(Number(ms.logo_offset_y) || 0);
    if (ms.screensaver_enabled !== undefined) setScreensaverEnabled(Boolean(ms.screensaver_enabled));
    if (ms.screensaver_timeout_sec !== undefined) setScreensaverTimeoutSec(Number(ms.screensaver_timeout_sec) || 30);
    if (ms.sleep_enabled !== undefined) setSleepEnabled(Boolean(ms.sleep_enabled));
    if (ms.sleep_timeout_sec !== undefined) setSleepTimeoutSec(Number(ms.sleep_timeout_sec) || 120);
    if (ms.max_record_sec !== undefined) setMaxRecordSec(Number(ms.max_record_sec) || 240);
    if (ms.voice_prompt_url) setVoicePromptUrl(ms.voice_prompt_url);
  }, [event]);

  const loadAudios = async () => {
    setLoadingAudios(true);
    try {
      const res = await api.get(`/esp/events/${eventId}/messages`);
      setAudios(res.data?.data || []);
    } catch {
      setAudios([]);
    } finally {
      setLoadingAudios(false);
    }
  };

  useEffect(() => {
    if (subTab === 'audios') {
      void loadAudios();
    }
    if (subTab === 'install') {
      const id = 'esp-web-tools-script';
      if (!document.getElementById(id)) {
        const s = document.createElement('script');
        s.id = id;
        s.type = 'module';
        s.src = 'https://unpkg.com/esp-web-tools@10/dist/web/install-button.js?module';
        document.head.appendChild(s);
      }
    }
  }, [subTab, eventId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const nextSettings = {
        ...(event?.mobile_settings || {}),
        bg_mode: bgMode,
        bg_color: bgColor,
        bg_grad_start: bgGradStart,
        bg_grad_end: bgGradEnd,
        bg_grad_dir: bgGradDir,
        bg_image_url: bgImageUrl,
        bg_image_scale: bgImageScale,
        bg_image_pos_x: bgImagePosX,
        bg_image_pos_y: bgImagePosY,
        text_color: textTitleColor || textColor,
        text_title_color: textTitleColor,
        text_subtitle_color: textSubtitleColor,
        text_body_color: textBodyColor,
        icon_color: iconColor,
        wave_color: waveColor,
        wave_secondary_color: waveSecondaryColor,
        btn_color: btnColor,
        btn_mode: btnMode,
        btn_grad_start: btnGradStart,
        btn_grad_end: btnGradEnd,
        btn_grad_dir: btnGradDir,
        btn_image_url: btnImageUrl,
        btn_hover_color: btnHoverColor,
        btn_hover_mode: btnHoverMode,
        btn_hover_grad_start: btnHoverGradStart,
        btn_hover_grad_end: btnHoverGradEnd,
        btn_hover_grad_dir: btnHoverGradDir,
        btn_hover_image_url: btnHoverImageUrl,
        btn_text_color: btnTextColor,
        btn_text_hover_color: btnTextHoverColor,
        btn_sec_color: btnSecColor,
        btn_sec_border_color: btnSecBorderColor,
        btn_sec_text_color: btnSecTextColor,
        btn_border_width: btnBorderWidth,
        btn_border_color: btnBorderColor,
        btn_border_opa: btnBorderOpa,
        btn_radius: btnRadius,
        btn_shadow_enabled: btnShadowEnabled,
        btn_shadow_color: btnShadowColor,
        btn_shadow_width: btnShadowWidth,
        btn_shadow_opa: btnShadowOpa,
        btn_sec_radius: btnSecRadius,
        btn_sec_border_enabled: btnSecBorderEnabled,
        btn_sec_border_width: btnSecBorderWidth,
        btn_sec_border_opa: btnSecBorderOpa,
        btn_sec_shadow_enabled: btnSecShadowEnabled,
        btn_sec_shadow_color: btnSecShadowColor,
        btn_sec_shadow_width: btnSecShadowWidth,
        btn_sec_shadow_opa: btnSecShadowOpa,
        font,
        logo_scale: logoScale,
        logo_offset_x: logoOffsetX,
        logo_offset_y: logoOffsetY,
        screensaver_enabled: screensaverEnabled,
        screensaver_timeout_sec: screensaverTimeoutSec,
        sleep_enabled: sleepEnabled,
        sleep_timeout_sec: sleepTimeoutSec,
        max_record_sec: maxRecordSec,
        voice_prompt_url: voicePromptUrl,
      };
      await api.put(`/events/${eventId}`, { mobile_settings: nextSettings });
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAudio = async (id: number) => {
    if (!confirm('¿Eliminar este audio?')) return;
    try {
      await api.delete(`/esp/events/${eventId}/messages/${id}`);
      setAudios((prev) => prev.filter((a) => a.id !== id));
    } catch {
      // ignore
    }
  };

  const eventName = event?.name || 'Evento';
  const eventLogo = event?.logo_url || (event?.logo ? `/storage/${event.logo}` : null);
  const fontFamily =
    font === 'serif' ? 'Georgia, serif' : font === 'mono' ? 'monospace' : 'system-ui, sans-serif';

  const screenBgStyle: React.CSSProperties =
    bgMode === 'gradient'
      ? {
          backgroundImage: `linear-gradient(${bgGradDir === 'horizontal' ? '90deg' : '180deg'}, ${bgGradStart}, ${bgGradEnd})`,
          color: textColor,
          fontFamily,
        }
      : bgMode === 'image' && bgImageUrl
        ? {
            backgroundColor: bgColor,
            backgroundImage: `url(${bgImageUrl})`,
            backgroundSize: `${bgImageScale}%`,
            backgroundPosition: `${bgImagePosX}% ${bgImagePosY}%`,
            backgroundRepeat: 'no-repeat',
            color: textColor,
            fontFamily,
          }
        : {
            backgroundColor: bgColor,
            color: textColor,
            fontFamily,
          };

  const hexToRgba = (hex: string, opaPct: number) => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return hex;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, opaPct / 100))})`;
  };

  const activeBtnMode = btnState === 'hover' ? btnHoverMode : btnMode;
  const activeBtnColor = btnState === 'hover' ? btnHoverColor : btnColor;
  const activeBtnGradStart = btnState === 'hover' ? btnHoverGradStart : btnGradStart;
  const activeBtnGradEnd = btnState === 'hover' ? btnHoverGradEnd : btnGradEnd;
  const activeBtnGradDir = btnState === 'hover' ? btnHoverGradDir : btnGradDir;
  const activeBtnImageUrl = btnState === 'hover' ? btnHoverImageUrl : btnImageUrl;
  const activeBtnTextColor = btnState === 'hover' ? btnTextHoverColor : btnTextColor;

  const btnBgStyle: React.CSSProperties = {
    ...(activeBtnMode === 'gradient'
      ? {
          backgroundImage: `linear-gradient(${activeBtnGradDir === 'horizontal' ? '90deg' : '180deg'}, ${activeBtnGradStart}, ${activeBtnGradEnd})`,
          color: activeBtnTextColor,
        }
      : activeBtnMode === 'image' && activeBtnImageUrl
        ? {
            backgroundColor: activeBtnColor,
            backgroundImage: `url(${activeBtnImageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            color: activeBtnTextColor,
          }
        : {
            backgroundColor: activeBtnColor,
            color: activeBtnTextColor,
          }),
    borderRadius: `${btnRadius}px`,
    borderWidth: btnBorderEnabled ? `${btnBorderWidth}px` : '0px',
    borderStyle: btnBorderEnabled && btnBorderWidth > 0 ? 'solid' : 'none',
    borderColor: btnBorderEnabled && btnBorderWidth > 0 ? hexToRgba(btnBorderColor, btnBorderOpa) : 'transparent',
    boxShadow: btnShadowEnabled
      ? `0 0 ${btnShadowWidth}px ${hexToRgba(btnShadowColor, btnShadowOpa)}`
      : undefined,
  };

  const activeSecMode = btnSecState === 'hover' ? btnSecHoverMode : btnSecMode;
  const activeSecColor = btnSecState === 'hover' ? btnSecHoverColor : btnSecColor;
  const activeSecGradStart = btnSecState === 'hover' ? btnSecHoverGradStart : btnSecGradStart;
  const activeSecGradEnd = btnSecState === 'hover' ? btnSecHoverGradEnd : btnSecGradEnd;
  const activeSecGradDir = btnSecState === 'hover' ? btnSecHoverGradDir : btnSecGradDir;
  const activeSecImageUrl = btnSecState === 'hover' ? btnSecHoverImageUrl : btnSecImageUrl;

  const secBtnBgStyle: React.CSSProperties = {
    ...(activeSecMode === 'gradient'
      ? {
          backgroundImage: `linear-gradient(${activeSecGradDir === 'horizontal' ? '90deg' : '180deg'}, ${activeSecGradStart}, ${activeSecGradEnd})`,
          color: btnSecTextColor,
        }
      : activeSecMode === 'image' && activeSecImageUrl
        ? {
            backgroundColor: activeSecColor,
            backgroundImage: `url(${activeSecImageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            color: btnSecTextColor,
          }
        : {
            backgroundColor: activeSecColor,
            color: btnSecTextColor,
          }),
    borderRadius: `${btnSecRadius}px`,
    borderWidth: btnSecBorderEnabled ? `${btnSecBorderWidth}px` : '0px',
    borderStyle: btnSecBorderEnabled && btnSecBorderWidth > 0 ? 'solid' : 'none',
    borderColor: btnSecBorderEnabled && btnSecBorderWidth > 0 ? hexToRgba(btnSecBorderColor, btnSecBorderOpa) : 'transparent',
    boxShadow: btnSecShadowEnabled
      ? `0 0 ${btnSecShadowWidth}px ${hexToRgba(btnSecShadowColor, btnSecShadowOpa)}`
      : undefined,
  };

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      {subTab === 'screens' ? (
        <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
          {/* Vista previa inteligente de las 4 pantallas (240x320): 4x1 si caben, si no 2x2 */}
          <div
            ref={previewGridRef}
            className={`grid gap-4 justify-items-center p-4 rounded-xl border ${
              previewLayout.cols === 4 ? 'grid-cols-4' : 'grid-cols-2'
            }`}
            style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
          >
            {/* Pantalla 1: Inicio del Evento */}
            <div className="flex flex-col items-center">
              <div
                className="relative overflow-hidden rounded-xl border-[2px] border-[#30363d] shadow-xl"
                style={{ width: `${Math.round(240 * previewLayout.scale)}px`, height: `${Math.round(320 * previewLayout.scale)}px` }}
              >
              <div
                className="w-[240px] h-[320px] p-4 flex flex-col items-center justify-between absolute top-0 left-0 overflow-hidden"
                style={{ ...screenBgStyle, transform: `scale(${previewLayout.scale})`, transformOrigin: 'top left' }}
              >
                <div
                  className="w-[180px] h-[160px] flex items-center justify-center my-auto"
                  style={{
                    transform: `translate(${logoOffsetX}px, ${logoOffsetY}px) scale(${logoScale / 100})`,
                  }}
                >
                  {eventLogo ? (
                    <img src={eventLogo} alt={eventName} className="max-w-full max-h-full object-contain rounded-lg" />
                  ) : (
                    <Sparkles className="w-10 h-10 opacity-40" />
                  )}
                </div>
                <div
                  className="w-[100px] h-[50px] text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5 shrink-0"
                  style={btnBgStyle}
                >
                  <Mic className="w-4 h-4" />
                  <span>Grabar</span>
                </div>
              </div>
              </div>
            </div>

            {/* Pantalla 2: Cuenta Regresiva (3, 2, 1) */}
            <div className="flex flex-col items-center">
              <div
                className="relative overflow-hidden rounded-xl border-[2px] border-[#30363d] shadow-xl"
                style={{ width: `${Math.round(240 * previewLayout.scale)}px`, height: `${Math.round(320 * previewLayout.scale)}px` }}
              >
              <div
                className="w-[240px] h-[320px] p-4 flex flex-col items-center justify-center absolute top-0 left-0 overflow-hidden"
                style={{ ...screenBgStyle, transform: `scale(${previewLayout.scale})`, transformOrigin: 'top left' }}
              >
                <div className="relative w-[156px] h-[156px] flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="52"
                      fill="none"
                      stroke={waveSecondaryColor}
                      strokeWidth="7"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="52"
                      fill="none"
                      stroke={waveColor}
                      strokeWidth="7"
                      strokeDasharray="326.73"
                      strokeDashoffset="81.68"
                    />
                  </svg>
                  <span
                    className="absolute text-5xl font-extrabold"
                    style={{ color: textTitleColor }}
                  >
                    3
                  </span>
                </div>
              </div>
              </div>
            </div>

            {/* Pantalla 3: Grabando */}
            <div className="flex flex-col items-center">
              <div
                className="relative overflow-hidden rounded-xl border-[2px] border-[#30363d] shadow-xl"
                style={{ width: `${Math.round(240 * previewLayout.scale)}px`, height: `${Math.round(320 * previewLayout.scale)}px` }}
              >
              <div
                className="w-[240px] h-[320px] p-4 flex flex-col items-center justify-between absolute top-0 left-0 overflow-hidden"
                style={{ ...screenBgStyle, transform: `scale(${previewLayout.scale})`, transformOrigin: 'top left' }}
              >
                <div className="flex items-center gap-2 pt-1">
                  <Mic className="w-4 h-4" style={{ color: iconColor }} />
                  <span className="text-sm font-bold" style={{ color: textSubtitleColor }}>
                    Grabando
                  </span>
                </div>
                <div className="flex items-center gap-1.5 h-16">
                  {[12, 24, 38, 28, 46, 32, 42, 26, 16, 10].map((h, i) => (
                    <span
                      key={i}
                      className="w-2 rounded-full"
                      style={{ height: `${h}px`, backgroundColor: waveColor }}
                    />
                  ))}
                </div>
                <div
                  className="text-3xl font-extrabold tracking-wide font-mono"
                  style={{ color: textTitleColor }}
                >
                  {String(Math.floor(maxRecordSec / 60)).padStart(2, '0')}:{String(maxRecordSec % 60).padStart(2, '0')}
                </div>
                <div
                  className="w-[100px] h-[50px] text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5 shrink-0"
                  style={btnBgStyle}
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>Parar</span>
                </div>
              </div>
              </div>
            </div>

            {/* Pantalla 4: Revisión del mensaje */}
            <div className="flex flex-col items-center">
              <div
                className="relative overflow-hidden rounded-xl border-[2px] border-[#30363d] shadow-xl"
                style={{ width: `${Math.round(240 * previewLayout.scale)}px`, height: `${Math.round(320 * previewLayout.scale)}px` }}
              >
              <div
                className="w-[240px] h-[320px] p-4 flex flex-col items-center justify-between absolute top-0 left-0 overflow-hidden"
                style={{ ...screenBgStyle, transform: `scale(${previewLayout.scale})`, transformOrigin: 'top left' }}
              >
                <span className="text-sm font-bold pt-1 text-center" style={{ color: textTitleColor }}>
                  Revisión del mensaje
                </span>
                <div className="flex items-center gap-1.5 h-14">
                  {[10, 18, 30, 40, 26, 46, 34, 22, 36, 28, 16, 10].map((h, i) => (
                    <span
                      key={i}
                      className="w-2 rounded-full"
                      style={{
                        height: `${h}px`,
                        backgroundColor: i < 5 ? waveColor : waveSecondaryColor,
                      }}
                    />
                  ))}
                </div>
                <div className="w-full flex flex-col items-center gap-2.5">
                  <div
                    className="w-[100px] h-[50px] text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5 shrink-0"
                    style={secBtnBgStyle}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Escuchar</span>
                  </div>
                  <div className="flex gap-2 w-full justify-center">
                    <div
                      className="w-[100px] h-[50px] text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5 shrink-0"
                      style={secBtnBgStyle}
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Regresar</span>
                    </div>
                    <div
                      className="w-[100px] h-[50px] text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5 shrink-0"
                      style={btnBgStyle}
                    >
                      <Save className="w-4 h-4" />
                      <span>Guardar</span>
                    </div>
                  </div>
                </div>
              </div>
              </div>
            </div>
          </div>

          {/* Panel derecho: barra PANTALLA idéntica a PhotoManager + controles */}
          <div className="flex flex-col gap-3 min-w-0">
            <div
              className="px-4 flex items-center justify-between gap-4 text-white shadow-md relative h-9 z-20 overflow-visible rounded-lg shrink-0"
              style={{ backgroundColor: 'var(--primary-accent)' }}
            >
              <div className="flex items-center gap-3 flex-1 overflow-visible">
                <div className="border-r border-white/30 pr-3 py-0.5 shrink-0">
                  <span className="font-black text-sm uppercase tracking-wider">Configuración</span>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto flex-1">
                  {[
                    { id: 'fondo', label: 'Fondo', icon: Sparkles },
                    { id: 'texto', label: 'Texto', icon: Mic },
                    { id: 'botones', label: 'Botones', icon: Square },
                    { id: 'logo', label: 'Logo', icon: ImageIcon },
                    { id: 'config', label: 'Tiempo', icon: Save },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const isActive = selectedScreen === tab.id;
                    const screenBgStyle: React.CSSProperties =
    bgMode === 'gradient'
      ? {
          backgroundImage: `linear-gradient(${bgGradDir === 'horizontal' ? '90deg' : '180deg'}, ${bgGradStart}, ${bgGradEnd})`,
          color: textColor,
          fontFamily,
        }
      : bgMode === 'image' && bgImageUrl
        ? {
            backgroundColor: bgColor,
            backgroundImage: `url(${bgImageUrl})`,
            backgroundSize: `${bgImageScale}%`,
            backgroundPosition: `${bgImagePosX}% ${bgImagePosY}%`,
            backgroundRepeat: 'no-repeat',
            color: textColor,
            fontFamily,
          }
        : {
            backgroundColor: bgColor,
            color: textColor,
            fontFamily,
          };

  const hexToRgba = (hex: string, opaPct: number) => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return hex;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, opaPct / 100))})`;
  };

  const activeBtnMode = btnState === 'hover' ? btnHoverMode : btnMode;
  const activeBtnColor = btnState === 'hover' ? btnHoverColor : btnColor;
  const activeBtnGradStart = btnState === 'hover' ? btnHoverGradStart : btnGradStart;
  const activeBtnGradEnd = btnState === 'hover' ? btnHoverGradEnd : btnGradEnd;
  const activeBtnGradDir = btnState === 'hover' ? btnHoverGradDir : btnGradDir;
  const activeBtnImageUrl = btnState === 'hover' ? btnHoverImageUrl : btnImageUrl;
  const activeBtnTextColor = btnState === 'hover' ? btnTextHoverColor : btnTextColor;

  const btnBgStyle: React.CSSProperties = {
    ...(activeBtnMode === 'gradient'
      ? {
          backgroundImage: `linear-gradient(${activeBtnGradDir === 'horizontal' ? '90deg' : '180deg'}, ${activeBtnGradStart}, ${activeBtnGradEnd})`,
          color: activeBtnTextColor,
        }
      : activeBtnMode === 'image' && activeBtnImageUrl
        ? {
            backgroundColor: activeBtnColor,
            backgroundImage: `url(${activeBtnImageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            color: activeBtnTextColor,
          }
        : {
            backgroundColor: activeBtnColor,
            color: activeBtnTextColor,
          }),
    borderRadius: `${btnRadius}px`,
    borderWidth: btnBorderEnabled ? `${btnBorderWidth}px` : '0px',
    borderStyle: btnBorderEnabled && btnBorderWidth > 0 ? 'solid' : 'none',
    borderColor: btnBorderEnabled && btnBorderWidth > 0 ? hexToRgba(btnBorderColor, btnBorderOpa) : 'transparent',
    boxShadow: btnShadowEnabled
      ? `0 0 ${btnShadowWidth}px ${hexToRgba(btnShadowColor, btnShadowOpa)}`
      : undefined,
  };

  const activeSecMode = btnSecState === 'hover' ? btnSecHoverMode : btnSecMode;
  const activeSecColor = btnSecState === 'hover' ? btnSecHoverColor : btnSecColor;
  const activeSecGradStart = btnSecState === 'hover' ? btnSecHoverGradStart : btnSecGradStart;
  const activeSecGradEnd = btnSecState === 'hover' ? btnSecHoverGradEnd : btnSecGradEnd;
  const activeSecGradDir = btnSecState === 'hover' ? btnSecHoverGradDir : btnSecGradDir;
  const activeSecImageUrl = btnSecState === 'hover' ? btnSecHoverImageUrl : btnSecImageUrl;

  const secBtnBgStyle: React.CSSProperties = {
    ...(activeSecMode === 'gradient'
      ? {
          backgroundImage: `linear-gradient(${activeSecGradDir === 'horizontal' ? '90deg' : '180deg'}, ${activeSecGradStart}, ${activeSecGradEnd})`,
          color: btnSecTextColor,
        }
      : activeSecMode === 'image' && activeSecImageUrl
        ? {
            backgroundColor: activeSecColor,
            backgroundImage: `url(${activeSecImageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            color: btnSecTextColor,
          }
        : {
            backgroundColor: activeSecColor,
            color: btnSecTextColor,
          }),
    borderRadius: `${btnSecRadius}px`,
    borderWidth: btnSecBorderEnabled ? `${btnSecBorderWidth}px` : '0px',
    borderStyle: btnSecBorderEnabled && btnSecBorderWidth > 0 ? 'solid' : 'none',
    borderColor: btnSecBorderEnabled && btnSecBorderWidth > 0 ? hexToRgba(btnSecBorderColor, btnSecBorderOpa) : 'transparent',
    boxShadow: btnSecShadowEnabled
      ? `0 0 ${btnSecShadowWidth}px ${hexToRgba(btnSecShadowColor, btnSecShadowOpa)}`
      : undefined,
  };

  return (
                      <button
                        key={tab.id}
                        type="button"
                        title={tab.label}
                        onClick={() => setSelectedScreen(tab.id as any)}
                        className={`flex items-center gap-1.5 rounded-lg font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-white text-[var(--primary-accent)] shadow-2xl text-xs sm:text-sm px-3.5 py-1.5 -my-1 z-30 scale-105 border-[2.5px]'
                            : 'bg-white/20 text-white hover:bg-white/35 px-2.5 py-1 text-xs'
                        }`}
                        style={isActive ? { borderColor: 'var(--primary-accent)' } : undefined}
                      >
                        <Icon size={isActive ? 15 : 14} />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="shrink-0 flex items-center pl-3 border-l border-white/30">
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className="py-1 px-3.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md bg-white text-[var(--primary-accent)] hover:bg-slate-100 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={savedOk ? { backgroundColor: '#10B981', color: '#ffffff' } : undefined}
                  title="Guardar configuración de Memories"
                >
                  {saving ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Guardando...</span>
                    </>
                  ) : savedOk ? (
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

            <div
              className={
                selectedScreen === 'botones' || selectedScreen === 'texto'
                  ? ''
                  : 'p-4 rounded-xl border space-y-3'
              }
              style={
                selectedScreen === 'botones' || selectedScreen === 'texto'
                  ? undefined
                  : { borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }
              }
            >
              {selectedScreen === 'fondo' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
                    {([
                      { id: 'solid', label: 'Sólido' },
                      { id: 'gradient', label: 'Degradado' },
                      { id: 'image', label: 'Imagen' },
                    ] as const).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setBgMode(m.id)}
                        className="py-1.5 rounded text-[11px] font-semibold cursor-pointer transition-colors"
                        style={{
                          backgroundColor: bgMode === m.id ? 'var(--primary-accent)' : 'transparent',
                          color: bgMode === m.id ? '#ffffff' : 'var(--text-muted)',
                        }}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {bgMode === 'solid' && (
                    <ColorPickerPopover label="Color sólido (HEX)" value={bgColor} onChange={setBgColor} allowGradient={false} />
                  )}

                  {bgMode === 'gradient' && (
                    <div className="space-y-2.5">
                      <ColorPickerPopover label="Color inicial" value={bgGradStart} onChange={setBgGradStart} allowGradient={false} />
                      <ColorPickerPopover label="Color final" value={bgGradEnd} onChange={setBgGradEnd} allowGradient={false} />
                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                          Dirección
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setBgGradDir('vertical')}
                            className="py-1.5 rounded border text-[11px] font-semibold cursor-pointer"
                            style={{
                              borderColor: bgGradDir === 'vertical' ? 'var(--primary-accent)' : 'var(--border-color)',
                              backgroundColor: bgGradDir === 'vertical' ? 'var(--primary-accent)' : 'var(--bg-app)',
                              color: bgGradDir === 'vertical' ? '#ffffff' : 'var(--text-main)',
                            }}
                          >
                            Vertical (↓)
                          </button>
                          <button
                            type="button"
                            onClick={() => setBgGradDir('horizontal')}
                            className="py-1.5 rounded border text-[11px] font-semibold cursor-pointer"
                            style={{
                              borderColor: bgGradDir === 'horizontal' ? 'var(--primary-accent)' : 'var(--border-color)',
                              backgroundColor: bgGradDir === 'horizontal' ? 'var(--primary-accent)' : 'var(--bg-app)',
                              color: bgGradDir === 'horizontal' ? '#ffffff' : 'var(--text-main)',
                            }}
                          >
                            Horizontal (→)
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {bgMode === 'image' && (
                    <div className="grid grid-cols-1 sm:grid-cols-[130px_1fr] gap-3 items-start">
                      {/* Columna izquierda: imagen arriba y botón subir abajo */}
                      <div className="flex flex-col gap-2">
                        <div
                          className="w-full aspect-[3/4] rounded-lg border flex items-center justify-center overflow-hidden"
                          style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
                        >
                          {bgImageUrl ? (
                            <img src={bgImageUrl} alt="Fondo" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[10px] text-center px-2" style={{ color: 'var(--text-muted)' }}>
                              240×320 px
                            </span>
                          )}
                        </div>
                        <label
                          className="w-full py-1.5 rounded-lg text-[11px] font-semibold text-white text-center cursor-pointer"
                          style={{ backgroundColor: 'var(--primary-accent)' }}
                        >
                          {uploadingBg ? 'Subiendo...' : 'Subir imagen'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/jpg"
                            className="hidden"
                            disabled={uploadingBg}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploadingBg(true);
                              try {
                                const uploaded = await invitationApi.uploadMedia(file);
                                setBgImageUrl(uploaded.url);
                              } catch {
                                // ignore
                              } finally {
                                setUploadingBg(false);
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                        {bgImageUrl && (
                          <button
                            type="button"
                            onClick={() => setBgImageUrl(null)}
                            className="text-[10px] text-rose-400 hover:underline cursor-pointer text-center"
                          >
                            Quitar
                          </button>
                        )}
                      </div>

                      {/* Columna derecha: controles */}
                      <div
                        className="p-2.5 rounded-lg border space-y-2.5"
                        style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
                      >
                        <div className="grid grid-cols-2 gap-2.5">
                          <SliderPicker
                            label="Posición X"
                            value={bgImagePosX}
                            min={0}
                            max={100}
                            unit="%"
                            onChange={setBgImagePosX}
                          />
                          <SliderPicker
                            label="Posición Y"
                            value={bgImagePosY}
                            min={0}
                            max={100}
                            unit="%"
                            onChange={setBgImagePosY}
                          />
                        </div>
                        <SliderPicker
                          label="Escala (Zoom)"
                          value={bgImageScale}
                          min={50}
                          max={300}
                          unit="%"
                          onChange={setBgImageScale}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setBgImageScale(100);
                            setBgImagePosX(50);
                            setBgImagePosY(50);
                          }}
                          className="w-full py-1 rounded border text-[10px] font-semibold cursor-pointer hover:bg-white/5"
                          style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
                        >
                          Centrar y restablecer
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {selectedScreen === 'texto' && (
                <div className="space-y-3">
                  <div
                    className="p-4 rounded-xl border space-y-2.5"
                    style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                  >
                    <h4 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--primary-accent)' }}>
                      Fuente color
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <ColorPickerPopover
                        label="Primario"
                        value={textTitleColor}
                        onChange={(v) => {
                          setTextTitleColor(v);
                          setTextColor(v);
                        }}
                        allowGradient={false}
                      />
                      <ColorPickerPopover
                        label="Secundario"
                        value={textSubtitleColor}
                        onChange={setTextSubtitleColor}
                        allowGradient={false}
                      />
                      <ColorPickerPopover
                        label="Contenido"
                        value={textBodyColor}
                        onChange={setTextBodyColor}
                        allowGradient={false}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-3">
                    <div
                      className="p-4 rounded-xl border space-y-2.5"
                      style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                    >
                      <h4 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--primary-accent)' }}>
                        Icono
                      </h4>
                      <ColorPickerPopover
                        label="Color de icono"
                        value={iconColor}
                        onChange={setIconColor}
                        allowGradient={false}
                      />
                    </div>

                    {/* Elementos: ondas y círculo */}
                    <div
                      className="p-4 rounded-xl border space-y-2.5"
                      style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                    >
                      <h4 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--primary-accent)' }}>
                        Elementos
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <ColorPickerPopover
                          label="Color principal"
                          value={waveColor}
                          onChange={setWaveColor}
                          allowGradient={false}
                        />
                        <ColorPickerPopover
                          label="Color secundario"
                          value={waveSecondaryColor}
                          onChange={setWaveSecondaryColor}
                          allowGradient={false}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedScreen === 'botones' && (() => {
                const isHover = btnState === 'hover';
                const curMode = isHover ? btnHoverMode : btnMode;
                const setCurMode = isHover ? setBtnHoverMode : setBtnMode;
                const curColor = isHover ? btnHoverColor : btnColor;
                const setCurColor = isHover ? setBtnHoverColor : setBtnColor;
                const curStart = isHover ? btnHoverGradStart : btnGradStart;
                const setCurStart = isHover ? setBtnHoverGradStart : setBtnGradStart;
                const curEnd = isHover ? btnHoverGradEnd : btnGradEnd;
                const setCurEnd = isHover ? setBtnHoverGradEnd : setBtnGradEnd;
                const curDir = isHover ? btnHoverGradDir : btnGradDir;
                const setCurDir = isHover ? setBtnHoverGradDir : setBtnGradDir;
                const curImg = isHover ? btnHoverImageUrl : btnImageUrl;
                const setCurImg = isHover ? setBtnHoverImageUrl : setBtnImageUrl;

                const activeSecMode = btnSecState === 'hover' ? btnSecHoverMode : btnSecMode;
  const activeSecColor = btnSecState === 'hover' ? btnSecHoverColor : btnSecColor;
  const activeSecGradStart = btnSecState === 'hover' ? btnSecHoverGradStart : btnSecGradStart;
  const activeSecGradEnd = btnSecState === 'hover' ? btnSecHoverGradEnd : btnSecGradEnd;
  const activeSecGradDir = btnSecState === 'hover' ? btnSecHoverGradDir : btnSecGradDir;
  const activeSecImageUrl = btnSecState === 'hover' ? btnSecHoverImageUrl : btnSecImageUrl;

  const secBtnBgStyle: React.CSSProperties = {
    ...(activeSecMode === 'gradient'
      ? {
          backgroundImage: `linear-gradient(${activeSecGradDir === 'horizontal' ? '90deg' : '180deg'}, ${activeSecGradStart}, ${activeSecGradEnd})`,
          color: btnSecTextColor,
        }
      : activeSecMode === 'image' && activeSecImageUrl
        ? {
            backgroundColor: activeSecColor,
            backgroundImage: `url(${activeSecImageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            color: btnSecTextColor,
          }
        : {
            backgroundColor: activeSecColor,
            color: btnSecTextColor,
          }),
    borderRadius: `${btnSecRadius}px`,
    borderWidth: btnSecBorderEnabled ? `${btnSecBorderWidth}px` : '0px',
    borderStyle: btnSecBorderEnabled && btnSecBorderWidth > 0 ? 'solid' : 'none',
    borderColor: btnSecBorderEnabled && btnSecBorderWidth > 0 ? hexToRgba(btnSecBorderColor, btnSecBorderOpa) : 'transparent',
    boxShadow: btnSecShadowEnabled
      ? `0 0 ${btnSecShadowWidth}px ${hexToRgba(btnSecShadowColor, btnSecShadowOpa)}`
      : undefined,
  };

  return (
                <div className="flex flex-col lg:flex-row gap-4 items-start">
                  {/* Sección izquierda: Primario */}
                  <section
                    className="flex-1 min-w-0 w-full space-y-3 p-4 rounded-xl border max-h-[calc(100vh-310px)] overflow-y-auto studio-scroll"
                    style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary-accent)' }}>
                        Primario
                      </h3>
                      <div className="inline-flex p-0.5 rounded-lg border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
                        {([
                          { id: 'normal', label: 'Normal' },
                          { id: 'hover', label: 'Sobre' },
                        ] as const).map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setBtnState(st.id)}
                            className="px-2.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer transition-colors"
                            style={{
                              backgroundColor: btnState === st.id ? 'var(--primary-accent)' : 'transparent',
                              color: btnState === st.id ? '#ffffff' : 'var(--text-muted)',
                            }}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
                      {([
                        { id: 'solid', label: 'Sólido' },
                        { id: 'gradient', label: 'Degradado' },
                        { id: 'image', label: 'Imagen' },
                      ] as const).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setCurMode(m.id)}
                          className="py-1.5 rounded text-[11px] font-semibold cursor-pointer transition-colors"
                          style={{
                            backgroundColor: curMode === m.id ? 'var(--primary-accent)' : 'transparent',
                            color: curMode === m.id ? '#ffffff' : 'var(--text-muted)',
                          }}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {curMode === 'solid' && (
                      <ColorPickerPopover label={`Color fondo (${isHover ? 'Sobre' : 'Normal'})`} value={curColor} onChange={setCurColor} allowGradient={false} />
                    )}

                    {curMode === 'gradient' && (
                      <div className="space-y-2.5">
                        <ColorPickerPopover label="Color inicial" value={curStart} onChange={setCurStart} allowGradient={false} />
                        <ColorPickerPopover label="Color final" value={curEnd} onChange={setCurEnd} allowGradient={false} />
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCurDir('vertical')}
                            className="py-1.5 rounded border text-[11px] font-semibold cursor-pointer"
                            style={{
                              borderColor: curDir === 'vertical' ? 'var(--primary-accent)' : 'var(--border-color)',
                              backgroundColor: curDir === 'vertical' ? 'var(--primary-accent)' : 'var(--bg-app)',
                              color: curDir === 'vertical' ? '#ffffff' : 'var(--text-main)',
                            }}
                          >
                            Vertical (↓)
                          </button>
                          <button
                            type="button"
                            onClick={() => setCurDir('horizontal')}
                            className="py-1.5 rounded border text-[11px] font-semibold cursor-pointer"
                            style={{
                              borderColor: curDir === 'horizontal' ? 'var(--primary-accent)' : 'var(--border-color)',
                              backgroundColor: curDir === 'horizontal' ? 'var(--primary-accent)' : 'var(--bg-app)',
                              color: curDir === 'horizontal' ? '#ffffff' : 'var(--text-main)',
                            }}
                          >
                            Horizontal (→)
                          </button>
                        </div>
                      </div>
                    )}

                    {curMode === 'image' && (
                      <div className="flex items-center gap-2">
                        <label
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                          style={{ backgroundColor: 'var(--primary-accent)' }}
                        >
                          {uploadingBtnBg ? 'Subiendo...' : `Subir imagen (${isHover ? 'Sobre' : 'Normal'})`}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/jpg"
                            className="hidden"
                            disabled={uploadingBtnBg}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploadingBtnBg(true);
                              try {
                                const uploaded = await invitationApi.uploadMedia(file);
                                setCurImg(uploaded.url);
                              } catch {
                                // ignore
                              } finally {
                                setUploadingBtnBg(false);
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                        {curImg && (
                          <button
                            type="button"
                            onClick={() => setCurImg(null)}
                            className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                    )}

                  {/* Columna derecha: 3 secciones (Texto, Borde, Sombra) */}
                  <div className="space-y-3 mt-3">
                    {/* 1. Texto */}
                    <div className="p-3 rounded-lg border space-y-2.5" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
                      <h4 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        Texto y Redondez
                      </h4>
                      <div className="grid grid-cols-2 gap-2.5">
                        <ColorPickerPopover
                          label="Color de la Letra"
                          value={isHover ? btnTextHoverColor : btnTextColor}
                          onChange={isHover ? setBtnTextHoverColor : setBtnTextColor}
                          allowGradient={false}
                        />
                        <SliderPicker label="Radio" value={btnRadius} min={0} max={32} unit="px" onChange={setBtnRadius} />
                      </div>
                    </div>

                    {/* 2. Borde */}
                    <div className="p-3 rounded-lg border space-y-2.5" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
                      <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                        <input
                          type="checkbox"
                          checked={btnBorderEnabled}
                          onChange={(e) => {
                            setBtnBorderEnabled(e.target.checked);
                            if (e.target.checked && btnBorderWidth === 0) setBtnBorderWidth(2);
                          }}
                          className="accent-[var(--primary-accent)] rounded cursor-pointer"
                        />
                        <span>Borde</span>
                      </label>
                      {btnBorderEnabled && (
                        <div className="grid grid-cols-3 gap-2">
                          <ColorPickerPopover label="Color" value={btnBorderColor} onChange={setBtnBorderColor} allowGradient={false} />
                          <SliderPicker label="Grosor" value={btnBorderWidth} min={1} max={8} unit="px" onChange={setBtnBorderWidth} />
                          <SliderPicker label="Opacidad" value={btnBorderOpa} min={0} max={100} unit="%" onChange={setBtnBorderOpa} />
                        </div>
                      )}
                    </div>

                    {/* 3. Sombra */}
                    <div className="p-3 rounded-lg border space-y-2.5" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
                      <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                        <input
                          type="checkbox"
                          checked={btnShadowEnabled}
                          onChange={(e) => setBtnShadowEnabled(e.target.checked)}
                          className="accent-[var(--primary-accent)] rounded cursor-pointer"
                        />
                        <span>Sombra / Brillo (LVGL)</span>
                      </label>
                      {btnShadowEnabled && (
                        <div className="grid grid-cols-3 gap-2">
                          <ColorPickerPopover label="Color" value={btnShadowColor} onChange={setBtnShadowColor} allowGradient={false} />
                          <SliderPicker label="Ancho" value={btnShadowWidth} min={0} max={30} unit="px" onChange={setBtnShadowWidth} />
                          <SliderPicker label="Opacidad" value={btnShadowOpa} min={0} max={100} unit="%" onChange={setBtnShadowOpa} />
                        </div>
                      )}
                    </div>
                  </div>

                  </section>

                  {/* Sección derecha: Secundario */}
                  <section
                    className="flex-1 min-w-0 w-full space-y-3 p-4 rounded-xl border max-h-[calc(100vh-310px)] overflow-y-auto studio-scroll"
                    style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                  >
                    <div className="space-y-3" style={{ borderColor: 'var(--border-color)' }}>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary-accent)' }}>
                          Secundario
                        </h3>
                        <div className="inline-flex p-0.5 rounded-lg border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
                          {([
                            { id: 'normal', label: 'Normal' },
                            { id: 'hover', label: 'Sobre' },
                          ] as const).map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => setBtnSecState(st.id)}
                              className="px-2.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer transition-colors"
                              style={{
                                backgroundColor: btnSecState === st.id ? 'var(--primary-accent)' : 'transparent',
                                color: btnSecState === st.id ? '#ffffff' : 'var(--text-muted)',
                              }}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {(() => {
                        const isSecHover = btnSecState === 'hover';
                        const sMode = isSecHover ? btnSecHoverMode : btnSecMode;
                        const setSMode = isSecHover ? setBtnSecHoverMode : setBtnSecMode;
                        const sColor = isSecHover ? btnSecHoverColor : btnSecColor;
                        const setSColor = isSecHover ? setBtnSecHoverColor : setBtnSecColor;
                        const sStart = isSecHover ? btnSecHoverGradStart : btnSecGradStart;
                        const setSStart = isSecHover ? setBtnSecHoverGradStart : setBtnSecGradStart;
                        const sEnd = isSecHover ? btnSecHoverGradEnd : btnSecGradEnd;
                        const setSEnd = isSecHover ? setBtnSecHoverGradEnd : setBtnSecGradEnd;
                        const sDir = isSecHover ? btnSecHoverGradDir : btnSecGradDir;
                        const setSDir = isSecHover ? setBtnSecHoverGradDir : setBtnSecGradDir;
                        const sImg = isSecHover ? btnSecHoverImageUrl : btnSecImageUrl;
                        const setSImg = isSecHover ? setBtnSecHoverImageUrl : setBtnSecImageUrl;

                        const activeSecMode = btnSecState === 'hover' ? btnSecHoverMode : btnSecMode;
  const activeSecColor = btnSecState === 'hover' ? btnSecHoverColor : btnSecColor;
  const activeSecGradStart = btnSecState === 'hover' ? btnSecHoverGradStart : btnSecGradStart;
  const activeSecGradEnd = btnSecState === 'hover' ? btnSecHoverGradEnd : btnSecGradEnd;
  const activeSecGradDir = btnSecState === 'hover' ? btnSecHoverGradDir : btnSecGradDir;
  const activeSecImageUrl = btnSecState === 'hover' ? btnSecHoverImageUrl : btnSecImageUrl;

  const secBtnBgStyle: React.CSSProperties = {
    ...(activeSecMode === 'gradient'
      ? {
          backgroundImage: `linear-gradient(${activeSecGradDir === 'horizontal' ? '90deg' : '180deg'}, ${activeSecGradStart}, ${activeSecGradEnd})`,
          color: btnSecTextColor,
        }
      : activeSecMode === 'image' && activeSecImageUrl
        ? {
            backgroundColor: activeSecColor,
            backgroundImage: `url(${activeSecImageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            color: btnSecTextColor,
          }
        : {
            backgroundColor: activeSecColor,
            color: btnSecTextColor,
          }),
    borderRadius: `${btnSecRadius}px`,
    borderWidth: btnSecBorderEnabled ? `${btnSecBorderWidth}px` : '0px',
    borderStyle: btnSecBorderEnabled && btnSecBorderWidth > 0 ? 'solid' : 'none',
    borderColor: btnSecBorderEnabled && btnSecBorderWidth > 0 ? hexToRgba(btnSecBorderColor, btnSecBorderOpa) : 'transparent',
    boxShadow: btnSecShadowEnabled
      ? `0 0 ${btnSecShadowWidth}px ${hexToRgba(btnSecShadowColor, btnSecShadowOpa)}`
      : undefined,
  };

  return (
                          <div className="space-y-3">
                            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
                              {([
                                { id: 'solid', label: 'Sólido' },
                                { id: 'gradient', label: 'Degradado' },
                                { id: 'image', label: 'Imagen' },
                              ] as const).map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => setSMode(m.id)}
                                  className="py-1.5 rounded text-[11px] font-semibold cursor-pointer transition-colors"
                                  style={{
                                    backgroundColor: sMode === m.id ? 'var(--primary-accent)' : 'transparent',
                                    color: sMode === m.id ? '#ffffff' : 'var(--text-muted)',
                                  }}
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>

                            {sMode === 'solid' && (
                              <ColorPickerPopover label={`Color fondo (${isSecHover ? 'Sobre' : 'Normal'})`} value={sColor} onChange={setSColor} allowGradient={false} />
                            )}

                            {sMode === 'gradient' && (
                              <div className="space-y-2.5">
                                <ColorPickerPopover label="Color inicial" value={sStart} onChange={setSStart} allowGradient={false} />
                                <ColorPickerPopover label="Color final" value={sEnd} onChange={setSEnd} allowGradient={false} />
                                <div className="grid grid-cols-2 gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSDir('vertical')}
                                    className="py-1.5 rounded border text-[11px] font-semibold cursor-pointer"
                                    style={{
                                      borderColor: sDir === 'vertical' ? 'var(--primary-accent)' : 'var(--border-color)',
                                      backgroundColor: sDir === 'vertical' ? 'var(--primary-accent)' : 'var(--bg-app)',
                                      color: sDir === 'vertical' ? '#ffffff' : 'var(--text-main)',
                                    }}
                                  >
                                    Vertical (↓)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setSDir('horizontal')}
                                    className="py-1.5 rounded border text-[11px] font-semibold cursor-pointer"
                                    style={{
                                      borderColor: sDir === 'horizontal' ? 'var(--primary-accent)' : 'var(--border-color)',
                                      backgroundColor: sDir === 'horizontal' ? 'var(--primary-accent)' : 'var(--bg-app)',
                                      color: sDir === 'horizontal' ? '#ffffff' : 'var(--text-main)',
                                    }}
                                  >
                                    Horizontal (→)
                                  </button>
                                </div>
                              </div>
                            )}

                            {sMode === 'image' && (
                              <div className="flex items-center gap-2">
                                <label
                                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                                  style={{ backgroundColor: 'var(--primary-accent)' }}
                                >
                                  {uploadingBtnBg ? 'Subiendo...' : `Subir imagen (${isSecHover ? 'Sobre' : 'Normal'})`}
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/jpg"
                                    className="hidden"
                                    disabled={uploadingBtnBg}
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      setUploadingBtnBg(true);
                                      try {
                                        const uploaded = await invitationApi.uploadMedia(file);
                                        setSImg(uploaded.url);
                                      } catch {
                                        // ignore
                                      } finally {
                                        setUploadingBtnBg(false);
                                        e.target.value = '';
                                      }
                                    }}
                                  />
                                </label>
                                {sImg && (
                                  <button
                                    type="button"
                                    onClick={() => setSImg(null)}
                                    className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                                  >
                                    Quitar
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    <div className="space-y-3 mt-3">
                      {/* 1. Texto y Redondez (Secundario) */}
                      <div className="p-3 rounded-lg border space-y-2.5" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
                        <h4 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                          Texto y Redondez
                        </h4>
                        <div className="grid grid-cols-2 gap-2.5">
                          <ColorPickerPopover label="Color de la Letra" value={btnSecTextColor} onChange={setBtnSecTextColor} allowGradient={false} />
                          <SliderPicker label="Radio" value={btnSecRadius} min={0} max={32} unit="px" onChange={setBtnSecRadius} />
                        </div>
                      </div>

                      {/* 2. Borde (Secundario) */}
                      <div className="p-3 rounded-lg border space-y-2.5" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
                        <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                          <input
                            type="checkbox"
                            checked={btnSecBorderEnabled}
                            onChange={(e) => {
                              setBtnSecBorderEnabled(e.target.checked);
                              if (e.target.checked && btnSecBorderWidth === 0) setBtnSecBorderWidth(1);
                            }}
                            className="accent-[var(--primary-accent)] rounded cursor-pointer"
                          />
                          <span>Borde</span>
                        </label>
                        {btnSecBorderEnabled && (
                          <div className="grid grid-cols-3 gap-2">
                            <ColorPickerPopover label="Color" value={btnSecBorderColor} onChange={setBtnSecBorderColor} allowGradient={false} />
                            <SliderPicker label="Grosor" value={btnSecBorderWidth} min={1} max={8} unit="px" onChange={setBtnSecBorderWidth} />
                            <SliderPicker label="Opacidad" value={btnSecBorderOpa} min={0} max={100} unit="%" onChange={setBtnSecBorderOpa} />
                          </div>
                        )}
                      </div>

                      {/* 3. Sombra (Secundario) */}
                      <div className="p-3 rounded-lg border space-y-2.5" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
                        <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                          <input
                            type="checkbox"
                            checked={btnSecShadowEnabled}
                            onChange={(e) => setBtnSecShadowEnabled(e.target.checked)}
                            className="accent-[var(--primary-accent)] rounded cursor-pointer"
                          />
                          <span>Sombra / Brillo</span>
                        </label>
                        {btnSecShadowEnabled && (
                          <div className="grid grid-cols-3 gap-2">
                            <ColorPickerPopover label="Color" value={btnSecShadowColor} onChange={setBtnSecShadowColor} allowGradient={false} />
                            <SliderPicker label="Ancho" value={btnSecShadowWidth} min={0} max={30} unit="px" onChange={setBtnSecShadowWidth} />
                            <SliderPicker label="Opacidad" value={btnSecShadowOpa} min={0} max={100} unit="%" onChange={setBtnSecShadowOpa} />
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                </div>
                );
              })()}

              {selectedScreen === 'logo' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary-accent)' }}>
                      Logo
                    </h3>
                  </div>
                  <div
                    className="p-3 rounded-lg border space-y-2.5"
                    style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
                  >
                    <div className="grid grid-cols-2 gap-2.5">
                      <SliderPicker
                        label="Posición X"
                        value={logoOffsetX}
                        min={-80}
                        max={80}
                        unit="px"
                        onChange={setLogoOffsetX}
                      />
                      <SliderPicker
                        label="Posición Y"
                        value={logoOffsetY}
                        min={-80}
                        max={80}
                        unit="px"
                        onChange={setLogoOffsetY}
                      />
                    </div>
                    <SliderPicker
                      label="Escala"
                      value={logoScale}
                      min={40}
                      max={200}
                      unit="%"
                      onChange={setLogoScale}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setLogoScale(100);
                        setLogoOffsetX(0);
                        setLogoOffsetY(0);
                      }}
                      className="w-full py-1.5 rounded border text-[11px] font-semibold cursor-pointer hover:bg-white/5"
                      style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
                    >
                      Centrar y restablecer
                    </button>
                  </div>
                </div>
              )}

              {selectedScreen === 'config' && (() => {
                const formatHMS = (totalSec: number) => {
                  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
                  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
                  const s = String(totalSec % 60).padStart(2, '0');
                  return `${h}:${m}:${s}`;
                };
                const renderHMSBadge = (totalSec: number) => (
                  <span
                    className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded"
                    style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: 'var(--text-main)' }}
                    title="Formato horas:minutos:segundos (HH:MM:SS)"
                  >
                    {formatHMS(totalSec)}
                  </span>
                );
                return (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary-accent)' }}>
                    Configuración del dispositivo
                  </h3>

                  {/* Fila 1: Grabación + Mensaje de voz */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
                    {/* Grabación */}
                    <div
                      className="p-3 rounded-lg border space-y-2.5"
                      style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        Grabación
                      </p>
                      <SliderPicker
                        label="Duración máxima"
                        value={maxRecordSec}
                        min={15}
                        max={600}
                        step={15}
                        unit="s"
                        valuePrefix={renderHMSBadge(maxRecordSec)}
                        onChange={setMaxRecordSec}
                      />
                    </div>

                    {/* Mensaje de voz */}
                    <div
                      className="p-3 rounded-lg border space-y-2.5"
                      style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        Mensaje de voz
                      </p>
                      <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                        Suba un archivo de sonido que diga: <span style={{ color: 'var(--text-main)' }}>"Diga su nombre y apellido y deje su mensaje antes que termine el tiempo"</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <label
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white cursor-pointer"
                          style={{ backgroundColor: 'var(--primary-accent)' }}
                        >
                          <span>{uploadingVoicePrompt ? 'Subiendo...' : 'Subir audio'}</span>
                          <input
                            type="file"
                            accept="audio/*,.ogg,.opus,.m4a,.mp3,.wav,.aac,.webm"
                            className="hidden"
                            disabled={uploadingVoicePrompt}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploadingVoicePrompt(true);
                              try {
                                const formData = new FormData();
                                formData.append('audio', file);
                                const res = await api.post(`/esp/events/${eventId}/intro-audio`, formData, {
                                  headers: { 'Content-Type': 'multipart/form-data' },
                                });
                                if (res.data?.url) {
                                  setVoicePromptUrl(res.data.url);
                                }
                              } catch {
                                // fallback: ignore
                              } finally {
                                setUploadingVoicePrompt(false);
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                        {voicePromptUrl && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await api.delete(`/esp/events/${eventId}/intro-audio`);
                              } catch {
                                // ignore
                              }
                              setVoicePromptUrl(null);
                            }}
                            className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                      {voicePromptUrl && (
                        <audio controls src={voicePromptUrl} className="w-full h-8" />
                      )}
                    </div>
                  </div>

                  {/* Fila 2: Protector de pantalla + Poner en reposo */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
                    {/* Protector de pantalla */}
                    <div
                      className="p-3 rounded-lg border space-y-2.5"
                      style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
                    >
                      <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                        <input
                          type="checkbox"
                          checked={screensaverEnabled}
                          onChange={(e) => setScreensaverEnabled(e.target.checked)}
                          className="accent-[var(--primary-accent)] rounded cursor-pointer"
                        />
                        <span>Protector de pantalla</span>
                      </label>
                      {screensaverEnabled && (
                        <SliderPicker
                          label="Tiempo de espera"
                          value={screensaverTimeoutSec}
                          min={5}
                          max={300}
                          step={5}
                          unit="s"
                          valuePrefix={renderHMSBadge(screensaverTimeoutSec)}
                          onChange={setScreensaverTimeoutSec}
                        />
                      )}
                    </div>

                    {/* Poner en reposo */}
                    <div
                      className="p-3 rounded-lg border space-y-2.5"
                      style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
                    >
                      <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                        <input
                          type="checkbox"
                          checked={sleepEnabled}
                          onChange={(e) => setSleepEnabled(e.target.checked)}
                          className="accent-[var(--primary-accent)] rounded cursor-pointer"
                        />
                        <span>Poner en reposo</span>
                      </label>
                      {sleepEnabled && (
                        <SliderPicker
                          label="Tiempo de espera"
                          value={sleepTimeoutSec}
                          min={15}
                          max={900}
                          step={15}
                          unit="s"
                          valuePrefix={renderHMSBadge(sleepTimeoutSec)}
                          onChange={setSleepTimeoutSec}
                        />
                      )}
                    </div>
                  </div>
                </div>
                );
              })()}
            </div>
          </div>
        </div>
      ) : subTab === 'install' ? (
        <div
          className="p-6 rounded-xl border space-y-5 max-w-3xl"
          style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold" style={{ color: 'var(--text-main)' }}>
                Instalador Web — RecordMemorie
              </h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Instala el firmware directamente en cualquier ESP32-S3 desde el navegador (Web Serial API).
              </p>
            </div>
            <span
              className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider"
              style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: 'var(--primary-accent)' }}
            >
              ESP32-S3
            </span>
          </div>

          <div
            className="p-4 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
          >
            <div className="space-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              <div><strong style={{ color: 'var(--text-main)' }}>Versión:</strong> 9.0.0</div>
              <div><strong style={{ color: 'var(--text-main)' }}>Particiones:</strong> bootloader (0x0), partitions (0x8000), boot_app0 (0xE000), firmware (0x10000)</div>
            </div>
            <div className="shrink-0">
              {/* @ts-expect-error custom element from esp-web-tools */}
              <esp-web-install-button manifest="/esp-firmware/manifest.json">
                <button
                  slot="activate"
                  type="button"
                  className="px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider text-white cursor-pointer flex items-center gap-2 shadow-md"
                  style={{ backgroundColor: 'var(--primary-accent)' }}
                >
                  <Download className="w-4 h-4" />
                  <span>Conectar e Instalar</span>
                </button>
                <span slot="unsupported" className="text-xs text-amber-400">
                  Usa Google Chrome o Microsoft Edge en escritorio.
                </span>
                <span slot="not-allowed" className="text-xs text-rose-400">
                  Se requiere HTTPS o localhost para acceder al puerto USB.
                </span>
              {/* @ts-expect-error custom element from esp-web-tools */}
              </esp-web-install-button>
            </div>
          </div>

          <div
            className="p-4 rounded-lg border space-y-2 text-xs"
            style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)', color: 'var(--text-muted)' }}
          >
            <p className="font-bold uppercase tracking-wider text-[11px]" style={{ color: 'var(--text-main)' }}>
              Instrucciones
            </p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Conecta tu placa <strong>ESP32-S3</strong> con un cable USB <strong>de datos</strong>.</li>
              <li>Haz clic en <strong>Conectar e Instalar</strong> y selecciona el puerto COM de la placa.</li>
              <li>Si no detecta la placa automáticamente, mantén presionado <strong>BOOT</strong>, pulsa <strong>RST</strong> y suelta <strong>BOOT</strong>.</li>
              <li>Espera a que finalice la instalación sin desconectar el cable.</li>
            </ol>
          </div>
        </div>
      ) : (
        <div
          className="p-4 rounded-xl border space-y-3"
          style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
        >
          {loadingAudios ? (
            <div className="py-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Cargando audios...
            </div>
          ) : audios.length === 0 ? (
            <div className="py-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Aún no hay mensajes de voz recibidos para este evento.
            </div>
          ) : (
            <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(275px,1fr))]">
              {[...audios]
                .sort((a, b) => {
                  const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
                  const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
                  return tb - ta;
                })
                .map((m) => {
                const dateObj = m.created_at ? new Date(m.created_at) : null;
                const formattedDate = dateObj
                  ? dateObj.toLocaleString('es-ES', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '';
                const displayTitle = formattedDate ? `${eventName} - ${formattedDate}` : `${eventName} - #${m.id}`;
                const safeFileName = `${eventName}_${formattedDate || m.id}`
                  .replace(/[/\\:*?"<>|,\s]+/g, '_')
                  .replace(/_+/g, '_')
                  .replace(/^_|_$/g, '');

                const isPlaying = playingAudioId === m.id;
                return (
                <div
                  key={m.id}
                  className="p-3 rounded-lg border flex flex-col gap-2.5 transition-colors"
                  style={{
                    borderColor: isPlaying ? 'var(--primary-accent)' : 'var(--border-color)',
                    backgroundColor: isPlaying
                      ? 'color-mix(in srgb, var(--primary-accent) 18%, var(--bg-app))'
                      : 'var(--bg-app)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-main)' }} title={displayTitle}>
                        {displayTitle}
                      </p>
                      <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {m.size_bytes ? `${Math.round(m.size_bytes / 1024)} KB` : ''}
                        {m.duration_sec ? ` • ${m.duration_sec}s` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await fetch(`/api/esp/events/${eventId}/messages/${m.id}/download`);
                            if (!res.ok) throw new Error('HTTP ' + res.status);
                            const blob = await res.blob();
                            const ext = blob.type.includes('mpeg') ? 'mp3' : 'wav';
                            const blobUrl = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = blobUrl;
                            a.download = `${safeFileName}.${ext}`;
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
                          } catch {
                            alert('No se pudo descargar el audio.');
                          }
                        }}
                        className="p-1.5 rounded border hover:bg-white/5 cursor-pointer"
                        style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                        title="Descargar"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteAudio(m.id)}
                        className="p-1.5 rounded border hover:text-rose-400 cursor-pointer"
                        style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
                        title="Eliminar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <audio
                    ref={(el) => {
                      audioRefs.current[m.id] = el;
                    }}
                    controls
                    controlsList="nodownload noplaybackrate"
                    src={m.url}
                    className="w-full h-8"
                    onPlay={() => {
                      Object.entries(audioRefs.current).forEach(([id, el]) => {
                        if (Number(id) !== m.id && el && !el.paused) {
                          el.pause();
                        }
                      });
                      setPlayingAudioId(m.id);
                    }}
                    onPause={() => {
                      setPlayingAudioId((prev) => (prev === m.id ? null : prev));
                    }}
                    onEnded={() => {
                      setPlayingAudioId((prev) => (prev === m.id ? null : prev));
                    }}
                  />
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
