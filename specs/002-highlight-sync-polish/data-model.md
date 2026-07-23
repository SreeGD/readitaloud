# Phase 1 Data Model: Highlight & Sync Polish

This feature adds **derived, read-time view types** only — no persisted entities, no new storage (constitution Principle II). Concrete TypeScript lives in `src/domain/highlight/` and small UI helpers. All are computed from feature-001's existing `Segment` / reading position.

## Types

### WordToken
A word within a segment's text, with its character span. Produced by tokenizing `displayText` or `spokenText`.

| Field | Type | Notes |
|---|---|---|
| `text` | `string` | the word as it appears |
| `start` | `number` | char offset (inclusive) into the source string |
| `end` | `number` | char offset (exclusive) |

**Validation**: `0 ≤ start < end ≤ source.length`; tokens are non-overlapping and in order.

### WordSpan
The result of mapping a spoken char index to a word in the **displayed** text — what the Reader emphasizes.

| Field | Type | Notes |
|---|---|---|
| `start` | `number` | char offset into `displayText` |
| `end` | `number` | char offset into `displayText` |

**Derivation**: `mapSpokenIndexToDisplayWord(displayText, spokenText, charIndex) → WordSpan | null`. Returns `null` when timing can't be aligned (caller keeps segment-only highlight). Pure and deterministic.

### ProgressView
A derived snapshot of reading position for the progress control and readout. Not stored.

| Field | Type | Notes |
|---|---|---|
| `index` | `number` | 0-based current position among reading units |
| `total` | `number` | count of reading units in the document |
| `percent` | `number` | `total > 0 ? Math.round(((index+1)/total)*100) : 0`, clamped 0–100 |
| `label` | `string` | e.g. "sentence 24 of 180", or "verse 12 of 40" in scripture mode |
| `unit` | `'sentence' \| 'verse'` | drives the label wording |

**Derivation**: `computeProgress(segments, activeIndex, scriptureMode) → ProgressView`. When `activeIndex` is null (idle before first play), reflects the pending/first position. Verse labels come from the active `Segment.verseLabel`.

### ScrollDecision
The pure output of the auto-scroll heuristic, separated from the DOM effect so it is testable.

| Field | Type | Notes |
|---|---|---|
| `shouldScroll` | `boolean` | true only when the active element is outside the comfortable band |
| `align` | `'center'` | how to bring it into view when scrolling |

**Derivation**: `decideScroll(elementTop, elementBottom, viewportHeight, band) → ScrollDecision`, where `band = { topRatio ≈ 0.2, bottomRatio ≈ 0.75 }`. Suppressed entirely while a user-scroll suppression window is active (tracked in the hook, not here).

## Relationships & reuse

```
Segment.displayText ──tokenize──▶ WordToken[]
Segment.spokenText  ──tokenize──▶ WordToken[]
(displayTokens, spokenTokens, boundary charIndex) ──align──▶ WordSpan | null   (rendered by Reader)
(segments, activeIndex, scriptureMode) ──compute──▶ ProgressView              (rendered by ProgressBar → seek)
(active element rect, viewport) ──decide──▶ ScrollDecision                     (applied by useAutoScroll)
```

## Mapping to requirements

| Requirement | Type / function |
|---|---|
| FR-001, FR-004 word highlight | `WordToken`, `WordSpan`, `mapSpokenIndexToDisplayWord` |
| FR-002 fallback | `WordSpan \| null` → segment-only highlight |
| FR-005, FR-006, FR-009 progress + verse | `ProgressView`, `computeProgress` |
| FR-007, FR-010 scrub-to-seek | `ProgressView.index` → existing `seek()` on commit |
| FR-011, FR-012, FR-013 scroll | `ScrollDecision`, `decideScroll` + suppression window |

No persisted entities; nothing added to `localStorage`/IndexedDB (Principle II preserved).
