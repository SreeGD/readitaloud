import type { Page } from '@playwright/test';

/**
 * Install a deterministic window.speechSynthesis before app scripts run, so E2E
 * flows don't depend on the machine's installed voices. Each utterance completes
 * on a short timer, which drives the reader's segment-by-segment advance.
 */
export async function installSpeechStub(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const voices = [
      { voiceURI: 'stub-en', name: 'Stub English', lang: 'en-US', localService: true, default: true },
      { voiceURI: 'stub-es', name: 'Voz Española', lang: 'es-ES', localService: true, default: false },
    ];
    class StubUtterance extends EventTarget {
      text: string;
      voice: unknown = null;
      lang = 'en-US';
      rate = 1;
      pitch = 1;
      volume = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onboundary: (() => void) | null = null;
      constructor(text: string) {
        super();
        this.text = text;
      }
    }
    // Utterances stay "in progress" (like real multi-second speech) rather than
    // auto-completing, so tests interact with a stable active segment. The player
    // sequences one segment at a time; a new speak() cancels the previous one.
    const synth = {
      speaking: false,
      paused: false,
      pending: false,
      _current: null as StubUtterance | null,
      getVoices: () => voices,
      addEventListener() {},
      removeEventListener() {},
      speak(u: StubUtterance) {
        this.cancel();
        this._current = u;
        this.speaking = true;
        u.onstart?.();
      },
      cancel() {
        this._current = null;
        this.speaking = false;
      },
      pause() {
        this.paused = true;
      },
      resume() {
        this.paused = false;
      },
    };
    // window.speechSynthesis is a read-only accessor on the prototype; a plain
    // assignment silently fails, so define an own data property that shadows it.
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: StubUtterance,
      configurable: true,
      writable: true,
    });
  });
}
