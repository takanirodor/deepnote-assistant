export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface WebSearchRequest {
  query: string;
  maxResults?: number;
  signal?: AbortSignal;
}
