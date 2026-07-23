import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PlaybackSettings, ReadingDocument } from '../../domain/model/types';
import type { SpeechEngine } from '../../engine/speech/speech-engine';
import {
  ReadingSession,
  type SessionState,
} from '../../domain/player/reading-session';

export interface ReadingSessionApi {
  status: SessionState['status'];
  activeIndex: number | null;
  wordCharIndex: number | null;
  error: SessionState['error'];
  load(doc: ReadingDocument): void;
  play(): void;
  pause(): void;
  resume(): void;
  stop(): void;
  seek(index: number): void;
}

const IDLE: SessionState = {
  status: 'idle',
  activeIndex: null,
  wordCharIndex: null,
  error: null,
};

/** Bridge the framework-free ReadingSession to React (contracts/ui-contracts.md). */
export function useReadingSession(
  engine: SpeechEngine | null,
  settings: PlaybackSettings,
): ReadingSessionApi {
  const [state, setState] = useState<SessionState>(IDLE);
  const sessionRef = useRef<ReadingSession | null>(null);

  // One session per engine instance.
  const session = useMemo(() => {
    if (!engine) return null;
    const s = new ReadingSession(engine, settings, { onChange: setState });
    sessionRef.current = s;
    return s;
    // settings intentionally excluded — live updates go through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine]);

  // Push live settings changes into the running session (FR-007/FR-008/FR-011).
  useEffect(() => {
    session?.setSettings(settings);
  }, [session, settings]);

  const load = useCallback((doc: ReadingDocument) => session?.load(doc), [session]);
  const play = useCallback(() => session?.play(), [session]);
  const pause = useCallback(() => session?.pause(), [session]);
  const resume = useCallback(() => session?.resume(), [session]);
  const stop = useCallback(() => session?.stop(), [session]);
  const seek = useCallback((i: number) => session?.seek(i), [session]);

  return {
    status: state.status,
    activeIndex: state.activeIndex,
    wordCharIndex: state.wordCharIndex,
    error: state.error,
    load,
    play,
    pause,
    resume,
    stop,
    seek,
  };
}
