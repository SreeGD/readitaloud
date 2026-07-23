# Contract: Reading Progress

A pure `computeProgress` helper plus the `ProgressBar` component. Derives everything from the existing reading position; no new state or storage.

## Pure API

```ts
export interface ProgressView {
  index: number;              // 0-based position among reading units
  total: number;              // total reading units
  percent: number;            // 0–100, clamped
  label: string;              // "sentence 24 of 180" | "verse 12 of 40"
  unit: 'sentence' | 'verse';
}

export function computeProgress(
  segments: Segment[],
  activeIndex: number | null, // falls back to a sensible position (0) when null
  scriptureMode: boolean,
): ProgressView;
```

### Guarantees
- `total === segments.length`; `percent === total ? round(((index+1)/total)*100) : 0`, clamped 0–100.
- In scripture mode, `unit === 'verse'` and the label prefers the active `Segment.verseLabel` when present, else the ordinal.
- Pure and deterministic; no DOM.

## Component: `ProgressBar`

```ts
interface ProgressBarProps {
  progress: ProgressView;
  disabled: boolean;          // true when no document / no audio
  onSeek: (index: number) => void;   // committed seek (existing session.seek)
}
```

### Behavior
- Renders a native `<input type="range" min=0 max={total-1} value={index}>` plus the readable `label` and `percent`.
- **Preview on input**: dragging updates a local preview value and the readout only — it does **not** call `onSeek` (FR-010 / SC-006).
- **Commit on release**: `onSeek(previewIndex)` fires once on pointer/touch up, on the range `change` event, or on keyboard commit — a single (re)start per settle.
- Stays in sync with external position changes (normal advance, `next/prev`, `seek`) by following `progress.index` when not actively dragging (FR-009).
- Clicking anywhere on the track jumps to that position (native range behavior) and commits once.

### Accessibility (FR-008)
- The range is keyboard-operable (arrows/Home/End); `aria-label` names it "Reading position" and `aria-valuetext` announces the readable `label` (e.g., "verse 12 of 40").
- Disabled state is conveyed via the native `disabled` attribute.
- Meets AA contrast; the filled portion is distinguishable by more than color.

### E2E-observable
- After scrubbing to a position and releasing, the active segment/verse matches the chosen position and speech (re)starts once.
- Keyboard: focusing the control and pressing arrow/End moves position and commits.
- In scripture mode the readout shows "verse X of N".
