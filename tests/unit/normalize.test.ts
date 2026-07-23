import { describe, it, expect } from 'vitest';
import { normalizeForSpeech } from '../../src/domain/normalize/normalize';

describe('normalizeForSpeech', () => {
  it('collapses whitespace and trims', () => {
    expect(normalizeForSpeech('  hello   world \n')).toBe('hello world');
  });

  it('has no line breaks in output', () => {
    expect(normalizeForSpeech('line one\nline two')).toBe('line one line two');
  });

  it('repairs PDF line-wrap hyphenation', () => {
    expect(normalizeForSpeech('inter-\nnational')).toBe('international');
  });

  it('strips bracketed footnote markers', () => {
    expect(normalizeForSpeech('In the beginning[3] God created')).toBe(
      'In the beginning God created',
    );
  });

  it('strips superscript digit markers', () => {
    expect(normalizeForSpeech('word¹ next')).toBe('word next');
  });

  it('is idempotent', () => {
    const input = 'inter-\nnational [1] test²';
    const once = normalizeForSpeech(input);
    expect(normalizeForSpeech(once)).toBe(once);
  });

  it('handles empty/nullish input', () => {
    expect(normalizeForSpeech('')).toBe('');
    // @ts-expect-error testing defensive path
    expect(normalizeForSpeech(undefined)).toBe('');
  });
});
