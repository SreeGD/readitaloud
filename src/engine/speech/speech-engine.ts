// SpeechEngine contract (contracts/speech-engine.md). The player NEVER touches
// window.speechSynthesis directly — it goes through this seam so logic is testable
// with FakeSpeechEngine (constitution Principle V).
import type { Voice } from '../../domain/model/types';

export type Unsubscribe = () => void;

export type SpeechError =
  | { type: 'no-voice' }
  | { type: 'not-allowed' }
  | { type: 'interrupted' }
  | { type: 'synthesis-failed'; detail?: string };

export interface SpeakRequest {
  /** Segment.spokenText. */
  text: string;
  voiceId: string;
  rate: number;
  pitch: number;
  volume: number;
  /** BCP-47. */
  lang: string;
  onStart?: () => void;
  /** OPTIONAL word cursor; may never fire on some voices/platforms. */
  onBoundary?: (charIndex: number) => void;
  onEnd?: () => void;
  onError?: (err: SpeechError) => void;
}

export interface SpeechEngine {
  /** Voices currently available. May be empty before the list populates. */
  getVoices(): Voice[];
  /** Fires when the device voice list becomes available or changes. */
  onVoicesChanged(cb: (voices: Voice[]) => void): Unsubscribe;
  /** Speak ONE segment. Sequencing is the player's job, not the engine's. */
  speak(req: SpeakRequest): void;
  /** Immediately stop current speech and clear any queued utterance. Idempotent. */
  cancel(): void;
  pause(): void;
  resume(): void;
  /** True if the environment can synthesize speech at all. */
  isAvailable(): boolean;
}
