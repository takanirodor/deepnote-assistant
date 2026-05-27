import { describe, expect, it } from 'vitest';
import { formatJarvisUserPrompt, getJarvisSystemPrompt } from '../assistant/systemPrompt';
import { createOpenAiResponse } from './openAiClient';

describe('createOpenAiResponse', () => {
  it('returns output_text from OpenAI response body', async () => {
    const result = await createOpenAiResponse(
      {
        apiKey: 'test-key',
        model: 'test-model',
        input: 'こんにちは'
      },
      async (_url, init) => {
        expect(init.headers.Authorization).toBe('Bearer test-key');
        expect(JSON.parse(init.body)).toMatchObject({
          model: 'test-model',
          instructions: getJarvisSystemPrompt(),
          input: formatJarvisUserPrompt('こんにちは')
        });
        expect(JSON.parse(init.body).instructions.length).toBeGreaterThan(0);

        return {
          ok: true,
          status: 200,
          statusText: 'OK',
          json: async () => ({ output_text: '回答です。' })
        };
      }
    );

    expect(result).toBe('回答です。');
  });

  it('includes Jarvis system prompt in OpenAI API request', async () => {
    await createOpenAiResponse(
      {
        apiKey: 'test-key',
        model: 'test-model',
        input: '次に何をすべき？'
      },
      async (_url, init) => {
        const body = JSON.parse(init.body);

        expect(body.instructions).toBe(getJarvisSystemPrompt());
        expect(body.instructions).toContain('JARVIS風');
        expect(body.input).toBe('ユーザーの質問:\n次に何をすべき？');

        return {
          ok: true,
          status: 200,
          statusText: 'OK',
          json: async () => ({ output_text: '次の作業を確認しましょう。' })
        };
      }
    );
  });

  it('does not call OpenAI API when user input is empty', async () => {
    const calls: unknown[] = [];

    await expect(
      createOpenAiResponse(
        {
          apiKey: 'test-key',
          model: 'test-model',
          input: '   '
        },
        async (url, init) => {
          calls.push({ url, init });
          return {
            ok: true,
            status: 200,
            statusText: 'OK',
            json: async () => ({ output_text: 'should not happen' })
          };
        }
      )
    ).rejects.toThrow('OpenAI API input is empty.');

    expect(calls).toEqual([]);
  });

  it('throws when OpenAI response is not ok', async () => {
    await expect(
      createOpenAiResponse(
        {
          apiKey: 'test-key',
          model: 'test-model',
          input: 'こんにちは'
        },
        async () => ({
          ok: false,
          status: 401,
          statusText: 'Unauthorized',
          json: async () => ({ error: { message: 'Invalid API key' } })
        })
      )
    ).rejects.toThrow('Invalid API key');
  });

  it('throws when OpenAI response text is empty', async () => {
    await expect(
      createOpenAiResponse(
        {
          apiKey: 'test-key',
          model: 'test-model',
          input: 'こんにちは'
        },
        async () => ({
          ok: true,
          status: 200,
          statusText: 'OK',
          json: async () => ({ output_text: '' })
        })
      )
    ).rejects.toThrow('OpenAI API returned an empty response.');
  });
});
