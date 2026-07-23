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
