import { useEffect, useState } from 'react';
import type { Voice } from '../../domain/model/types';
import type { SpeechEngine } from '../../engine/speech/speech-engine';

/** Live device voice list. Handles Chrome's async voice population. */
export function useVoices(engine: SpeechEngine | null): Voice[] {
  const [voices, setVoices] = useState<Voice[]>(() => engine?.getVoices() ?? []);

  useEffect(() => {
    if (!engine) return;
    setVoices(engine.getVoices());
    const unsub = engine.onVoicesChanged(setVoices);
    return unsub;
  }, [engine]);

  return voices;
}
