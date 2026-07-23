<!--
Sync Impact Report — constitution amendment
- Version change: (unratified template) → 1.0.0
- Bump rationale: MAJOR/initial ratification. First concrete constitution replacing the
  placeholder template; establishes five principles and two governance sections.
- Principles defined (were placeholders):
  - [PRINCIPLE_1] → I. Client-Side Only (No Backend for Content) — NON-NEGOTIABLE
  - [PRINCIPLE_2] → II. Privacy by Default
  - [PRINCIPLE_3] → III. Accessibility First
  - [PRINCIPLE_4] → IV. Simplicity & YAGNI
  - [PRINCIPLE_5] → V. Testable Core (Ports & Adapters)
- Added sections:
  - "Technology & Delivery Constraints" (was [SECTION_2])
  - "Development Workflow & Quality Gates" (was [SECTION_3])
- Removed sections: none
- Templates reviewed for alignment:
  - .specify/templates/plan-template.md — ✅ consistent (generic "Constitution Check" gate;
    plan.md already evaluates all five principles)
  - .specify/templates/spec-template.md — ✅ consistent (no mandatory-section changes required)
  - .specify/templates/tasks-template.md — ✅ consistent (test/accessibility/polish task
    categories already present; feature tasks.md reflects them)
  - .claude/skills/speckit-*/SKILL.md — ✅ no outdated agent-only references requiring edits
  - CLAUDE.md — ✅ consistent (already states client-side-only, privacy, accessibility,
    simplicity, testability as non-negotiables)
- Deferred TODOs: none
-->

# readitaloud Constitution

## Core Principles

### I. Client-Side Only (No Backend for Content) — NON-NEGOTIABLE

All document content processing MUST happen in the user's browser. No server owned or operated
by this project may receive, store, log, or proxy the bytes or extracted text of any user
document (pasted text, PDFs, or fetched pages).

- Text-to-speech MUST use on-device/browser synthesis, not a cloud TTS service.
- PDF parsing and article extraction MUST run client-side.
- URL loading MUST use a direct in-browser fetch or a user-paste fallback; introducing a
  relay/proxy that touches document content is prohibited without a MAJOR amendment.
- The production build MUST be deployable as static assets with no application server.

**Rationale**: This is the product's core promise and its privacy guarantee. It is testable:
for pasted/PDF sources there MUST be zero network requests to an app-owned origin (SC-008).

### II. Privacy by Default

User content and derived data MUST stay on the user's device.

- Persistence MUST use browser-local storage only (`localStorage`, IndexedDB); no account or
  server sync in v1.
- No analytics, telemetry, or third-party script may transmit document content or the text of
  what the user is reading.
- Any future network feature MUST be opt-in, clearly disclosed, and MUST NOT send document
  content unless the user explicitly initiates it (e.g., fetching a URL they typed).

**Rationale**: Scripture and personal notes are sensitive; trust depends on data never leaving
the device silently.

### III. Accessibility First

Core reading and control surfaces MUST be usable by keyboard and assistive technology.

- All controls MUST be fully keyboard-operable with visible focus states.
- Reading-position changes MUST be announced via an ARIA live region.
- Highlighting MUST NOT rely on color alone; it MUST also use a non-color signal.
- Controls and the active-segment highlight MUST meet WCAG AA contrast.
- If speech synthesis is unavailable, on-screen reading MUST still work (graceful degradation).

**Rationale**: A read-aloud app exists to improve access; failing accessibility contradicts its
purpose. These rules are directly verifiable in review and E2E tests.

### IV. Simplicity & YAGNI

Prefer the simplest design that satisfies the current spec. Complexity MUST be justified.

- Add a dependency, layer, or abstraction only when a concrete, present requirement needs it;
  record any nontrivial complexity in the plan's Complexity Tracking table.
- Explicitly deferred for v1 (require a spec change to add): OCR of scanned PDFs, cross-device
  sync, per-segment automatic language detection, cloud/neural TTS.
- Deliver in independently testable vertical slices (per user story) rather than speculative
  horizontal frameworks.

**Rationale**: Keeps the app maintainable, fast to ship, and easy for an agent or newcomer to
navigate.

### V. Testable Core (Ports & Adapters)

The framework-free domain MUST be unit-testable without a real browser, voice, or network.

- `src/domain/` (segmentation, normalization, reading-session state machine, model types) MUST
  NOT import React, browser TTS, DOM parsing, or storage APIs.
- Browser capabilities (Web Speech, pdf.js, IndexedDB, `fetch`) MUST sit behind narrow
  interfaces with injectable fakes (e.g., `FakeSpeechEngine`) so logic and timing are
  deterministic in tests.
- Each user story MUST be independently testable and demonstrable as its own increment.
- The reading engine MUST speak one segment at a time; segment-level highlight is the floor and
  the word-`boundary` cursor is a best-effort enhancement only — code MUST behave correctly when
  `boundary` never fires.

**Rationale**: Real TTS is non-deterministic and CI-hostile; injectable seams make correctness
provable and keep highlight/seek/verse behavior reliable across browsers.

## Technology & Delivery Constraints

- **Stack**: TypeScript (strict), React, Vite; output is a static single-page app.
- **Runtime TTS**: browser Web Speech API. **PDF**: `pdfjs-dist`. **Article extraction**:
  `@mozilla/readability`. **Local storage**: `localStorage` + IndexedDB (`idb-keyval`).
- **Targets**: modern evergreen desktop and mobile browsers; local sources (paste/PDF) MUST work
  offline.
- **Performance**: first audio reachable within 30s of loading a source; play/pause/resume/stop/
  speed changes take effect within 1s; long PDFs become playable incrementally without blocking
  the UI (see spec Success Criteria).
- **Deployment**: any static host; no server-side runtime is permitted for content handling.

## Development Workflow & Quality Gates

- **Spec-driven**: work flows through Spec Kit — specify → plan → tasks → implement; changes to
  scope are made in `spec.md`, not improvised in code.
- **Constitution Check**: every plan MUST evaluate these five principles in its Constitution
  Check gate and PASS (or record a justified exception in Complexity Tracking) before
  implementation.
- **Tests**: domain logic and components are covered with Vitest (fakes injected); key user
  journeys are covered with Playwright. Tests for a story are written before or alongside its
  implementation and MUST pass before the story's checkpoint is called complete.
- **Increments**: stop at each user-story checkpoint and validate independently (per
  `quickstart.md`) before starting the next.
- **Reviews**: changes are checked against Principles I–V; a violation blocks merge unless
  accompanied by a documented, justified exception.

## Governance

This constitution supersedes ad-hoc practice for the readitaloud project. When guidance
conflicts, the constitution wins.

- **Amendments**: proposed via a change to this file, with rationale. Principle I (client-side
  only) and the privacy guarantees of Principle II are load-bearing; weakening or removing either
  requires a MAJOR version bump and an explicit migration note.
- **Versioning**: semantic versioning of this document — MAJOR for backward-incompatible
  principle removals/redefinitions, MINOR for a new principle or materially expanded section,
  PATCH for clarifications and wording.
- **Compliance**: plans and reviews MUST verify compliance; unjustified complexity or principle
  violations are rejected. Runtime development guidance for agents lives in `CLAUDE.md` and MUST
  stay consistent with this document.

**Version**: 1.0.0 | **Ratified**: 2026-07-23 | **Last Amended**: 2026-07-23
