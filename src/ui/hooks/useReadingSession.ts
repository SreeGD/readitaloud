import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  PlaybackSettings,
  ReadingDocument,
  RepeatState,
} from '../../domain/model/types';
import type { SpeechEngine } from '../../engine/speech/speech-engine';
import { ReadingSession, type SessionState } from '../../domain/player/reading-session';

export interface ReadingSessionApi {
  status: SessionState['status'];
  activeIndex: number | null;
  wordCharIndex: number | null;
  repeat: RepeatState;
  error: SessionState['error'];
  load(doc: ReadingDocument, opts?: { startIndex?: number }): void;
  play(): void;
  pause(): void;
  resume(): void;
  stop(): void;
  seek(index: number): void;
  next(): void;
  prev(): void;
  setRepeat(repeat: RepeatState): void;
}

const IDLE: SessionState = {
  status: 'idle',
  activeIndex: null,
  wordCharIndex: null,
  repeat: { mode: 'off' },
  error: null,
};

/** Bridge the framework-free ReadingSession to React (contracts/ui-contracts.md). */
export function useReadingSession(
  engine: SpeechEngine | null,
  settings: PlaybackSettings,
): ReadingSessionApi {
  const [state, setState] = useState<SessionState>(IDLE);

  // One session per engine instance.
  const session = useMemo(() => {
    if (!engine) return null;
    return new ReadingSession(engine, settings, { onChange: setState });
    // settings intentionally excluded — live updates go through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine]);

  // Push live settings changes into the running session.
  useEffect(() => {
    session?.setSettings(settings);
  }, [session, settings]);

  const load = useCallback(
    (doc: ReadingDocument, opts?: { startIndex?: number }) => session?.load(doc, opts),
    [session],
  );
  const play = useCallback(() => session?.play(), [session]);
  const pause = useCallback(() => session?.pause(), [session]);
  const resume = useCallback(() => session?.resume(), [session]);
  const stop = useCallback(() => session?.stop(), [session]);
  const seek = useCallback((i: number) => session?.seek(i), [session]);
  const next = useCallback(() => session?.next(), [session]);
  const prev = useCallback(() => session?.prev(), [session]);
  const setRepeat = useCallback((r: RepeatState) => session?.setRepeat(r), [session]);

  return {
    status: state.status,
    activeIndex: state.activeIndex,
    wordCharIndex: state.wordCharIndex,
    repeat: state.repeat,
    error: state.error,
    load,
    play,
    pause,
    resume,
    stop,
    seek,
    next,
    prev,
    setRepeat,
  };
}
