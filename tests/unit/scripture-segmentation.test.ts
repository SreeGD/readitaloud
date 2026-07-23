import { describe, it, expect } from 'vitest';
import { segment } from '../../src/domain/segmentation/segment';

const scripture = { scriptureMode: true };
const normal = { scriptureMode: false };

describe('segment (scripture mode)', () => {
  it('segments verse-per-line text into verses with labels', () => {
    const text = `1 In the beginning God created the heavens and the earth.
2 Now the earth was formless and empty.
3 And God said, Let there be light.`;
    const segs = segment(text, scripture);
    expect(segs).toHaveLength(3);
    expect(segs.map((s) => s.verseLabel?.verse)).toEqual([1, 2, 3]);
    expect(segs[0]!.displayText).toBe('In the beginning God created the heavens and the earth.');
  });

  it('segments inline verse markers (numbers between sentences)', () => {
    const text =
      '1 In the beginning God created the heavens and the earth. 2 Now the earth was formless. 3 And God said, Let there be light.';
    const segs = segment(text, scripture);
    expect(segs).toHaveLength(3);
    expect(segs[1]!.verseLabel?.verse).toBe(2);
    expect(segs[0]!.displayText).toContain('In the beginning');
    // The trailing period of verse 1 stays with verse 1.
    expect(segs[0]!.displayText.endsWith('.')).toBe(true);
  });

  it('parses chapter:verse markers', () => {
    const text = `1:1 In the beginning God created.
1:2 The earth was formless.
2:1 Thus the heavens were finished.`;
    const segs = segment(text, scripture);
    expect(segs[0]!.verseLabel).toEqual({ chapter: 1, verse: 1 });
    expect(segs[2]!.verseLabel).toEqual({ chapter: 2, verse: 1 });
  });

  it('keeps the verse number out of the spoken text', () => {
    const segs = segment('1 In the beginning. 2 Now the earth.', scripture);
    expect(segs[0]!.spokenText).toBe('In the beginning.');
    expect(segs[0]!.spokenText.startsWith('1')).toBe(false);
  });

  it('does not treat a bare number in prose as a verse marker', () => {
    const text = 'God rested on the 7 day of creation and it was good.';
    const segs = segment(text, scripture);
    // No verse structure -> falls back to a single sentence segment.
    expect(segs).toHaveLength(1);
    expect(segs[0]!.verseLabel).toBeNull();
  });

  it('falls back to sentence mode when no verse structure exists', () => {
    const text = 'First sentence here. Second sentence here.';
    expect(segment(text, scripture)).toEqual(segment(text, normal));
  });

  it('produces contiguous indices from 0', () => {
    const segs = segment('1 Alpha. 2 Beta. 3 Gamma.', scripture);
    expect(segs.map((s) => s.index)).toEqual([0, 1, 2]);
  });
});
