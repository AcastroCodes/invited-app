import { useEffect, useState } from 'react';
import { Mic, Play, Square, RotateCcw, Send, Volume2, Trash2, Download, Check, Loader2, Sparkles, Save, Image as ImageIcon } from 'lucide-react';
import { ColorPickerPopover } from '../ColorPickerPopover';
import { SliderPicker } from '../SliderPicker';
import { invitationApi } from '../invitations/interactive/lib/apiClient';
import api from '../../lib/api';

interface MemoriesManagerProps {
  eventId: number;
  event?: any;
  activeSubTab?: 'screens' | 'audios';
  onSubTabChange?: (tab: 'screens' | 'audios') => void;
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
  const [subTabInternal, setSubTabInternal] = useState<'screens' | 'audios'>('screens');
  const [selectedScreen, setSelectedScreen] = useState<'fondo' | 'texto' | 'botones' | 'logo' | 'config'>('fondo');
  const subTab = activeSubTab ?? subTabInternal;
  const setSubTab = (tab: 'screens' | 'audios') => {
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
          {/* Vista previa de las 3 pantallas dinámicas (240x320) */}
          <div className="flex flex-wrap lg:flex-nowrap gap-4 justify-center p-4 rounded-xl border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
            {/* Pantalla 1: Inicio del Evento */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Inicio del Evento
              </span>
              <div
                className="w-[240px] h-[320px] rounded-2xl border-[3px] border-[#30363d] shadow-xl p-4 flex flex-col items-center justify-between relative overflow-hidden"
                style={screenBgStyle}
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
                  className="rounded-xl px-4 py-2 text-[11px] font-semibold flex flex-col items-center gap-1 min-w-[78px]"
                  style={btnBgStyle}
                >
                  <Mic className="w-4 h-4" />
                  <span>Grabar</span>
                </div>
              </div>
            </div>

            {/* Pantalla 2: Grabando */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Grabando (máx. 4 min)
              </span>
              <div
                className="w-[240px] h-[320px] rounded-2xl border-[3px] border-[#30363d] shadow-xl p-4 flex flex-col items-center justify-between"
                style={screenBgStyle}
              >
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/10 text-rose-400 font-semibold">
                  ● GRABANDO
                </span>
                <div className="flex items-center gap-1 h-12">
                  {[14, 28, 20, 38, 18, 32, 12, 26, 16].map((h, i) => (
                    <span
                      key={i}
                      className="w-1.5 rounded"
                      style={{ height: `${h}px`, backgroundColor: waveColor }}
                    />
                  ))}
                </div>
                <div className="w-full space-y-2 flex flex-col items-center">
                  <div className="text-4xl font-extrabold tracking-wide" style={{ color: waveColor }}>
                    03:42
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
                    <div className="w-[35%] h-full" style={{ backgroundColor: waveColor }} />
                  </div>
                </div>
                <div className="flex gap-2.5 w-full justify-center">
                  <div
                    className="rounded-xl px-3 py-2 text-[11px] font-semibold flex flex-col items-center gap-1 min-w-[78px] border"
                    style={secBtnBgStyle}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Regresar</span>
                  </div>
                  <div
                    className="rounded-xl px-3 py-2 text-[11px] font-semibold flex flex-col items-center gap-1 min-w-[78px]"
                    style={btnBgStyle}
                  >
                    <Square className="w-4 h-4" />
                    <span>Parar</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Pantalla 3: Escuchar y Enviar */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Escuchar y Enviar
              </span>
              <div
                className="w-[240px] h-[320px] rounded-2xl border-[3px] border-[#30363d] shadow-xl p-4 flex flex-col items-center justify-between"
                style={screenBgStyle}
              >
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/10">
                  Mensaje listo (18s)
                </span>
                <div className="flex flex-col items-center gap-1.5 text-center">
                  <Volume2 className="w-8 h-8" style={{ color: iconColor }} />
                  <span className="text-sm font-semibold">¿Enviar tu saludo?</span>
                </div>
                <div
                  className="rounded-xl px-4 py-2 text-[11px] font-semibold flex flex-col items-center gap-1 min-w-[84px] border"
                  style={secBtnBgStyle}
                >
                  <Play className="w-4 h-4" />
                  <span>Escuchar</span>
                </div>
                <div className="flex gap-2.5 w-full justify-center">
                  <div
                    className="rounded-xl px-3 py-2 text-[11px] font-semibold flex flex-col items-center gap-1 min-w-[78px] border"
                    style={secBtnBgStyle}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Regresar</span>
                  </div>
                  <div
                    className="rounded-xl px-3 py-2 text-[11px] font-semibold flex flex-col items-center gap-1 min-w-[78px]"
                    style={btnBgStyle}
                  >
                    <Send className="w-4 h-4" />
                    <span>Enviar</span>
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
                  <div
                    className="p-4 rounded-xl border space-y-2.5"
                    style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                  >
                    <h4 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--primary-accent)' }}>
                      Icono
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <ColorPickerPopover
                        label="Color de icono"
                        value={iconColor}
                        onChange={setIconColor}
                        allowGradient={false}
                      />
                      <ColorPickerPopover
                        label="Color onda / elementos"
                        value={waveColor}
                        onChange={setWaveColor}
                        allowGradient={false}
                      />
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
                          label={`Color de letra (${isHover ? 'Sobre' : 'Normal'})`}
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
                          <ColorPickerPopover label="Color de letra" value={btnSecTextColor} onChange={setBtnSecTextColor} allowGradient={false} />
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
                          accept="audio/*,.mp3,.wav,.ogg,.m4a"
                          className="hidden"
                          disabled={uploadingVoicePrompt}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setUploadingVoicePrompt(true);
                            try {
                              const uploaded = await invitationApi.uploadMedia(file);
                              setVoicePromptUrl(uploaded.url);
                            } catch {
                              // ignore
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
                          onClick={() => setVoicePromptUrl(null)}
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
                );
              })()}
            </div>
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
            <div className="space-y-2">
              {audios.map((m) => (
                <div
                  key={m.id}
                  className="p-3 rounded-lg border flex flex-wrap items-center justify-between gap-3"
                  style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-main)' }}>
                      {m.original_name || `Audio #${m.id}`}
                    </p>
                    <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      {m.size_bytes ? `${Math.round(m.size_bytes / 1024)} KB` : ''}{' '}
                      {m.created_at ? `• ${new Date(m.created_at).toLocaleString()}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <audio controls src={m.url} className="h-8" />
                    <a
                      href={m.url}
                      download
                      className="p-1.5 rounded border hover:bg-white/5"
                      style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                      title="Descargar"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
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
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
