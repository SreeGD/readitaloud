import type { SpeechEngine } from './speech-engine';
import { WebSpeechEngine } from './web-speech-engine';

/** Create the app's speech engine, or null if the browser has no Web Speech API. */
export function createSpeechEngine(): SpeechEngine | null {
  if (!WebSpeechEngine.isSupported()) return null;
  try {
    return new WebSpeechEngine();
  } catch {
    return null;
  }
}
