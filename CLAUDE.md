# readitaloud — Agent Context

Client-side web app that reads content aloud (text-to-speech) with follow-along highlighting and full playback control. Spec-driven via [Spec Kit](https://github.com/github/spec-kit); active feature specs live under `specs/`.

## Current feature
`specs/001-read-aloud-reader/` — see `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`.

**Build order (per user):** start with the MVP — **paste/copied text + PDF**, read aloud with controls (User Stories P1 & P2). Scripture mode, URL loading, and multi-language are later increments.

## Tech stack
- **Language/build**: TypeScript 5 (strict), React 18, Vite 5. Static SPA — **no backend**.
- **TTS**: browser Web Speech API (`window.speechSynthesis`), behind a `SpeechEngine` interface (`WebSpeechEngine` + `FakeSpeechEngine` for tests).
- **PDF**: `pdfjs-dist` (in-browser, worker, incremental page extraction).
- **URL (post-MVP)**: direct `fetch` → paste-HTML fallback → `@mozilla/readability` (all client-side).
- **Storage**: `localStorage` (Preferences) + IndexedDB via `idb-keyval` (current Document, Bookmarks/last position). Browser-local only.
- **Tests**: Vitest + Testing Library (domain + components, fakes injected); Playwright (E2E browser flows).

## Architecture rules
- Keep `src/domain/` (segmentation, normalization, reading-session state machine, model types) **framework-free and browser-free** so it is unit-testable. Browser specifics (Web Speech, pdf.js, IndexedDB) sit behind interfaces in `engine/`, `sources/`, `persistence/`.
- **Speak one segment at a time** — the player sequences segments; this is what makes highlight sync, seek, verse navigation, and between-verse pauses reliable. Do NOT rely on the `boundary` event as the primary highlight mechanism (best-effort word cursor only).
- **No app-operated server ever receives document content** (FR-021 / SC-008). Local sources work fully offline.
- Core controls must be keyboard-operable and screen-reader friendly (FR-023).

## Non-negotiable constraints
Client-side only · privacy by default (browser-local storage, no content analytics) · accessible · simple/YAGNI (OCR of scanned PDFs, cross-device sync, per-segment language detection all out of scope for v1).

## Spec Kit workflow
`/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement` (optional: `/speckit-clarify`, `/speckit-analyze`, `/speckit-checklist`). The project constitution is **ratified at v1.0.0** (`.specify/memory/constitution.md`) — every plan's Constitution Check must pass Principles I–V (client-side only, privacy, accessibility, simplicity, testable core) before implementation.
