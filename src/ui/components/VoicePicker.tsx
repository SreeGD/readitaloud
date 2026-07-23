import { useMemo } from 'react';
import type { Voice } from '../../domain/model/types';
import { groupByLanguage } from '../../engine/voices/voices';

interface Props {
  voices: Voice[];
  voiceId: string;
  onSelect: (voiceId: string) => void;
}

/** Choose among device voices (FR-008), grouped by language (ready for FR-018). */
export function VoicePicker({ voices, voiceId, onSelect }: Props) {
  const groups = useMemo(() => groupByLanguage(voices), [voices]);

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
