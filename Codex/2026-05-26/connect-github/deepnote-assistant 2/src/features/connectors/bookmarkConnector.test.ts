import { describe, expect, it } from 'vitest';
import { getBookmarkLabels, getBookmarks } from './bookmarks';
import { getBookmarkList } from './bookmarkConnector';

describe('getBookmarkList', () => {
  it('returns registered bookmark labels from bookmarks dictionary', async () => {
    const result = await getBookmarkList();
    const bookmarks = getBookmarks();
    const labels = getBookmarkLabels();

    expect(result).toMatchObject({
      connector: 'bookmark',
      status: 'connected',
      message: `現在開けるサイトは、${labels.join('、')} です。`,
      metadata: {
        bookmarkKeys: bookmarks.map((bookmark) => bookmark.key),
        count: bookmarks.length
      }
    });
  });
});
