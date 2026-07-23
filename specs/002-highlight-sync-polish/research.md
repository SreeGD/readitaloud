# Phase 0 Research: Highlight & Sync Polish

Decisions resolving the how of each refinement. Format: **Decision → Rationale → Alternatives considered**. Grounded in the existing feature-001 code (the `SpeechEngine` already emits `onBoundary`, and `ReadingSession` already tracks `wordCharIndex`; neither is rendered yet).

## 1. Source of word timing

**Decision**: Reuse the existing `boundary` path. `WebSpeechEngine` already forwards `SpeechSynthesisUtterance.onboundary` → `SpeakRequest.onBoundary(charIndex)`, and `ReadingSession` already stores it as `wordCharIndex` in session state, exposed by `useReadingSession`. This feature *consumes* that value; no engine changes are required.

**Rationale**: The plumbing exists and is already tested-around; word highlighting is purely additive rendering. `boundary` is the only client-side word-timing signal (constitution Principle I).

**Alternatives considered**: Estimating word timing from rate × character counts — inaccurate and drifts; rejected. Pre-timed audio — impossible without server TTS; rejected.

## 2. Mapping a spoken char index to a displayed word (the pivotal decision)

**Decision**: A pure `word-map` module. Tokenize both the segment's `displayText` and `spokenText` into words with character spans. From the boundary's `charIndex` (into `spokenText`), find the spoken word index, then map it to a display word via a **precomputed sequence alignment** between spoken and display tokens: walk both lists in order, matching normalized word text; display-only tokens (verse numbers, footnote markers, hyphen-joined fragments that normalization altered) are skipped. Return the display word's span. If the spoken word can't be confidently aligned, return `null` and the caller keeps only the segment highlight.

**Rationale**: `spokenText` is a normalization of `displayText` (whitespace collapsed, `[3]`/superscripts removed, hyphenation repaired), so the two word sequences are *mostly* parallel with a few display-only insertions. Order-preserving alignment computed once per active segment is cheap (segments are short) and handles the "display vs spoken mismatch" edge case (FR-002/FR-004) with a safe fallback. Keeping it a pure function makes it fully unit-testable (Principle V).

**Alternatives considered**:
- *Track offset mapping inside `normalizeForSpeech`*: exact, but threads offset bookkeeping through every normalization step and couples display/spoken tightly; more complex than alignment for little gain. Rejected for now (the alignment module is a clean seam if we ever want exactness).
- *Highlight by raw `charIndex` into displayText directly*: wrong whenever normalization changed offsets (verse numbers/footnotes), which is exactly the scripture case. Rejected.
- *Approximate by word count only (ignore text)*: breaks on any insertion/removal. Rejected in favor of text-matched alignment.

## 3. Rendering the word highlight

**Decision**: The `Reader` renders the **active** segment as a sequence of word `<span>`s (tokenized on whitespace, offsets preserved); the mapped word gets an `active-word` class. Non-active segments render as today (single block) to avoid tokenizing the whole document. The active-word style uses **weight + underline/box**, distinct from the segment background and **never color alone** (FR-003).

**Rationale**: Only the active segment needs word granularity, so per-render cost stays tiny even for long documents (Performance Goals). Reusing the existing segment button keeps click-to-seek intact.

**Alternatives considered**: Tokenizing every segment up front — unnecessary memory/DOM on large docs; rejected. A floating overlay highlight — brittle across wrapping/zoom; rejected.

## 4. Progress position & percentage

**Decision**: A pure `progress` helper derives, from `activeIndex` (or the pending start index) and the document's segment list: a **position index**, a **total**, a **percentage** (`(index+1)/total`), and a **readable label**. In scripture mode the label uses the active segment's `verseLabel` ("verse 12 of 40"); otherwise "sentence 24 of 180". Percentage is segment-based (approximate elapsed audio), which the spec's Assumptions accept.

**Rationale**: Reuses the existing position with zero new state; segment-based percentage is standard for readers and good enough for orientation and navigation (SC-005 allows ±2% since segments are short relative to the whole).

**Alternatives considered**: Character- or duration-weighted percentage (sum spokenText lengths) for smoother accuracy — a reasonable enhancement, but segment-count is simpler and within tolerance; deferred. 

## 5. Scrub-to-seek without speech thrashing

**Decision**: Use a native `<input type="range">` (0…total-1) as the progress control. During drag, `onInput` updates a **local preview** value and the position readout only (no seek). The actual `seek()` fires **on commit** — pointer/touch up, keyboard change end, or the range's `change` event — i.e., once per settle. A small `role`/`aria-valuetext` gives the readable position to assistive tech; arrow keys move it (FR-008).

**Rationale**: A range input is inherently keyboard- and AT-friendly and gives free click-anywhere-to-jump. Committing only on release satisfies "rapid scrubbing starts reading only once" (FR-010, SC-006) while still previewing during drag.

**Alternatives considered**: A custom div slider — more code, must re-implement keyboard/AT; rejected. Seeking on every `input` — restarts speech on every tick (thrash); rejected. Debouncing seeks — still fires several times mid-drag; commit-on-release is cleaner.

## 6. Comfortable auto-scroll + yielding to the user

**Decision**: A `useAutoScroll(activeRef, active)` hook. On active change, measure the active element against a **comfortable band** (≈ 20–75% of the viewport height); scroll to *center* it **only if it's outside the band** (small in-band moves don't scroll). Animate with `behavior:'smooth'`, or `'auto'` under `prefers-reduced-motion`. A `scroll` listener distinguishes user scrolls from our programmatic ones (a flag set around programmatic calls); a user scroll sets a **suppression window** (~4 s) during which auto-scroll is skipped, re-enabling earlier if the active line comes back near view.

**Rationale**: Centering-only-when-out-of-band removes the jitter of scrolling on every segment while keeping the line comfortably placed (FR-011, SC-003). The suppression window implements "don't snap back" (FR-013) simply. Reduced-motion is honored (FR-012, SC-007).

**Alternatives considered**: `scrollIntoView({block:'center'})` every change — scrolls constantly, jarring; rejected. `block:'nearest'` (current) — leaves the line at the very edge; the reason for this feature. Full IntersectionObserver machinery — more than needed for one element; a rect check suffices.

## 7. Testing the additions deterministically

**Decision**: Unit-test `word-map` and `progress` as pure functions (including mismatch/fallback and scripture-verse cases). Component-test word highlighting by driving `FakeSpeechEngine.tickBoundary(charIndex)` and asserting the correct display word gets `active-word`; component-test the progress control's preview-on-input vs seek-on-commit. Extend the **E2E speech stub** to emit `boundary` events on a timer so a real-browser test can watch the highlighted word advance; E2E the progress scrub/keyboard seek and verse readout. Auto-scroll band logic is unit-tested as a pure "should I scroll / target position" function; the DOM scroll itself is covered lightly in E2E.

**Rationale**: Keeps the non-deterministic browser parts thin and behind fakes; the logic that could be wrong (alignment, progress math, scroll decision) is pure and fully tested (Principle V).

**Alternatives considered**: Only E2E against real voices — flaky and boundary-dependent; rejected.

## Resolved unknowns

| Open item | Resolution |
|---|---|
| Where word timing comes from | Existing `boundary` → `wordCharIndex` (§1) |
| Spoken-index → displayed-word | Pure token alignment with safe fallback (§2) |
| Rendering granularity | Tokenize only the active segment (§3) |
| Progress math + scripture label | Segment-based position/%, verse label in scripture mode (§4) |
| Scrub without restarts | Range input, commit-on-release (§5) |
| Comfortable, non-fighting scroll | Center-when-out-of-band + user-scroll suppression (§6) |

No `NEEDS CLARIFICATION` remain. Ready for Phase 1.
