# Contract: UI / Interaction Contracts

Observable behaviors the UI must honor, expressed as component responsibilities + acceptance hooks. These are the contracts E2E (Playwright) tests assert against. **MVP components are marked; scripture/URL/language components are post-MVP.**

## Reading-session hook (`useReadingSession`)

Bridges the framework-free player state machine to React. Exposes:

```ts
interface ReadingSessionApi {
  status: 'idle' | 'playing' | 'paused' | 'between-verses' | 'ended';
  activeIndex: number | null;        // drives highlight (FR-009)
  wordCharIndex: number | null;      // optional word cursor when boundary fires
  play(): void; pause(): void; resume(): void; stop(): void;
  seek(index: number): void;         // FR-010
  // post-MVP: next(), prev(), repeatSegment(), repeatRange(from,to), setBetweenVersePause(ms)
}
```

**Guarantees**: `activeIndex` always points at the segment being spoken; clears on `ended`/`stop` (FR-009, SC-003). Control methods take effect < 1 s (SC-004).

## Components

### SourcePicker  *(MVP)*
- Tabs/affordances for **Paste text** and **Open PDF** (MVP). URL tab appears post-MVP.
- Paste: a textarea → `TextSource`. Open PDF: file input (accept `application/pdf`) → `PdfSource`.
- On `LoadError`, renders the error message via **MessageBanner** and keeps the app usable (SC-007).

### Reader  *(MVP)*
- Renders the Document's segments as readable, scrollable text.
- Highlights `activeIndex`'s segment; auto-scrolls it into view.
- Clicking a segment calls `seek(index)` and starts reading there (FR-010).
- Uses an ARIA live region so screen readers announce position changes (FR-023).

### PlaybackBar  *(MVP)*
- Play/Pause/Stop buttons reflecting `status` (FR-006).
- **SpeedControl** (rate slider/stepper, e.g. 0.5×–2×) — applies without losing place (FR-007).
- Pitch and Volume controls (FR-011).
- Fully keyboard-operable; visible focus states; buttons have accessible labels (FR-023).

### VoicePicker  *(MVP — single language)*
- Lists voices from `SpeechEngine.getVoices()`, grouped by language (grouping visible once multi-language ships).
- Selecting a voice updates `PlaybackSettings.voiceId` and persists to Preferences (FR-008, FR-020).
- Reconciles a persisted-but-missing voice to a working fallback silently (FR-019).

### MessageBanner  *(MVP)*
- Single place to surface all user-facing messages: no readable text, unsupported file, blocked URL, no voices available (FR-004, FR-019, FR-022, SC-007).
- Non-blocking; dismissible; announced to assistive tech.

### ScripturePanel  *(post-MVP)*
- Toggle scripture mode (re-segments to verses).
- Next/Previous verse, repeat verse, repeat range, between-verse pause duration (FR-012–FR-015).

### LanguageSelector  *(post-MVP)*
- Choose reading language; filters VoicePicker to that language; default English (FR-017, FR-018).
- "No voice for this language" state with fallback (FR-019).

## Acceptance hooks (E2E-observable)

| Scenario (from spec) | Observable assertion | Scope |
|---|---|---|
| US1-1 paste → play | after play, a segment carries the active-highlight marker; fake engine received the text | MVP |
| US1-2 pause/resume | pause halts engine; resume continues at same `activeIndex` | MVP |
| US1-3 speed change | new rate reaches engine; `activeIndex` unchanged | MVP |
| US1-4 voice change | subsequent `speak` uses new `voiceId` | MVP |
| US2-1 PDF load | reader shows extracted text; ready to play | MVP |
| US2-3 scanned PDF | MessageBanner shows "no readable text"; no crash | MVP |
| US2-4 jump | clicking a later segment seeks and reads from there | MVP |
| No voices | audio controls disabled + banner; on-screen text still shown | MVP |
| US3-* scripture | verse segmentation, next/prev, repeat, between-verse pause | post-MVP |
| US4-3 blocked URL | banner explains + offers paste fallback | post-MVP |
| US5 language | language selector filters voices; English default | post-MVP |

## Accessibility contract (applies to all MVP components)
- All controls reachable and operable by keyboard (Tab/Shift-Tab/Enter/Space, arrow keys for sliders) — FR-023.
- Active-segment changes announced via `aria-live="polite"`.
- Color is never the only highlight signal (also weight/underline/box).
- Meets WCAG AA contrast for controls and highlight.
