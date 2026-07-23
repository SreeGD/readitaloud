import { describe, it, expect } from 'vitest';
import { segment } from '../../src/domain/segmentation/segment';

const opts = { scriptureMode: false };

describe('segment (sentence mode)', () => {
  it('splits into sentences', () => {
    const segs = segment('First sentence. Second sentence! Third?', opts);
    expect(segs.map((s) => s.displayText)).toEqual([
      'First sentence.',
      'Second sentence!',
      'Third?',
    ]);
  });

  it('produces contiguous indices from 0', () => {
    const segs = segment('One. Two. Three.', opts);
    expect(segs.map((s) => s.index)).toEqual([0, 1, 2]);
  });

  it('returns at least one segment for non-empty text with no terminator', () => {
    const segs = segment('a bare line with no punctuation', opts);
    expect(segs).toHaveLength(1);
    expect(segs[0]!.displayText).toBe('a bare line with no punctuation');
  });

  it('does not split on decimal numbers', () => {
    const segs = segment('Pi is about 3.14 today.', opts);
    expect(segs).toHaveLength(1);
  });

  it('does not split on common abbreviations', () => {
    const segs = segment('Dr. Smith arrived. He was late.', opts);
    expect(segs).toHaveLength(2);
    expect(segs[0]!.displayText).toBe('Dr. Smith arrived.');
  });

  it('is deterministic', () => {
    const text = 'Alpha. Beta. Gamma.';
    expect(segment(text, opts)).toEqual(segment(text, opts));
  });

  it('populates spokenText (normalized) alongside displayText', () => {
    const segs = segment('In the beginning[1] God created.', opts);
    expect(segs[0]!.displayText).toBe('In the beginning[1] God created.');
    expect(segs[0]!.spokenText).toBe('In the beginning God created.');
  });

  it('sets sourceRef char offsets', () => {
    const segs = segment('One. Two.', opts);
    expect(segs[0]!.sourceRef).toBeDefined();
    expect(typeof segs[0]!.sourceRef!.charStart).toBe('number');
  });
});
