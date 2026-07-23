import { describe, it, expect } from 'vitest';
import {
  primaryLang,
  groupByLanguage,
  availableLanguages,
  hasVoiceForLanguage,
  resolveVoice,
} from '../../src/engine/voices/voices';
import type { Voice } from '../../src/domain/model/types';

const voices: Voice[] = [
  { id: 'en-US-1', name: 'Alex', lang: 'en-US', localService: true, default: true },
  { id: 'en-GB-1', name: 'Daniel', lang: 'en-GB', localService: true, default: false },
  { id: 'es-ES-1', name: 'Monica', lang: 'es-ES', localService: true, default: false },
];

describe('voices helpers', () => {
  it('primaryLang extracts the primary subtag', () => {
    expect(primaryLang('en-US')).toBe('en');
    expect(primaryLang('es')).toBe('es');
  });

  it('groups voices by primary language', () => {
    const groups = groupByLanguage(voices);
    expect(groups.get('en')).toHaveLength(2);
    expect(groups.get('es')).toHaveLength(1);
  });

  it('lists available languages sorted', () => {
    expect(availableLanguages(voices)).toEqual(['en', 'es']);
  });

  it('detects voice availability for a language', () => {
    expect(hasVoiceForLanguage(voices, 'en')).toBe(true);
    expect(hasVoiceForLanguage(voices, 'fr')).toBe(false);
  });

  it('resolves an exact voice id', () => {
    expect(resolveVoice(voices, 'es-ES-1', 'en')!.id).toBe('es-ES-1');
  });

  it('falls back to same primary language when id missing', () => {
    expect(resolveVoice(voices, 'missing', 'en-AU')!.lang).toBe('en-US');
  });

  it('falls back to default then first when language has no voice', () => {
    expect(resolveVoice(voices, undefined, 'fr')!.default).toBe(true);
  });

  it('returns null when there are no voices at all', () => {
    expect(resolveVoice([], 'x', 'en')).toBeNull();
  });
});
