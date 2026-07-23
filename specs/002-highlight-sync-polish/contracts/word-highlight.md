# Contract: Word Highlighting

Pure mapping in `src/domain/highlight/word-map.ts` plus a rendering contract for `Reader`. The mapping is framework-free and fully unit-testable (constitution Principle V).

## Pure API

```ts
export interface WordToken { text: string; start: number; end: number }
export interface WordSpan { start: number; end: number }

/** Split text into word tokens with character spans (whitespace-delimited). */
export function tokenizeWords(text: string): WordToken[];

/**
 * Map a boundary charIndex (into spokenText) to the corresponding word span in
 * displayText. Returns null when it cannot be confidently aligned — the caller
 * then keeps the whole-segment highlight only (FR-002/FR-004).
 */
export function mapSpokenIndexToDisplayWord(
  displayText: string,
  spokenText: string,
  charIndex: number,
): WordSpan | null;
```

### Behavioral guarantees
- **Order-preserving alignment**: display and spoken tokens are matched in sequence by normalized text; display-only tokens (verse numbers, `[3]`, superscripts) are skipped, never mis-highlighted.
- **Safe fallback**: any of these → `null` (segment-only highlight): `charIndex` out of range, no spoken token at the index, or no aligned display token.
- **Pure & deterministic**: same inputs → same output; no globals, no DOM.
- **Cheap**: O(words in one segment); called only for the active segment.

### Illustrative cases (for unit tests)
- Plain: `display="One two three."`, `spoken="One two three."`, index at "two" → span covers "two".
- Stripped verse number: `display="1 In the beginning"`, `spoken="In the beginning"`, index at "beginning" → span covers display "beginning" (not off-by-one).
- Footnote marker: `display="light[3] was good"`, `spoken="light was good"`, index at "good" → span covers display "good".
- Unmappable index → `null`.

## Rendering contract (`Reader`)

- The **active** segment renders its `displayText` as a sequence of word `<span>`s using `tokenizeWords`; all other segments render as a single block (unchanged) to avoid tokenizing the whole document.
- When `wordCharIndex` is non-null and `mapSpokenIndexToDisplayWord` returns a span, the word overlapping that span gets an `active-word` class; otherwise no word is emphasized (segment highlight remains).
- `active-word` styling MUST be distinct from the segment highlight and MUST NOT rely on color alone (weight + underline/box) — FR-003.
- Word emphasis clears on pause/stop/seek/end (driven by `wordCharIndex` becoming null / activeIndex change) — FR-004.
- Click-to-seek on the segment continues to work (word spans are inside the existing segment button).

### E2E hook (deterministic)
The E2E speech stub is extended to fire `onboundary` with advancing `charIndex` values on a timer so a real-browser test can assert the `active-word` moves through the sentence; unit/component tests drive `FakeSpeechEngine.tickBoundary(charIndex)`.
