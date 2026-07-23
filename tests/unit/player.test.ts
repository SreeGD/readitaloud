import { describe, it, expect, beforeEach } from 'vitest';
import { ReadingSession } from '../../src/domain/player/reading-session';
import { FakeSpeechEngine } from '../../src/engine/speech/fake-speech-engine';
import { segment } from '../../src/domain/segmentation/segment';
import { defaultPreferences } from '../../src/persistence/preferences';
import type { ReadingDocument } from '../../src/domain/model/types';

function makeDoc(text: string): ReadingDocument {
  return {
    id: 'doc1',
    source: { kind: 'text', name: 'Pasted text', loadedAt: 0 },
    segments: segment(text, { scriptureMode: false }),
    createdAt: 0,
  };
}

describe('ReadingSession', () => {
  let engine: FakeSpeechEngine;
  let session: ReadingSession;

  beforeEach(() => {
    engine = new FakeSpeechEngine();
    session = new ReadingSession(engine, { ...defaultPreferences(), voiceId: 'en-US-fake' });
    session.load(makeDoc('One. Two. Three.'));
  });

  it('plays the first segment and highlights it', () => {
    session.play();
    expect(session.getState().status).toBe('playing');
    expect(session.getState().activeIndex).toBe(0);
    expect(engine.spoken.at(-1)!.text).toBe('One.');
  });

  it('advances to the next segment when one ends', () => {
    session.play();
    engine.finishCurrent(); // segment 0 done -> speaks 1
    expect(session.getState().activeIndex).toBe(1);
    expect(engine.spoken.at(-1)!.text).toBe('Two.');
  });

  it('ends after the last segment and clears highlight', () => {
    session.play();
    engine.finishCurrent(); // -> 1
    engine.finishCurrent(); // -> 2
    engine.finishCurrent(); // -> ended
    expect(session.getState().status).toBe('ended');
    expect(session.getState().activeIndex).toBeNull();
  });

  it('pauses and resumes at the same position', () => {
    session.play();
    session.pause();
    expect(session.getState().status).toBe('paused');
    expect(session.getState().activeIndex).toBe(0);
    session.resume();
    expect(session.getState().status).toBe('playing');
    expect(session.getState().activeIndex).toBe(0);
  });

  it('stop resets to idle and clears highlight', () => {
    session.play();
    session.stop();
    expect(session.getState().status).toBe('idle');
    expect(session.getState().activeIndex).toBeNull();
  });

  it('seek starts reading from the chosen segment', () => {
    session.play();
    session.seek(2);
    expect(session.getState().activeIndex).toBe(2);
    expect(engine.spoken.at(-1)!.text).toBe('Three.');
  });

  it('applies a live rate change without losing place (re-speaks current)', () => {
    session.play();
    expect(session.getState().activeIndex).toBe(0);
    session.setSettings({ ...defaultPreferences(), voiceId: 'en-US-fake', rate: 1.5 });
    expect(session.getState().activeIndex).toBe(0);
    expect(engine.spoken.at(-1)!.rate).toBe(1.5);
  });

  it('reports a boundary word cursor when the engine emits one', () => {
    session.play();
    engine.tickStart();
    engine.tickBoundary(4);
    expect(session.getState().wordCharIndex).toBe(4);
  });

  it('skips segments with no speakable text', () => {
    session.load(makeDoc('Hello.   \n  World.'));
    session.play();
    // Both real sentences should be reachable; no empty segment stalls playback.
    engine.finishCurrent();
    expect(session.getState().status).toBe('playing');
  });
});
