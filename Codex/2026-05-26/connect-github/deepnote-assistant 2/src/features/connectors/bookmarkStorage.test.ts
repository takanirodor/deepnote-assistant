import { describe, expect, it } from 'vitest';
import { getBookmarks } from './bookmarks';
import {
  addBookmarkToList,
  normalizeBookmarkInput,
  prepareBookmarksForSave,
  removeBookmarkFromList
} from './bookmarkStorage';

const existingBookmarks = [
  {
    key: 'openai',
    label: 'OpenAI',
    url: 'https://openai.com',
    aliases: ['openai']
  }
];

describe('bookmarkStorage', () => {
  it('normalizes a valid bookmark input using shared validation', () => {
    expect(
      normalizeBookmarkInput({
        key: 'docs',
        label: 'Docs',
        url: 'https://docs.example.com',
        aliases: ['docs', 'Docs']
      })
    ).toEqual({
      valid: true,
      bookmark: {
        key: 'docs',
        label: 'Docs',
        url: 'https://docs.example.com',
        aliases: ['docs']
      }
    });
  });

  it('adds a valid bookmark', () => {
    expect(
      addBookmarkToList(existingBookmarks, {
        key: 'docs',
        label: 'Docs',
        url: 'https://docs.example.com',
        aliases: ['docs']
      })
    ).toEqual([
      ...existingBookmarks,
      {
        key: 'docs',
        label: 'Docs',
        url: 'https://docs.example.com',
        aliases: ['docs']
      }
    ]);
  });

  it('does not add duplicate key', () => {
    expect(
      addBookmarkToList(existingBookmarks, {
        key: 'openai',
        label: 'OpenAI Copy',
        url: 'https://copy.example.com',
        aliases: ['openai-copy']
      })
    ).toEqual(existingBookmarks);
  });

  it('does not add unsafe URL', () => {
    expect(
      addBookmarkToList(existingBookmarks, {
        key: 'unsafe',
        label: 'Unsafe',
        url: 'javascript:alert(1)',
        aliases: ['unsafe']
      })
    ).toEqual(existingBookmarks);
  });

  it('deduplicates aliases before save', () => {
    expect(
      addBookmarkToList(existingBookmarks, {
        key: 'docs',
        label: 'Docs',
        url: 'https://docs.example.com',
        aliases: ['docs', 'Docs', '  ', 'docs']
      })
    ).toEqual([
      ...existingBookmarks,
      {
        key: 'docs',
        label: 'Docs',
        url: 'https://docs.example.com',
        aliases: ['docs']
      }
    ]);
  });

  it('removes bookmark by key', () => {
    expect(
      removeBookmarkFromList(
        [
          ...existingBookmarks,
          {
            key: 'docs',
            label: 'Docs',
            url: 'https://docs.example.com',
            aliases: ['docs']
          }
        ],
        'docs'
      )
    ).toEqual(existingBookmarks);
  });

  it('does not throw when removing missing key', () => {
    expect(removeBookmarkFromList(existingBookmarks, 'missing')).toEqual(existingBookmarks);
  });

  it('prepares only valid bookmarks for save', () => {
    expect(
      prepareBookmarksForSave([
        ...existingBookmarks,
        {
          key: 'docs',
          label: 'Docs',
          url: 'https://docs.example.com',
          aliases: ['docs']
        },
        {
          key: 'unsafe',
          label: 'Unsafe',
          url: 'file:///tmp/test',
          aliases: ['unsafe']
        },
        {
          key: 'docs',
          label: 'Duplicate',
          url: 'https://duplicate.example.com',
          aliases: ['duplicate']
        }
      ])
    ).toEqual([
      ...existingBookmarks,
      {
        key: 'docs',
        label: 'Docs',
        url: 'https://docs.example.com',
        aliases: ['docs']
      }
    ]);
  });

  it('does not change existing getBookmarks behavior', () => {
    expect(getBookmarks()).toHaveLength(8);
    expect(getBookmarks().map((bookmark) => bookmark.key)).toEqual([
      'openai',
      'chatgpt',
      'google',
      'github',
      'gmail',
      'calendar',
      'youtube',
      'x'
    ]);
  });
});
