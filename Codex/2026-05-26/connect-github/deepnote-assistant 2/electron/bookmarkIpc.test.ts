import { describe, expect, it } from 'vitest';
import { registerBookmarkIpcHandlers } from './bookmarkIpc';

describe('registerBookmarkIpcHandlers', () => {
  it('registers read and write handlers that call bookmark store functions', async () => {
    const handlers = new Map<string, (event: unknown, payload?: unknown) => Promise<unknown>>();
    const calls: string[] = [];

    registerBookmarkIpcHandlers(
      {
        handle: (channel, handler) => {
          handlers.set(channel, handler as (event: unknown, payload?: unknown) => Promise<unknown>);
        }
      },
      {
        ensureBookmarkStore: async () => [],
        readBookmarksFromDisk: async () => {
          calls.push('read');
          return [
            {
              key: 'openai',
              label: 'OpenAI',
              url: 'https://openai.com',
              aliases: ['openai']
            }
          ];
        },
        writeBookmarksToDisk: async (bookmarks) => {
          calls.push(`write:${Array.isArray(bookmarks) ? bookmarks.length : 0}`);
          return [];
        }
      }
    );

    await expect(handlers.get('jarvis:bookmarks:read')?.({}, undefined)).resolves.toEqual([
      {
        key: 'openai',
        label: 'OpenAI',
        url: 'https://openai.com',
        aliases: ['openai']
      }
    ]);
    await expect(handlers.get('jarvis:bookmarks:write')?.({}, [{ key: 'openai' }])).resolves.toEqual([]);
    expect(calls).toEqual(['read', 'write:1']);
  });
});
