# Feature Specification: Highlight & Sync Polish

**Feature Branch**: `002-highlight-sync-polish`

**Created**: 2026-07-23

**Status**: Draft

**Input**: User description: "Refine the core reading experience with three enhancements: (1) Word-level highlighting while a segment is spoken, using the reading voice's word-timing where available and gracefully falling back to sentence/segment highlight; (2) Smoother follow-along auto-scroll that keeps the active segment comfortably in view, avoids jarring jumps, and honors reduced-motion; (3) A reading-progress indicator showing how far through the document the reader is, that also lets the user click/scrub to jump. Refinement of the existing client-side reader (text, PDF, URL, scripture); everything stays client-side, no backend."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Follow the exact word being read (Priority: P1)

While a passage is read aloud, the reader sees the specific word currently being spoken highlighted within the active sentence/verse, so their eyes can track the voice word-by-word. When the reader's environment doesn't provide word timing, the whole active sentence/verse stays highlighted exactly as it does today — the experience degrades gracefully with no glitching or errors.

**Why this priority**: This is the headline refinement and the one most visible to a reader following along. It builds directly on the existing segment highlight and delivers value on the platforms that support word timing while never regressing those that don't.

**Independent Test**: On an environment that reports word timing, play a paragraph and confirm the highlighted word advances through the sentence in step with the audio; on an environment without word timing, confirm the sentence-level highlight still works with no visual glitches.

**Acceptance Scenarios**:

1. **Given** a passage is playing and the voice reports word timing, **When** each word is spoken, **Then** that word is visibly highlighted within the active sentence/verse and the previous word's emphasis clears.
2. **Given** a passage is playing and the voice does not report word timing, **When** it plays, **Then** the active sentence/verse is highlighted as a whole (current behavior) with no flicker or error.
3. **Given** word-level highlighting is active, **When** the reader pauses or stops, **Then** the word emphasis clears appropriately and resumes correctly on resume.
4. **Given** the spoken text differs from the displayed text (e.g., stripped verse numbers or footnote markers), **When** a word is highlighted, **Then** the highlight lands on the correct visible word (or safely falls back to segment highlight if it cannot be mapped).

---

### User Story 2 - See progress and jump to any position (Priority: P2)

The reader sees how far through the document they are — a progress bar plus a readable position (e.g., "sentence 24 of 180" or "verse 12 of 40", with a percentage). They can click or drag along the progress control to jump to any point in the document, and reading continues from there.

**Why this priority**: Gives orientation for long documents and a fast way to navigate, and it works on every platform regardless of word-timing support. It depends only on the existing reading position, so it is independently deliverable.

**Independent Test**: Load a multi-sentence document, confirm the progress bar and position readout update as reading advances, then click/drag to a new position and confirm reading resumes there and the readout updates.

**Acceptance Scenarios**:

1. **Given** a document is loaded, **When** reading advances, **Then** the progress bar and position readout update to reflect the current position and overall percentage.
2. **Given** a document is loaded, **When** the reader clicks or drags to a point on the progress control, **Then** reading moves to that position and begins there.
3. **Given** scripture mode is active, **When** progress is shown, **Then** the position is expressed in verses (e.g., "verse 12 of 40").
4. **Given** the reader uses only a keyboard, **When** they focus the progress control, **Then** they can move the position with the keyboard and it is announced to assistive technology.
5. **Given** the reader seeks or uses verse navigation, **When** the position changes, **Then** the progress indicator stays consistent with the new position.

---

### User Story 3 - Comfortable, non-jarring auto-scroll (Priority: P3)

As reading advances, the page keeps the active sentence/verse comfortably within view — not jammed against the top or bottom edge — moving smoothly rather than jumping abruptly. If the reader prefers reduced motion, movement is instant rather than animated. If the reader scrolls manually to read ahead or back, the app doesn't immediately yank the view back to the active line.

**Why this priority**: A comfort refinement over the existing auto-scroll. Valuable but the least critical of the three, and it layers on top of the current follow-along behavior.

**Independent Test**: Play a long document and confirm the active line stays within a comfortable band of the viewport as it advances, scrolling smoothly (or instantly under reduced-motion); manually scroll away and confirm the view isn't immediately snapped back.

**Acceptance Scenarios**:

1. **Given** a long document is playing, **When** the active sentence/verse advances, **Then** it remains within a comfortable central band of the viewport rather than at the very top or bottom.
2. **Given** the reader prefers reduced motion, **When** the active line advances, **Then** the view repositions instantly with no animation.
3. **Given** reading is in progress, **When** the reader manually scrolls away, **Then** the app does not immediately snap back to the active line; follow-along resumes on the next position change after a brief grace period (or when the reader returns near the active line).

---

### Edge Cases

- **Partial word timing**: A voice reports timing for some words but not others → highlight the words it can, keep the segment highlighted throughout, never leave nothing highlighted.
- **Display vs. spoken mismatch**: Word timing is reported against the spoken text (which may omit verse numbers/footnote markers). If a reported word can't be mapped to a visible word, fall back to segment highlight for that word rather than highlighting the wrong word.
- **Very long documents**: Progress precision and scrub granularity remain usable for documents with thousands of segments; scrubbing does not cause audible stutter or repeated restarts.
- **Rapid scrubbing**: Dragging quickly across the progress control does not start and stop speech on every intermediate position (only the released/settled position reads).
- **Single-segment document**: Progress shows complete/near-complete and the control still behaves sanely.
- **Reduced motion**: All auto-scroll and any progress animation respect the reduced-motion preference.
- **No audio available**: With no voices, the progress indicator and manual scrub still function for on-screen reading; word highlighting simply doesn't occur.
- **Reading ends**: At end of document, progress shows 100% and word/segment emphasis clears.

## Requirements *(mandatory)*

### Functional Requirements

**Word-level highlighting**

- **FR-001**: While a sentence/verse is being read, the system SHOULD highlight the specific word currently being spoken when the reading voice provides word-timing information.
- **FR-002**: When word-timing is unavailable or a word cannot be mapped to the displayed text, the system MUST keep the whole active sentence/verse highlighted (existing behavior) with no error and no visual flicker.
- **FR-003**: The word highlight MUST be visually distinct from the sentence/verse highlight and MUST NOT rely on color alone.
- **FR-004**: Word emphasis MUST remain within the active sentence/verse, advance in step with the audio, and clear appropriately on pause, stop, seek, and end.

**Reading-progress indicator**

- **FR-005**: The system MUST display overall reading progress through the loaded document, including a proportional indicator and a human-readable position (current unit and total) plus a percentage.
- **FR-006**: In scripture mode, the position readout MUST be expressed in verses; otherwise in sentences/segments.
- **FR-007**: The user MUST be able to jump to a position by interacting with the progress control (click and/or drag), after which reading continues from the chosen position.
- **FR-008**: The progress control MUST be fully keyboard-operable and its value announced to assistive technology.
- **FR-009**: The progress indicator MUST stay consistent with the current position across normal advancement, seeking, verse navigation, and repeat.
- **FR-010**: Rapid scrubbing MUST NOT trigger speech on every intermediate position; only the settled position begins reading.

**Auto-scroll**

- **FR-011**: The active sentence/verse MUST be kept within a comfortable central band of the viewport as reading advances, not flush against the top or bottom edge.
- **FR-012**: Auto-scroll MUST animate smoothly by default and MUST reposition instantly when the reader prefers reduced motion.
- **FR-013**: When the reader manually scrolls away from the active line, the system MUST NOT immediately snap the view back; follow-along resumes on a later position change (after a brief grace period or when the active line is near view).

**Cross-cutting**

- **FR-014**: All three enhancements MUST apply consistently across every source type (text, PDF, URL) and in scripture mode.
- **FR-015**: The enhancements MUST NOT regress existing reading, controls, highlighting, persistence, or accessibility.
- **FR-016**: The enhancements MUST operate entirely on the user's device with no new network dependency.

### Key Entities *(include if feature involves data)*

- **Reading Position**: The current place in the document — already tracked as the active segment; extended conceptually with an optional current-word position within that segment.
- **Word Span**: A range within the displayed text of the active segment corresponding to the word currently spoken; derived at read-time, not persisted.
- **Progress**: A derived view of position over total (count and percentage; verses in scripture mode), computed from the reading position and document length — not stored.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On environments that report word timing, the highlighted word matches the spoken word for at least 90% of a reading session.
- **SC-002**: On environments without word timing, sentence/verse highlighting continues to work for 100% of sessions with no visual glitch or error (no regression).
- **SC-003**: The active sentence/verse remains within the central 60% band of the viewport for at least 95% of the time during continuous reading.
- **SC-004**: A reader can jump to any position in the document using the progress control in 2 actions or fewer.
- **SC-005**: The displayed progress percentage is accurate to within ±2% of true position throughout a session.
- **SC-006**: Scrubbing across the progress control starts reading only once (at the settled position), with no more than one speech (re)start per settle, in 100% of scrub interactions.
- **SC-007**: Under a reduced-motion preference, no auto-scroll or progress animation plays, in 100% of cases.
- **SC-008**: No document content leaves the device and no new network calls to an app-owned origin are introduced (verifiable).

## Assumptions

- **Word-timing availability varies**: Whether the reading voice reports word-by-word timing depends on the browser/voice; the feature enhances where available and degrades to the current sentence/verse highlight elsewhere. This is expected, not a defect.
- **Progress is segment-based**: Progress is computed from the reader's position among the document's reading units (sentences, or verses in scripture mode) and total count; because units vary in length, the percentage is an approximation of elapsed audio, which is acceptable for orientation and navigation.
- **Reuses existing position**: The feature builds on the existing reading position and seek capability; it introduces no new persisted data (the current last-position persistence is unchanged).
- **Client-side only**: Consistent with the project constitution — all behavior runs in the browser with no backend and no new network dependency.
- **Scope boundaries**: Karaoke-style pre-timed audio, syllable-level highlighting, and mini-map/thumbnail navigation are out of scope for this feature.
