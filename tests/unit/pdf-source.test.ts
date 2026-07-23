import { describe, it, expect } from 'vitest';
import { PdfSource, type GetDocumentFn } from '../../src/sources/pdf-source';
import { LoadError } from '../../src/sources/source';

/** Build a fake pdf.js getDocument that yields the given per-page text items. */
function fakeGetDocument(pages: string[][]): GetDocumentFn {
  return () => ({
    promise: Promise.resolve({
      numPages: pages.length,
      async getPage(n: number) {
        return {
          async getTextContent() {
            return { items: pages[n - 1]!.map((str) => ({ str })) };
          },
        };
      },
    }),
  });
}

const buf = new ArrayBuffer(8);

describe('PdfSource', () => {
  it('extracts text in page order', async () => {
    const src = new PdfSource(fakeGetDocument([['Hello', 'world.'], ['Second', 'page.']]));
    const result = await src.load(buf);
    expect(result.rawText).toContain('Hello world.');
    expect(result.rawText).toContain('Second page.');
    expect(result.rawText.indexOf('Hello')).toBeLessThan(result.rawText.indexOf('Second'));
  });

  it('records page count and page breaks', async () => {
    const src = new PdfSource(fakeGetDocument([['A.'], ['B.']]));
    const result = await src.load(buf);
    expect(result.structure?.pages).toBe(2);
    expect(result.structure?.pageBreaks).toHaveLength(2);
    expect(result.structure?.pageBreaks?.[0]).toBe(0);
  });

  it('throws empty for a scanned/image-only PDF (no text)', async () => {
    const src = new PdfSource(fakeGetDocument([[''], ['   ']]));
    await expect(src.load(buf)).rejects.toMatchObject({ type: 'empty' });
    await expect(src.load(buf)).rejects.toBeInstanceOf(LoadError);
  });

  it('throws unsupported when the document cannot be parsed', async () => {
    const failing: GetDocumentFn = () => ({ promise: Promise.reject(new Error('bad pdf')) });
    const src = new PdfSource(failing);
    await expect(src.load(buf)).rejects.toMatchObject({ type: 'unsupported' });
  });

  it('reports progress per page', async () => {
    const seen: number[] = [];
    const src = new PdfSource(fakeGetDocument([['A.'], ['B.'], ['C.']]), (p) => seen.push(p.page));
    await src.load(buf);
    expect(seen).toEqual([1, 2, 3]);
  });
});
