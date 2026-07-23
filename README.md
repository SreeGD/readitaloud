# Read It Aloud

**Live site: https://sreegd.github.io/readitaloud/**

A private, **fully client-side** web app that reads your **text, PDFs, and web pages** aloud with follow-along highlighting and full playback control — plus a **scripture mode** built for verse-by-verse devotional reading. Nothing you load ever leaves your device.

## Features

- **Read anything**: paste/type text, open a PDF, or load a web page by URL (with a paste-the-page fallback when a site blocks direct fetching).
- **Playback**: play / pause / resume / stop, adjustable speed, pitch, and volume, follow-along sentence highlighting, and click-any-sentence to jump.
- **Scripture mode**: verse segmentation, next/previous verse, repeat a verse or a range, a configurable pause between verses, per-verse bookmarks, and resume-where-you-left-off.
- **Languages & voices**: English by default; any language your device provides a voice for, with a clear fallback when a language has no voice.
- **Private by design**: text-to-speech, PDF parsing, and article extraction all run in your browser. No backend, no accounts, no content ever sent to an app server. Preferences and reading position are stored locally.
- **Accessible**: keyboard-operable, screen-reader announcements, non-color highlighting, WCAG-AA contrast, light/dark aware, responsive.

## Requirements

- Node.js 20+
- A modern browser with at least one speech voice installed (default on macOS, Windows, and most mobiles). Without voices, on-screen reading still works.

## Getting started

```bash
npm install
npm run dev        # dev server at http://localhost:5173
```

### Build & preview

```bash
npm run build      # static production build → dist/
npm run preview    # serve the production build at http://localhost:4173
```

The build is **static files only** — deploy `dist/` to any static host (GitHub Pages, Netlify, Cloudflare Pages, an S3 bucket, etc.). There is no server to run.

### Deploy to GitHub Pages

This repo is deployed to GitHub Pages from the `gh-pages` branch. To publish the latest build:

```bash
npm run deploy     # builds and pushes dist/ to the gh-pages branch
```

Vite is configured with `base: './'` (relative asset paths), so the site works from the `/readitaloud/` project subpath. A `.nojekyll` file is included so GitHub serves the asset folders as-is.

## Testing

```bash
npm test           # Vitest: unit + component tests (deterministic, fake speech engine)
npm run test:e2e   # Playwright: end-to-end flows in a real browser
```

The first E2E run needs browsers once: `npx playwright install chromium`.

## How it works

- **Speech**: the browser's built-in Web Speech API, behind a small `SpeechEngine` interface (`WebSpeechEngine` in the app, `FakeSpeechEngine` in tests). The player speaks **one segment at a time**, which is what makes highlight sync, seeking, verse navigation, and between-verse pauses reliable across browsers.
- **PDF**: `pdf.js` runs in a Web Worker (lazily loaded only when you open a PDF), extracting text page by page. Scanned/image-only PDFs are reported, not silently skipped.
- **URL**: a direct in-browser `fetch` when the site allows it, otherwise you paste the page; main content is extracted locally with Mozilla Readability.
- **Storage**: `localStorage` for preferences, IndexedDB for the current document, bookmarks, and last position — all on your device.

### Project layout

```
src/
├── domain/        # framework-free core: model, segmentation, normalization, reading-session state machine
├── engine/        # speech engine (web + fake) and voice discovery/fallback
├── sources/       # text / pdf / url loaders
├── persistence/   # localStorage preferences + IndexedDB library
├── ui/            # React components and hooks
└── app/           # App shell and wiring
tests/{unit,component,e2e}
```

The `domain/` layer imports no React, DOM, or browser APIs, so it is fully unit-testable; browser capabilities sit behind interfaces with fakes for tests.

## Specification

Built spec-first with [Spec Kit](https://github.com/github/spec-kit). The specification, plan, research, data model, interface contracts, tasks, and the project constitution live under [`specs/001-read-aloud-reader/`](./specs/001-read-aloud-reader/) and [`.specify/memory/constitution.md`](./.specify/memory/constitution.md).

## Privacy

Local sources (paste, PDF) work fully offline and make **no network requests to an app-owned origin**. Loading a URL contacts only the site you named (or uses text you pasted). This is enforced by a privacy end-to-end test.
