import { describe, it, expect } from 'vitest';
import { UrlSource } from '../../src/sources/url-source';
import { LoadError } from '../../src/sources/source';

const ARTICLE_HTML = `<!doctype html><html><head><title>Genesis 1</title></head>
<body>
  <nav>Home | About | Contact</nav>
  <article>
    <h1>In the Beginning</h1>
    <p>In the beginning God created the heavens and the earth. The earth was formless and empty.</p>
    <p>And God said, Let there be light, and there was light. God saw that the light was good.</p>
  </article>
  <footer>Copyright notice and lots of unrelated footer navigation links here.</footer>
</body></html>`;

describe('UrlSource', () => {
  it('extracts main content from pasted HTML (drops nav/footer)', async () => {
    const result = await new UrlSource().load({ pastedHtml: ARTICLE_HTML });
    expect(result.rawText).toContain('In the beginning God created');
    expect(result.rawText).toContain('Let there be light');
    expect(result.source.kind).toBe('url');
  });

  it('rejects empty pasted content', async () => {
    await expect(new UrlSource().load({ pastedHtml: '   ' })).rejects.toMatchObject({
      type: 'empty',
    });
  });

  it('reports fetch-blocked when the browser cannot fetch the URL (CORS)', async () => {
    const failingFetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch;
    const src = new UrlSource(failingFetch);
    await expect(src.load({ url: 'https://example.com/article' })).rejects.toMatchObject({
      type: 'fetch-blocked',
    });
    await expect(src.load({ url: 'https://example.com/article' })).rejects.toBeInstanceOf(
      LoadError,
    );
  });

  it('fetches and extracts when the browser allows it (CORS-permitted)', async () => {
    const okFetch = (async () =>
      new Response(ARTICLE_HTML, { status: 200 })) as unknown as typeof fetch;
    const result = await new UrlSource(okFetch).load({ url: 'https://example.com/genesis' });
    expect(result.rawText).toContain('formless and empty');
  });

  it('reports fetch-blocked on a non-OK HTTP status', async () => {
    const notFound = (async () => new Response('nope', { status: 404 })) as unknown as typeof fetch;
    await expect(new UrlSource(notFound).load({ url: 'https://example.com/x' })).rejects.toMatchObject(
      { type: 'fetch-blocked' },
    );
  });

  it('rejects an invalid URL', async () => {
    await expect(new UrlSource().load({ url: 'not a url' })).rejects.toMatchObject({
      type: 'unsupported',
    });
  });
});
