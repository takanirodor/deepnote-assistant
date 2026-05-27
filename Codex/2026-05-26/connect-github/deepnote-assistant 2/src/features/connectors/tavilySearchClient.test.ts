import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchWithTavily } from './tavilySearchClient';

describe('searchWithTavily', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('calls Tavily API and returns normalized results', async () => {
    const result = await searchWithTavily(
      {
        apiKey: 'test-key',
        query: 'OpenAI',
        maxResults: 2
      },
      async (_url, init) => {
        expect(init.headers.Authorization).toBe('Bearer test-key');
        expect(JSON.parse(init.body)).toMatchObject({
          query: 'OpenAI',
          search_depth: 'basic',
          max_results: 2,
          include_answer: false,
          include_raw_content: false,
          include_images: false
        });

        return {
          ok: true,
          status: 200,
          statusText: 'OK',
          json: async () => ({
            results: [
              {
                title: 'OpenAI',
                url: 'https://openai.com',
                content: 'OpenAIの概要'
              }
            ]
          })
        };
      }
    );

    expect(result).toEqual([
      {
        title: 'OpenAI',
        url: 'https://openai.com',
        snippet: 'OpenAIの概要'
      }
    ]);
  });

  it('uses host bridge when API key is not provided', async () => {
    vi.stubGlobal('window', {
      jarvis: {
        appName: 'Jarvis Assistant',
        searchWeb: async () => [
          {
            title: 'Host Result',
            url: 'https://example.com',
            snippet: 'from host'
          }
        ]
      }
    });

    await expect(searchWithTavily({ query: 'OpenAI' })).resolves.toEqual([
      {
        title: 'Host Result',
        url: 'https://example.com',
        snippet: 'from host'
      }
    ]);
  });

  it('throws on API error', async () => {
    await expect(
      searchWithTavily(
        {
          apiKey: 'test-key',
          query: 'OpenAI'
        },
        async () => ({
          ok: false,
          status: 401,
          statusText: 'Unauthorized',
          json: async () => ({ error: { message: 'Invalid Tavily key' } })
        })
      )
    ).rejects.toThrow('Invalid Tavily key');
  });
});
