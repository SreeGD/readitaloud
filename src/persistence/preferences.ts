// Preferences persistence (localStorage). Small key/value only — documents go to
// IndexedDB. Browser-local by constitution (Principle II). Range clamping and
// voice/language reconciliation happen here (FR-013/FR-017/FR-019/FR-020).
import type { Preferences, Voice } from '../domain/model/types';
import { resolveVoice } from '../engine/voices/voices';

const STORAGE_KEY = 'readitaloud.preferences.v1';

export const RATE_RANGE = { min: 0.5, max: 2, default: 1 } as const;
export const PITCH_RANGE = { min: 0, max: 2, default: 1 } as const;
export const VOLUME_RANGE = { min: 0, max: 1, default: 1 } as const;

export function defaultPreferences(): Preferences {
  return {
    voiceId: '',
    rate: RATE_RANGE.default,
    pitch: PITCH_RANGE.default,
    volume: VOLUME_RANGE.default,
    language: 'en', // English default on first use (FR-017)
    betweenVersePauseMs: 0,
    scriptureMode: false,
  };
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/** Coerce arbitrary stored/partial data into valid Preferences. */
export function sanitize(raw: Partial<Preferences> | null | undefined): Preferences {
  const d = defaultPreferences();
  if (!raw || typeof raw !== 'object') return d;
  return {
    voiceId: typeof raw.voiceId === 'string' ? raw.voiceId : d.voiceId,
    rate: clamp(raw.rate as number, RATE_RANGE.min, RATE_RANGE.max, d.rate),
    pitch: clamp(raw.pitch as number, PITCH_RANGE.min, PITCH_RANGE.max, d.pitch),
    volume: clamp(raw.volume as number, VOLUME_RANGE.min, VOLUME_RANGE.max, d.volume),
    language: typeof raw.language === 'string' && raw.language ? raw.language : d.language,
    betweenVersePauseMs: clamp(raw.betweenVersePauseMs as number, 0, 60_000, d.betweenVersePauseMs),
    scriptureMode: typeof raw.scriptureMode === 'boolean' ? raw.scriptureMode : d.scriptureMode,
  };
}

export function loadPreferences(storage: Storage = globalThis.localStorage): Preferences {
  try {
    const rawStr = storage?.getItem(STORAGE_KEY);
    if (!rawStr) return defaultPreferences();
    return sanitize(JSON.parse(rawStr));
  } catch {
    return defaultPreferences();
  }
}

export function savePreferences(
  prefs: Preferences,
  storage: Storage = globalThis.localStorage,
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(sanitize(prefs)));
  } catch {
    // Storage may be unavailable (private mode / disabled); preferences are
    // best-effort and must never break reading.
  }
}

/**
 * Reconcile persisted voice/language against the voices actually available now
 * (FR-019). Returns prefs with a usable voiceId; if no voice exists at all,
 * voiceId is left empty and the caller shows the no-voice message.
 */
export function reconcileWithVoices(prefs: Preferences, voices: Voice[]): Preferences {
  const resolved = resolveVoice(voices, prefs.voiceId || undefined, prefs.language);
  return resolved ? { ...prefs, voiceId: resolved.id } : { ...prefs, voiceId: '' };
}
