import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ensureBookmarkStore,
  getBookmarkStorePath,
  readBookmarksFromDisk,
  writeBookmarksToDisk
} from './bookmarkStore';

const tempDirs: string[] = [];

async function createTempUserDataDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'jarvis-bookmark-store-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe('bookmarkStore', () => {
  it('returns userData bookmarks path', async () => {
    const userDataPath = await createTempUserDataDir();

    expect(getBookmarkStorePath({ getUserDataPath: () => userDataPath })).toBe(
      path.join(userDataPath, 'bookmarks.json')
    );
  });

  it('creates initial bookmark store on first run', async () => {
    const userDataPath = await createTempUserDataDir();
    const bookmarks = await ensureBookmarkStore({ getUserDataPath: () => userDataPath });
    const savedBookmarks = JSON.parse(
      await fs.readFile(path.join(userDataPath, 'bookmarks.json'), 'utf8')
    );

    expect(bookmarks).toHaveLength(8);
    expect(savedBookmarks).toHaveLength(8);
    expect(savedBookmarks[0]).toMatchObject({ key: 'openai' });
  });

  it('reads bookmarks from disk', async () => {
    const userDataPath = await createTempUserDataDir();
    await fs.writeFile(
      path.join(userDataPath, 'bookmarks.json'),
      JSON.stringify([
        {
          key: 'docs',
          label: 'Docs',
          url: 'https://docs.example.com',
          aliases: ['docs']
        }
      ]),
      'utf8'
    );

    await expect(readBookmarksFromDisk({ getUserDataPath: () => userDataPath })).resolves.toEqual([
      {
        key: 'docs',
        label: 'Docs',
        url: 'https://docs.example.com',
        aliases: ['docs']
      }
    ]);
  });

  it('writes valid bookmarks to disk', async () => {
    const userDataPath = await createTempUserDataDir();
    const bookmarks = await writeBookmarksToDisk(
      [
        {
          key: 'docs',
          label: 'Docs',
          url: 'https://docs.example.com',
          aliases: ['docs']
        }
      ],
      { getUserDataPath: () => userDataPath }
    );
    const savedBookmarks = JSON.parse(
      await fs.readFile(path.join(userDataPath, 'bookmarks.json'), 'utf8')
    );

    expect(bookmarks).toEqual(savedBookmarks);
    expect(savedBookmarks).toHaveLength(1);
  });

  it('falls back to initial bookmarks when JSON is broken', async () => {
    const userDataPath = await createTempUserDataDir();
    await fs.writeFile(path.join(userDataPath, 'bookmarks.json'), '{broken', 'utf8');

    const bookmarks = await readBookmarksFromDisk({ getUserDataPath: () => userDataPath });

    expect(bookmarks).toHaveLength(8);
    expect(bookmarks[0]).toMatchObject({ key: 'openai' });
  });

  it('does not save unsafe URLs or invalid entries', async () => {
    const userDataPath = await createTempUserDataDir();
    const bookmarks = await writeBookmarksToDisk(
      [
        {
          key: 'safe',
          label: 'Safe',
          url: 'https://safe.example.com',
          aliases: ['safe']
        },
        {
          key: 'unsafe',
          label: 'Unsafe',
          url: 'javascript:alert(1)',
          aliases: ['unsafe']
        },
        {
          key: '',
          label: 'Broken',
          url: 'https://broken.example.com',
          aliases: ['broken']
        }
      ],
      { getUserDataPath: () => userDataPath }
    );

    expect(bookmarks).toEqual([
      {
        key: 'safe',
        label: 'Safe',
        url: 'https://safe.example.com',
        aliases: ['safe']
      }
    ]);
  });

  it('uses temp file and rename for atomic-like write', async () => {
    const calls: string[] = [];
    const userDataPath = '/tmp/user-data';

    await writeBookmarksToDisk(
      [
        {
          key: 'safe',
          label: 'Safe',
          url: 'https://safe.example.com',
          aliases: ['safe']
        }
      ],
      {
        getUserDataPath: () => userDataPath,
        mkdir: async () => {
          calls.push('mkdir');
        },
        writeFile: async (filePath) => {
          calls.push(`write:${path.basename(filePath)}`);
        },
        rename: async (oldPath, newPath) => {
          calls.push(`rename:${path.basename(oldPath)}:${path.basename(newPath)}`);
        }
      }
    );

    expect(calls).toEqual([
      'mkdir',
      'write:bookmarks.json.tmp',
      'rename:bookmarks.json.tmp:bookmarks.json'
    ]);
  });
});
