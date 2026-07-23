import { describe, it, expect } from 'vitest';
import {
  availableLanguages,
  voicesForLanguage,
  languageLabel,
  resolveVoice,
  hasVoiceForLanguage,
} from '../../src/engine/voices/voices';
import type { Voice } from '../../src/domain/model/types';

const voices: Voice[] = [
  { id: 'en-US-1', name: 'Alex', lang: 'en-US', localService: true, default: true },
  { id: 'en-GB-1', name: 'Daniel', lang: 'en-GB', localService: true, default: false },
  { id: 'es-ES-1', name: 'Monica', lang: 'es-ES', localService: true, default: false },
];

describe('language selection helpers', () => {
  it('renders human-readable language names', () => {
    expect(languageLabel('en')).toBe('English');
    expect(languageLabel('es')).toBe('Spanish');
    expect(languageLabel('en-US')).toBe('English');
  });

  it('falls back to the code for unknown languages', () => {
    expect(languageLabel('zz')).toBeTruthy();
  });

  it('lists only languages that have voices', () => {
    expect(availableLanguages(voices)).toEqual(['en', 'es']);
  });

  it('filters voices for a language (all its regional variants)', () => {
    expect(voicesForLanguage(voices, 'en').map((v) => v.id)).toEqual(['en-US-1', 'en-GB-1']);
    expect(voicesForLanguage(voices, 'es')).toHaveLength(1);
  });

  it('returns no voices for a language with none installed', () => {
    expect(voicesForLanguage(voices, 'fr')).toEqual([]);
    expect(hasVoiceForLanguage(voices, 'fr')).toBe(false);
  });

  it('falls back to a working voice when the language has none (FR-019)', () => {
    // Selecting French with no French voice resolves to a usable fallback.
    const fallback = resolveVoice(voices, undefined, 'fr');
    expect(fallback).not.toBeNull();
    expect(fallback!.default).toBe(true);
  });

  it('selects a matching voice when the language has one', () => {
    expect(resolveVoice(voices, undefined, 'es')!.id).toBe('es-ES-1');
  });
});
