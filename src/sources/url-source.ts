// URL loader (contracts/source-loaders.md, research §4). Fully client-side: it
// tries a direct in-browser fetch of the page the user typed, and when the browser
// blocks that (CORS — the common case), falls back to the user pasting the page's
// text/HTML. Main-content extraction runs locally via Mozilla Readability. No app
// server ever receives the URL or its content (constitution Principle I).
import { Readability } from '@mozilla/readability';
import { LoadError, type LoadResult, type SourceLoader } from './source';

export interface UrlInput {
  url?: string;
  /** Fallback: the page's pasted HTML or plain text. */
  pastedHtml?: string;
}

function extractReadable(html: string, name: string, origin: string): LoadResult {
  const dom = new DOMParser().parseFromString(html, 'text/html');
  let text = '';
  let title = '';
  try {
    const article = new Readability(dom).parse();
    text = (article?.textContent ?? '').trim();
    title = (article?.title ?? '').trim();
  } catch {
    // Readability can throw on unusual documents; fall through to body text.
  }
  if (text.length === 0) {
    // Not article-like (or plain text was pasted) — use the document's text.
    text = (dom.body?.textContent ?? '').trim();
  }
  if (text.length === 0) {
    throw new LoadError('empty', 'No readable text was found in that page.');
  }
  return {
    source: { kind: 'url', name: title || name, origin, loadedAt: Date.now() },
    rawText: text,
  };
}

export class UrlSource implements SourceLoader<UrlInput> {
  constructor(private readonly fetchImpl: typeof fetch = globalThis.fetch?.bind(globalThis)) {}

  async load(input: UrlInput): Promise<LoadResult> {
    if (input.pastedHtml != null) {
      if (input.pastedHtml.trim().length === 0) {
        throw new LoadError('empty', 'Paste the page text or HTML first.');
      }
      return extractReadable(input.pastedHtml, 'Pasted page', input.url ?? 'Pasted page');
    }

    const url = (input.url ?? '').trim();
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw new LoadError('unsupported', 'That does not look like a valid web address.');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new LoadError('unsupported', 'Only http and https addresses are supported.');
    }

    let html: string;
    try {
      const res = await this.fetchImpl(url, { redirect: 'follow' });
      if (!res.ok) {
        throw new LoadError('fetch-blocked', `The page returned status ${res.status}.`);
      }
      html = await res.text();
    } catch (err) {
      if (err instanceof LoadError) throw err;
      // A CORS/network failure throws a TypeError — the expected browser case.
      throw new LoadError(
        'fetch-blocked',
        'The page could not be fetched directly (the site blocks it). Paste the page text below instead.',
      );
    }
    return extractReadable(html, parsed.hostname, url);
  }
}
