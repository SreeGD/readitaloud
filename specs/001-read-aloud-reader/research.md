# Phase 0 Research: Read-It-Aloud Reader

Decisions that resolve the open questions and technology choices for the plan. Format per decision: **Decision → Rationale → Alternatives considered**.

## 1. Text-to-speech engine

**Decision**: Use the browser's built-in **Web Speech API** (`window.speechSynthesis` + `SpeechSynthesisUtterance`). Wrap it behind a `SpeechEngine` interface with a `WebSpeechEngine` implementation and a `FakeSpeechEngine` for tests.

**Rationale**: It is the only TTS that is truly client-side, requires no API key or backend, and exposes the device's installed voices (which is exactly how the app offers "many languages" per FR-018 — languages come free from the OS/browser voice set). Satisfies FR-005, FR-008, FR-021, SC-008. Supported across Chrome/Edge, Safari, and Firefox.

**Alternatives considered**:
- *Cloud TTS (Google/Azure/ElevenLabs)*: better/more consistent voices, but requires a backend and sends content off-device — violates the core "client-side, no backend" constraint (FR-021).
- *WASM/on-device neural TTS (e.g., Piper)*: fully local and high quality, but large model downloads, heavy for mobile, and complex multi-language management. Deferred; the `SpeechEngine` interface leaves the door open to add it later without touching the domain layer.

## 2. Follow-along highlighting & seek strategy (the pivotal decision)

**Decision**: **Speak one segment at a time.** Normalize and split the document into segments (sentences in normal mode; verses in scripture mode). The player speaks segment *N*, highlights it, and on that utterance's `end` event advances to *N+1*. Word-level highlighting is a *progressive enhancement* driven by the `boundary` event when the active voice emits it; if it doesn't, the app highlights at the segment level.

**Rationale**: The `boundary` event (word timing) is unreliable — many platforms and most remote/network voices on Chrome and Safari never fire it, so a word-cursor approach breaks silently on real devices. Segment-at-a-time speech gives, on *every* platform: reliable highlight sync (SC-003), exact seek/skip to any segment (FR-010), natural verse-by-verse navigation and verse/range repeat (FR-013, FR-014), and trivial between-verse pauses — just wait the configured delay before speaking the next segment (FR-015). It also sidesteps per-utterance length limits on some engines. The small cost is a brief gap between segments, which is acceptable and actually desirable for scripture reading.

**Alternatives considered**:
- *One big utterance + `boundary` word cursor*: smoothest audio, but highlight and seek break wherever `boundary` isn't emitted; can't easily insert per-verse pauses; hard to seek. Rejected as the primary mechanism (kept as an enhancement when available).
- *Pre-timed audio + captions*: not possible without generating audio server-side.

## 3. PDF text extraction

**Decision**: **`pdfjs-dist`** (Mozilla pdf.js) running in the browser (with its worker). Extract text page by page in reading order; feed pages to the segmenter incrementally so playback can start before the whole document is parsed.

**Rationale**: Mature, fully client-side, no backend, handles the vast majority of text-based PDFs; worker keeps the UI responsive for large books (Performance Goals, SC-002). Detects empty/no-text extraction so the app can report scanned/image-only PDFs (FR-004, edge case).

**Alternatives considered**:
- *Server-side extraction (Apache Tika, pdfplumber)*: better on messy PDFs but requires a backend — rejected.
- *In-browser OCR (Tesseract.js) for scanned PDFs*: out of scope for v1 per spec Assumptions; the interface reports "no readable text" instead. Can be added later behind `pdf-source`.

## 4. URL / web-page content (resolves the spec's flagged clarification)

**Decision** (chosen per user: "paste-text fallback as the default"): Provide a **URL field that first attempts a direct in-browser `fetch`**; when the browser blocks it (CORS — the common case for arbitrary sites), fall back to **"paste the page's text or HTML."** In both paths, main-content extraction runs **in the browser via Mozilla Readability** over a parsed DOM, stripping nav/ads/comments (FR-003, User Story 4 scenarios). **No app-operated server is ever involved**, preserving FR-021/SC-008.

**Rationale**: Keeps the strict no-backend guarantee intact while still delivering URL value when CORS permits, and always delivering a working path via paste. Readability is the same engine behind Firefox Reader View and runs fully client-side. The blocked-URL scenario (FR-003 / US4 scenario 3) becomes a first-class, well-messaged fallback rather than an error.

**Alternatives considered**:
- *Neutral fetch-only relay/proxy*: would make raw-URL loading work universally, but introduces a server that touches document bytes — rejected to honor the constraint the user chose. (The `url-source` interface is shaped so a relay could be slotted in later as an opt-in if the user ever relaxes the constraint.)
- *Browser-extension host permissions*: out of scope for a plain web app.

## 5. Scripture segmentation

**Decision**: Detect verses **heuristically from the text itself** — leading verse numbers (`1`, `12:3`, `3.`), blank-line/line-break structure, and paragraph boundaries — producing a `Segment[]` with optional `{ chapter, verse }` labels. No bundled scripture database or licensed texts; users bring their own content (paste/PDF/URL).

**Rationale**: Matches spec Assumptions (no shipped scripture texts, avoids licensing), works across traditions and translations, and keeps the app content-neutral. Verse markers are also normalized out of the *spoken* stream (see §6) while still labeling segments for navigation.

**Alternatives considered**:
- *Bundled Bible/scripture APIs or datasets*: licensing burden, language limits, and it contradicts "read *any* content"; rejected for v1.
- *ML verse detection*: overkill; deferred.

## 6. Speech-oriented text normalization

**Decision**: Before speaking, normalize each segment: strip/relocate bracketed footnote markers (`[3]`, superscripts), collapse whitespace/hyphenation from PDF line-wrapping, keep verse numbers as segment *labels* rather than spoken noise, and expand a small set of obvious abbreviations. Keep the display text and the spoken text as separate views of a segment.

**Rationale**: Directly addresses the "special characters / verse numbers" edge case and improves listening quality for scripture. Separating display vs. spoken text means highlighting still lines up with what the user sees.

**Alternatives considered**: Speaking raw extracted text (awkward for PDFs and verse markers) — rejected.

## 7. Persistence

**Decision**: **`localStorage`** for small Preferences (voice name/URI, rate, pitch, volume, language, scripture settings). **IndexedDB** (via `idb-keyval`) for larger/structured data: the current Document text + segment index and Bookmarks/last position (FR-016, FR-020, SC-006).

**Rationale**: `localStorage` is simplest for small key/values; IndexedDB avoids the ~5 MB `localStorage` cap for book-length documents and stores structured records. Both are per-device, matching the no-sync scope in Assumptions.

**Alternatives considered**: Everything in `localStorage` (size limits, no structure) — rejected for documents. A backend user account (contradicts no-backend) — rejected.

## 8. Framework, build, and hosting

**Decision**: **React 18 + Vite 5 + TypeScript (strict)**, output as static assets deployable to any static host (GitHub Pages, Netlify, etc.). Core domain logic kept in framework-agnostic modules.

**Rationale**: The app has meaningful interactive state (playback state machine, live highlighting, voice/lang selection, scripture navigation) that a component framework manages cleanly; React + Vite is a well-supported, low-friction default with fast dev/build and easy static deployment (fits no-backend). Keeping `domain/` free of React preserves testability and keeps the option to swap the UI layer.

**Alternatives considered**:
- *Vanilla TS (no framework)*: fewer deps, but hand-rolling the reactive highlight/state wiring adds complexity that outweighs the savings. Reasonable, but rejected for velocity.
- *Svelte/SolidJS*: excellent fits, but React maximizes contributor familiarity and library/testing ecosystem. Rejected on ecosystem grounds, not technical ones.

## 9. Testing strategy

**Decision**: **Vitest + Testing Library** for `domain/` and components, injecting `FakeSpeechEngine` (deterministic, event-driven) and mock PDF/HTML parsers so timing and highlighting are testable without real voices. **Playwright** for a small set of end-to-end flows in a real browser: paste→play→highlight, PDF load, scripture navigation/repeat, and the URL paste-fallback.

**Rationale**: Real TTS is non-deterministic and CI-hostile; the injected fake makes the player state machine and highlighting fully unit-testable, while Playwright covers the browser integration seams. Aligns with the Testability provisional principle and the acceptance scenarios in the spec.

**Alternatives considered**: Only E2E against real voices (flaky, slow, CI-unfriendly) — rejected. No browser tests at all (misses the real Web Speech/pdf.js seams) — rejected.

## Resolved unknowns summary

| Open item (from plan Technical Context) | Resolution |
|---|---|
| How to guarantee highlight sync across platforms | Segment-at-a-time speech (§2) |
| How URL loading honors "no backend" | Direct fetch → paste-HTML fallback, client-side Readability (§4) |
| Voice/language catalog source | Device voices via Web Speech API (§1) |
| Large-PDF responsiveness | pdf.js worker + incremental segmentation (§3) |
| Scripture "suitability" mechanics | Heuristic verse segmentation + per-verse nav/repeat/pause + normalization (§5, §6) |
| Persistence medium | localStorage (prefs) + IndexedDB (docs/bookmarks) (§7) |

No `NEEDS CLARIFICATION` items remain. Ready for Phase 1.
