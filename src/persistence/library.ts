// Document + bookmark persistence (IndexedDB via idb-keyval). Browser-local only
// (constitution Principle II); nothing leaves the device. Used for resume-from-
// position (FR-016, SC-006) and bookmarks. All calls are best-effort: storage may
// be unavailable (private mode), and reading must never break because of it.
import { get, set, del } from 'idb-keyval';
import type { Bookmark, LibraryEntry, ReadingDocument } from '../domain/model/types';

const RECENT_ID_KEY = 'readitaloud.recentDocumentId';
const docKey = (id: string) => `readitaloud.doc.${id}`;
const posKey = (id: string) => `readitaloud.lastpos.${id}`;
const bookmarksKey = (id: string) => `readitaloud.bookmarks.${id}`;

async function safe<T>(op: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await op();
  } catch {
    return fallback;
  }
}

/** Cache a document and mark it the most recently opened. */
export async function saveRecentDocument(doc: ReadingDocument): Promise<void> {
  const entry: LibraryEntry = { documentId: doc.id, document: doc, updatedAt: Date.now() };
  await safe(async () => {
    await set(docKey(doc.id), entry);
    await set(RECENT_ID_KEY, doc.id);
  }, undefined);
}

/** The most recently opened document, if any (for the resume affordance). */
export async function getRecentDocument(): Promise<LibraryEntry | null> {
  return safe(async () => {
    const id = await get<string>(RECENT_ID_KEY);
    if (!id) return null;
    return (await get<LibraryEntry>(docKey(id))) ?? null;
  }, null);
}

export async function saveLastPosition(documentId: string, segmentIndex: number): Promise<void> {
  await safe(() => set(posKey(documentId), segmentIndex), undefined);
}

export async function getLastPosition(documentId: string): Promise<number | undefined> {
  return safe(() => get<number>(posKey(documentId)), undefined);
}

export async function addBookmark(bookmark: Bookmark): Promise<void> {
  await safe(async () => {
    const list = (await get<Bookmark[]>(bookmarksKey(bookmark.documentId))) ?? [];
    await set(bookmarksKey(bookmark.documentId), [...list, bookmark]);
  }, undefined);
}

export async function getBookmarks(documentId: string): Promise<Bookmark[]> {
  return safe(async () => (await get<Bookmark[]>(bookmarksKey(documentId))) ?? [], []);
}

export async function removeBookmark(documentId: string, bookmarkId: string): Promise<void> {
  await safe(async () => {
    const list = (await get<Bookmark[]>(bookmarksKey(documentId))) ?? [];
    await set(
      bookmarksKey(documentId),
      list.filter((b) => b.id !== bookmarkId),
    );
  }, undefined);
}

export async function clearDocument(documentId: string): Promise<void> {
  await safe(async () => {
    await del(docKey(documentId));
    await del(posKey(documentId));
  }, undefined);
}
