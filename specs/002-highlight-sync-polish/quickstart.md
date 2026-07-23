# Quickstart: Highlight & Sync Polish

How to validate the three refinements. Builds on feature 001 — same app, same commands. Details in [data-model.md](./data-model.md) and [contracts/](./contracts). Implementation steps come from `tasks.md` (`/speckit-tasks`).

## Prerequisites

- Feature 001 running (`npm install`, `npm run dev` → http://localhost:5173)
- A browser voice that emits word boundaries (most desktop system voices do) to see word highlighting; without one, sentence highlighting is the expected fallback.

## Tests

```bash
npm test           # Vitest: word-map alignment, progress math, scroll decision, components
npm run test:e2e   # Playwright: progress scrub/keyboard, word-highlight advancement
```

Unit/component tests use `FakeSpeechEngine.tickBoundary(...)`; the E2E speech stub is extended to emit boundary events, so no reliance on real system voices.

## Validation walkthrough

### 1. Word-level highlighting (User Story 1)
1. Paste a paragraph and press **Play** with a boundary-emitting voice.
2. **Expect**: within the highlighted sentence, the specific word being spoken is emphasized (weight + underline/box, not color alone) and advances with the audio.
3. Switch to a voice that does not emit boundaries (or a mobile browser) → **Expect**: sentence-level highlight continues with no glitch (graceful fallback).
4. In **scripture mode**, load `1 In the beginning God created...` → **Expect** the word highlight lands on the correct visible word even though the verse number isn't spoken.

*Validates*: FR-001–FR-004; SC-001, SC-002.

### 2. Progress + jump (User Story 2)
1. Load a long document → **Expect** a progress bar and a readout ("sentence 24 of 180", %) that update as reading advances.
2. Drag the progress control → **Expect** the readout previews while dragging but speech does **not** restart on every tick; on release, reading jumps to that position once.
3. Click anywhere on the track → jumps there and reads.
4. Focus the control and use arrow/End keys → position moves and is announced ("Reading position, verse 12 of 40").
5. In scripture mode → readout shows verses.

*Validates*: FR-005–FR-010; SC-004, SC-005, SC-006.

### 3. Comfortable auto-scroll (User Story 3)
1. Play a long document → **Expect** the active line stays within a comfortable central band (not jammed to the top/bottom), scrolling smoothly.
2. Enable OS "reduce motion" → **Expect** repositioning is instant, no animation.
3. Manually scroll away while reading → **Expect** the view is **not** snapped back immediately; follow-along resumes after a short grace period.

*Validates*: FR-011–FR-013; SC-003, SC-007.

## Regression & privacy checks

- Existing paste/PDF/URL/scripture reading, controls, voice/language selection, and last-position resume all still work (FR-015).
- No new network calls to an app origin for any source (FR-016, SC-008) — the existing privacy E2E still passes.
