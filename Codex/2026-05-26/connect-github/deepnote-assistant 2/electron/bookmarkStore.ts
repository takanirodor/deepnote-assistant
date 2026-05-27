import { app } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import { getBookmarks, type Bookmark } from '../src/features/connectors/bookmarks';
import { prepareBookmarksForSave } from '../src/features/connectors/bookmarkStorage';

type BookmarkStoreDeps = {
  getUserDataPath?: () => string;
  access?: (filePath: string) => Promise<void>;
  mkdir?: (dirPath: string, options: { recursive: true }) => Promise<unknown>;
  readFile?: (filePath: string, encoding: BufferEncoding) => Promise<string>;
  writeFile?: (filePath: string, data: string, encoding: BufferEncoding) => Promise<void>;
  rename?: (oldPath: string, newPath: string) => Promise<void>;
  unlink?: (filePath: string) => Promise<void>;
};

const BOOKMARK_STORE_FILENAME = 'bookmarks.json';

export function getBookmarkStorePath(deps: BookmarkStoreDeps = {}): string {
  const userDataPath = deps.getUserDataPath?.() ?? app.getPath('userData');
  return path.join(userDataPath, BOOKMARK_STORE_FILENAME);
}

export async function ensureBookmarkStore(deps: BookmarkStoreDeps = {}): Promise<Bookmark[]> {
  const storePath = getBookmarkStorePath(deps);

  try {
    await (deps.access ?? fs.access)(storePath);
    const bookmarks = await readBookmarksFromDisk(deps);
    if (bookmarks.length > 0) {
      return bookmarks;
    }
  } catch {
    // Missing or unreadable store falls back to initial bookmarks below.
  }

  const initialBookmarks = getBookmarks();
  await writeBookmarksToDisk(initialBookmarks, deps);
  return initialBookmarks;
}

export async function readBookmarksFromDisk(deps: BookmarkStoreDeps = {}): Promise<Bookmark[]> {
  const storePath = getBookmarkStorePath(deps);

  try {
    const rawBookmarks = await (deps.readFile ?? fs.readFile)(storePath, 'utf8');
    const parsedBookmarks = JSON.parse(rawBookmarks) as unknown;
    const bookmarks = prepareBookmarksForSave(parsedBookmarks);

    return bookmarks.length > 0 ? bookmarks : getBookmarks();
  } catch {
    return getBookmarks();
  }
}

export async function writeBookmarksToDisk(
  bookmarks: unknown,
  deps: BookmarkStoreDeps = {}
): Promise<Bookmark[]> {
  const storePath = getBookmarkStorePath(deps);
  const storeDir = path.dirname(storePath);
  const tmpPath = `${storePath}.tmp`;
  const safeBookmarks = prepareBookmarksForSave(bookmarks);
  const data = `${JSON.stringify(safeBookmarks, null, 2)}\n`;

  await (deps.mkdir ?? fs.mkdir)(storeDir, { recursive: true });
  await (deps.writeFile ?? fs.writeFile)(tmpPath, data, 'utf8');
  await (deps.rename ?? fs.rename)(tmpPath, storePath);

  return safeBookmarks;
}
