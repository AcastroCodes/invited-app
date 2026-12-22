import type { ElementAction } from '../types/invitation';

function toIcsTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '20270616T140000';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `T${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  );
}

function escapeIcs(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
}

export function downloadCalendarIcs(action: ElementAction): void {
  const title = action.eventTitle ?? 'Celebración de boda';
  const start = toIcsTimestamp(action.eventStartIso ?? '2027-06-16T14:00:00');
  const end = toIcsTimestamp(action.eventEndIso ?? '2027-06-16T22:00:00');
  const location = action.eventLocation ?? action.address ?? '';
  const description = action.eventDescription ?? '';

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//InvitedEditor//Invitation Calendar//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@invitededitor.local`,
    `DTSTAMP:${toIcsTimestamp(new Date().toISOString())}Z`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcs(title)}`,
    location ? `LOCATION:${escapeIcs(location)}` : '',
    description ? `DESCRIPTION:${escapeIcs(description)}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'evento'}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildGoogleCalendarUrl(action: ElementAction): string {
  const title = action.eventTitle ?? 'Celebración de boda';
  const start = toIcsTimestamp(action.eventStartIso ?? '2027-06-16T14:00:00');
  const end = toIcsTimestamp(action.eventEndIso ?? '2027-06-16T22:00:00');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${start}/${end}`,
    details: action.eventDescription ?? '',
    location: action.eventLocation ?? action.address ?? '',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function safeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw, window.location.origin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function parseVideoSource(
  raw?: string
): { kind: 'embed' | 'video' | 'empty'; url: string } {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return { kind: 'empty', url: '' };

  if (trimmed.startsWith('data:video/') || trimmed.startsWith('blob:')) {
    return { kind: 'video', url: trimmed };
  }

  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { kind: 'empty', url: '' };
    }
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    // YouTube watch / youtu.be / shorts
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return { kind: 'embed', url: `https://www.youtube.com/embed/${v}?rel=0&playsinline=1` };
      }
      const shortsMatch = parsed.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]{6,20})/);
      if (shortsMatch) {
        return {
          kind: 'embed',
          url: `https://www.youtube.com/embed/${shortsMatch[1]}?rel=0&playsinline=1`,
        };
      }
      const embedMatch = parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{6,20})/);
      if (embedMatch) {
        return {
          kind: 'embed',
          url: `https://www.youtube.com/embed/${embedMatch[1]}?rel=0&playsinline=1`,
        };
      }
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace('/', '');
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { kind: 'embed', url: `https://www.youtube.com/embed/${id}?rel=0&playsinline=1` };
      }
    }

    // Vimeo
    if (host === 'vimeo.com') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d{5,15}$/.test(id)) {
        return { kind: 'embed', url: `https://player.vimeo.com/video/${id}` };
      }
    }
    if (host === 'player.vimeo.com' && /^\/video\/\d{5,15}/.test(parsed.pathname)) {
      return { kind: 'embed', url: parsed.toString() };
    }

    return { kind: 'video', url: parsed.toString() };
  } catch {
    return { kind: 'empty', url: '' };
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * Subtle ambient chord unlocked on user interaction ("Abrir invitación").
 */
class AmbientChimeEngine {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private active = false;

  public unlockAndPlay(enabled: boolean): void {
    if (!enabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.gain = this.ctx.createGain();
        this.gain.gain.value = 0.0;
        this.gain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (!this.active && this.ctx && this.gain) {
        this.active = true;
        // Soft warm harp-like triad arpeggio on open
        const notes = [293.66, 369.99, 440.0, 587.33]; // D major airy chord
        notes.forEach((freq, i) => {
          if (!this.ctx || !this.gain) return;
          const osc = this.ctx.createOscillator();
          const noteGain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          const t = this.ctx.currentTime + i * 0.22;
          noteGain.gain.setValueAtTime(0.0001, t);
          noteGain.gain.exponentialRampToValueAtTime(0.045, t + 0.08);
          noteGain.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
          osc.connect(noteGain);
          noteGain.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + 3.0);
        });
        window.setTimeout(() => {
          this.active = false;
        }, 3200);
      }
    } catch {
      // Ignore autoplay/audio context errors gracefully
    }
  }
}

export const ambientAudio = new AmbientChimeEngine();
