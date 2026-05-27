import { describe, expect, it } from 'vitest';
import {
  addBookmarkFromCommand,
  removeBookmarkFromCommand
} from './bookmarkCommandConnector';
import type { Bookmark } from './bookmarks';

function createManager(initialBookmarks: Bookmark[]) {
  let bookmarks = [...initialBookmarks];

  return {
    loadBookmarks: async () => bookmarks,
    addBookmark: async (bookmark: unknown) => {
      const candidate = bookmark as Bookmark;
      if (bookmarks.some((existing) => existing.key === candidate.key)) {
        return bookmarks;
      }

      if (!candidate.url.startsWith('http')) {
        return bookmarks;
      }

      bookmarks = [...bookmarks, candidate];
      return bookmarks;
    },
    removeBookmark: async (key: string) => {
      bookmarks = bookmarks.filter((bookmark) => bookmark.key !== key);
      return bookmarks;
    }
  };
}

describe('bookmarkCommandConnector', () => {
  it('adds a bookmark from command', async () => {
    await expect(
      addBookmarkFromCommand(
        'ブックマークに追加 docs Docs https://docs.example.com',
        createManager([])
      )
    ).resolves.toMatchObject({
      connector: 'bookmark',
      status: 'connected',
      message: 'Docsをブックマークに追加しました。',
      metadata: {
        bookmarkKey: 'docs',
        count: 1
      }
    });
  });

  it('returns error when add format is invalid', async () => {
    await expect(
      addBookmarkFromCommand('ブックマークに追加 docs', createManager([]))
    ).resolves.toMatchObject({
      connector: 'bookmark',
      status: 'error',
      message: '追加形式を確認してください。例：ブックマークに追加 openai OpenAI https://openai.com'
    });
  });

  it('returns error when URL is unsafe', async () => {
    await expect(
      addBookmarkFromCommand(
        'ブックマークに追加 bad Bad javascript:alert(1)',
        createManager([])
      )
    ).resolves.toMatchObject({
      connector: 'bookmark',
      status: 'error',
      message: '安全でないURLのため、ブックマークに追加できませんでした。'
    });
  });

  it('returns error when key is duplicated', async () => {
    await expect(
      addBookmarkFromCommand(
        'ブックマークに追加 openai OpenAI https://openai.com',
        createManager([
          {
            key: 'openai',
            label: 'OpenAI',
            url: 'https://openai.com',
            aliases: ['openai']
          }
        ])
      )
    ).resolves.toMatchObject({
      connector: 'bookmark',
      status: 'error',
      message: 'openai は既に登録されています。'
    });
  });

  it('removes a bookmark from command', async () => {
    await expect(
      removeBookmarkFromCommand(
        'ブックマークから削除 docs',
        createManager([
          {
            key: 'docs',
            label: 'Docs',
            url: 'https://docs.example.com',
            aliases: ['docs']
          }
        ])
      )
    ).resolves.toMatchObject({
      connector: 'bookmark',
      status: 'connected',
      message: 'docsをブックマークから削除しました。',
      metadata: {
        bookmarkKey: 'docs',
        count: 0
      }
    });
  });

  it('does not fail when removing missing key', async () => {
    await expect(
      removeBookmarkFromCommand('ブックマークから削除 missing', createManager([]))
    ).resolves.toMatchObject({
      connector: 'bookmark',
      status: 'connected',
      message: 'missingをブックマークから削除しました。'
    });
  });

  it('returns error when remove format is invalid', async () => {
    await expect(
      removeBookmarkFromCommand('ブックマークから削除', createManager([]))
    ).resolves.toMatchObject({
      connector: 'bookmark',
      status: 'error',
      message: '削除形式を確認してください。例：ブックマークから削除 openai'
    });
  });
});
