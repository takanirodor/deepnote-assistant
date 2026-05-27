/// <reference types="vite/client" />

interface Window {
  jarvis?: {
    appName: string;
    openAi?: {
      hasApiKey: boolean;
      model: string;
    };
    webSearch?: {
      hasApiKey: boolean;
      provider: string;
    };
    generateOpenAiResponse?: (input: string, model: string) => Promise<string>;
    searchWeb?: (request: { query: string; maxResults?: number }) => Promise<
      Array<{
        title: string;
        url: string;
        snippet: string;
      }>
    >;
    openExternalUrl?: (url: string) => Promise<unknown>;
    bookmarks?: {
      read: () => Promise<unknown>;
      write: (bookmarks: unknown) => Promise<unknown>;
    };
  };
}
