import type { AudioTrack, ThemeConfig } from '../types/invitation';

/**
 * Returns the normalized track list from a ThemeConfig, transparently wrapping
 * legacy single-track audioUrl fields if audioTracks has not been populated yet.
 */
export function resolveThemeAudioTracks(theme: ThemeConfig): AudioTrack[] {
  if (Array.isArray(theme.audioTracks) && theme.audioTracks.length > 0) {
    return theme.audioTracks;
  }
  const legacyUrl = (theme.audioUrl ?? '').trim();
  if (legacyUrl) {
    return [
      {
        id: 'legacy_global_track',
        title: theme.audioTitle?.trim() || 'Música principal',
        url: legacyUrl,
        volume: theme.audioVolume ?? 60,
        loop: theme.audioLoop !== false,
        startAtSec: 0,
      },
    ];
  }
  return [];
}

export function resolveGlobalTrack(theme: ThemeConfig): AudioTrack | null {
  const tracks = resolveThemeAudioTracks(theme);
  if (tracks.length === 0) return null;
  if (theme.globalAudioTrackId) {
    const match = tracks.find((t) => t.id === theme.globalAudioTrackId && t.url.trim());
    if (match) return match;
  }
  return tracks.find((t) => t.url.trim()) ?? null;
}

export function formatSecondsMmSs(rawSec?: number): string {
  const s = Math.max(0, Math.floor(rawSec ?? 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

interface TransitionOptions {
  url: string;
  volume: number; // 0..100
  loop: boolean;
  startAtSec?: number;
  fadeMs?: number;
  forceRestart?: boolean;
}

/**
 * Dual-deck HTMLAudio crossfade controller.
 * Reuses two Audio elements to keep mobile autoplay unlock stable and prevent
 * overlapping tracks during fast scene swipes.
 */
export class CrossfadeAudioEngine {
  private deckA: HTMLAudioElement;
  private deckB: HTMLAudioElement;
  private activeSlot: 'a' | 'b' = 'a';
  private activeUrl = '';
  private fadeRafId: number | null = null;
  private disposed = false;

  constructor() {
    this.deckA = new Audio();
    this.deckB = new Audio();
    this.deckA.preload = 'auto';
    this.deckB.preload = 'auto';
  }

  private get activeDeck(): HTMLAudioElement {
    return this.activeSlot === 'a' ? this.deckA : this.deckB;
  }

  private get standbyDeck(): HTMLAudioElement {
    return this.activeSlot === 'a' ? this.deckB : this.deckA;
  }

  private cancelFade(): void {
    if (this.fadeRafId !== null) {
      cancelAnimationFrame(this.fadeRafId);
      this.fadeRafId = null;
    }
  }

  private safeSeek(audio: HTMLAudioElement, targetSec: number): void {
    const sec = Math.max(0, targetSec);
    if (sec === 0) {
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata
      }
      return;
    }
    const apply = () => {
      try {
        const clamped =
          Number.isFinite(audio.duration) && audio.duration > 0
            ? Math.min(sec, Math.max(0, audio.duration - 0.5))
            : sec;
        audio.currentTime = clamped;
      } catch {
        // Ignore seek errors gracefully
      }
    };
    if (audio.readyState >= 1) {
      apply();
    } else {
      audio.addEventListener('loadedmetadata', apply, { once: true });
    }
  }

  public getCurrentUrl(): string {
    return this.activeUrl;
  }

  public setActiveVolume(volumePercent: number): void {
    const target = Math.max(0, Math.min(1, volumePercent / 100));
    if (this.activeUrl && !this.activeDeck.paused) {
      this.activeDeck.volume = target;
    }
  }

  public transitionTo(opts: TransitionOptions): void {
    if (this.disposed) return;
    const cleanUrl = opts.url.trim();
    if (!cleanUrl) {
      this.fadeOut(opts.fadeMs ?? 600);
      return;
    }

    const targetVol = Math.max(0, Math.min(1, opts.volume / 100));
    const fadeMs = Math.max(0, Math.min(4000, opts.fadeMs ?? 900));

    // Same track already playing and no forced restart -> smoothly adjust volume only
    if (this.activeUrl === cleanUrl && !opts.forceRestart) {
      this.activeDeck.loop = opts.loop;
      if (this.activeDeck.paused) {
        void this.activeDeck.play().catch(() => {});
      }
      this.rampSingle(this.activeDeck, this.activeDeck.volume, targetVol, Math.min(fadeMs, 450));
      return;
    }

    this.cancelFade();
    const outgoing = this.activeDeck;
    const incoming = this.standbyDeck;
    const outgoingStartVol = outgoing.paused ? 0 : outgoing.volume;

    incoming.pause();
    incoming.src = cleanUrl;
    incoming.loop = opts.loop;
    incoming.volume = fadeMs > 0 ? 0 : targetVol;
    this.safeSeek(incoming, opts.startAtSec ?? 0);

    this.activeSlot = this.activeSlot === 'a' ? 'b' : 'a';
    this.activeUrl = cleanUrl;

    void incoming.play().catch(() => {
      // Autoplay might be deferred until user gesture
    });

    if (fadeMs === 0) {
      outgoing.pause();
      outgoing.volume = 0;
      incoming.volume = targetVol;
      return;
    }

    const startTime = performance.now();
    const step = (now: number) => {
      if (this.disposed) return;
      const t = Math.min(1, (now - startTime) / fadeMs);
      // Equal-power-like gentle easing
      const easeIn = Math.sin((t * Math.PI) / 2);
      const easeOut = Math.cos((t * Math.PI) / 2);

      incoming.volume = Math.max(0, Math.min(1, targetVol * easeIn));
      outgoing.volume = Math.max(0, Math.min(1, outgoingStartVol * easeOut));

      if (t < 1) {
        this.fadeRafId = requestAnimationFrame(step);
      } else {
        this.fadeRafId = null;
        outgoing.pause();
        outgoing.volume = 0;
        incoming.volume = targetVol;
      }
    };
    this.fadeRafId = requestAnimationFrame(step);
  }

  private rampSingle(audio: HTMLAudioElement, from: number, to: number, durationMs: number): void {
    this.cancelFade();
    if (durationMs <= 0 || Math.abs(from - to) < 0.01) {
      audio.volume = to;
      return;
    }
    const startTime = performance.now();
    const step = (now: number) => {
      if (this.disposed) return;
      const t = Math.min(1, (now - startTime) / durationMs);
      audio.volume = Math.max(0, Math.min(1, from + (to - from) * t));
      if (t < 1) {
        this.fadeRafId = requestAnimationFrame(step);
      } else {
        this.fadeRafId = null;
      }
    };
    this.fadeRafId = requestAnimationFrame(step);
  }

  public fadeOut(fadeMs = 700): void {
    if (this.disposed) return;
    this.cancelFade();
    const a = this.deckA;
    const b = this.deckB;
    const startA = a.paused ? 0 : a.volume;
    const startB = b.paused ? 0 : b.volume;
    this.activeUrl = '';

    if (fadeMs <= 0 || (startA === 0 && startB === 0)) {
      a.pause();
      b.pause();
      a.volume = 0;
      b.volume = 0;
      return;
    }

    const startTime = performance.now();
    const step = (now: number) => {
      if (this.disposed) return;
      const t = Math.min(1, (now - startTime) / fadeMs);
      const factor = 1 - t;
      a.volume = Math.max(0, Math.min(1, startA * factor));
      b.volume = Math.max(0, Math.min(1, startB * factor));
      if (t < 1) {
        this.fadeRafId = requestAnimationFrame(step);
      } else {
        this.fadeRafId = null;
        a.pause();
        b.pause();
        a.volume = 0;
        b.volume = 0;
      }
    };
    this.fadeRafId = requestAnimationFrame(step);
  }

  public stopAll(): void {
    this.cancelFade();
    this.activeUrl = '';
    this.deckA.pause();
    this.deckB.pause();
    this.deckA.volume = 0;
    this.deckB.volume = 0;
  }

  public dispose(): void {
    this.disposed = true;
    this.stopAll();
    this.deckA.src = '';
    this.deckB.src = '';
  }
}
