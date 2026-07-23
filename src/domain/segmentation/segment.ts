// Segmentation (contracts/segmentation.md). Converts raw text into the Segment[]
// the player reads. Pure and deterministic; no browser APIs. Sentence mode is the
// MVP path; scripture verse mode (US3) is layered in later.
import type { Segment } from '../model/types';
import type { DocumentStructure } from '../model/types';
import { normalizeForSpeech } from '../normalize/normalize';

export interface SegmentOptions {
  scriptureMode: boolean;
  structure?: DocumentStructure;
}

// Common abbreviations whose trailing period must NOT end a sentence.
const ABBREVIATIONS = new Set([
  'mr', 'mrs', 'ms', 'dr', 'st', 'vs', 'etc', 'e.g', 'i.e', 'cf', 'al',
  'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec',
]);

function lastWordBeforePeriod(text: string, periodIndex: number): string {
  let start = periodIndex - 1;
  while (start >= 0 && /[A-Za-z.]/.test(text[start]!)) start--;
  return text.slice(start + 1, periodIndex).toLowerCase();
}

/**
 * Split text into sentence-level spans, guarding common abbreviations and
 * decimal numbers. Returns [start, end) char offsets into the original text.
 */
function sentenceSpans(text: string): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    const isTerminator = ch === '.' || ch === '!' || ch === '?';
    if (!isTerminator) continue;

    // Skip decimals like "3.14".
    if (ch === '.' && /\d/.test(text[i - 1] ?? '') && /\d/.test(text[i + 1] ?? '')) continue;
    // Skip known abbreviations.
    if (ch === '.' && ABBREVIATIONS.has(lastWordBeforePeriod(text, i))) continue;

    // Consume trailing terminators/quotes/brackets.
    let end = i + 1;
    while (end < text.length && /["'”’)\]]/.test(text[end]!)) end++;
    // A sentence boundary needs following whitespace or end-of-text.
    if (end < text.length && !/\s/.test(text[end]!)) continue;

    const span: [number, number] = [start, end];
    if (text.slice(span[0], span[1]).trim().length > 0) spans.push(span);
    start = end;
  }
  if (start < text.length && text.slice(start).trim().length > 0) {
    spans.push([start, text.length]);
  }
  return spans;
}

function makeSegment(index: number, displayText: string, charStart: number, charEnd: number): Segment {
  return {
    index,
    displayText: displayText.trim(),
    spokenText: normalizeForSpeech(displayText),
    verseLabel: null,
    sourceRef: { charStart, charEnd },
  };
}

function segmentSentences(rawText: string): Segment[] {
  const spans = sentenceSpans(rawText);
  const segments: Segment[] = [];
  for (const [s, e] of spans) {
    const display = rawText.slice(s, e).trim();
    if (display.length === 0) continue;
    segments.push(makeSegment(segments.length, display, s, e));
  }
  // Guarantee at least one segment for any non-empty input.
  if (segments.length === 0 && rawText.trim().length > 0) {
    segments.push(makeSegment(0, rawText.trim(), 0, rawText.length));
  }
  return segments;
}

/**
 * Segment raw text. Sentence mode (MVP) always used unless scriptureMode is set.
 * Scripture verse mode is implemented in US3 and falls back to sentence mode when
 * no verse structure is detected.
 */
export function segment(rawText: string, opts: SegmentOptions): Segment[] {
  // Scripture mode is added in US3; for now behaves as sentence mode.
  void opts.scriptureMode;
  void opts.structure;
  return segmentSentences(rawText);
}
