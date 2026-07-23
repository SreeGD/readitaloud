// Reading-session state machine (data-model.md, contracts/ui-contracts.md).
// Framework-free (constitution Principle V). Speaks ONE segment at a time via the
// injected SpeechEngine; the engine never sequences — this does. That is what makes
// highlight sync, seek, and (later) verse navigation reliable across browsers.
import type { PlaybackSettings, ReadingDocument, SessionStatus } from '../model/types';
import type { SpeechEngine, SpeechError } from '../../engine/speech/speech-engine';

export interface SessionState {
  status: SessionStatus;
  /** Segment index currently/last spoken; drives highlight. null when idle/ended. */
  activeIndex: number | null;
  /** Optional word cursor within the active segment when the engine emits it. */
  wordCharIndex: number | null;
  error: SpeechError | null;
}

export interface ReadingSessionOptions {
  onChange?: (state: SessionState) => void;
}

export class ReadingSession {
  private doc: ReadingDocument | null = null;
  private settings: PlaybackSettings;
  private state: SessionState = {
    status: 'idle',
    activeIndex: null,
    wordCharIndex: null,
    error: null,
  };

  constructor(
    private readonly engine: SpeechEngine,
    settings: PlaybackSettings,
    private readonly options: ReadingSessionOptions = {},
  ) {
    this.settings = settings;
  }

  getState(): SessionState {
    return this.state;
  }

  /** Load a new document. Resets to idle at the first playable segment. */
  load(doc: ReadingDocument): void {
    this.engine.cancel();
    this.doc = doc;
    const first = this.firstPlayableFrom(0);
    this.setState({
      status: 'idle',
      activeIndex: null,
      wordCharIndex: null,
      error: null,
    });
    // Position (where play() will start) tracked via activeIndex-on-play; store separately.
    this.pending = first ?? 0;
  }

  /** Index play() will start from when not already mid-segment. */
  private pending = 0;

  /** Live settings update (voice/rate/pitch/volume). Re-speaks current segment so
   *  a change takes effect immediately without losing the reader's place (FR-007). */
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

  play(): void {
    if (!this.doc) return;
    if (this.state.status === 'paused') {
      this.resume();
      return;
    }
    if (this.state.status === 'playing') return;
    const start =
      this.state.activeIndex ?? this.pending ?? this.firstPlayableFrom(0) ?? 0;
    const idx = this.firstPlayableFrom(start);
    if (idx === null) {
      this.setState({ ...this.state, status: 'ended', activeIndex: null });
      return;
    }
    this.speakSegment(idx);
  }

  pause(): void {
    if (this.state.status !== 'playing') return;
    this.engine.pause();
    this.setState({ ...this.state, status: 'paused' });
  }

  resume(): void {
    if (this.state.status !== 'paused') return;
    this.engine.resume();
    this.setState({ ...this.state, status: 'playing' });
  }

  stop(): void {
    this.engine.cancel();
    this.pending = 0;
    this.setState({ status: 'idle', activeIndex: null, wordCharIndex: null, error: null });
  }

  /** Move to a segment and read from there (FR-010). */
  seek(index: number): void {
    if (!this.doc) return;
    const clamped = Math.max(0, Math.min(index, this.doc.segments.length - 1));
    const idx = this.firstPlayableFrom(clamped);
    if (idx === null) return;
    this.speakSegment(idx);
  }

  // ---- internals ----

  private speakSegment(index: number): void {
    if (!this.doc) return;
    const seg = this.doc.segments[index];
    if (!seg) return;
    this.pending = index;
    this.setState({
      status: 'playing',
      activeIndex: index,
      wordCharIndex: null,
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
        if (this.state.activeIndex !== index) return; // superseded by seek/settings change
        const next = this.firstPlayableFrom(index + 1);
        if (next === null) {
          this.setState({
            status: 'ended',
            activeIndex: null,
            wordCharIndex: null,
            error: null,
          });
        } else {
          this.speakSegment(next);
        }
      },
      onError: (err) => {
        if (err.type === 'interrupted') return; // expected on seek/settings/stop
        this.setState({ ...this.state, status: 'idle', error: err });
      },
    });
  }

  /** First segment at or after `from` that has speakable text. */
  private firstPlayableFrom(from: number): number | null {
    if (!this.doc) return null;
    for (let i = Math.max(0, from); i < this.doc.segments.length; i++) {
      if ((this.doc.segments[i]?.spokenText ?? '').trim().length > 0) return i;
    }
    return null;
  }

  private setState(next: SessionState): void {
    this.state = next;
    this.options.onChange?.(next);
  }
}
