# Contract: Segmentation & Normalization

Pure, framework-free functions in `src/domain/`. They convert `LoadResult.rawText` into the `Segment[]` the player reads. Fully unit-testable with no browser APIs.

## Segmenter

```ts
interface SegmentOptions {
  scriptureMode: boolean;   // false (MVP default) → sentence segments; true → verse segments
  structure?: LoadResult['structure']; // page breaks / headings for sourceRef
}

function segment(rawText: string, opts: SegmentOptions): Segment[];
```

### Sentence mode (MVP default)
- Splits `rawText` into sentence-level segments using sentence boundaries (terminal punctuation with abbreviation guards), keeping paragraph grouping available for display.
- Each `Segment` gets `index`, `displayText`, `spokenText` (normalized), `verseLabel = null`, and `sourceRef` (page/char offsets when structure is present).

### Scripture mode (post-MVP)
- Detects verse boundaries heuristically (research §5): leading verse numbers (`1`, `12:3`, `3.`), line/paragraph breaks, chapter headers.
- Populates `verseLabel = { chapter?, verse? }`; the verse number is a **label**, kept out of `spokenText`.
- Falls back to sentence mode for text with no detectable verse structure (never produces zero segments).

### Guarantees
- `index` values are contiguous from 0.
- Returns ≥ 1 segment for any non-empty `rawText` (else the loader already rejected as `empty`).
- Deterministic: same input + options → same segments (enables snapshot tests).
- Decorative/whitespace-only segments keep `displayText` but get empty `spokenText` and are skipped during playback (data-model validation).

## Normalizer

```ts
function normalizeForSpeech(displayText: string): string; // → spokenText
```

- Collapses whitespace and repairs PDF line-wrap hyphenation (`inter-\nnational` → `international`).
- Removes/relocates bracketed footnote/reference markers (`[3]`, superscript digits) so they aren't read as noise.
- Leaves verse numbers to the segmenter's `verseLabel` (not spoken).
- Expands a small, conservative abbreviation set; otherwise leaves text unchanged.
- **Never** alters `displayText` — display and spoken are separate views so highlighting still matches what the user sees (research §6).

### Guarantees
- Pure and idempotent: `normalizeForSpeech(normalizeForSpeech(x)) === normalizeForSpeech(x)`.
- Output contains no line breaks and no leading/trailing whitespace.
