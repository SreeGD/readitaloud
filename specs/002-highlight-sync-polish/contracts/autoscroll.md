# Contract: Comfortable Auto-Scroll

A pure decision function plus a `useAutoScroll` hook that applies it. Splitting the decision from the DOM effect keeps the logic testable (constitution Principle V).

## Pure API

```ts
export interface Band { topRatio: number; bottomRatio: number } // e.g. { 0.2, 0.75 }
export interface ScrollDecision { shouldScroll: boolean; align: 'center' }

/** Decide whether the active element needs scrolling to stay in the comfortable band. */
export function decideScroll(
  elementTop: number,      // active element top, relative to viewport (px)
  elementBottom: number,   // active element bottom, relative to viewport (px)
  viewportHeight: number,
  band: Band,
): ScrollDecision;
```

### Guarantees
- `shouldScroll` is **false** when the element lies within `[viewportHeight*topRatio, viewportHeight*bottomRatio]` (no scroll for small in-band moves) and **true** when it drifts outside (above topRatio or below bottomRatio) — FR-011.
- Pure and deterministic; no DOM access.

## Hook: `useAutoScroll`

```ts
export function useAutoScroll(
  activeRef: React.RefObject<HTMLElement>,
  activeKey: number | null, // e.g. activeIndex; triggers a re-evaluation on change
): void;
```

### Behavior
- On `activeKey` change (and when a ref exists), measure the element's rect and call `decideScroll`; if `shouldScroll`, `scrollIntoView({ block: 'center', behavior })`.
- **Reduced motion** (`prefers-reduced-motion: reduce`): `behavior = 'auto'` (instant); otherwise `'smooth'` (FR-012, SC-007).
- **Programmatic-scroll flag**: set a flag around the programmatic scroll so the `scroll` listener doesn't mistake it for a user scroll.
- **User-scroll suppression** (FR-013): a `scroll` event not attributable to our programmatic scroll opens a suppression window (~4 s). While open, `activeKey` changes do **not** scroll. The window ends early if the active element re-enters the comfortable band on a later evaluation.
- No-ops safely when the ref is null or the environment lacks `scrollIntoView`/`matchMedia` (jsdom-safe).

### Scope
- Applies in the `Reader` for all source types and scripture mode (FR-014). Replaces the current inline `scrollIntoView` in `Reader` (which used `block:'nearest'`).

### Testing
- `decideScroll` is unit-tested across in-band / above / below cases.
- The hook's DOM behavior (smooth vs instant, suppression) is exercised lightly in E2E; the decision logic is covered by unit tests.
