# Implementation Plan: Highlight & Sync Polish

**Branch**: `002-highlight-sync-polish` | **Date**: 2026-07-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-highlight-sync-polish/spec.md`

## Summary

Three refinements to the existing client-side reader: (1) **word-level highlighting** driven by the speech engine's word-`boundary` events, mapping the boundary's index in the *spoken* text to the matching word in the *displayed* text and falling back to segment highlight when timing is absent or a word can't be mapped; (2) a **reading-progress bar** with a human-readable position (sentence/verse of total + %) that lets the reader click/scrub to seek, committing only on release; (3) **comfortable auto-scroll** that keeps the active line in a central band, animates only when motion is allowed, and yields to manual scrolling.

**Technical approach**: No new runtime dependencies and no backend. The reading engine already exposes `onBoundary` → `wordCharIndex` (from feature 001) — it simply isn't rendered yet, so this feature is mostly wiring plus three small, testable additions. A **pure `word-map` function** (in the framework-free `domain/`) aligns spoken-text word offsets to display-text word spans; the `Reader` renders the active segment as word tokens and emphasizes the mapped word. A **`ProgressBar`** component derives position from the existing reading position and total segment count, using a range control that previews on input and seeks on commit (avoiding speech restarts mid-drag). A **`useAutoScroll`** hook centers the active line only when it drifts outside a comfortable band, honors `prefers-reduced-motion`, and suppresses itself briefly after a user-initiated scroll.

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 18, Vite 5 (unchanged).

**Primary Dependencies**: None added. Uses the existing Web Speech `boundary` event surfaced through the feature-001 `SpeechEngine` seam; no new libraries.

**Storage**: None new. Progress and word position are derived at read-time, not persisted. (Existing last-position persistence is unchanged.)

**Testing**: Vitest for the pure `word-map` alignment and progress-position computation (with the display-vs-spoken mismatch cases), component tests for `ProgressBar` scrub-commit and word-highlight rendering (via `FakeSpeechEngine.tickBoundary`), and Playwright for progress scrubbing, keyboard seek, and word-highlight advancement (extending the E2E speech stub to emit boundary events).

**Target Platform**: Same evergreen desktop/mobile browsers. Word highlighting is progressive — it appears only where the voice emits `boundary`.

**Project Type**: Single-project client-side SPA (unchanged).

**Performance Goals**: Word highlight tracks the spoken word for ≥90% of a session where timing exists (SC-001); progress percentage within ±2% (SC-005); scrubbing (re)starts speech only once per settle (SC-006); auto-scroll keeps the active line in the central 60% band ≥95% of the time (SC-003); all updates jank-free on documents with thousands of segments.

**Constraints**: Client-side only, no backend, no new network calls (FR-016, SC-008); no regression to existing reading/controls/persistence/accessibility (FR-015); keyboard-operable and screen-reader-friendly progress control (FR-008); word highlight not color-only (FR-003); honor reduced-motion (FR-012, SC-007).

**Scale/Scope**: 3 prioritized stories, 16 functional requirements. New surface: one pure domain module, one component, one hook, plus refinements to `Reader` and `App`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Evaluated against the ratified constitution (`.specify/memory/constitution.md`, **v1.0.0**):

| Principle | Compliance |
|---|---|
| **I. Client-Side Only** | ✅ Pure UI/highlight/scroll refinements; no backend, no new network. |
| **II. Privacy by Default** | ✅ No new storage; word/progress derived at read-time; nothing leaves the device. |
| **III. Accessibility First** | ✅ Progress control keyboard-operable + ARIA value announced; word highlight uses weight/underline, not color alone; reduced-motion honored; user-scroll not fought. |
| **IV. Simplicity & YAGNI** | ✅ Zero new dependencies; reuses the existing boundary event and reading position; karaoke/syllable/mini-map explicitly out of scope. |
| **V. Testable Core (Ports & Adapters)** | ✅ Word→display mapping and progress math are pure functions in `domain/`, unit-tested; word-highlight/scrub tested via `FakeSpeechEngine`; `boundary` stays a best-effort enhancement (segment highlight is the floor). |

**Result**: PASS. No violations; Complexity Tracking intentionally empty.

## Project Structure

### Documentation (this feature)

```text
specs/002-highlight-sync-polish/
├── plan.md              # This file
├── research.md          # Phase 0 — decisions & rationale
├── data-model.md        # Phase 1 — derived view types
├── contracts/           # Phase 1 — module/UI contracts
│   ├── word-highlight.md
│   ├── progress.md
│   └── autoscroll.md
├── quickstart.md        # Phase 1 — run & validate guide
├── checklists/
│   └── requirements.md  # From /speckit-specify
└── tasks.md             # From /speckit-tasks (NOT created here)
```

### Source Code (repository root) — additions/edits over feature 001

```text
src/
├── domain/
│   └── highlight/
│       └── word-map.ts          # NEW pure: spoken charIndex → display word span (+ tokenizer)
├── ui/
│   ├── components/
│   │   ├── Reader.tsx            # EDIT: render active segment as word tokens; emphasize mapped word
│   │   └── ProgressBar.tsx       # NEW: progress + position readout + scrub-to-seek (a11y)
│   └── hooks/
│       └── useAutoScroll.ts      # NEW: central-band scroll, reduced-motion, user-scroll suppression
└── app/
    └── App.tsx                   # EDIT: mount ProgressBar; pass wordCharIndex to Reader

tests/
├── unit/word-map.test.ts         # NEW: alignment incl. display-vs-spoken mismatch
├── unit/progress.test.ts         # NEW: position/percentage + verse readout
├── component/progress.test.tsx   # NEW: scrub previews on input, seeks on commit
├── component/word-highlight.test.tsx  # NEW: boundary → correct display word (FakeSpeechEngine)
└── e2e/
    ├── progress.spec.ts          # NEW: scrub/keyboard seek, verse readout
    └── word-highlight.spec.ts    # NEW: word advances (stub emits boundary)
```

**Structure Decision**: Continue the feature-001 layout. The only new *logic* (spoken→display word alignment, progress math) lives in the framework-free `domain/` and pure helpers so it is unit-testable without a browser; the browser-facing pieces (word rendering, range control, scroll) are thin and covered by component/E2E tests with the existing fakes. This honors Testability and Simplicity and keeps `boundary` a pure enhancement over the guaranteed segment highlight.

## Complexity Tracking

No constitution violations — intentionally empty. (Passes constitution v1.0.0.)
