# Contract: Source Loaders

Each loader turns a raw input into a normalized `LoadResult` the segmenter can consume. All run **in the browser**; none call an app server (FR-021). The **MVP requires only `TextSource` and `PdfSource`** (per user direction: start with copied text + PDF). `UrlSource` is specified here but scheduled after the MVP.

## Common shape

```ts
interface SourceLoader<Input> {
  load(input: Input): Promise<LoadResult>;
}

interface LoadResult {
  source: Source;          // kind/name/origin/loadedAt
  rawText: string;         // reading-order plain text (pre-segmentation)
  structure?: {            // optional, loader-dependent
    pages?: number;
    pageBreaks?: number[]; // char offsets where pages start (PDF)
    headings?: { text: string; charIndex: number }[];
  };
  warnings?: string[];     // e.g., "3 pages had no extractable text"
}

/** Thrown (rejected) with a user-presentable reason; UI shows it via MessageBanner. */
type LoadError =
  | { type: 'empty'; message: string }        // no readable text → FR-004
  | { type: 'unsupported'; message: string }  // wrong/corrupt file
  | { type: 'fetch-blocked'; message: string }// URL CORS/unreachable → paste fallback
  | { type: 'too-large'; message: string };
```

## TextSource  *(MVP)*

```ts
class TextSource implements SourceLoader<string> {
  load(text: string): Promise<LoadResult>;
}
```

- Trims and preserves paragraph/line structure (used by the segmenter and by scripture verse detection later).
- Empty/whitespace-only input → `LoadError { type: 'empty' }` (FR-004).
- `source.kind = 'text'`, `name = 'Pasted text'`.

## PdfSource  *(MVP)*

```ts
class PdfSource implements SourceLoader<File | ArrayBuffer> {
  load(file: File | ArrayBuffer): Promise<LoadResult>;
}
```

- Uses `pdfjs-dist` with its worker; extracts text **page by page in reading order**, recording `pageBreaks` for seek/jump (FR-010) and `pages` count.
- **Incremental**: exposes progress so the UI can start reading early on long books (Performance Goals). (Implementation may surface this via an optional `onProgress` callback added at build time; the contract guarantees reading order and page boundaries.)
- Concatenates pages, repairing line-wrap hyphenation and collapsing intra-page whitespace (feeds normalization, research §6).
- **No extractable text on any page** → `LoadError { type: 'empty' }` with a message naming the likely cause (scanned/image-only PDF) — the FR-004 / scanned-PDF edge case. OCR is out of scope (spec Assumptions).
- Non-PDF or corrupt file → `LoadError { type: 'unsupported' }`.
- `source.kind = 'pdf'`, `name = <file name>`.

## UrlSource  *(post-MVP)*

```ts
class UrlSource implements SourceLoader<{ url?: string; pastedHtml?: string }> {
  load(input: { url?: string; pastedHtml?: string }): Promise<LoadResult>;
}
```

- If `url` given: attempt a direct in-browser `fetch`. On CORS/unreachable → reject with `LoadError { type: 'fetch-blocked' }`, which the UI turns into the **paste-the-page fallback** (research §4).
- If `pastedHtml` given (fallback path): parse to a DOM and run **Mozilla Readability** to extract main content, dropping nav/ads/comments (US4 scenario 2).
- Either path runs entirely client-side; no app server ever receives the URL or its content (FR-021/SC-008).
- `source.kind = 'url'`, `name = <page title>` (or the URL).

## Guarantees across loaders

- Output `rawText` is in natural reading order.
- A successful result always yields ≥ 1 non-empty segment after segmentation, or the loader instead rejects with `empty` (never a silent empty reader) — FR-004, SC-007.
- Loaders are pure w.r.t. network to app origin: **zero** requests to an app-owned host.
