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
    const synth = {
      speaking: false,
      paused: false,
      pending: false,
      _current: null as StubUtterance | null,
      _timer: 0 as unknown as ReturnType<typeof setTimeout>,
      getVoices: () => voices,
      addEventListener() {},
      removeEventListener() {},
      speak(u: StubUtterance) {
        this.cancel();
        this._current = u;
        this.speaking = true;
        u.onstart?.();
        this._timer = setTimeout(() => {
          this.speaking = false;
          const done = this._current;
          this._current = null;
          done?.onend?.();
        }, 50);
      },
      cancel() {
        clearTimeout(this._timer);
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
    // @ts-expect-error install stub
    window.speechSynthesis = synth;
    // @ts-expect-error install stub
    window.SpeechSynthesisUtterance = StubUtterance;
  });
}
