import { describe, it, expect } from 'vitest';
import {
  defaultPreferences,
  sanitize,
  loadPreferences,
  savePreferences,
  reconcileWithVoices,
} from '../../src/persistence/preferences';
import type { Voice } from '../../src/domain/model/types';

describe('preferences', () => {
  it('defaults to English and neutral playback values', () => {
    const d = defaultPreferences();
    expect(d.language).toBe('en');
    expect(d.rate).toBe(1);
    expect(d.scriptureMode).toBe(false);
  });

  it('clamps out-of-range numeric values', () => {
    const p = sanitize({ rate: 9, pitch: -3, volume: 5 });
    expect(p.rate).toBe(2);
    expect(p.pitch).toBe(0);
    expect(p.volume).toBe(1);
  });

  it('falls back to defaults for garbage input', () => {
    // @ts-expect-error testing defensive path
    expect(sanitize('nonsense').language).toBe('en');
    expect(sanitize(null)).toEqual(defaultPreferences());
  });

  it('round-trips through storage', () => {
    localStorage.clear();
    const prefs = { ...defaultPreferences(), rate: 1.25, voiceId: 'v1' };
    savePreferences(prefs);
    expect(loadPreferences()).toMatchObject({ rate: 1.25, voiceId: 'v1' });
  });

  it('returns defaults when nothing stored', () => {
    localStorage.clear();
    expect(loadPreferences()).toEqual(defaultPreferences());
  });

  it('reconciles a missing voice to an available fallback', () => {
    const voices: Voice[] = [
      { id: 'en-US-1', name: 'Alex', lang: 'en-US', localService: true, default: true },
    ];
    const out = reconcileWithVoices({ ...defaultPreferences(), voiceId: 'gone' }, voices);
    expect(out.voiceId).toBe('en-US-1');
  });

  it('leaves voiceId empty when no voices exist', () => {
    const out = reconcileWithVoices({ ...defaultPreferences(), voiceId: 'gone' }, []);
    expect(out.voiceId).toBe('');
  });
});
