import { describe, expect, it } from 'vitest';
import { generateLlmReply } from './llmConnector';

describe('generateLlmReply', () => {
  it('returns mock response when OpenAI API key is missing', async () => {
    await expect(generateLlmReply('こんにちは', { env: { openAiApiKey: '' } })).resolves.toMatchObject({
      connector: 'llm',
      status: 'mock',
      message: '現在はモック応答です。OpenAI APIキーを設定すると実際のAI回答に切り替えられます。'
    });
  });

  it('calls OpenAI client when OpenAI API key exists', async () => {
    const calls: unknown[] = [];

    const result = await generateLlmReply('こんにちは', {
      env: { openAiApiKey: 'test-key', openAiModel: 'test-model' },
      openAiClient: async (request) => {
        calls.push(request);
        return 'OpenAIからの回答です。';
      }
    });

    expect(calls).toEqual([
      {
        apiKey: 'test-key',
        model: 'test-model',
        input: 'こんにちは'
      }
    ]);
    expect(result).toMatchObject({
      connector: 'llm',
      status: 'connected',
      message: 'OpenAIからの回答です。'
    });
  });

  it('returns error when OpenAI client throws', async () => {
    await expect(
      generateLlmReply('こんにちは', {
        env: { openAiApiKey: 'test-key' },
        openAiClient: async () => {
          throw new Error('API failed');
        }
      })
    ).resolves.toMatchObject({
      connector: 'llm',
      status: 'error',
      message: '',
      error: 'API failed'
    });
  });

  it('returns error when OpenAI client returns empty text', async () => {
    await expect(
      generateLlmReply('こんにちは', {
        env: { openAiApiKey: 'test-key' },
        openAiClient: async () => '   '
      })
    ).resolves.toMatchObject({
      connector: 'llm',
      status: 'error',
      message: '',
      error: 'OpenAI API returned an empty response.'
    });
  });
});
