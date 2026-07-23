// Core domain types (data-model.md). This module is framework-free and
// browser-free by constitution (Principle V) — no React, no DOM, no Web Speech.

/** Where content came from. */
export type SourceKind = 'text' | 'pdf' | 'url';

export interface Source {
  kind: SourceKind;
  /** Display label: file name, page title, or "Pasted text". */
  name: string;
  /** File name or URL, if any. */
  origin?: string;
  loadedAt: number;
}

/** A verse label in scripture mode; null in normal reading. */
export interface VerseLabel {
  chapter?: number;
  verse?: number;
}

/** Back-reference into the original source, for seek/jump. */
export interface SourceRef {
  page?: number;
  charStart?: number;
  charEnd?: number;
}

/** The atomic unit of reading, navigation, and highlighting. */
export interface Segment {
  index: number;
  /** Exactly what is shown and highlighted. */
  displayText: string;
  /** Normalized text sent to TTS; may be empty for decorative segments. */
  spokenText: string;
  verseLabel: VerseLabel | null;
  sourceRef?: SourceRef;
}

export interface Heading {
  text: string;
  charIndex: number;
}

export interface DocumentStructure {
  pages?: number;
  headings?: Heading[];
}

/** Readable text extracted from a Source, as an ordered list of Segments. */
export interface ReadingDocument {
  id: string;
  source: Source;
  segments: Segment[];
  structure?: DocumentStructure;
  /** BCP-47 tag if known/selected. */
  language?: string;
  createdAt: number;
}

/** A discovered device speech voice. */
export interface Voice {
  id: string;
  name: string;
  lang: string;
  localService: boolean;
  default: boolean;
}

export type RepeatMode = 'off' | 'segment' | 'range';

export interface RepeatState {
  mode: RepeatMode;
  from?: number;
  to?: number;
}

export type SessionStatus = 'idle' | 'playing' | 'paused' | 'between-verses' | 'ended';

/** User-controlled reading parameters. */
export interface PlaybackSettings {
  voiceId: string;
  rate: number;
  pitch: number;
  volume: number;
  /** BCP-47; default 'en'. */
  language: string;
  betweenVersePauseMs: number;
  scriptureMode: boolean;
}

/** The persisted subset of PlaybackSettings (localStorage). */
export type Preferences = PlaybackSettings;

/** A saved position within a Document (IndexedDB). */
export interface Bookmark {
  id: string;
  documentId: string;
  segmentIndex: number;
  label?: string;
  createdAt: number;
  /** The auto-saved "resume where I left off" marker. */
  isLastPosition: boolean;
}

/** Cached document so a returning user can resume without re-loading (IndexedDB). */
export interface LibraryEntry {
  documentId: string;
  document: ReadingDocument;
  updatedAt: number;
}
