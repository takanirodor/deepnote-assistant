export type OpenAiEnv = {
  openAiApiKey?: string;
  openAiModel?: string;
  hasOpenAiApiKey?: boolean;
};

export type WebSearchProvider = 'tavily';

export type WebSearchEnv = {
  webSearchApiKey?: string;
  webSearchProvider?: string;
  hasWebSearchApiKey?: boolean;
};

const DEFAULT_OPENAI_MODEL = 'gpt-4.1-mini';
const DEFAULT_WEB_SEARCH_PROVIDER: WebSearchProvider = 'tavily';

type GlobalWithProcess = typeof globalThis & {
  process?: {
    env?: Record<string, string | undefined>;
  };
  window?: {
    jarvis?: {
      openAi?: {
        hasApiKey: boolean;
        model: string;
      };
      webSearch?: {
        hasApiKey: boolean;
        provider: string;
      };
    };
  };
};

export function readOpenAiEnv(): OpenAiEnv {
  const env = (globalThis as GlobalWithProcess).process?.env;
  const openAi = (globalThis as GlobalWithProcess).window?.jarvis?.openAi;

  return {
    openAiApiKey: env?.OPENAI_API_KEY,
    openAiModel: env?.OPENAI_MODEL ?? openAi?.model,
    hasOpenAiApiKey: openAi?.hasApiKey
  };
}

export function readWebSearchEnv(): WebSearchEnv {
  const env = (globalThis as GlobalWithProcess).process?.env;
  const webSearch = (globalThis as GlobalWithProcess).window?.jarvis?.webSearch;

  return {
    webSearchApiKey: env?.WEB_SEARCH_API_KEY,
    webSearchProvider: env?.WEB_SEARCH_PROVIDER ?? webSearch?.provider,
    hasWebSearchApiKey: webSearch?.hasApiKey
  };
}

export function hasOpenAiApiKey(env: OpenAiEnv = readOpenAiEnv()): boolean {
  return Boolean(env.openAiApiKey?.trim()) || env.hasOpenAiApiKey === true;
}

export function getOpenAiModel(env: OpenAiEnv = readOpenAiEnv()): string {
  return env.openAiModel?.trim() || DEFAULT_OPENAI_MODEL;
}

export function hasWebSearchApiKey(env: WebSearchEnv = readWebSearchEnv()): boolean {
  return Boolean(env.webSearchApiKey?.trim()) || env.hasWebSearchApiKey === true;
}

export function getWebSearchProvider(
  env: WebSearchEnv = readWebSearchEnv()
): WebSearchProvider {
  const provider = env.webSearchProvider?.trim().toLowerCase();
  return provider === 'tavily' ? 'tavily' : DEFAULT_WEB_SEARCH_PROVIDER;
}
