// Shared source-loader contract (contracts/source-loaders.md).
import type { Source, DocumentStructure } from '../domain/model/types';

export interface LoadResult {
  source: Source;
  /** Reading-order plain text, pre-segmentation. */
  rawText: string;
  structure?: DocumentStructure & { pageBreaks?: number[] };
  warnings?: string[];
}

export type LoadErrorType = 'empty' | 'unsupported' | 'fetch-blocked' | 'too-large';

/** A user-presentable load failure. Thrown (rejected) by loaders. */
export class LoadError extends Error {
  constructor(
    public readonly type: LoadErrorType,
    message: string,
  ) {
    super(message);
    this.name = 'LoadError';
  }
}

export interface SourceLoader<Input> {
  load(input: Input): Promise<LoadResult>;
}
