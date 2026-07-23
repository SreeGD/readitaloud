---
description: "Task list for Highlight & Sync Polish implementation"
---

# Tasks: Highlight & Sync Polish

**Input**: Design documents from `/specs/002-highlight-sync-polish/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md. Builds on the existing feature-001 codebase.

**Tests**: Included — the plan calls for Vitest (pure logic + components with `FakeSpeechEngine`) and Playwright (E2E). Test tasks precede the implementation they cover.

**Organization**: Grouped by user story. The three stories are **independent refinements** and can be built/shipped in any order after setup; recommended order follows priority P1 → P2 → P3.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no incomplete dependency)
- **[Story]**: US1..US3 from spec.md
- Paths follow the feature-001 single-project SPA layout

## Path Conventions

Source in `src/` (`domain/`, `domain/highlight/`, `ui/components/`, `ui/hooks/`, `styles/`); tests in `tests/` (`unit/`, `component/`, `e2e/`).

---

## Phase 1: Setup

**Purpose**: Prepare the workspace and confirm a green baseline before edits

- [ ] T001 Create `src/domain/highlight/` directory and confirm the baseline is green (`npm test` and `npx tsc --noEmit`) before making changes

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared deterministic test tooling used by the story E2Es

**⚠️ Note**: Minimal — the three stories share no production code; only this test helper is shared.

- [ ] T002 [P] Extend the E2E speech stub (`tests/e2e/speech-stub.ts`) to optionally emit `onboundary` events with an advancing `charIndex` on a timer, so word-timing is deterministic in E2E; default behavior for existing specs stays unchanged

**Checkpoint**: Baseline green; deterministic word-timing available to E2E.

---

## Phase 3: User Story 1 - Follow the exact word being read (Priority: P1) 🎯

**Goal**: Highlight the specific word currently spoken within the active sentence/verse, using the voice's word-timing, with graceful fallback to segment highlight.

**Independent Test**: With a boundary-emitting voice, the highlighted word advances through the sentence; without word-timing, sentence highlight continues with no glitch (quickstart §1).

### Tests for User Story 1

- [ ] T003 [P] [US1] Unit tests for `tokenizeWords` and `mapSpokenIndexToDisplayWord` — plain, stripped-verse-number, footnote-marker, and unmappable→null cases — in `tests/unit/word-map.test.ts`
- [ ] T004 [P] [US1] Component test: a boundary index emphasizes the correct display word (`active-word`) via `FakeSpeechEngine.tickBoundary`, and unmapped/no-timing falls back to segment-only, in `tests/component/word-highlight.test.tsx`
- [ ] T005 [P] [US1] E2E: with the boundary-emitting stub, the `active-word` advances through the sentence in `tests/e2e/word-highlight.spec.ts`

### Implementation for User Story 1

- [ ] T006 [P] [US1] Implement `tokenizeWords` + `mapSpokenIndexToDisplayWord` (order-preserving spoken↔display alignment, skip display-only tokens, safe `null` fallback) in `src/domain/highlight/word-map.ts` per contracts/word-highlight.md
- [ ] T007 [US1] Render the active segment as word `<span>`s and apply `active-word` to the mapped span (non-active segments unchanged; click-to-seek preserved) in `src/ui/components/Reader.tsx` (depends on T006)
- [ ] T008 [US1] Pass `wordCharIndex` from `useReadingSession` through `src/app/App.tsx` to `Reader`
- [ ] T009 [P] [US1] Add `.active-word` styling (weight + underline/box, not color-only, WCAG AA) in `src/styles/app.css`

**Checkpoint**: Word highlighting works where timing exists and degrades cleanly where it doesn't.

---

## Phase 4: User Story 2 - See progress and jump to any position (Priority: P2)

**Goal**: A progress bar + readable position (sentence/verse of total, %) that the reader can click/scrub to seek, committing only on release.

**Independent Test**: Progress updates as reading advances; dragging previews without restarting speech, and releasing jumps once; keyboard moves + announces; verse readout in scripture mode (quickstart §2).

### Tests for User Story 2

- [ ] T010 [P] [US2] Unit tests for `computeProgress` (index/total/percent clamp; "sentence X of N" vs "verse X of N") in `tests/unit/progress.test.ts`
- [ ] T011 [P] [US2] Component test: `ProgressBar` previews on input (no `onSeek`) and commits `onSeek` exactly once on release/keyboard commit, in `tests/component/progress.test.tsx`
- [ ] T012 [P] [US2] E2E: scrub→release seeks once; click-to-jump; keyboard arrow/End moves and is announced; scripture verse readout, in `tests/e2e/progress.spec.ts`

### Implementation for User Story 2

- [ ] T013 [P] [US2] Implement `computeProgress(segments, activeIndex, scriptureMode)` in `src/domain/progress.ts` per contracts/progress.md
- [ ] T014 [P] [US2] Implement `ProgressBar` (range input, preview-on-input, commit-on-release, `aria-valuetext`, disabled state) in `src/ui/components/ProgressBar.tsx` per contracts/progress.md
- [ ] T015 [US2] Mount `ProgressBar` in `src/app/App.tsx`: derive progress from segments/activeIndex/scriptureMode and wire `onSeek → session.seek` (depends on T013, T014)
- [ ] T016 [P] [US2] Add progress-bar styling (filled portion distinguishable beyond color; AA contrast) in `src/styles/app.css`

**Checkpoint**: Progress is visible and the reader can jump anywhere without speech thrashing.

---

## Phase 5: User Story 3 - Comfortable, non-jarring auto-scroll (Priority: P3)

**Goal**: Keep the active line in a comfortable central band, animate only when motion is allowed, and yield to manual scrolling.

**Independent Test**: The active line stays in the central band while reading; reduced-motion is instant; manual scroll isn't snapped back (quickstart §3).

### Tests for User Story 3

- [ ] T017 [P] [US3] Unit tests for `decideScroll` (in-band → no scroll; above/below band → scroll) in `tests/unit/autoscroll.test.ts`
- [ ] T018 [P] [US3] E2E: active line stays within the central band while reading; reduced-motion repositions instantly; a manual scroll is not immediately snapped back, in `tests/e2e/autoscroll.spec.ts`

### Implementation for User Story 3

- [ ] T019 [P] [US3] Implement pure `decideScroll(elementTop, elementBottom, viewportHeight, band)` in `src/domain/autoscroll.ts` per contracts/autoscroll.md
- [ ] T020 [US3] Implement `useAutoScroll(activeRef, activeKey)` (measure rect → `decideScroll`; center on scroll; reduced-motion behavior; programmatic-scroll flag + user-scroll suppression window) in `src/ui/hooks/useAutoScroll.ts` (depends on T019)
- [ ] T021 [US3] Replace the inline `scrollIntoView` in `src/ui/components/Reader.tsx` with `useAutoScroll` (depends on T020)

**Checkpoint**: Auto-scroll is comfortable and doesn't fight the reader.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T022 [P] Accessibility pass on the new surfaces: progress keyboard/AT (`aria-valuetext`), `active-word` non-color emphasis, reduced-motion across word/scroll, in `src/ui/components/` and `src/styles/app.css`
- [ ] T023 [P] Responsive check: `ProgressBar` and word tokens on mobile (no overflow) in `src/styles/app.css`
- [ ] T024 Run `quickstart.md` validation end-to-end plus full `npm test` and `npm run test:e2e`; confirm no regression to existing reading/controls/persistence and the privacy E2E still passes
- [ ] T025 Build and (on request) deploy: `npm run deploy`, then verify the live site

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)** → **Foundational (Phase 2)** → **User Stories (Phases 3–5)** → **Polish (Phase 6)**.
- The three user stories are independent (separate modules/files) and may proceed in parallel after Phase 2; recommended order is P1 → P2 → P3.

### Within each story

- Tests first (write, watch fail), then the pure `domain/` function, then the UI component/hook, then App wiring.
- Pure logic (`word-map`, `progress`, `decideScroll`) before its UI consumer.

### Parallel opportunities

- Phase 2 (T002) runs alongside Phase 3 test-writing.
- US1: T003/T004/T005 in parallel; T006 and T009 in parallel; T007 after T006; T008 after T007.
- US2: T010/T011/T012 in parallel; T013/T014/T016 in parallel; T015 after T013+T014.
- US3: T017/T018 in parallel; T019 then T020 then T021.
- Across stories: once Phase 2 is done, US1/US2/US3 can be staffed concurrently (distinct files).

---

## Implementation Strategy

### Recommended (priority order)

1. Setup + Foundational.
2. US1 word highlighting → validate (quickstart §1) → the headline refinement.
3. US2 progress + jump → validate (quickstart §2).
4. US3 auto-scroll → validate (quickstart §3).
5. Polish, full validation, optional deploy.

### Notes

- `[P]` = different files, no incomplete dependency.
- Keep new logic (`word-map`, `progress`, `decideScroll`) framework-free in `domain/` — unit-tested without a browser (constitution Principle V).
- `boundary`/word timing stays a best-effort enhancement; the segment highlight is the guaranteed floor — never let word logic remove the segment highlight.
- No new dependencies, no backend, no new persisted data (constitution Principles I, II, IV).
