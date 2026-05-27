import { describe, expect, it } from 'vitest';
import {
  getBookmarkLabels,
  getBookmarks,
  resolveBookmark,
  resolveBookmarkUrl,
  validateBookmarkEntry
} from './bookmarks';
import { isSafeExternalUrl } from './browserUrl';

describe('bookmarks', () => {
  it('loads bookmarks from JSON config', () => {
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

  it.each([
    ['OpenAIを開いて', 'https://openai.com'],
    ['ChatGPTを開いて', 'https://chatgpt.com'],
    ['Google開いて', 'https://google.com'],
    ['GitHubを開いて', 'https://github.com'],
    ['Gmailを開いて', 'https://mail.google.com'],
    ['Calendarを開いて', 'https://calendar.google.com'],
    ['YouTubeを開いて', 'https://youtube.com'],
    ['Xを開いて', 'https://x.com']
  ])('resolves %s', (input, expectedUrl) => {
    expect(resolveBookmarkUrl(input)).toBe(expectedUrl);
  });

  it('returns bookmark metadata when resolved', () => {
    expect(resolveBookmark('GitHubを開いて')).toEqual({
      key: 'github',
      label: 'GitHub',
      url: 'https://github.com'
    });
  });

  it('returns null for unknown bookmark names', () => {
    expect(resolveBookmarkUrl('未登録サービスを開いて')).toBeNull();
  });

  it.each([
    ['notionを開いて', 'https://notion.so'],
    ['Notionを開いて', 'https://notion.so'],
    ['Docsを開いて', 'https://docs.example.com']
  ])('resolves dynamic source by key, label, or alias: %s', (input, expectedUrl) => {
    const source = [
      {
        key: 'notion',
        label: 'Notion',
        url: 'https://notion.so',
        aliases: ['workspace']
      },
      {
        key: 'docs',
        label: 'Documentation',
        url: 'https://docs.example.com',
        aliases: ['Docs']
      }
    ];

    expect(resolveBookmark(input, source)?.url).toBe(expectedUrl);
  });

  it('returns bookmark labels for list display', () => {
    expect(getBookmarkLabels()).toEqual([
      'OpenAI',
      'ChatGPT',
      'Google',
      'GitHub',
      'Gmail',
      'Google Calendar',
      'YouTube',
      'X'
    ]);
  });

  it('keeps all configured bookmark URLs safe', () => {
    expect(getBookmarks().every((bookmark) => isSafeExternalUrl(bookmark.url))).toBe(true);
  });

  it('filters unsafe URLs from a bookmark source', () => {
    const unsafeSource = [
      {
        key: 'safe',
        label: 'Safe',
        url: 'https://example.com',
        aliases: ['safe']
      },
      {
        key: 'unsafe',
        label: 'Unsafe',
        url: 'javascript:alert(1)',
        aliases: ['unsafe']
      }
    ];

    expect(getBookmarks(unsafeSource)).toEqual([
      {
        key: 'safe',
        label: 'Safe',
        url: 'https://example.com',
        aliases: ['safe']
      }
    ]);
  });

  it('validates a normal bookmark entry', () => {
    expect(
      validateBookmarkEntry({
        key: 'safe',
        label: 'Safe',
        url: 'https://example.com',
        aliases: ['safe']
      })
    ).toEqual({
      valid: true,
      bookmark: {
        key: 'safe',
        label: 'Safe',
        url: 'https://example.com',
        aliases: ['safe']
      }
    });
  });

  it.each([
    [{ key: '', label: 'Safe', url: 'https://example.com', aliases: ['safe'] }, 'key_required'],
    [{ key: 'safe', label: '', url: 'https://example.com', aliases: ['safe'] }, 'label_required'],
    [{ key: 'safe', label: 'Safe', url: '', aliases: ['safe'] }, 'url_required'],
    [{ key: 'safe', label: 'Safe', url: 'https://example.com', aliases: 'safe' }, 'aliases_required']
  ] as const)('invalidates malformed bookmark entry: %s', (entry, expectedError) => {
    expect(validateBookmarkEntry(entry)).toMatchObject({
      valid: false,
      errors: expect.arrayContaining([expectedError])
    });
  });

  it.each([
    'javascript:alert(1)',
    'data:text/html,hello',
    'file:///tmp/test',
    'ftp://example.com'
  ])('rejects unsafe bookmark URL: %s', (url) => {
    expect(
      validateBookmarkEntry({
        key: 'unsafe',
        label: 'Unsafe',
        url,
        aliases: ['unsafe']
      })
    ).toMatchObject({
      valid: false,
      errors: expect.arrayContaining(['url_unsafe'])
    });
  });

  it.each(['http://example.com', 'https://example.com'])('accepts safe bookmark URL: %s', (url) => {
    expect(
      validateBookmarkEntry({
        key: 'safe',
        label: 'Safe',
        url,
        aliases: ['safe']
      })
    ).toMatchObject({
      valid: true
    });
  });

  it('removes empty aliases and duplicate aliases from a valid entry', () => {
    expect(
      validateBookmarkEntry({
        key: 'safe',
        label: 'Safe',
        url: 'https://example.com',
        aliases: ['safe', '', '  ', 'safe', 'Safe']
      })
    ).toEqual({
      valid: true,
      bookmark: {
        key: 'safe',
        label: 'Safe',
        url: 'https://example.com',
        aliases: ['safe']
      }
    });
  });

  it('handles duplicate bookmark keys safely', () => {
    expect(
      getBookmarks([
        {
          key: 'duplicate',
          label: 'First',
          url: 'https://first.example.com',
          aliases: ['first']
        },
        {
          key: 'duplicate',
          label: 'Second',
          url: 'https://second.example.com',
          aliases: ['second']
        }
      ])
    ).toEqual([
      {
        key: 'duplicate',
        label: 'First',
        url: 'https://first.example.com',
        aliases: ['first']
      }
    ]);
  });

  it('handles duplicate aliases safely across bookmarks', () => {
    expect(
      getBookmarks([
        {
          key: 'first',
          label: 'First',
          url: 'https://first.example.com',
          aliases: ['shared', 'first']
        },
        {
          key: 'second',
          label: 'Second',
          url: 'https://second.example.com',
          aliases: ['shared', 'second']
        }
      ])
    ).toEqual([
      {
        key: 'first',
        label: 'First',
        url: 'https://first.example.com',
        aliases: ['shared', 'first']
      },
      {
        key: 'second',
        label: 'Second',
        url: 'https://second.example.com',
        aliases: ['second']
      }
    ]);
  });

  it('does not throw when bookmark source contains broken entries', () => {
    expect(() => getBookmarks([null, undefined, 1, 'broken', { key: 'missing fields' }])).not.toThrow();
    expect(getBookmarks([null, undefined, 1, 'broken', { key: 'missing fields' }])).toEqual([]);
  });
});
