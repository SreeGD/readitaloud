// Pasted/typed text loader (contracts/source-loaders.md). MVP source.
import { LoadError, type LoadResult, type SourceLoader } from './source';

export class TextSource implements SourceLoader<string> {
  async load(text: string): Promise<LoadResult> {
    const rawText = (text ?? '').replace(/\r\n/g, '\n');
    if (rawText.trim().length === 0) {
      throw new LoadError('empty', 'There is no text to read. Paste or type some text first.');
    }
    return {
      source: { kind: 'text', name: 'Pasted text', loadedAt: nowSafe() },
      rawText,
    };
  }
}

// Date.now is fine at runtime; wrapped so tests can mock if needed.
function nowSafe(): number {
  return Date.now();
}
