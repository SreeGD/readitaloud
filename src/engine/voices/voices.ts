// Voice discovery helpers: language grouping and fallback resolution (FR-018/FR-019).
// Pure functions over a Voice[] — no browser calls, so they are unit-testable.
import type { Voice } from '../../domain/model/types';

/** Primary subtag of a BCP-47 tag: "en-US" -> "en". */
export function primaryLang(lang: string): string {
  return (lang.split('-')[0] || lang).toLowerCase();
}

/** Voices grouped by primary language, each group sorted by name. */
export function groupByLanguage(voices: Voice[]): Map<string, Voice[]> {
  const groups = new Map<string, Voice[]>();
  for (const v of voices) {
    const key = primaryLang(v.lang);
    const list = groups.get(key) ?? [];
    list.push(v);
    groups.set(key, list);
  }
  for (const list of groups.values()) list.sort((a, b) => a.name.localeCompare(b.name));
  return groups;
}

/** The set of primary languages that have at least one voice. */
export function availableLanguages(voices: Voice[]): string[] {
  return [...groupByLanguage(voices).keys()].sort();
}

/** Voices belonging to a given primary language (empty if none). */
export function voicesForLanguage(voices: Voice[], language: string): Voice[] {
  const p = primaryLang(language);
  return voices.filter((v) => primaryLang(v.lang) === p);
}

/** Human-readable language name in English, e.g. "en" -> "English". */
export function languageLabel(code: string): string {
  try {
    const dn = new Intl.DisplayNames(['en'], { type: 'language' });
    return dn.of(primaryLang(code)) ?? code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

/** True if a language (by primary subtag) has any voice. */
export function hasVoiceForLanguage(voices: Voice[], language: string): boolean {
  const p = primaryLang(language);
  return voices.some((v) => primaryLang(v.lang) === p);
}

/**
 * Resolve the voice to actually use given a desired id + language.
 * Order: exact id -> exact lang -> same primary lang -> engine default -> first.
 * Returns null only when there are no voices at all.
 */
export function resolveVoice(
  voices: Voice[],
  desiredId: string | undefined,
  language: string,
): Voice | null {
  if (voices.length === 0) return null;
  const p = primaryLang(language);
  return (
    (desiredId ? voices.find((v) => v.id === desiredId) : undefined) ??
    voices.find((v) => v.lang.toLowerCase() === language.toLowerCase()) ??
    voices.find((v) => primaryLang(v.lang) === p) ??
    voices.find((v) => v.default) ??
    voices[0] ??
    null
  );
}
