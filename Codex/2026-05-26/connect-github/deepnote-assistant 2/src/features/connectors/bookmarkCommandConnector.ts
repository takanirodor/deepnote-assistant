import { validateBookmarkEntry, type Bookmark } from './bookmarks';
import {
  parseBookmarkAddCommand,
  parseBookmarkRemoveCommand
} from './bookmarkCommandParser';
import { addBookmark, loadBookmarks, removeBookmark } from './bookmarkManager';
import type { ConnectorResult } from './types';

const ADD_FORMAT_MESSAGE =
  '追加形式を確認してください。例：ブックマークに追加 openai OpenAI https://openai.com';
const REMOVE_FORMAT_MESSAGE =
  '削除形式を確認してください。例：ブックマークから削除 openai';
const UNSAFE_URL_MESSAGE =
  '安全でないURLのため、ブックマークに追加できませんでした。';

type BookmarkCommandManager = {
  loadBookmarks: typeof loadBookmarks;
  addBookmark: typeof addBookmark;
  removeBookmark: typeof removeBookmark;
};

const defaultManager: BookmarkCommandManager = {
  loadBookmarks,
  addBookmark,
  removeBookmark
};

export async function addBookmarkFromCommand(
  input: string,
  manager: BookmarkCommandManager = defaultManager
): Promise<ConnectorResult> {
  const command = parseBookmarkAddCommand(input);
  if (!command.ok) {
    return createBookmarkCommandError(ADD_FORMAT_MESSAGE);
  }

  const validation = validateBookmarkEntry(command.bookmark);
  if (!validation.valid) {
    return createBookmarkCommandError(
      validation.errors.includes('url_unsafe') ? UNSAFE_URL_MESSAGE : ADD_FORMAT_MESSAGE
    );
  }

  const existingBookmarks = await manager.loadBookmarks();
  if (existingBookmarks.some((bookmark) => bookmark.key === validation.bookmark.key)) {
    return createBookmarkCommandError(
      `${validation.bookmark.key} は既に登録されています。`
    );
  }

  const nextBookmarks = await manager.addBookmark(validation.bookmark);
  debugBookmarkCommandConnector('bookmarkAdd saved keys', nextBookmarks);

  if (!containsBookmark(nextBookmarks, validation.bookmark)) {
    return createBookmarkCommandError(ADD_FORMAT_MESSAGE);
  }

  return {
    connector: 'bookmark',
    status: 'connected',
    message: `${validation.bookmark.label}をブックマークに追加しました。`,
    metadata: {
      bookmarkKey: validation.bookmark.key,
      count: nextBookmarks.length
    }
  };
}

export async function removeBookmarkFromCommand(
  input: string,
  manager: BookmarkCommandManager = defaultManager
): Promise<ConnectorResult> {
  const command = parseBookmarkRemoveCommand(input);
  if (!command.ok) {
    return createBookmarkCommandError(REMOVE_FORMAT_MESSAGE);
  }

  const nextBookmarks = await manager.removeBookmark(command.key);

  return {
    connector: 'bookmark',
    status: 'connected',
    message: `${command.key}をブックマークから削除しました。`,
    metadata: {
      bookmarkKey: command.key,
      count: nextBookmarks.length
    }
  };
}

function createBookmarkCommandError(message: string): ConnectorResult {
  return {
    connector: 'bookmark',
    status: 'error',
    message,
    error: message
  };
}

function containsBookmark(bookmarks: Bookmark[], bookmark: Bookmark): boolean {
  return bookmarks.some(
    (candidate) => candidate.key === bookmark.key && candidate.url === bookmark.url
  );
}

function debugBookmarkCommandConnector(label: string, bookmarks: Bookmark[]): void {
  if (!import.meta.env.DEV) {
    return;
  }

  console.debug('[bookmarkCommandConnector]', label, {
    keys: bookmarks.map((bookmark) => bookmark.key)
  });
}
