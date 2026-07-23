import { useMemo } from 'react';
import type { Voice } from '../../domain/model/types';
import { availableLanguages, languageLabel } from '../../engine/voices/voices';

interface Props {
  voices: Voice[];
  language: string;
  onSelect: (language: string) => void;
}

/** Choose the reading language; English is the default (FR-017, FR-018). */
export function LanguageSelector({ voices, language, onSelect }: Props) {
  // Offer languages that have voices, always including English and the current
  // selection so the control reflects the active language even with no voice.
  const languages = useMemo(() => {
    const set = new Set(availableLanguages(voices));
    set.add('en');
    set.add(language);
    return [...set].sort();
  }, [voices, language]);

  return (
    <label className="language-selector">
      <span className="language-selector__label">Language</span>
      <select value={language} onChange={(e) => onSelect(e.target.value)} aria-label="Reading language">
        {languages.map((code) => (
          <option key={code} value={code}>
            {languageLabel(code)}
          </option>
        ))}
      </select>
    </label>
  );
}
