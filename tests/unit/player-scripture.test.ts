import { describe, it, expect, beforeEach } from 'vitest';
import { ReadingSession, type Scheduler } from '../../src/domain/player/reading-session';
import { FakeSpeechEngine } from '../../src/engine/speech/fake-speech-engine';
import { segment } from '../../src/domain/segmentation/segment';
import { defaultPreferences } from '../../src/persistence/preferences';
import type { ReadingDocument } from '../../src/domain/model/types';

function versesDoc(): ReadingDocument {
  return {
    id: 'scripture1',
    source: { kind: 'text', name: 'Pasted text', loadedAt: 0 },
    segments: segment('1 Alpha verse. 2 Beta verse. 3 Gamma verse.', { scriptureMode: true }),
    createdAt: 0,
  };
}

describe('ReadingSession — scripture behaviors', () => {
  let engine: FakeSpeechEngine;
  let pendingTimers: Array<() => void>;
  let schedule: Scheduler;

  beforeEach(() => {
    engine = new FakeSpeechEngine();
    pendingTimers = [];
    schedule = (cb) => pendingTimers.push(cb);
  });

  function newSession(overrides = {}) {
    const settings = {
      ...defaultPreferences(),
      voiceId: 'en-US-fake',
      scriptureMode: true,
      ...overrides,
    };
    const s = new ReadingSession(engine, settings, { schedule });
    s.load(versesDoc());
    return s;
  }

  it('next() and prev() move between verses', () => {
    const s = newSession();
    s.play();
    expect(s.getState().activeIndex).toBe(0);
    s.next();
    expect(s.getState().activeIndex).toBe(1);
    expect(engine.spoken.at(-1)!.text).toBe('Beta verse.');
    s.prev();
    expect(s.getState().activeIndex).toBe(0);
  });

  it('repeat=segment re-speaks the same verse on end', () => {
    const s = newSession();
    s.setRepeat({ mode: 'segment' });
    s.play();
    expect(s.getState().activeIndex).toBe(0);
    engine.finishCurrent();
    expect(s.getState().activeIndex).toBe(0);
    expect(engine.spoken.filter((r) => r.text === 'Alpha verse.').length).toBe(2);
  });

  it('repeat=range loops back to the start of the range', () => {
    const s = newSession();
    s.setRepeat({ mode: 'range', from: 0, to: 1 });
    s.play(); // verse 0
    engine.finishCurrent(); // -> verse 1
    expect(s.getState().activeIndex).toBe(1);
    engine.finishCurrent(); // at 'to' -> back to 0
    expect(s.getState().activeIndex).toBe(0);
  });

  it('inserts a between-verse pause before advancing', () => {
    const s = newSession({ betweenVersePauseMs: 500 });
    s.play();
    engine.finishCurrent(); // segment 0 ends
    expect(s.getState().status).toBe('between-verses');
    expect(s.getState().activeIndex).toBe(0); // still on verse 0 during the gap
    expect(pendingTimers).toHaveLength(1);
    pendingTimers[0]!(); // elapse the pause
    expect(s.getState().status).toBe('playing');
    expect(s.getState().activeIndex).toBe(1);
  });

  it('pausing during the between-verse gap holds, then resume plays the next verse', () => {
    const s = newSession({ betweenVersePauseMs: 500 });
    s.play();
    engine.finishCurrent();
    expect(s.getState().status).toBe('between-verses');
    s.pause();
    expect(s.getState().status).toBe('paused');
    pendingTimers[0]!(); // the scheduled advance must NOT fire while paused
    expect(s.getState().activeIndex).toBe(0);
    s.resume();
    expect(s.getState().activeIndex).toBe(1);
  });

  it('no pause when between-verse pause is zero', () => {
    const s = newSession({ betweenVersePauseMs: 0 });
    s.play();
    engine.finishCurrent();
    expect(s.getState().status).toBe('playing');
    expect(s.getState().activeIndex).toBe(1);
    expect(pendingTimers).toHaveLength(0);
  });
});
