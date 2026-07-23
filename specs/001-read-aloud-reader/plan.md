# Implementation Plan: Read-It-Aloud Reader

**Branch**: `001-read-aloud-reader` | **Date**: 2026-07-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-read-aloud-reader/spec.md`

## Summary

A fully client-side web app that turns pasted text, uploaded PDFs, and web-page content into spoken audio, with follow-along highlighting and full playback control (play/pause/stop, speed, voice, pitch/volume). A dedicated **scripture mode** segments text into verses and adds verse-by-verse navigation, verse/range repeat, configurable between-verse pauses, and resumable bookmarks. English is the default language; other languages are offered based on the voices the user's browser/device provides.

**Technical approach**: A static single-page app (TypeScript + React + Vite). Speech is produced by the browser's built-in **Web Speech API** (`SpeechSynthesis`) — no cloud TTS, no backend. Text is normalized and split into **segments** (sentences, or verses in scripture mode); segments are spoken one at a time, which gives reliable follow-along highlighting, precise seek/skip, verse navigation, and between-verse pauses without depending on unreliable word-`boundary` events. PDFs are parsed in-browser with **pdf.js**; web pages are cleaned in-browser with **Mozilla Readability** (URL bytes fetched directly when CORS allows, otherwise a paste-the-page fallback — no app server ever receives document content). Preferences persist in `localStorage`; the last document + reading position persist in **IndexedDB**. The app deploys as static files to any static host.

## Technical Context

**Language/Version**: TypeScript 5.x (strict), ES2022 target

**Primary Dependencies**: React 18 + Vite 5 (build/dev); `pdfjs-dist` (in-browser PDF text extraction); `@mozilla/readability` + DOM parsing (article extraction from pasted/fetched HTML); `idb-keyval` (thin IndexedDB wrapper). Runtime TTS = browser Web Speech API (`window.speechSynthesis`, no dependency).

**Storage**: Browser-local only. `localStorage` for Preferences (voice, rate, pitch, volume, language, scripture settings); IndexedDB for the current Document text, segment index, and Bookmarks/last position. No server storage.

**Testing**: Vitest + Testing Library for unit/component logic (segmentation, normalization, state reducers) with the Web Speech API and pdf.js mocked; Playwright for end-to-end browser flows (load → play → highlight → controls). A deterministic fake speech engine is injected in tests so timing is controllable.

**Target Platform**: Modern evergreen desktop and mobile browsers (Chrome/Edge, Safari, Firefox). Progressive enhancement: if no voices exist, on-screen reading still works.

**Project Type**: Single-project client-side web application (SPA), served as static assets.

**Performance Goals**: First audio within 30 s of opening a source with zero instructions (SC-001); play/pause/resume/stop/speed each take effect < 1 s (SC-004); highlight stays in sync with audio ≥ 95% of a session (SC-003); a 200-page PDF becomes playable without blocking the UI (parse/segment incrementally, start reading before the whole doc is processed).

**Constraints**: No backend for document content (FR-021, SC-008); offline-capable for local sources (paste, file); keyboard-operable and screen-reader-friendly core controls (FR-023); works within the Web Speech API's per-utterance limits by speaking segment-by-segment.

**Scale/Scope**: Single-user, single-device app. ~6–10 screens/panels' worth of UI (reader, source picker, settings, scripture controls). Documents up to book-length PDFs (hundreds of pages). 5 prioritized user stories, ~24 functional requirements.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The project constitution (`.specify/memory/constitution.md`) is **not yet ratified** (still the template). No formal gates are defined, so none can be violated. In their place, this plan is evaluated against **provisional principles derived from the spec's own hard constraints**; run `/speckit-constitution` to ratify these (or your own) before implementation:

| Provisional principle (from spec) | Plan compliance |
|---|---|
| **Client-side only / no backend for content** (FR-021, SC-008) | ✅ TTS, PDF parsing, and article extraction all run in the browser; document content never leaves the device. URL loading uses direct fetch-or-paste fallback, never an app server. |
| **Privacy by default** | ✅ Only browser-local storage (`localStorage`/IndexedDB); no analytics on content; no network calls to an app origin for local sources. |
| **Accessibility** (FR-023) | ✅ Keyboard-operable controls and ARIA live-region highlighting are first-class design outputs (see contracts). |
| **Simplicity / YAGNI** | ✅ Minimal dependency set; segment-by-segment speech avoids speculative complexity; scanned-PDF OCR, cross-device sync, and per-segment language detection explicitly deferred (spec Assumptions). |
| **Testability** | ✅ Speech engine and file/HTML parsers are injected behind interfaces so core logic is unit-testable without a real browser voice. |

**Result**: PASS (provisional). No violations to track in Complexity Tracking. Recommend ratifying a real constitution before `/speckit-implement`.

## Project Structure

### Documentation (this feature)

```text
specs/001-read-aloud-reader/
├── plan.md              # This file
├── research.md          # Phase 0 output — decisions & rationale
├── data-model.md        # Phase 1 output — entities & state
├── quickstart.md        # Phase 1 output — run & validate guide
├── contracts/           # Phase 1 output — module/UI interface contracts
│   ├── speech-engine.md
│   ├── source-loaders.md
│   ├── segmentation.md
│   └── ui-contracts.md
├── checklists/
│   └── requirements.md  # From /speckit-specify
└── tasks.md             # From /speckit-tasks (NOT created here)
```

### Source Code (repository root)

```text
index.html                     # Vite entry
package.json
vite.config.ts
tsconfig.json

src/
├── main.tsx                   # App bootstrap
├── app/
│   ├── App.tsx                # Layout: source picker + reader + controls + settings
│   └── routes.tsx             # (light) view switching if needed
├── domain/                    # Framework-agnostic core (unit-tested, no React)
│   ├── segmentation/          # text → segments; scripture verse detection
│   ├── normalize/             # clean verse markers, footnotes, whitespace for speech
│   ├── model/                 # Document, Segment, Preferences, Bookmark types
│   └── player/                # ReadingSession state machine (play/pause/seek/repeat/pause-between)
├── engine/
│   ├── speech/                # SpeechEngine interface + WebSpeechEngine + FakeSpeechEngine
│   └── voices/                # voice discovery, language grouping, fallback
├── sources/
│   ├── text-source.ts         # pasted/typed text
│   ├── pdf-source.ts          # pdf.js extraction (incremental, page-ordered)
│   └── url-source.ts          # fetch-if-CORS + paste-HTML fallback → Readability
├── persistence/
│   ├── preferences.ts         # localStorage-backed Preferences
│   └── library.ts             # IndexedDB: current document + bookmarks/position
├── ui/
│   ├── components/            # SourcePicker, Reader, PlaybackBar, VoicePicker,
│   │                         # SpeedControl, ScripturePanel, MessageBanner
│   └── hooks/                # useReadingSession, useVoices, usePreferences
└── styles/

tests/
├── unit/                      # segmentation, normalize, player state machine, voices
├── component/                 # UI components with FakeSpeechEngine
└── e2e/                       # Playwright: paste→play→highlight, PDF, scripture, url-fallback
```

**Structure Decision**: Single-project SPA. A framework-agnostic `domain/` core (segmentation, normalization, the reading-session state machine) is kept free of React and of browser TTS so it is fully unit-testable; the browser-specific pieces (Web Speech, pdf.js, IndexedDB) sit behind narrow interfaces in `engine/`, `sources/`, and `persistence/` with fake implementations for tests. This directly serves the Testability and Simplicity provisional principles and lets User Story 1 (P1) ship as a thin vertical slice (text-source → segmentation → player → speech → reader UI) before PDF/scripture/URL layers are added.

## Complexity Tracking

No constitution violations to justify — this section is intentionally empty. (Constitution is not yet ratified; see Constitution Check.)
