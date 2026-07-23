import { describe, it, expect } from 'vitest';
import { ReadingSession } from '../../src/domain/player/reading-session';
import { FakeSpeechEngine } from '../../src/engine/speech/fake-speech-engine';
import { segment } from '../../src/domain/segmentation/segment';
import { defaultPreferences, loadPreferences, savePreferences } from '../../src/persistence/preferences';
import type { ReadingDocument } from '../../src/domain/model/types';

function doc(text: string): ReadingDocument {
  return {
    id: 'd',
    source: { kind: 'text', name: 'Pasted text', loadedAt: 0 },
    segments: segment(text, { scriptureMode: false }),
    createdAt: 0,
  };
}

describe('edge cases', () => {
  it('an interrupted speech error (from seek/stop) is not surfaced as an error', () => {
    const engine = new FakeSpeechEngine();
    const s = new ReadingSession(engine, { ...defaultPreferences(), voiceId: 'en-US-fake' });
    s.load(doc('One. Two.'));
    s.play();
    engine.emitError({ type: 'interrupted' });
    expect(s.getState().error).toBeNull();
  });

  it('a real synthesis error stops playback and is surfaced', () => {
    const engine = new FakeSpeechEngine();
    const s = new ReadingSession(engine, { ...defaultPreferences(), voiceId: 'en-US-fake' });
    s.load(doc('One. Two.'));
    s.play();
    engine.emitError({ type: 'synthesis-failed', detail: 'boom' });
    expect(s.getState().status).toBe('idle');
    expect(s.getState().error?.type).toBe('synthesis-failed');
  });

  it('segmentation returns no segments for empty or whitespace input', () => {
    expect(segment('', { scriptureMode: false })).toEqual([]);
    expect(segment('   \n  ', { scriptureMode: false })).toEqual([]);
    expect(segment('', { scriptureMode: true })).toEqual([]);
  });

  it('mixed-language content is segmented without crashing', () => {
    const segs = segment('Hello world. Hola mundo. Bonjour le monde.', { scriptureMode: false });
    expect(segs.length).toBe(3);
  });

  it('preferences survive a storage that throws (private mode)', () => {
    const throwing = {
      getItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('blocked');
      },
    } as unknown as Storage;
    expect(() => savePreferences(defaultPreferences(), throwing)).not.toThrow();
    expect(loadPreferences(throwing)).toEqual(defaultPreferences());
  });

  it('playing a document with no speakable text ends immediately', () => {
    const engine = new FakeSpeechEngine();
    const s = new ReadingSession(engine, { ...defaultPreferences(), voiceId: 'en-US-fake' });
    // A document whose only segment has empty spoken text.
    s.load({
      id: 'empty',
      source: { kind: 'text', name: 'x', loadedAt: 0 },
      segments: [{ index: 0, displayText: '—', spokenText: '', verseLabel: null }],
      createdAt: 0,
    });
    s.play();
    expect(s.getState().status).toBe('ended');
    expect(engine.isSpeaking).toBe(false);
  });
});
