import type { WebSearchRequest, WebSearchResult } from './webSearchTypes';

export interface TavilySearchRequest extends WebSearchRequest {
  apiKey?: string;
}

type FetchLike = (
  input: string,
  init: {
    method: 'POST';
    headers: Record<string, string>;
    body: string;
    signal?: AbortSignal;
  }
) => Promise<{
  ok: boolean;
  status: number;
  statusText: string;
  json: () => Promise<unknown>;
}>;

type TavilySearchResponse = {
  results?: unknown;
  error?: unknown;
};

const TAVILY_SEARCH_URL = 'https://api.tavily.com/search';

export async function searchWithTavily(
  request: TavilySearchRequest,
  fetcher: FetchLike = fetch
): Promise<WebSearchResult[]> {
  throwIfAborted(request.signal);

  const query = request.query.trim();
  if (!query) {
    throw new Error('Web search query is empty.');
  }

  if (!request.apiKey?.trim()) {
    return requestWebSearchFromHost({
      query,
      maxResults: request.maxResults,
      signal: request.signal
    });
  }

  const response = await fetcher(TAVILY_SEARCH_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${request.apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      query,
      search_depth: 'basic',
      max_results: request.maxResults ?? 3,
      include_answer: false,
      include_raw_content: false,
      include_images: false
    }),
    signal: request.signal
  });

  const body = (await response.json()) as TavilySearchResponse;

  if (!response.ok) {
    throw new Error(getTavilyErrorMessage(body, response.status, response.statusText));
  }

  return parseTavilyResults(body.results);
}

function parseTavilyResults(results: unknown): WebSearchResult[] {
  if (!Array.isArray(results)) {
    return [];
  }

  return results.flatMap((result) => {
    if (!isRecord(result)) {
      return [];
    }

    const title = typeof result.title === 'string' ? result.title.trim() : '';
    const url = typeof result.url === 'string' ? result.url.trim() : '';
    const snippet = typeof result.content === 'string' ? result.content.trim() : '';

    if (!title || !url) {
      return [];
    }

    return [
      {
        title,
        url,
        snippet
      }
    ];
  });
}

function getTavilyErrorMessage(
  body: TavilySearchResponse,
  status: number,
  statusText: string
): string {
  if (typeof body.error === 'string') {
    return body.error;
  }

  if (isRecord(body.error) && typeof body.error.message === 'string') {
    return body.error.message;
  }

  return `Tavily API request failed: ${status} ${statusText}`;
}

async function requestWebSearchFromHost(request: WebSearchRequest): Promise<WebSearchResult[]> {
  const jarvis = globalThis.window?.jarvis;

  if (!jarvis?.searchWeb) {
    throw new Error('Web search host bridge is not available.');
  }

  return jarvis.searchWeb({
    query: request.query,
    maxResults: request.maxResults
  });
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new Error('Request was aborted.');
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
