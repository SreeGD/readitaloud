# Quickstart: Read-It-Aloud Reader

How to run the app and validate it end-to-end. Details live in [data-model.md](./data-model.md) and [contracts/](./contracts). Implementation steps come from `tasks.md` (generate with `/speckit-tasks`).

## Prerequisites

- Node.js 20+ and a package manager (npm/pnpm)
- A modern browser with at least one speech voice installed (default on macOS/Windows/most mobiles)

## Setup & run

```bash
npm install
npm run dev        # Vite dev server → open the printed localhost URL
npm run build      # static production build → dist/ (deploy to any static host)
npm run preview    # serve the production build locally
```

There is **no server to configure** — the app is entirely client-side (spec FR-021).

## Tests

```bash
npm run test         # Vitest: domain (segmentation, normalize, player state machine) + components with FakeSpeechEngine
npm run test:e2e     # Playwright: real-browser flows (paste→play→highlight, PDF, no-voices)
```

Unit/component tests inject `FakeSpeechEngine` (deterministic clock) so no real audio or timing flakiness is involved — see [contracts/speech-engine.md](./contracts/speech-engine.md).

## MVP validation walkthrough (start here — copied text + PDF)

The initial scope is **paste text + open PDF, read aloud with controls** (User Stories P1 & P2).

### 1. Paste text → hear it (User Story 1)
1. Open the app; the **Paste text** source is selected by default.
2. Paste a paragraph of English text and press **Play**.
3. **Expect**: audio speaks the text; the current sentence is highlighted and scrolls into view.
4. Press **Pause**, then **Resume** → speech stops and continues from the same sentence.
5. Change **Speed** → rate changes without losing place. Change **Voice** → next speech uses it.
6. Let it finish → highlighting clears and controls return to the ready state.

*Validates*: FR-001, FR-005–FR-010, and (if a second voice exists) FR-008; SC-001, SC-003, SC-004.

### 2. Open a PDF → hear it (User Story 2)
1. Choose **Open PDF** and select a text-based PDF.
2. **Expect**: the document's readable text appears in the reader, ready to play; reading flows across page boundaries.
3. Click a sentence in a later section → reading seeks and starts there.
4. Try a **scanned/image-only PDF** → a banner says "no readable text found"; the app does not crash.

*Validates*: FR-002, FR-004, FR-010; SC-002, SC-007.

### 3. No-voice environment (edge case)
1. In a browser/profile with speech voices disabled, open the app.
2. **Expect**: a banner explains reading aloud is unavailable; the on-screen text is still readable; audio controls are disabled (not broken).

*Validates*: FR-019, FR-022, SC-007.

## Post-MVP validation (later increments)

- **Scripture mode** (US3): toggle scripture mode on a multi-verse passage → verse segmentation, next/previous verse, repeat verse/range, between-verse pause, resume from saved position. Validates FR-012–FR-016; SC-005, SC-006.
- **URL loading** (US4): paste an article URL → main text extracted (nav/ads stripped); a blocked URL offers the paste-the-page fallback. Validates FR-003; US4 scenarios.
- **Language/voice** (US5): select a non-English language with an installed voice → content read in that language; a language with no voice shows a clear message + fallback. Validates FR-017–FR-019.

## Privacy check (any time)

With a **paste** or **PDF** source, observe network activity: there are **no requests to an app-owned origin** carrying document content (SC-008, FR-021). URL loading (post-MVP) only ever contacts the target site directly or uses pasted content.
