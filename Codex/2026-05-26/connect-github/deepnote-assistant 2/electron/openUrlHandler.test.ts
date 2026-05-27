import { describe, expect, it } from 'vitest';
import { handleOpenUrlRequest } from './openUrlHandler';

describe('handleOpenUrlRequest', () => {
  it('calls openExternal for safe URL', async () => {
    const openedUrls: string[] = [];

    const result = await handleOpenUrlRequest(
      { url: 'https://example.com' },
      async (url) => {
        openedUrls.push(url);
        return true;
      }
    );

    expect(openedUrls).toEqual(['https://example.com']);
    expect(result).toBe(true);
  });

  it('blocks unsafe URL before calling openExternal', async () => {
    const openedUrls: string[] = [];

    await expect(
      handleOpenUrlRequest(
        { url: 'javascript:alert(1)' },
        async (url) => {
          openedUrls.push(url);
        }
      )
    ).rejects.toThrow('Unsafe external URL was blocked.');

    expect(openedUrls).toEqual([]);
  });
});
