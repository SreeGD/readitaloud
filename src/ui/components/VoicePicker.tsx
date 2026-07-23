import { useMemo } from 'react';
import type { Voice } from '../../domain/model/types';
import { groupByLanguage, voicesForLanguage } from '../../engine/voices/voices';

interface Props {
  voices: Voice[];
  voiceId: string;
  onSelect: (voiceId: string) => void;
  /** When set, show only voices for this language (falling back to all if none). */
  language?: string;
}

/** Choose among device voices (FR-008), filtered to the selected language (FR-018). */
export function VoicePicker({ voices, voiceId, onSelect, language }: Props) {
  const shown = useMemo(() => {
    if (!language) return voices;
    const filtered = voicesForLanguage(voices, language);
    return filtered.length > 0 ? filtered : voices; // keep a usable fallback
  }, [voices, language]);
  const groups = useMemo(() => groupByLanguage(shown), [shown]);

  if (voices.length === 0) {
    return (
      <label className="voice-picker">
        <span className="voice-picker__label">Voice</span>
        <select disabled aria-label="Voice">
          <option>No voices available</option>
        </select>
      </label>
    );
  }

  return (
    <label className="voice-picker">
      <span className="voice-picker__label">Voice</span>
      <select
        value={voiceId}
        onChange={(e) => onSelect(e.target.value)}
        aria-label="Voice"
      >
        {[...groups.entries()].map(([lang, list]) => (
          <optgroup key={lang} label={lang.toUpperCase()}>
            {list.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.lang})
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
