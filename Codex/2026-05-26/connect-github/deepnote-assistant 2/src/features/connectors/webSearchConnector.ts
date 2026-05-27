import type { ConnectorResult } from './types';
import {
  getOpenAiModel,
  getWebSearchProvider,
  hasOpenAiApiKey,
  hasWebSearchApiKey,
  readOpenAiEnv,
  readWebSearchEnv,
  type OpenAiEnv,
  type WebSearchEnv
} from '../config/env';
import { createOpenAiResponse } from './openAiClient';
import { searchWithTavily } from './tavilySearchClient';
import type { WebSearchResult } from './webSearchTypes';

const WEB_SEARCH_MOCK_MESSAGE =
  'Web検索機能はモック応答です。WEB_SEARCH_API_KEYを設定すると検索結果を取得できます。';

type WebSearchConnectorOptions = {
  webSearchEnv?: WebSearchEnv;
  openAiEnv?: OpenAiEnv;
  searchClient?: typeof searchWithTavily;
  openAiClient?: typeof createOpenAiResponse;
  signal?: AbortSignal;
};

export async function getWebSearchContext(
  input: string,
  options: WebSearchConnectorOptions = {}
): Promise<ConnectorResult> {
  const webSearchEnv = options.webSearchEnv ?? readWebSearchEnv();

  if (!hasWebSearchApiKey(webSearchEnv)) {
    return {
      connector: 'webSearch',
      status: 'mock',
      message: WEB_SEARCH_MOCK_MESSAGE
    };
  }

  const query = extractWebSearchQuery(input);
  if (!query) {
    return createWebSearchErrorResult('検索キーワードを確認してください。', 'empty search query');
  }

  try {
    const searchResults = await (options.searchClient ?? searchWithTavily)({
      apiKey: webSearchEnv.webSearchApiKey,
      query,
      maxResults: 3,
      ...(options.signal ? { signal: options.signal } : {})
    });

    const sources = normalizeWebSearchSources(searchResults);
    if (sources.length === 0) {
      return createWebSearchErrorResult(
        '検索結果が見つかりませんでした。',
        'web search returned no results',
        {
          query
        }
      );
    }

    const message = await summarizeWebSearchResults(input, query, sources, options);

    return {
      connector: 'webSearch',
      status: 'connected',
      message,
      sources,
      metadata: {
        query,
        provider: getWebSearchProvider(webSearchEnv),
        sources
      }
    };
  } catch (error) {
    return createWebSearchErrorResult('', error instanceof Error ? error.message : String(error), {
      query
    });
  }
}

export function extractWebSearchQuery(input: string): string {
  return input
    .trim()
    .replace(/^(web|Web)で/, '')
    .replace(/について検索して.*$/i, '')
    .replace(/を検索して.*$/i, '')
    .replace(/検索して.*$/i, '')
    .replace(/について調べて.*$/i, '')
    .replace(/を調べて.*$/i, '')
    .replace(/調べて.*$/i, '')
    .replace(/[。！？!?]+$/g, '')
    .trim();
}

function normalizeWebSearchSources(results: WebSearchResult[]): WebSearchResult[] {
  return results
    .filter((result) => result.title.trim() && result.url.trim())
    .slice(0, 3)
    .map((result) => ({
      title: result.title.trim(),
      url: result.url.trim(),
      snippet: result.snippet.trim()
    }));
}

async function summarizeWebSearchResults(
  input: string,
  query: string,
  sources: WebSearchResult[],
  options: WebSearchConnectorOptions
): Promise<string> {
  const openAiEnv = options.openAiEnv ?? readOpenAiEnv();

  if (!hasOpenAiApiKey(openAiEnv)) {
    return formatFallbackWebSearchSummary(query, sources);
  }

  const summaryPrompt = createWebSearchSummaryPrompt(input, query, sources);
  const summary = await (options.openAiClient ?? createOpenAiResponse)({
    apiKey: openAiEnv.openAiApiKey,
    model: getOpenAiModel(openAiEnv),
    input: summaryPrompt,
    ...(options.signal ? { signal: options.signal } : {})
  });

  if (!summary.trim()) {
    throw new Error('OpenAI API returned an empty web search summary.');
  }

  return summary;
}

function createWebSearchSummaryPrompt(
  input: string,
  query: string,
  sources: WebSearchResult[]
): string {
  const sourceText = sources
    .map(
      (source, index) =>
        `${index + 1}. ${source.title}\nURL: ${source.url}\n内容: ${source.snippet || '本文抜粋なし'}`
    )
    .join('\n\n');

  return [
    '以下はWeb検索結果です。',
    'Jarvis Assistantとして、日本語で短く整理してください。',
    '形式は「結論」「要点3つ」「参照URL 最大3件」にしてください。',
    '検索結果にないことは断定しないでください。',
    '',
    `ユーザー入力: ${input}`,
    `検索クエリ: ${query}`,
    '',
    sourceText
  ].join('\n');
}

function formatFallbackWebSearchSummary(query: string, sources: WebSearchResult[]): string {
  const points = sources.slice(0, 3).map((source, index) => {
    const snippet = source.snippet || source.title;
    return `${index + 1}. ${snippet}`;
  });
  const urls = sources.slice(0, 3).map((source, index) => `${index + 1}. ${source.url}`);

  return [
    `結論: 「${query}」に関する検索結果を取得しました。OpenAI APIキーを設定すると、より自然な要約に切り替わります。`,
    '',
    '要点:',
    ...points,
    '',
    '参照URL:',
    ...urls
  ].join('\n');
}

function createWebSearchErrorResult(
  message: string,
  error: string,
  metadata?: Record<string, unknown>
): ConnectorResult {
  return {
    connector: 'webSearch',
    status: 'error',
    message,
    error,
    ...(metadata ? { metadata } : {})
  };
}
