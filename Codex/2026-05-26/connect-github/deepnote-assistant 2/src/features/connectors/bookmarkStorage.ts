import {
  getBookmarks,
  validateBookmarkEntry,
  type Bookmark,
  type BookmarkValidationResult
} from './bookmarks';

export function normalizeBookmarkInput(input: unknown): BookmarkValidationResult {
  return validateBookmarkEntry(input);
}

export function prepareBookmarksForSave(entries: unknown): Bookmark[] {
  return getBookmarks(entries);
}

export function addBookmarkToList(
  existingBookmarks: unknown,
  newBookmark: unknown
): Bookmark[] {
  const currentBookmarks = prepareBookmarksForSave(existingBookmarks);
  const validation = normalizeBookmarkInput(newBookmark);

  if (!validation.valid) {
    return currentBookmarks;
  }

  return prepareBookmarksForSave([...currentBookmarks, validation.bookmark]);
}

export function removeBookmarkFromList(
  existingBookmarks: unknown,
  key: string
): Bookmark[] {
  const normalizedKey = key.trim();

  return prepareBookmarksForSave(existingBookmarks).filter(
    (bookmark) => bookmark.key !== normalizedKey
  );
}
