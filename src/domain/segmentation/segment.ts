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

// A verse marker is a number (or chapter:verse) at the start of the text, after a
// line break, or right after sentence-ending punctuation — never a bare number in
// the middle of a sentence. This keeps prose numbers ("7 days") from being mistaken
// for verses while catching both line-per-verse and inline scripture formats.
const VERSE_MARKER = /(^|[\n.!?”"'’)\]])(\s*)(\d+)(?::(\d+))?\s+/g;

function isBoundaryPunctuation(lead: string): boolean {
  return lead !== '' && lead !== '\n';
}

function segmentVerses(rawText: string): Segment[] {
  const text = rawText.replace(/\r\n/g, '\n');
  const matches = [...text.matchAll(VERSE_MARKER)];
  // Need at least two markers to trust this as verse-structured text.
  if (matches.length < 2) return [];

  const segments: Segment[] = [];
  let chapterCarry: number | undefined;

  for (let i = 0; i < matches.length; i++) {
    const m = matches[i]!;
    const num = Number(m[3]);
    const verseGroup = m[4];
    const bodyStart = m.index! + m[0].length;

    let bodyEnd: number;
    if (i + 1 < matches.length) {
      const next = matches[i + 1]!;
      // A boundary punctuation belongs to THIS verse, so include it.
      bodyEnd = next.index! + (isBoundaryPunctuation(next[1] ?? '') ? 1 : 0);
    } else {
      bodyEnd = text.length;
    }

    const body = text.slice(bodyStart, bodyEnd).trim();
    if (body.length === 0) continue;

    let chapter: number | undefined;
    let verse: number;
    if (verseGroup !== undefined) {
      chapter = num;
      verse = Number(verseGroup);
      chapterCarry = chapter;
    } else {
      chapter = chapterCarry;
      verse = num;
    }

    segments.push({
      index: segments.length,
      displayText: body,
      spokenText: normalizeForSpeech(body),
      verseLabel: { chapter, verse },
      sourceRef: { charStart: m.index!, charEnd: bodyEnd },
    });
  }
  return segments;
}

/**
 * Segment raw text. Sentence mode is the default; scripture mode segments by verse
 * and falls back to sentence mode when no verse structure is detected (research §5).
 */
export function segment(rawText: string, opts: SegmentOptions): Segment[] {
  void opts.structure;
  if (opts.scriptureMode) {
    const verses = segmentVerses(rawText);
    if (verses.length > 0) return verses;
  }
  return segmentSentences(rawText);
}
