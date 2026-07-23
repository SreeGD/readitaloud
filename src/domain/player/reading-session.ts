// Reading-session state machine (data-model.md, contracts/ui-contracts.md).
// Framework-free (constitution Principle V). Speaks ONE segment at a time via the
// injected SpeechEngine; the engine never sequences — this does. That is what makes
// highlight sync, seek, verse navigation, and between-verse pauses reliable.
import type {
  PlaybackSettings,
  ReadingDocument,
  RepeatState,
  SessionStatus,
} from '../model/types';
import type { SpeechEngine, SpeechError } from '../../engine/speech/speech-engine';

export interface SessionState {
  status: SessionStatus;
  /** Segment index currently/last spoken; drives highlight. null when idle/ended. */
  activeIndex: number | null;
  /** Optional word cursor within the active segment when the engine emits it. */
  wordCharIndex: number | null;
  repeat: RepeatState;
  error: SpeechError | null;
}

/** Deferred-callback scheduler (setTimeout by default; a fake in tests). */
export type Scheduler = (cb: () => void, ms: number) => void;

export interface ReadingSessionOptions {
  onChange?: (state: SessionState) => void;
  schedule?: Scheduler;
}

const defaultScheduler: Scheduler = (cb, ms) => {
  setTimeout(cb, ms);
};

export class ReadingSession {
  private doc: ReadingDocument | null = null;
  private settings: PlaybackSettings;
  private readonly schedule: Scheduler;
  /** Index play() will start from when not already mid-segment. */
  private pending = 0;
  /** True while an utterance is in flight (used to resume correctly from a gap). */
  private speaking = false;
  private state: SessionState = {
    status: 'idle',
    activeIndex: null,
    wordCharIndex: null,
    repeat: { mode: 'off' },
    error: null,
  };

  constructor(
    private readonly engine: SpeechEngine,
    settings: PlaybackSettings,
    private readonly options: ReadingSessionOptions = {},
  ) {
    this.settings = settings;
    this.schedule = options.schedule ?? defaultScheduler;
  }

  getState(): SessionState {
    return this.state;
  }

  /** Load a document. Optionally resume at a starting segment (FR-016). */
  load(doc: ReadingDocument, opts: { startIndex?: number } = {}): void {
    this.engine.cancel();
    this.speaking = false;
    this.doc = doc;
    const start = this.firstPlayableFrom(opts.startIndex ?? 0) ?? 0;
    this.pending = start;
    this.setState({
      status: 'idle',
      activeIndex: opts.startIndex != null && opts.startIndex > 0 ? start : null,
      wordCharIndex: null,
      repeat: { mode: 'off' },
      error: null,
    });
  }

  /** Live settings update. Re-speaks the current segment on a speaking-param change
   *  so it takes effect immediately without losing the reader's place (FR-007). */
  setSettings(settings: PlaybackSettings): void {
    const speakingChanged =
      settings.voiceId !== this.settings.voiceId ||
      settings.rate !== this.settings.rate ||
      settings.pitch !== this.settings.pitch ||
      settings.volume !== this.settings.volume;
    this.settings = settings;
    if (this.state.status === 'playing' && speakingChanged && this.state.activeIndex !== null) {
      this.speakSegment(this.state.activeIndex);
    }
  }

  setRepeat(repeat: RepeatState): void {
    this.setState({ ...this.state, repeat });
  }

  play(): void {
    if (!this.doc) return;
    if (this.state.status === 'paused') return this.resume();
    if (this.state.status === 'playing') return;
    const start = this.state.activeIndex ?? this.pending ?? 0;
    const idx = this.firstPlayableFrom(start);
    if (idx === null) {
      this.setState({ ...this.state, status: 'ended', activeIndex: null });
      return;
    }
    this.speakSegment(idx);
  }

  pause(): void {
    if (this.state.status === 'playing') {
      this.engine.pause();
      this.setState({ ...this.state, status: 'paused' });
    } else if (this.state.status === 'between-verses') {
      // Cancel the pending auto-advance; resume() will pick up `pending`.
      this.setState({ ...this.state, status: 'paused' });
    }
  }

  resume(): void {
    if (this.state.status !== 'paused') return;
    if (this.speaking) {
      this.engine.resume();
      this.setState({ ...this.state, status: 'playing' });
    } else {
      // We were paused during a between-verse gap; start the pending verse.
      this.speakSegment(this.pending);
    }
  }

  stop(): void {
    this.engine.cancel();
    this.speaking = false;
    this.pending = 0;
    this.setState({
      status: 'idle',
      activeIndex: null,
      wordCharIndex: null,
      repeat: this.state.repeat,
      error: null,
    });
  }

  /** Move to a segment and read from there (FR-010). */
  seek(index: number): void {
    if (!this.doc) return;
    const clamped = Math.max(0, Math.min(index, this.doc.segments.length - 1));
    const idx = this.firstPlayableFrom(clamped);
    if (idx === null) return;
    this.speakSegment(idx);
  }

  /** Next verse/segment (FR-013). */
  next(): void {
    const from = (this.state.activeIndex ?? this.pending) + 1;
    const idx = this.firstPlayableFrom(from);
    if (idx !== null) this.speakSegment(idx);
  }

  /** Previous verse/segment (FR-013). */
  prev(): void {
    const from = (this.state.activeIndex ?? this.pending) - 1;
    const idx = this.lastPlayableBefore(from + 1);
    if (idx !== null) this.speakSegment(idx);
  }

  // ---- internals ----

  private speakSegment(index: number): void {
    if (!this.doc) return;
    const seg = this.doc.segments[index];
    if (!seg) return;
    this.pending = index;
    this.speaking = true;
    this.setState({
      status: 'playing',
      activeIndex: index,
      wordCharIndex: null,
      repeat: this.state.repeat,
      error: null,
    });
    this.engine.speak({
      text: seg.spokenText,
      voiceId: this.settings.voiceId,
      rate: this.settings.rate,
      pitch: this.settings.pitch,
      volume: this.settings.volume,
      lang: this.settings.language,
      onBoundary: (charIndex) => {
        if (this.state.activeIndex === index) {
          this.setState({ ...this.state, wordCharIndex: charIndex });
        }
      },
      onEnd: () => {
        if (this.state.activeIndex !== index) return; // superseded
        this.speaking = false;
        this.advanceAfter(index);
      },
      onError: (err) => {
        this.speaking = false;
        if (err.type === 'interrupted') return; // expected on seek/settings/stop
        this.setState({ ...this.state, status: 'idle', error: err });
      },
    });
  }

  private advanceAfter(index: number): void {
    const nextIndex = this.nextIndexFrom(index);
    if (nextIndex === null) {
      this.setState({
        status: 'ended',
        activeIndex: null,
        wordCharIndex: null,
        repeat: this.state.repeat,
        error: null,
      });
      return;
    }
    const pause = this.settings.betweenVersePauseMs;
    if (this.settings.scriptureMode && pause > 0) {
      this.pending = nextIndex;
      this.setState({ ...this.state, status: 'between-verses' });
      this.schedule(() => {
        if (this.state.status === 'between-verses') this.speakSegment(nextIndex);
      }, pause);
    } else {
      this.speakSegment(nextIndex);
    }
  }

  /** Where to go after finishing `index`, honoring repeat mode. */
  private nextIndexFrom(index: number): number | null {
    const { mode, from, to } = this.state.repeat;
    if (mode === 'segment') return index;
    if (mode === 'range' && from != null && to != null) {
      if (index >= to) return this.firstPlayableFrom(from);
      const next = this.firstPlayableFrom(index + 1);
      return next != null && next <= to ? next : this.firstPlayableFrom(from);
    }
    return this.firstPlayableFrom(index + 1);
  }

  private firstPlayableFrom(from: number): number | null {
    if (!this.doc) return null;
    for (let i = Math.max(0, from); i < this.doc.segments.length; i++) {
      if ((this.doc.segments[i]?.spokenText ?? '').trim().length > 0) return i;
    }
    return null;
  }

  private lastPlayableBefore(before: number): number | null {
    if (!this.doc) return null;
    for (let i = Math.min(before - 1, this.doc.segments.length - 1); i >= 0; i--) {
      if ((this.doc.segments[i]?.spokenText ?? '').trim().length > 0) return i;
    }
    return null;
  }

  private setState(next: SessionState): void {
    this.state = next;
    this.options.onChange?.(next);
  }
}
