import { getBookmarks, type Bookmark } from './bookmarks';
import {
  addBookmarkToList,
  prepareBookmarksForSave,
  removeBookmarkFromList
} from './bookmarkStorage';

type BookmarkPreloadApi = {
  read: () => Promise<unknown>;
  write: (bookmarks: unknown) => Promise<unknown>;
};

let sessionBookmarksCache: Bookmark[] | null = null;

export async function loadBookmarks(): Promise<Bookmark[]> {
  const api = getBookmarkPreloadApi();
  if (!api) {
    const fallbackBookmarks = getBookmarks();
    debugBookmarkManager('load fallback without preload API', fallbackBookmarks);
    return fallbackBookmarks;
  }

  try {
    const bookmarks = prepareBookmarksForSave(await api.read());
    sessionBookmarksCache = bookmarks;
    debugBookmarkManager('load from preload API', bookmarks);
    return bookmarks;
  } catch {
    const fallbackBookmarks = sessionBookmarksCache ?? getBookmarks();
    debugBookmarkManager('load fallback after preload read failure', fallbackBookmarks);
    return fallbackBookmarks;
  }
}

export async function addBookmark(bookmark: unknown): Promise<Bookmark[]> {
  const existingBookmarks = await loadBookmarks();
  const nextBookmarks = addBookmarkToList(existingBookmarks, bookmark);

  return saveBookmarks(nextBookmarks);
}

export async function removeBookmark(key: string): Promise<Bookmark[]> {
  const existingBookmarks = await loadBookmarks();
  const nextBookmarks = removeBookmarkFromList(existingBookmarks, key);

  return saveBookmarks(nextBookmarks);
}

export async function listBookmarkLabels(): Promise<string[]> {
  return (await loadBookmarks()).map((bookmark) => bookmark.label);
}

async function saveBookmarks(bookmarks: Bookmark[]): Promise<Bookmark[]> {
  const safeBookmarks = prepareBookmarksForSave(bookmarks);
  const api = getBookmarkPreloadApi();

  if (!api) {
    sessionBookmarksCache = safeBookmarks;
    debugBookmarkManager('save fallback without preload API', safeBookmarks);
    return safeBookmarks;
  }

  const writtenBookmarks = prepareBookmarksForSave(await api.write(safeBookmarks));
  sessionBookmarksCache = writtenBookmarks;
  debugBookmarkManager('save through preload API', writtenBookmarks);
  return writtenBookmarks;
}

function getBookmarkPreloadApi(): BookmarkPreloadApi | null {
  return globalThis.window?.jarvis?.bookmarks ?? null;
}

function debugBookmarkManager(label: string, bookmarks: Bookmark[]): void {
  if (!import.meta.env.DEV) {
    return;
  }

  console.debug('[bookmarkManager]', label, {
    keys: bookmarks.map((bookmark) => bookmark.key)
  });
}
