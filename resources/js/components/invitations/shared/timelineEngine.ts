export interface TimelineKeyframe {
  timePct: number;
  value: number;
}

export type PropKeyframeMap = Record<string, TimelineKeyframe[]>;

export type ScenePhaseKey = 'enter' | 'exit';

export interface PhaseTimelineData {
  durationMs?: number;
  propKeyframes?: PropKeyframeMap;
}

export type PhaseTimelinesMap = Partial<Record<ScenePhaseKey, PhaseTimelineData>>;

export function interpolateKeyframes(
  list: TimelineKeyframe[] | undefined,
  fallback: number,
  pct: number,
): number {
  if (!list || list.length === 0) return fallback;
  const sorted = [...list].sort((a, b) => a.timePct - b.timePct);
  if (pct <= sorted[0].timePct) return sorted[0].value;
  if (pct >= sorted[sorted.length - 1].timePct) return sorted[sorted.length - 1].value;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (pct >= a.timePct && pct <= b.timePct) {
      const t = (pct - a.timePct) / Math.max(0.0001, b.timePct - a.timePct);
      return a.value + (b.value - a.value) * t;
    }
  }
  return fallback;
}

export function toggleKeyframeAtPct(
  list: TimelineKeyframe[] | undefined,
  pct: number,
  value: number,
): TimelineKeyframe[] {
  const existing = list || [];
  const hasHere = existing.some((k) => k.timePct === pct);
  if (hasHere) {
    return existing.filter((k) => k.timePct !== pct);
  }
  return [...existing, { timePct: pct, value }].sort((a, b) => a.timePct - b.timePct);
}

export function setKeyframeValueAtPct(
  list: TimelineKeyframe[] | undefined,
  pct: number,
  value: number,
): TimelineKeyframe[] {
  const existing = list || [];
  return [...existing.filter((k) => k.timePct !== pct), { timePct: pct, value }].sort(
    (a, b) => a.timePct - b.timePct,
  );
}
