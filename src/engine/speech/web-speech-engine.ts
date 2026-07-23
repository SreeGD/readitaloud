// Real speech engine backed by the browser Web Speech API. Client-side only,
// no cloud TTS (constitution Principle I).
import type { Voice } from '../../domain/model/types';
import type { SpeakRequest, SpeechEngine, SpeechError, Unsubscribe } from './speech-engine';

function toVoice(v: SpeechSynthesisVoice): Voice {
  return {
    id: v.voiceURI || v.name,
    name: v.name,
    lang: v.lang,
    localService: v.localService,
    default: v.default,
  };
}

export class WebSpeechEngine implements SpeechEngine {
  private readonly synth: SpeechSynthesis;

  constructor(synth: SpeechSynthesis | undefined = globalThis.speechSynthesis) {
    if (!synth) {
      throw new Error('Web Speech API is not available in this environment');
    }
    this.synth = synth;
  }

  static isSupported(): boolean {
    return typeof globalThis !== 'undefined' && 'speechSynthesis' in globalThis;
  }

  getVoices(): Voice[] {
    return this.synth.getVoices().map(toVoice);
  }

  onVoicesChanged(cb: (voices: Voice[]) => void): Unsubscribe {
    const handler = () => cb(this.getVoices());
    this.synth.addEventListener('voiceschanged', handler);
    return () => this.synth.removeEventListener('voiceschanged', handler);
  }

  private resolveVoice(voiceId: string, lang: string): SpeechSynthesisVoice | undefined {
    const voices = this.synth.getVoices();
    return (
      voices.find((v) => (v.voiceURI || v.name) === voiceId) ??
      voices.find((v) => v.lang === lang) ??
      voices.find((v) => v.lang.split('-')[0] === lang.split('-')[0]) ??
      voices.find((v) => v.default) ??
      voices[0]
    );
  }

  speak(req: SpeakRequest): void {
    // Cancel anything in flight; the player owns sequencing.
    this.synth.cancel();

    const utter = new SpeechSynthesisUtterance(req.text);
    const voice = this.resolveVoice(req.voiceId, req.lang);
    if (voice) utter.voice = voice;
    utter.lang = voice?.lang ?? req.lang;
    utter.rate = req.rate;
    utter.pitch = req.pitch;
    utter.volume = req.volume;

    utter.onstart = () => req.onStart?.();
    utter.onboundary = (e) => {
      if (e.name === 'word' || e.name === undefined) req.onBoundary?.(e.charIndex);
    };
    utter.onend = () => {
      req.onEnd?.();
    };
    utter.onerror = (e) => {
      req.onError?.(mapError(e.error));
    };

    this.synth.speak(utter);
  }

  cancel(): void {
    this.synth.cancel();
  }

  pause(): void {
    this.synth.pause();
  }

  resume(): void {
    this.synth.resume();
  }

  isAvailable(): boolean {
    return WebSpeechEngine.isSupported() && this.synth.getVoices().length > 0;
  }
}

function mapError(error: string | undefined): SpeechError {
  switch (error) {
    case 'not-allowed':
    case 'audio-busy':
      return { type: 'not-allowed' };
    case 'interrupted':
    case 'canceled':
      return { type: 'interrupted' };
    case 'voice-unavailable':
    case 'language-unavailable':
      return { type: 'no-voice' };
    default:
      return { type: 'synthesis-failed', detail: error };
  }
}
