import type { ConnectorResult } from './types';
import { getOpenAiModel, hasOpenAiApiKey, type OpenAiEnv } from '../config/env';
import { createOpenAiResponse } from './openAiClient';

export type GenerateLlmReplyOptions = {
  env?: OpenAiEnv;
  openAiClient?: typeof createOpenAiResponse;
  signal?: AbortSignal;
};

export async function generateLlmReply(
  _input: string,
  options: GenerateLlmReplyOptions = {}
): Promise<ConnectorResult> {
  const env = options.env;

  if (!hasOpenAiApiKey(env)) {
    return {
      connector: 'llm',
      status: 'mock',
      message: '現在はモック応答です。OpenAI APIキーを設定すると実際のAI回答に切り替えられます。'
    };
  }

  try {
    const request = {
      apiKey: env?.openAiApiKey,
      model: getOpenAiModel(env),
      input: _input,
      ...(options.signal ? { signal: options.signal } : {})
    };

    const message = await (options.openAiClient ?? createOpenAiResponse)(request);

    if (!message.trim()) {
      return {
        connector: 'llm',
        status: 'error',
        message: '',
        error: 'OpenAI API returned an empty response.'
      };
    }

    return {
      connector: 'llm',
      status: 'connected',
      message
    };
  } catch (error) {
    return {
      connector: 'llm',
      status: 'error',
      message: '',
      error: error instanceof Error ? error.message : String(error)
    };
  }
}
