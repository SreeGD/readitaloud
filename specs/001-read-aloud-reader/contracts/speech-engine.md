# Contract: SpeechEngine

The seam between the reading-session state machine and the browser TTS. A real `WebSpeechEngine` wraps `window.speechSynthesis`; a `FakeSpeechEngine` drives deterministic tests. The player NEVER touches `speechSynthesis` directly.

## Interface

```ts
interface SpeechEngine {
  /** Voices currently available on this device. May be empty on first call
   *  before the engine populates them (see onVoicesChanged). */
  getVoices(): Voice[];

  /** Fires when the device voice list becomes available or changes. */
  onVoicesChanged(cb: (voices: Voice[]) => void): Unsubscribe;

  /** Speak ONE segment. Resolves via callbacks, not a promise, so the
   *  player can react to boundary/pause without races. */
  speak(req: SpeakRequest): void;

  /** Immediately stop current speech and clear any queued utterance. */
  cancel(): void;

  /** Pause/resume the current utterance in place (where supported). */
  pause(): void;
  resume(): void;

  /** True if the environment can synthesize speech at all. */
  isAvailable(): boolean;
}

interface SpeakRequest {
  text: string;                 // Segment.spokenText
  voiceId: string;              // resolved against getVoices(); fallback if missing
  rate: number;                 // clamped 0.5–2.0
  pitch: number;                // clamped 0–2
  volume: number;               // clamped 0–1
  lang: string;                 // BCP-47
  onStart?: () => void;
  onBoundary?: (charIndex: number) => void; // OPTIONAL word cursor; may never fire
  onEnd?: () => void;           // segment finished normally
  onError?: (err: SpeechError) => void;
}

type SpeechError =
  | { type: 'no-voice' }        // requested/fallback voice unusable
  | { type: 'not-allowed' }     // autoplay/gesture policy blocked speech
  | { type: 'interrupted' }     // cancelled by a newer speak()/cancel()
  | { type: 'synthesis-failed'; detail?: string };
```

## Behavioral guarantees

- **One segment per `speak`.** The player, not the engine, sequences segments. This is what makes highlight/seek/verse-pause reliable (research §2).
- **`onEnd` MUST fire** exactly once for a segment that completes, and MUST NOT fire after `cancel()` for that segment (an `interrupted` error may fire instead).
- **`onBoundary` is best-effort.** Consumers MUST render correctly when it never fires (segment-level highlight is the floor; word cursor is the enhancement).
- **`cancel()` is idempotent** and safe to call in any state.
- **`isAvailable()` false** → the app shows on-screen text and disables audio controls with an explanatory banner (FR-022, "no voices" edge case), rather than erroring.
- **Voice list race**: consumers MUST handle an initially-empty `getVoices()` and update via `onVoicesChanged` (Chrome populates asynchronously).

## Test double (`FakeSpeechEngine`)

- Configurable voice list (including the empty case).
- `speak()` schedules deterministic `onStart` → optional `onBoundary`(s) → `onEnd` on a controllable virtual clock so the player state machine is testable without real audio or timing flakiness.
- Can be told to emit each `SpeechError` type on demand.
