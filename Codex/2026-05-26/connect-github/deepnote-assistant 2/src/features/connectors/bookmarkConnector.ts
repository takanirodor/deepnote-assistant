import { getBookmarkLabels, getBookmarks } from './bookmarks';
import type { ConnectorResult } from './types';

export async function getBookmarkList(): Promise<ConnectorResult> {
  const bookmarks = getBookmarks();
  const labels = getBookmarkLabels();

  return {
    connector: 'bookmark',
    status: 'connected',
    message: `現在開けるサイトは、${labels.join('、')} です。`,
    metadata: {
      bookmarkKeys: bookmarks.map((bookmark) => bookmark.key),
      count: bookmarks.length
    }
  };
}
