import { useCallback, useState } from 'react';
import type { Preferences } from '../../domain/model/types';
import { loadPreferences, savePreferences } from '../../persistence/preferences';

/** Preferences state backed by localStorage. Every update persists (FR-020). */
export function usePreferences(): [Preferences, (update: Partial<Preferences>) => void] {
  const [prefs, setPrefs] = useState<Preferences>(() => loadPreferences());

  const update = useCallback((patch: Partial<Preferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  }, []);

  return [prefs, update];
}
