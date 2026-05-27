import { afterEach, describe, expect, it, vi } from 'vitest';
import { addBookmarkFromCommand } from './bookmarkCommandConnector';
import { openUrlInBrowser } from './browserConnector';
import { extractUrlCandidate, isSafeExternalUrl } from './browserUrl';
import { getNewsContext } from './newsConnector';
import { getWeatherContext } from './weatherConnector';
import { extractWebSearchQuery, getWebSearchContext } from './webSearchConnector';

describe('web connector group', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns ConnectorResult from webSearch connector', async () => {
    await expect(
      getWebSearchContext('OpenAIについて検索して', {
        webSearchEnv: {
          webSearchApiKey: ''
        }
      })
    ).resolves.toEqual({
      connector: 'webSearch',
      status: 'mock',
      message: 'Web検索機能はモック応答です。WEB_SEARCH_API_KEYを設定すると検索結果を取得できます。'
    });
  });

  it('extracts web search query from natural language input', () => {
    expect(extractWebSearchQuery('OpenAIについて調べて')).toBe('OpenAI');
    expect(extractWebSearchQuery('OpenAIについて検索して')).toBe('OpenAI');
  });

  it('returns connected when search API and LLM summary succeed', async () => {
    const searchCalls: string[] = [];
    const llmCalls: string[] = [];

    await expect(
      getWebSearchContext('OpenAIについて調べて', {
        webSearchEnv: {
          webSearchApiKey: 'search-key'
        },
        openAiEnv: {
          openAiApiKey: 'openai-key',
          openAiModel: 'test-model'
        },
        searchClient: async (request) => {
          searchCalls.push(request.query);
          return [
            {
              title: 'OpenAI',
              url: 'https://openai.com',
              snippet: 'OpenAIはAI研究と製品を提供しています。'
            }
          ];
        },
        openAiClient: async (request) => {
          llmCalls.push(request.input);
          return '結論: OpenAIはAI製品と研究を進める企業です。\n\n要点:\n1. AIモデルを提供しています。\n2. 開発者向けAPIがあります。\n3. 企業利用も進んでいます。\n\n参照URL:\n1. https://openai.com';
        }
      })
    ).resolves.toMatchObject({
      connector: 'webSearch',
      status: 'connected',
      message: expect.stringContaining('結論:'),
      sources: [
        {
          title: 'OpenAI',
          url: 'https://openai.com',
          snippet: 'OpenAIはAI研究と製品を提供しています。'
        }
      ],
      metadata: {
        query: 'OpenAI',
        provider: 'tavily',
        sources: [
          {
            title: 'OpenAI',
            url: 'https://openai.com',
            snippet: 'OpenAIはAI研究と製品を提供しています。'
          }
        ]
      }
    });

    expect(searchCalls).toEqual(['OpenAI']);
    expect(llmCalls[0]).toContain('検索クエリ: OpenAI');
    expect(llmCalls[0]).toContain('https://openai.com');
  });

  it('returns error when web search results are empty', async () => {
    await expect(
      getWebSearchContext('OpenAIについて調べて', {
        webSearchEnv: {
          webSearchApiKey: 'search-key'
        },
        searchClient: async () => []
      })
    ).resolves.toMatchObject({
      connector: 'webSearch',
      status: 'error',
      message: '検索結果が見つかりませんでした。',
      error: 'web search returned no results'
    });
  });

  it('returns error when web search API fails', async () => {
    await expect(
      getWebSearchContext('OpenAIについて調べて', {
        webSearchEnv: {
          webSearchApiKey: 'search-key'
        },
        searchClient: async () => {
          throw new Error('Tavily failed');
        }
      })
    ).resolves.toMatchObject({
      connector: 'webSearch',
      status: 'error',
      error: 'Tavily failed'
    });
  });

  it('returns ConnectorResult from news connector', async () => {
    await expect(getNewsContext('最新ニュースを教えて')).resolves.toEqual({
      connector: 'news',
      status: 'mock',
      message: 'ニュース取得機能はまだ未接続です。今後ここに最新ニュースを表示します。'
    });
  });

  it('returns ConnectorResult from weather connector', async () => {
    await expect(getWeatherContext('東京の天気は？')).resolves.toEqual({
      connector: 'weather',
      status: 'mock',
      message: '天気取得機能はまだ未接続です。今後ここに天気情報を表示します。'
    });
  });

  it('returns ConnectorResult from browser connector', async () => {
    const openedUrls: string[] = [];

    await expect(
      openUrlInBrowser('https://example.com を開いて', {
        openExternalUrl: async (url) => {
          openedUrls.push(url);
        }
      })
    ).resolves.toEqual({
      connector: 'browser',
      status: 'connected',
      message: 'ブラウザでURLを開きます。',
      metadata: {
        resolvedUrl: 'https://example.com',
        source: 'directUrl'
      }
    });

    expect(openedUrls).toEqual(['https://example.com']);
  });

  it('extracts https URL from input', () => {
    expect(extractUrlCandidate('このURLを開いて https://example.com')).toBe(
      'https://example.com'
    );
  });

  it('extracts http URL from input', () => {
    expect(extractUrlCandidate('http://example.com を開いて')).toBe('http://example.com');
  });

  it.each([
    'https://example.com',
    'http://example.com'
  ])('allows safe URL scheme: %s', (url) => {
    expect(isSafeExternalUrl(url)).toBe(true);
  });

  it.each([
    'file:///etc/passwd',
    'javascript:alert(1)',
    'data:text/html,hello',
    'ftp://example.com'
  ])('rejects unsafe URL scheme: %s', (url) => {
    expect(isSafeExternalUrl(url)).toBe(false);
  });

  it('does not call openExternal when URL is unsafe', async () => {
    const openedUrls: string[] = [];

    await expect(
      openUrlInBrowser('javascript:alert(1) を開いて', {
        openExternalUrl: async (url) => {
          openedUrls.push(url);
        }
      })
    ).resolves.toMatchObject({
      connector: 'browser',
      status: 'error',
      message: '安全でないURLのため開けませんでした。',
      error: 'unsafe URL'
    });

    expect(openedUrls).toEqual([]);
  });

  it('treats openExternalUrl true as connected', async () => {
    await expect(
      openUrlInBrowser('https://example.com を開いて', {
        openExternalUrl: async () => true
      })
    ).resolves.toMatchObject({
      connector: 'browser',
      status: 'connected',
      message: 'ブラウザでURLを開きます。'
    });
  });

  it('treats openExternalUrl undefined as connected', async () => {
    await expect(
      openUrlInBrowser('https://example.com を開いて', {
        openExternalUrl: async () => undefined
      })
    ).resolves.toMatchObject({
      connector: 'browser',
      status: 'connected',
      message: 'ブラウザでURLを開きます。'
    });
  });

  it('treats openExternalUrl false as error', async () => {
    await expect(
      openUrlInBrowser('https://example.com を開いて', {
        openExternalUrl: async () => false
      })
    ).resolves.toMatchObject({
      connector: 'browser',
      status: 'error',
      message: 'URLを開けませんでした。',
      error: 'failed to open external URL',
      metadata: {
        resolvedUrl: 'https://example.com'
      }
    });
  });

  it('treats openExternalUrl throw as error', async () => {
    await expect(
      openUrlInBrowser('https://example.com を開いて', {
        openExternalUrl: async () => {
          throw new Error('shell failed');
        }
      })
    ).resolves.toMatchObject({
      connector: 'browser',
      status: 'error',
      message: 'URLを開けませんでした。',
      error: 'failed to open external URL',
      metadata: {
        resolvedUrl: 'https://example.com'
      }
    });
  });

  it('opens a registered bookmark when direct URL is missing', async () => {
    const openedUrls: string[] = [];

    await expect(
      openUrlInBrowser('OpenAIを開いて', {
        openExternalUrl: async (url) => {
          openedUrls.push(url);
        }
      })
    ).resolves.toEqual({
      connector: 'browser',
      status: 'connected',
      message: 'OpenAIをブラウザで開きます。',
      metadata: {
        resolvedUrl: 'https://openai.com',
        source: 'bookmark',
        bookmarkKey: 'openai'
      }
    });

    expect(openedUrls).toEqual(['https://openai.com']);
  });

  it('opens a dynamically loaded bookmark', async () => {
    const openedUrls: string[] = [];

    await expect(
      openUrlInBrowser('Notionを開いて', {
        loadBookmarks: async () => [
          {
            key: 'notion',
            label: 'Notion',
            url: 'https://notion.so',
            aliases: ['notion', 'Notion']
          }
        ],
        openExternalUrl: async (url) => {
          openedUrls.push(url);
        }
      })
    ).resolves.toEqual({
      connector: 'browser',
      status: 'connected',
      message: 'Notionをブラウザで開きます。',
      metadata: {
        resolvedUrl: 'https://notion.so',
        source: 'bookmark',
        bookmarkKey: 'notion'
      }
    });

    expect(openedUrls).toEqual(['https://notion.so']);
  });

  it('resolves a dynamically loaded Notion bookmark before opening', async () => {
    await expect(
      openUrlInBrowser('Notionを開いて', {
        loadBookmarks: async () => [
          {
            key: 'notion',
            label: 'Notion',
            url: 'https://notion.so',
            aliases: ['notion', 'Notion']
          }
        ],
        openExternalUrl: async () => true
      })
    ).resolves.toMatchObject({
      connector: 'browser',
      status: 'connected',
      metadata: {
        resolvedUrl: 'https://notion.so',
        source: 'bookmark',
        bookmarkKey: 'notion'
      }
    });
  });

  it('opens a dynamically loaded Notion bookmark through the preload API surface', async () => {
    const openedUrls: string[] = [];

    vi.stubGlobal('window', {
      jarvis: {
        appName: 'Jarvis Assistant',
        openExternalUrl: async (url: string) => {
          openedUrls.push(url);
          return true;
        },
        bookmarks: {
          read: async () => [
            {
              key: 'notion',
              label: 'Notion',
              url: 'https://notion.so',
              aliases: ['notion', 'Notion']
            }
          ],
          write: async (bookmarks: unknown) => bookmarks
        }
      }
    });

    await expect(openUrlInBrowser('Notionを開いて')).resolves.toMatchObject({
      connector: 'browser',
      status: 'connected',
      message: 'Notionをブラウザで開きます。',
      metadata: {
        resolvedUrl: 'https://notion.so',
        source: 'bookmark',
        bookmarkKey: 'notion'
      }
    });

    expect(openedUrls).toEqual(['https://notion.so']);
  });

  it('opens a bookmark added in the same app session through bookmark manager storage', async () => {
    let storedBookmarks: unknown[] = [];
    const openedUrls: string[] = [];

    vi.stubGlobal('window', {
      jarvis: {
        appName: 'Jarvis Assistant',
        openExternalUrl: async (url: string) => {
          openedUrls.push(url);
          return true;
        },
        bookmarks: {
          read: async () => storedBookmarks,
          write: async (bookmarks: unknown) => {
            storedBookmarks = Array.isArray(bookmarks) ? bookmarks : [];
            return storedBookmarks;
          }
        }
      }
    });

    await expect(
      addBookmarkFromCommand('ブックマークに追加 notion Notion https://notion.so')
    ).resolves.toMatchObject({
      connector: 'bookmark',
      status: 'connected',
      metadata: {
        bookmarkKey: 'notion'
      }
    });

    await expect(openUrlInBrowser('Notionを開いて')).resolves.toMatchObject({
      connector: 'browser',
      status: 'connected',
      message: 'Notionをブラウザで開きます。',
      metadata: {
        resolvedUrl: 'https://notion.so',
        source: 'bookmark',
        bookmarkKey: 'notion'
      }
    });

    expect(openedUrls).toEqual(['https://notion.so']);
  });

  it('prioritizes direct URL over bookmark names', async () => {
    const openedUrls: string[] = [];

    await expect(
      openUrlInBrowser('Googleではなく https://example.com を開いて', {
        openExternalUrl: async (url) => {
          openedUrls.push(url);
        }
      })
    ).resolves.toMatchObject({
      metadata: {
        resolvedUrl: 'https://example.com',
        source: 'directUrl'
      }
    });

    expect(openedUrls).toEqual(['https://example.com']);
  });

  it('handles unknown bookmark names safely', async () => {
    await expect(openUrlInBrowser('未登録サービスを開いて')).resolves.toMatchObject({
      connector: 'browser',
      status: 'error',
      message: '登録済みブックマークまたはURLが見つかりませんでした。',
      error: 'bookmark not found'
    });
  });

  it('returns a safe error when openExternal API is unavailable', async () => {
    await expect(
      openUrlInBrowser('OpenAIを開いて', {
        loadBookmarks: async () => [
          {
            key: 'openai',
            label: 'OpenAI',
            url: 'https://openai.com',
            aliases: ['openai', 'OpenAI']
          }
        ]
      })
    ).resolves.toMatchObject({
      connector: 'browser',
      status: 'error',
      message: 'URLを開くためのブラウザ連携が利用できません。',
      error: 'openExternal API is not available',
      metadata: {
        resolvedUrl: 'https://openai.com'
      }
    });
  });
});
