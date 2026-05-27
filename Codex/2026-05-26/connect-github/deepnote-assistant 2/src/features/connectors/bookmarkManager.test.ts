import { afterEach, describe, expect, it } from 'vitest';
import {
  addBookmark,
  listBookmarkLabels,
  loadBookmarks,
  removeBookmark
} from './bookmarkManager';

const ipcBookmarks = [
  {
    key: 'openai',
    label: 'OpenAI',
    url: 'https://openai.com',
    aliases: ['openai']
  }
];

function setBookmarkApi(api?: {
  read: () => Promise<unknown>;
  write: (bookmarks: unknown) => Promise<unknown>;
}): void {
  globalThis.window = {
    jarvis: api
      ? {
          appName: 'Jarvis Assistant',
          bookmarks: api
        }
      : {
          appName: 'Jarvis Assistant'
        }
  };
}

afterEach(() => {
  delete globalThis.window;
});

describe('bookmarkManager', () => {
  it('loads bookmarks from IPC', async () => {
    setBookmarkApi({
      read: async () => ipcBookmarks,
      write: async (bookmarks) => bookmarks
    });

    await expect(loadBookmarks()).resolves.toEqual(ipcBookmarks);
  });

  it('adds a bookmark and writes the next list', async () => {
    const writes: unknown[] = [];
    setBookmarkApi({
      read: async () => ipcBookmarks,
      write: async (bookmarks) => {
        writes.push(bookmarks);
        return bookmarks;
      }
    });

    const result = await addBookmark({
      key: 'docs',
      label: 'Docs',
      url: 'https://docs.example.com',
      aliases: ['docs']
    });

    expect(result).toEqual([
      ...ipcBookmarks,
      {
        key: 'docs',
        label: 'Docs',
        url: 'https://docs.example.com',
        aliases: ['docs']
      }
    ]);
    expect(writes).toEqual([result]);
  });

  it('removes a bookmark and writes the next list', async () => {
    const writes: unknown[] = [];
    setBookmarkApi({
      read: async () => [
        ...ipcBookmarks,
        {
          key: 'docs',
          label: 'Docs',
          url: 'https://docs.example.com',
          aliases: ['docs']
        }
      ],
      write: async (bookmarks) => {
        writes.push(bookmarks);
        return bookmarks;
      }
    });

    const result = await removeBookmark('docs');

    expect(result).toEqual(ipcBookmarks);
    expect(writes).toEqual([ipcBookmarks]);
  });

  it('does not add unsafe URLs', async () => {
    const writes: unknown[] = [];
    setBookmarkApi({
      read: async () => ipcBookmarks,
      write: async (bookmarks) => {
        writes.push(bookmarks);
        return bookmarks;
      }
    });

    const result = await addBookmark({
      key: 'unsafe',
      label: 'Unsafe',
      url: 'javascript:alert(1)',
      aliases: ['unsafe']
    });

    expect(result).toEqual(ipcBookmarks);
    expect(writes).toEqual([ipcBookmarks]);
  });

  it('does not add duplicate keys', async () => {
    const writes: unknown[] = [];
    setBookmarkApi({
      read: async () => ipcBookmarks,
      write: async (bookmarks) => {
        writes.push(bookmarks);
        return bookmarks;
      }
    });

    const result = await addBookmark({
      key: 'openai',
      label: 'OpenAI Copy',
      url: 'https://copy.example.com',
      aliases: ['copy']
    });

    expect(result).toEqual(ipcBookmarks);
    expect(writes).toEqual([ipcBookmarks]);
  });

  it('falls back when bookmark preload API is missing', async () => {
    setBookmarkApi();

    await expect(loadBookmarks()).resolves.toHaveLength(8);
  });

  it('falls back to the session cache instead of only fixed JSON when IPC read fails', async () => {
    setBookmarkApi({
      read: async () => [
        ...ipcBookmarks,
        {
          key: 'notion',
          label: 'Notion',
          url: 'https://notion.so',
          aliases: ['notion', 'Notion']
        }
      ],
      write: async (bookmarks) => bookmarks
    });

    await expect(loadBookmarks()).resolves.toEqual([
      ...ipcBookmarks,
      {
        key: 'notion',
        label: 'Notion',
        url: 'https://notion.so',
        aliases: ['notion']
      }
    ]);

    setBookmarkApi({
      read: async () => {
        throw new Error('read failed');
      },
      write: async (bookmarks) => bookmarks
    });

    await expect(loadBookmarks()).resolves.toEqual([
      ...ipcBookmarks,
      {
        key: 'notion',
        label: 'Notion',
        url: 'https://notion.so',
        aliases: ['notion']
      }
    ]);
  });

  it('returns bookmark labels for display', async () => {
    setBookmarkApi({
      read: async () => ipcBookmarks,
      write: async (bookmarks) => bookmarks
    });

    await expect(listBookmarkLabels()).resolves.toEqual(['OpenAI']);
  });
});
