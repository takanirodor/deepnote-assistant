import type { IpcMain } from 'electron';
import {
  ensureBookmarkStore,
  readBookmarksFromDisk,
  writeBookmarksToDisk
} from './bookmarkStore';

type BookmarkStoreApi = {
  ensureBookmarkStore: typeof ensureBookmarkStore;
  readBookmarksFromDisk: typeof readBookmarksFromDisk;
  writeBookmarksToDisk: typeof writeBookmarksToDisk;
};

type IpcMainLike = Pick<IpcMain, 'handle'>;

export function registerBookmarkIpcHandlers(
  ipcMain: IpcMainLike,
  store: BookmarkStoreApi = {
    ensureBookmarkStore,
    readBookmarksFromDisk,
    writeBookmarksToDisk
  }
): void {
  ipcMain.handle('jarvis:bookmarks:read', async () => store.readBookmarksFromDisk());
  ipcMain.handle('jarvis:bookmarks:write', async (_event, bookmarks: unknown) =>
    store.writeBookmarksToDisk(bookmarks)
  );
}
