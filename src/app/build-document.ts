import type { ReadingDocument } from '../domain/model/types';
import { segment } from '../domain/segmentation/segment';
import type { LoadResult } from '../sources/source';

/** Turn a loaded source into a segmented ReadingDocument. */
export function buildDocument(result: LoadResult, scriptureMode: boolean): ReadingDocument {
  const segments = segment(result.rawText, {
    scriptureMode,
    structure: result.structure,
  });
  return {
    id: `doc-${result.source.loadedAt}`,
    source: result.source,
    segments,
    structure: result.structure,
    createdAt: result.source.loadedAt,
  };
}
