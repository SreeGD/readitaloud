// PDF loader (contracts/source-loaders.md). Uses pdf.js entirely in the browser
// (constitution Principle I). The pdf.js dependency is loaded lazily inside the
// default path so unit tests can inject a fake getDocument and never import it.
import { LoadError, type LoadResult, type SourceLoader } from './source';

interface TextItemLike {
  str?: string;
  hasEOL?: boolean;
}
interface TextContentLike {
  items: TextItemLike[];
}
interface PdfPageLike {
  getTextContent(): Promise<TextContentLike>;
}
interface PdfDocLike {
  numPages: number;
  getPage(pageNumber: number): Promise<PdfPageLike>;
}
export type GetDocumentFn = (data: ArrayBuffer) => { promise: Promise<PdfDocLike> };

export interface PdfProgress {
  page: number;
  pages: number;
}

let cachedGetDocument: GetDocumentFn | null = null;

async function defaultGetDocument(): Promise<GetDocumentFn> {
  if (cachedGetDocument) return cachedGetDocument;
  const pdfjs = await import('pdfjs-dist');
  // pdf.js v4 ships an ES-module worker. Instantiate it explicitly as a module
  // worker and hand pdf.js the port, so it never falls back to a classic worker
  // (which fails to load the .mjs and makes getDocument hang). Works in dev+build.
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerPort = new Worker(workerUrl, { type: 'module' });
  // pdf.js's rich types are structurally compatible with our minimal interface
  // (we only read numPages / getPage / getTextContent().items[].str).
  const fn: GetDocumentFn = (data) =>
    pdfjs.getDocument({ data }) as unknown as ReturnType<GetDocumentFn>;
  cachedGetDocument = fn;
  return fn;
}

function pageToText(content: TextContentLike): string {
  let out = '';
  for (const item of content.items) {
    out += item.str ?? '';
    out += item.hasEOL ? '\n' : ' ';
  }
  return out;
}

export class PdfSource implements SourceLoader<File | ArrayBuffer> {
  constructor(
    private readonly getDocument?: GetDocumentFn,
    private readonly onProgress?: (p: PdfProgress) => void,
  ) {}

  async load(input: File | ArrayBuffer): Promise<LoadResult> {
    const name = input instanceof ArrayBuffer ? 'PDF document' : input.name || 'PDF document';
    const data = input instanceof ArrayBuffer ? input : await input.arrayBuffer();

    const getDoc = this.getDocument ?? (await defaultGetDocument());

    let pdf: PdfDocLike;
    try {
      pdf = await getDoc(data).promise;
    } catch (err) {
      throw new LoadError(
        'unsupported',
        `“${name}” could not be opened as a PDF. It may be corrupt or not a PDF.`,
      );
    }

    const pageBreaks: number[] = [];
    const parts: string[] = [];
    let offset = 0;
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const text = pageToText(content);
      pageBreaks.push(offset);
      parts.push(text);
      offset += text.length + 2; // account for the "\n\n" page join
      this.onProgress?.({ page: p, pages: pdf.numPages });
    }

    const rawText = parts.join('\n\n');
    if (rawText.trim().length === 0) {
      throw new LoadError(
        'empty',
        `“${name}” has no readable text. It may be a scanned or image-only PDF.`,
      );
    }

    return {
      source: { kind: 'pdf', name, origin: name, loadedAt: Date.now() },
      rawText,
      structure: { pages: pdf.numPages, pageBreaks },
    };
  }
}
