# Phase 1 Data Model: Read-It-Aloud Reader

All entities are **in-browser only** (no server schema). Types are conceptual; concrete TypeScript lives in `src/domain/model/`. Persisted entities note their store (`localStorage` or IndexedDB).

## Entities

### Source
The origin of content the user loads.

| Field | Type | Notes |
|---|---|---|
| `kind` | `'text' \| 'pdf' \| 'url'` | Which loader produced the Document |
| `name` | `string` | Display label (file name, page title, or "Pasted text") |
| `origin` | `string?` | File name or URL, if any |
| `loadedAt` | `number` | epoch ms |

**Validation**: A Source must yield at least one non-empty Segment or it is rejected with a user message (FR-004). `url` sources that cannot be fetched degrade to the paste path (research §4).

### Document
The readable text extracted from a Source, as an ordered list of Segments.

| Field | Type | Notes |
|---|---|---|
| `id` | `string` | stable id (hash of content or generated) |
| `source` | `Source` | provenance |
| `segments` | `Segment[]` | ordered, gap-free reading order |
| `structure` | `{ pages?: number; headings?: Heading[] }?` | optional (PDF pages, article headings) |
| `language` | `string?` | BCP-47 tag if known/selected (default `en`) |
| `createdAt` | `number` | epoch ms |

**Validation**: `segments.length ≥ 1`. Segment `index` values are contiguous starting at 0.

**State**: A Document is immutable once built; re-segmentation (e.g., toggling scripture mode) produces a new segment list on the same Document id.

### Segment
The atomic unit of reading, navigation, and highlighting.

| Field | Type | Notes |
|---|---|---|
| `index` | `number` | 0-based position in the Document |
| `displayText` | `string` | exactly what is shown/highlighted |
| `spokenText` | `string` | normalized text sent to TTS (research §6); may differ from display |
| `verseLabel` | `{ chapter?: number; verse?: number } \| null` | populated in scripture mode |
| `sourceRef` | `{ page?: number; charStart?: number; charEnd?: number }?` | back-reference for seek/jump |

**Validation**: `spokenText` may be empty only if `displayText` is whitespace/decoration (such segments are skipped during playback but preserved for display).

### ReadingSession
The live activity over a Document (not persisted whole; its `positionIndex` is snapshotted as a Bookmark/last-position).

| Field | Type | Notes |
|---|---|---|
| `documentId` | `string` | active Document |
| `status` | `'idle' \| 'playing' \| 'paused' \| 'between-verses' \| 'ended'` | state machine (see below) |
| `positionIndex` | `number` | index of the current/next Segment |
| `repeat` | `{ mode: 'off' \| 'segment' \| 'range'; from?: number; to?: number }` | FR-014 |
| `scriptureMode` | `boolean` | FR-012 |
| `betweenVersePauseMs` | `number` | FR-015 (0 = no pause) |

**State transitions**:
```
idle --play--> playing
playing --pause--> paused --resume--> playing
playing --(segment end, no repeat, more segments)--> [pause? between-verses : playing(next)]
between-verses --(delay elapsed)--> playing(next)
playing --(segment end, repeat=segment)--> playing(same)
playing --(segment end, repeat=range, at 'to')--> playing('from')
playing --(segment end, last segment, no repeat)--> ended
any --stop--> idle (positionIndex reset per policy)
any --seek(i)--> same status, positionIndex=i
ended --play--> playing(from 0 or last position)
```

### PlaybackSettings
User-controlled reading parameters (subset persisted as Preferences).

| Field | Type | Range / Notes |
|---|---|---|
| `voiceId` | `string` | matches an available Voice `id`; fallback applied if missing (FR-019) |
| `rate` | `number` | e.g. 0.5–2.0 (FR-007) |
| `pitch` | `number` | e.g. 0–2 (FR-011) |
| `volume` | `number` | 0–1 (FR-011) |
| `language` | `string` | BCP-47; default `en` (FR-017) |
| `betweenVersePauseMs` | `number` | ≥ 0 |
| `scriptureMode` | `boolean` | |

**Validation**: Values clamped to valid ranges; `voiceId`/`language` reconciled against the live Voice list at load (FR-019).

### Voice
A speech voice available in the user's environment (discovered at runtime, not persisted).

| Field | Type | Notes |
|---|---|---|
| `id` | `string` | voiceURI or name (stable per device) |
| `name` | `string` | display name |
| `lang` | `string` | BCP-47 tag |
| `localService` | `boolean` | true = on-device (offline-capable) |
| `default` | `boolean` | engine default flag |

**Derived**: Voices are grouped by `lang` for the language selector; if the selected `language` has no Voice, the UI surfaces "no voice available" and keeps a working fallback (FR-019, edge case).

### Preferences  *(persisted → `localStorage`)*
The remembered subset of PlaybackSettings.

| Field | Type |
|---|---|
| `voiceId` | `string` |
| `rate`, `pitch`, `volume` | `number` |
| `language` | `string` |
| `betweenVersePauseMs` | `number` |
| `scriptureMode` | `boolean` |

**Validation on load**: reconcile `voiceId`/`language` against current Voices (FR-019); clamp numeric ranges. Default to English + engine-default voice on first use (FR-017).

### Bookmark  *(persisted → IndexedDB)*
A saved position within a Document the user can return to (FR-016).

| Field | Type | Notes |
|---|---|---|
| `id` | `string` | |
| `documentId` | `string` | |
| `segmentIndex` | `number` | resume point |
| `label` | `string?` | verse label or user note |
| `createdAt` | `number` | epoch ms |
| `isLastPosition` | `boolean` | the auto-saved "resume where I left off" marker (SC-006) |

**Validation**: `segmentIndex` within the Document's range; exactly one Bookmark per Document may have `isLastPosition = true`.

### LibraryEntry  *(persisted → IndexedDB)*
Cached Document so a returning user can resume without re-loading the source (SC-006).

| Field | Type |
|---|---|
| `documentId` | `string` |
| `document` | `Document` (segments + source metadata) |
| `updatedAt` | `number` |

**Retention**: Most-recent document(s) kept per-device; bounded to avoid unbounded IndexedDB growth (e.g., keep the last N). No content leaves the device (SC-008).

## Relationships

```
Source ──produces──▶ Document ──contains──▶ Segment[]
Document ──1:N──▶ Bookmark        (a Document may have many bookmarks; one is isLastPosition)
Document ──cached-as──▶ LibraryEntry
ReadingSession ──references──▶ Document (documentId) and PlaybackSettings
PlaybackSettings ──persisted-subset──▶ Preferences
PlaybackSettings.voiceId ──resolves-to──▶ Voice (reconciled at load)
```

## Mapping to functional requirements

| Requirement | Entities / fields |
|---|---|
| FR-001..003 input | `Source.kind`, loaders → `Document.segments` |
| FR-004 no readable text | Source validation (empty segments → message) |
| FR-005..008 playback | `ReadingSession.status`, `PlaybackSettings.rate/voiceId` |
| FR-009 highlight | `ReadingSession.positionIndex` → active `Segment` |
| FR-010 seek | `ReadingSession.seek`, `Segment.sourceRef` |
| FR-011 pitch/volume | `PlaybackSettings.pitch/volume` |
| FR-012..015 scripture | `Segment.verseLabel`, `ReadingSession.scriptureMode/repeat/betweenVersePauseMs` |
| FR-016 resume | `Bookmark.isLastPosition`, `LibraryEntry` |
| FR-017..019 language/voice | `PlaybackSettings.language`, `Voice`, reconciliation |
| FR-020 remember prefs | `Preferences` (localStorage) |
| FR-021 client-side only | all stores browser-local; no server entities |
