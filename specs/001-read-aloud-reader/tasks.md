---
description: "Task list for Read-It-Aloud Reader implementation"
---

# Tasks: Read-It-Aloud Reader

**Input**: Design documents from `/specs/001-read-aloud-reader/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Included — the plan's testing strategy calls for Vitest (unit/component, with `FakeSpeechEngine`) and Playwright (E2E). Test tasks precede the implementation they cover within each story.

**Organization**: Tasks are grouped by user story. **MVP = Phase 1 → Phase 4** (Setup + Foundational + US1 paste-text + US2 PDF). Everything after Phase 4 is a later increment.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1..US5 maps to the spec's user stories
- Paths follow the single-project SPA layout in plan.md

## Path Conventions

Single-project SPA at repo root: source in `src/` (`app/`, `domain/`, `engine/`, `sources/`, `persistence/`, `ui/`, `styles/`), tests in `tests/` (`unit/`, `component/`, `e2e/`).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create project directory structure per plan.md: `src/{app,domain/{segmentation,normalize,model,player},engine/{speech,voices},sources,persistence,ui/{components,hooks},styles}` and `tests/{unit,component,e2e}`
- [X] T002 Initialize Vite + React 18 + TypeScript (strict) project: `package.json`, `vite.config.ts`, `tsconfig.json` (strict, ES2022), `index.html`, `src/main.tsx`
- [X] T003 [P] Add runtime dependencies (`pdfjs-dist`, `@mozilla/readability`, `idb-keyval`) to `package.json`
- [X] T004 [P] Configure ESLint + Prettier + TS strict rules in `.eslintrc.*` and `.prettierrc`
- [X] T005 [P] Configure Vitest + Testing Library in `vitest.config.ts` and `tests/setup.ts`
- [X] T006 [P] Configure Playwright in `playwright.config.ts` (evergreen browsers, dev-server hook)
- [X] T007 [P] Add npm scripts (`dev`, `build`, `preview`, `test`, `test:e2e`) and confirm `build` emits a static `dist/` in `package.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared core that all user stories depend on — TTS seam, model, persistence, app shell

**⚠️ CRITICAL**: No user story work begins until this phase is complete

- [X] T008 [P] Define domain model types (Source, Document, Segment, ReadingSession, PlaybackSettings, Voice, Preferences, Bookmark, LibraryEntry) in `src/domain/model/types.ts` per data-model.md
- [X] T009 [P] Define `SpeechEngine` interface + `SpeakRequest`/`SpeechError` types in `src/engine/speech/speech-engine.ts` per contracts/speech-engine.md
- [X] T010 Implement `WebSpeechEngine` wrapping `window.speechSynthesis` (speak/cancel/pause/resume, onVoicesChanged, isAvailable) in `src/engine/speech/web-speech-engine.ts` (depends on T009)
- [X] T011 [P] Implement `FakeSpeechEngine` with a controllable virtual clock and on-demand error emission in `src/engine/speech/fake-speech-engine.ts` (depends on T009)
- [X] T012 [P] Implement voice discovery, language grouping, and fallback resolution in `src/engine/voices/voices.ts` (depends on T009)
- [X] T013 [P] Implement Preferences store (localStorage load/save, range clamping, voice/language reconciliation, English default) in `src/persistence/preferences.ts` (depends on T008)
- [X] T014 [P] Implement `MessageBanner` component (dismissible, `aria-live="polite"`) in `src/ui/components/MessageBanner.tsx`
- [X] T015 [P] Implement `usePreferences` and `useVoices` hooks in `src/ui/hooks/usePreferences.ts` and `src/ui/hooks/useVoices.ts` (depend on T012, T013)
- [X] T016 Build app shell/layout (source area + reader + controls slots + banner) in `src/app/App.tsx` and wire bootstrap in `src/main.tsx`
- [X] T017 [P] Unit tests for voice fallback/grouping and preferences clamp/reconcile in `tests/unit/voices.test.ts` and `tests/unit/preferences.test.ts`

**Checkpoint**: TTS seam, model, persistence, and shell ready — user stories can begin.

---

## Phase 3: User Story 1 - Read pasted or typed text aloud (Priority: P1) 🎯 MVP

**Goal**: Paste/type text and hear it read aloud with play/pause/stop, speed, voice, pitch/volume, and follow-along highlighting.

**Independent Test**: Paste a paragraph, press play → text is spoken, active sentence highlighted; pause/resume, speed change, and voice change all work (quickstart §1).

### Tests for User Story 1

- [X] T018 [P] [US1] Unit tests for `normalizeForSpeech` (idempotent, hyphenation repair, footnote-marker strip, no line breaks) in `tests/unit/normalize.test.ts`
- [X] T019 [P] [US1] Unit tests for the sentence segmenter (contiguous indices, ≥1 segment, deterministic) in `tests/unit/segmentation.test.ts`
- [X] T020 [P] [US1] Unit tests for the reading-session state machine (play/pause/resume/stop/seek/end) driven by `FakeSpeechEngine` in `tests/unit/player.test.ts`
- [X] T021 [P] [US1] E2E test: paste → play → highlight → pause/resume → speed change → voice change in `tests/e2e/us1-paste.spec.ts`

### Implementation for User Story 1

- [X] T022 [P] [US1] Implement `normalizeForSpeech(displayText)` in `src/domain/normalize/normalize.ts` per contracts/segmentation.md
- [X] T023 [P] [US1] Implement sentence-mode `segment(rawText, opts)` in `src/domain/segmentation/segment.ts` per contracts/segmentation.md (depends on T022)
- [X] T024 [US1] Implement `TextSource` loader (trim, empty → `LoadError`) in `src/sources/text-source.ts` per contracts/source-loaders.md (depends on T008)
- [X] T025 [US1] Implement the reading-session state machine (speak-one-segment, advance on `end`, seek, status transitions) in `src/domain/player/reading-session.ts` (depends on T009, T023, T022)
- [X] T026 [US1] Implement `useReadingSession` hook bridging the state machine to React (status, activeIndex, controls) in `src/ui/hooks/useReadingSession.ts` (depends on T025)
- [X] T027 [P] [US1] Implement `Reader` component (render segments, highlight active, click-to-seek, auto-scroll, ARIA live) in `src/ui/components/Reader.tsx` per contracts/ui-contracts.md
- [X] T028 [P] [US1] Implement `PlaybackBar` (play/pause/stop, speed, pitch, volume; keyboard-operable) in `src/ui/components/PlaybackBar.tsx`
- [X] T029 [P] [US1] Implement `VoicePicker` (list voices, select, persist, silent fallback) in `src/ui/components/VoicePicker.tsx` (depends on T012)
- [X] T030 [US1] Implement `SourcePicker` with the Paste-text tab (textarea → `TextSource`) in `src/ui/components/SourcePicker.tsx`
- [X] T031 [US1] Wire US1 end-to-end in `src/app/App.tsx`: paste → segment → session → Reader/PlaybackBar/VoicePicker, plus the no-voices banner path (FR-019/FR-022)

**Checkpoint**: US1 fully functional — the reading engine works for pasted text.

---

## Phase 4: User Story 2 - Read an uploaded PDF aloud (Priority: P2) 🎯 MVP

**Goal**: Open a text-based PDF, see its extracted text in the reader, and read it aloud with the US1 controls; scanned/image-only PDFs are reported clearly.

**Independent Test**: Open a text PDF → text appears and plays across page boundaries; click a later section to seek; a scanned PDF shows "no readable text" without crashing (quickstart §2).

### Tests for User Story 2

- [X] T032 [P] [US2] Unit tests for `PdfSource` (reading order, `pageBreaks`, no-text → `LoadError{empty}`, non-PDF → `unsupported`) with mocked `pdfjs-dist` in `tests/unit/pdf-source.test.ts`
- [X] T033 [P] [US2] E2E test: open text PDF → play; open scanned PDF → banner; jump to a later section in `tests/e2e/us2-pdf.spec.ts`

### Implementation for User Story 2

- [X] T034 [US2] Implement `PdfSource` (pdfjs-dist worker, page-ordered extraction, `pageBreaks`, hyphenation repair, empty/scanned detection) in `src/sources/pdf-source.ts` per contracts/source-loaders.md
- [X] T035 [US2] Add the Open-PDF tab + file input (`accept="application/pdf"`) to `src/ui/components/SourcePicker.tsx` (depends on T030)
- [X] T036 [US2] Wire PDF load → `LoadError` handling (`unsupported`/`empty`) → `MessageBanner` in `src/app/App.tsx` (depends on T034, T035)
- [X] T037 [P] [US2] Add incremental parse/progress so long PDFs become playable early (optional `onProgress`) in `src/sources/pdf-source.ts` and `src/ui/components/SourcePicker.tsx`
- [X] T037a [US2] Privacy verification test at the MVP boundary: assert zero app-origin network requests for paste and PDF sources (FR-021 / SC-008) in `tests/e2e/privacy.spec.ts`

**Checkpoint**: 🎯 **MVP COMPLETE** — read aloud copied text and PDFs with full controls, privacy verified. Stop, validate (quickstart §1–3), and deploy/demo if ready.

---

## Phase 5: User Story 3 - Scripture reading experience (Priority: P3)

**Goal**: Verse segmentation with verse-by-verse navigation, verse/range repeat, configurable between-verse pause, and resume-from-bookmark.

**Independent Test**: Load a multi-verse passage → verse segmentation, next/prev verse, repeat verse and range, between-verse pause, and resume from saved position all work (quickstart post-MVP).

### Tests for User Story 3

- [ ] T038 [P] [US3] Unit tests for verse segmentation heuristics + fallback to sentence mode in `tests/unit/scripture-segmentation.test.ts`
- [ ] T039 [P] [US3] Unit tests for repeat (segment/range), between-verse pause, and next/prev via `FakeSpeechEngine` in `tests/unit/player-scripture.test.ts`
- [ ] T040 [P] [US3] E2E test: verse nav, repeat verse/range, between-verse pause, resume from bookmark in `tests/e2e/us3-scripture.spec.ts`

### Implementation for User Story 3

- [ ] T041 [US3] Extend the segmenter with scripture verse mode (`verseLabel`, verse-number → label, sentence fallback) in `src/domain/segmentation/segment.ts` (depends on T023)
- [ ] T042 [US3] Extend the reading-session with `next`/`prev`, `repeatSegment`/`repeatRange`, `betweenVersePauseMs`, and the `between-verses` state in `src/domain/player/reading-session.ts` (depends on T025)
- [ ] T043 [US3] Implement Bookmark + LibraryEntry persistence (IndexedDB via `idb-keyval`, one `isLastPosition` per doc) in `src/persistence/library.ts` (depends on T008)
- [ ] T044 [P] [US3] Implement `ScripturePanel` (toggle mode, next/prev, repeat verse/range, pause-duration control) in `src/ui/components/ScripturePanel.tsx`
- [ ] T045 [US3] Wire scripture mode in `src/app/App.tsx` and `src/ui/hooks/useReadingSession.ts`: re-segment on toggle, auto-save last position, resume on load (depends on T041, T042, T043, T044)

**Checkpoint**: Scripture reading works end-to-end and persists position.

---

## Phase 6: User Story 4 - Read content from a URL (Priority: P4)

**Goal**: Load an article by URL (direct fetch when CORS allows) with a paste-the-page fallback; extract main content client-side via Readability.

**Independent Test**: Paste an article URL → main text extracted (nav/ads stripped); a blocked URL offers the paste fallback which then extracts content (quickstart post-MVP).

### Tests for User Story 4

- [ ] T046 [P] [US4] Unit tests for `UrlSource` (fetch-blocked → `LoadError{fetch-blocked}`; Readability extraction from pasted HTML) in `tests/unit/url-source.test.ts`
- [ ] T047 [P] [US4] E2E test: blocked URL → banner + paste fallback → main text extracted and playable in `tests/e2e/us4-url.spec.ts`

### Implementation for User Story 4

- [ ] T048 [US4] Implement `UrlSource` (direct `fetch` attempt; `pastedHtml` → DOM → `@mozilla/readability`; no app-origin calls) in `src/sources/url-source.ts` per contracts/source-loaders.md
- [ ] T049 [US4] Add the URL tab + paste-fallback UI to `src/ui/components/SourcePicker.tsx` (depends on T035)
- [ ] T050 [US4] Wire URL load and `fetch-blocked` → paste-fallback path in `src/app/App.tsx` (depends on T048, T049)

**Checkpoint**: URL reading works with the paste fallback, still fully client-side.

---

## Phase 7: User Story 5 - Choose language and matching voice (Priority: P5)

**Goal**: Select a reading language (English default); offer that language's voices and read in it; handle languages with no available voice gracefully.

**Independent Test**: Select a non-English language that has a voice → content read in it; a language with no voice shows a clear message + fallback; English is the default (quickstart post-MVP).

### Tests for User Story 5

- [ ] T051 [P] [US5] Unit tests for language grouping + no-voice-for-language fallback in `tests/unit/language.test.ts`
- [ ] T052 [P] [US5] E2E test: non-English language reads correctly; language w/o voice → message + fallback; English default on first load in `tests/e2e/us5-language.spec.ts`

### Implementation for User Story 5

- [ ] T053 [US5] Implement `LanguageSelector` (choose language, default English, drives VoicePicker filter) in `src/ui/components/LanguageSelector.tsx`
- [ ] T054 [US5] Extend `VoicePicker` to group voices by language and persist the language choice in `src/ui/components/VoicePicker.tsx` and `src/persistence/preferences.ts` (depends on T029, T013)
- [ ] T055 [US5] Wire language selection into the session (utterance `lang`) and the no-voice messaging in `src/app/App.tsx` (depends on T053, T054)

**Checkpoint**: All user stories independently functional.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Quality, accessibility, performance, privacy, and docs across all stories

- [ ] T056 [P] Accessibility pass across components (keyboard nav, focus states, WCAG AA contrast, non-color highlight, aria-live) in `src/ui/components/`
- [ ] T057 [P] Responsive/mobile layout pass in `src/styles/`
- [ ] T058 [P] Performance: verify incremental PDF start and large-document responsiveness (SC-002, Performance Goals)
- [ ] T059 [P] Extend the privacy verification test (from T037a) to cover URL and all remaining sources — no app-origin network calls carrying content (SC-008) in `tests/e2e/privacy.spec.ts`
- [ ] T060 [P] Write `README.md` with run/build/deploy (static hosting) instructions
- [ ] T061 Run full quickstart.md validation end-to-end (MVP §1–3 + post-MVP)
- [ ] T062 [P] Additional edge-case unit tests (offline, interrupted playback, mixed-language content) in `tests/unit/edge-cases.test.ts`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies — start immediately
- **Foundational (Phase 2)**: depends on Setup — **blocks all user stories**
- **US1 (Phase 3)**: depends on Foundational — the reading engine; **US2/US3 build on it**
- **US2 (Phase 4)**: depends on Foundational + reuses US1's engine/UI (SourcePicker, session)
- **US3 (Phase 5)**: depends on Foundational + extends US1's segmenter/session
- **US4 (Phase 6)**: depends on Foundational + reuses US1 engine; extends SourcePicker
- **US5 (Phase 7)**: depends on Foundational + extends US1's VoicePicker/Preferences
- **Polish (Phase 8)**: depends on the stories you chose to ship

### Story independence notes

- US2, US4, US5 each **reuse but do not modify** US1's core reading engine (they add a source or a control), so they remain independently testable.
- US3 extends the segmenter and session; its changes are additive (sentence mode still works), keeping US1/US2 intact.

### Within each story

- Tests first (write, watch fail), then domain logic, then UI, then wiring.
- `domain/` + `engine/` before `ui/`; `ui/` components before App wiring.

### Parallel Opportunities

- Setup: T003–T007 in parallel after T001–T002.
- Foundational: T008, T009 in parallel; then T010/T011/T012 (after T009), T013 (after T008), T014, T017 in parallel.
- US1: tests T018–T021 in parallel; impl T022/T023 parallel, then T027/T028/T029 in parallel after the session/hook exist.
- Across stories: once Foundational is done, US2/US3/US4/US5 can be staffed in parallel by different developers (each is additive to US1).

---

## Parallel Example: User Story 1

```bash
# Tests for US1 together:
Task: "Unit tests for normalizeForSpeech in tests/unit/normalize.test.ts"
Task: "Unit tests for sentence segmenter in tests/unit/segmentation.test.ts"
Task: "Unit tests for reading-session state machine in tests/unit/player.test.ts"
Task: "E2E paste→play→highlight in tests/e2e/us1-paste.spec.ts"

# Independent UI components for US1 together (after session + hook exist):
Task: "Reader component in src/ui/components/Reader.tsx"
Task: "PlaybackBar in src/ui/components/PlaybackBar.tsx"
Task: "VoicePicker in src/ui/components/VoicePicker.tsx"
```

---

## Implementation Strategy

### MVP first (Phases 1 → 4)

1. Phase 1 Setup → Phase 2 Foundational → Phase 3 US1 (paste text) → Phase 4 US2 (PDF).
2. **STOP and VALIDATE** against quickstart §1–3.
3. Deploy/demo — this is the shippable MVP: **read aloud copied text and PDFs with full controls**.

### Incremental delivery (after MVP)

4. US3 scripture mode → validate → demo (the scripture differentiator).
5. US4 URL loading → validate → demo.
6. US5 language & voice → validate → demo.
7. Phase 8 polish throughout / before a public release.

### Notes

- `[P]` = different files, no incomplete dependency.
- Commit after each task or logical group.
- Keep `domain/` framework-free and speak one segment at a time (plan/research §2) — do not regress to a single-utterance word cursor.
- Ratify a real constitution (`/speckit-constitution`) before or during Phase 1 if you want enforced gates.
