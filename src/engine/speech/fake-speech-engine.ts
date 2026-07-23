// Deterministic speech engine for tests (contracts/speech-engine.md).
// No real audio, no timers — the test drives progress via a virtual clock so the
// player state machine and highlighting are provable without flakiness.
import type { Voice } from '../../domain/model/types';
import type { SpeakRequest, SpeechEngine, SpeechError, Unsubscribe } from './speech-engine';

interface ScheduledUtterance {
  req: SpeakRequest;
  started: boolean;
}

export class FakeSpeechEngine implements SpeechEngine {
  private voices: Voice[];
  private voicesListeners = new Set<(voices: Voice[]) => void>();
  private queued: ScheduledUtterance | null = null;
  private paused = false;

  /** Log of every text handed to speak(), for assertions. */
  public readonly spoken: SpeakRequest[] = [];

  constructor(voices: Voice[] = [defaultVoice()]) {
    this.voices = voices;
  }

  getVoices(): Voice[] {
    return this.voices;
  }

  /** Simulate the async voice population Chrome does after load. */
  setVoices(voices: Voice[]): void {
    this.voices = voices;
    for (const cb of this.voicesListeners) cb(voices);
  }

  onVoicesChanged(cb: (voices: Voice[]) => void): Unsubscribe {
    this.voicesListeners.add(cb);
    return () => this.voicesListeners.delete(cb);
  }

  speak(req: SpeakRequest): void {
    // A new speak cancels the previous one (interrupted), matching the real engine.
    if (this.queued) this.queued.req.onError?.({ type: 'interrupted' });
    this.spoken.push(req);
    this.queued = { req, started: false };
    this.paused = false;
  }

  cancel(): void {
    this.queued = null;
    this.paused = false;
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  isAvailable(): boolean {
    return this.voices.length > 0;
  }

  // ---- Test controls (virtual clock) ----

  /** Advance the current utterance to its onStart callback. */
  tickStart(): void {
    if (this.queued && !this.queued.started && !this.paused) {
      this.queued.started = true;
      this.queued.req.onStart?.();
    }
  }

  /** Emit a word boundary at the given char index (optional path). */
  tickBoundary(charIndex: number): void {
    if (this.queued && this.queued.started && !this.paused) {
      this.queued.req.onBoundary?.(charIndex);
    }
  }

  /** Complete the current utterance (fires onEnd) and clear the queue. */
  tickEnd(): void {
    if (this.queued && !this.paused) {
      const { req } = this.queued;
      this.queued = null;
      req.onEnd?.();
    }
  }

  /** Convenience: start then end the current utterance. */
  finishCurrent(): void {
    this.tickStart();
    this.tickEnd();
  }

  /** Force an error on the current utterance. */
  emitError(err: SpeechError): void {
    if (this.queued) {
      const { req } = this.queued;
      this.queued = null;
      req.onError?.(err);
    }
  }

  get isSpeaking(): boolean {
    return this.queued !== null;
  }
}

function defaultVoice(): Voice {
  return { id: 'en-US-fake', name: 'Fake English', lang: 'en-US', localService: true, default: true };
}
