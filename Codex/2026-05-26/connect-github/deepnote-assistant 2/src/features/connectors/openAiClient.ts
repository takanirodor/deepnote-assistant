import { formatJarvisUserPrompt, getJarvisSystemPrompt } from '../assistant/systemPrompt';

export type OpenAiResponseRequest = {
  apiKey?: string;
  model: string;
  input: string;
  signal?: AbortSignal;
};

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

type OpenAiResponseBody = {
  output_text?: unknown;
  output?: unknown;
  error?: {
    message?: unknown;
  };
};

const OPENAI_RESPONSES_URL = 'https://api.openai.com/v1/responses';

export async function createOpenAiResponse(
  request: OpenAiResponseRequest,
  fetcher: FetchLike = fetch
): Promise<string> {
  throwIfAborted(request.signal);

  if (!request.input.trim()) {
    throw new Error('OpenAI API input is empty.');
  }

  if (!request.apiKey?.trim()) {
    const bridgedResponse = await requestOpenAiResponseFromHost(request.input, request.model);
    throwIfAborted(request.signal);

    if (!bridgedResponse.trim()) {
      throw new Error('OpenAI API returned an empty response.');
    }

    return bridgedResponse;
  }

  const response = await fetcher(OPENAI_RESPONSES_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${request.apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: request.model,
      instructions: getJarvisSystemPrompt(),
      input: formatJarvisUserPrompt(request.input)
    }),
    signal: request.signal
  });

  const body = (await response.json()) as OpenAiResponseBody;

  if (!response.ok) {
    const errorMessage =
      typeof body.error?.message === 'string'
        ? body.error.message
        : `OpenAI API request failed: ${response.status} ${response.statusText}`;
    throw new Error(errorMessage);
  }

  const text = extractOpenAiOutputText(body);
  if (!text) {
    throw new Error('OpenAI API returned an empty response.');
  }

  return text;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new Error('Request was aborted.');
  }
}

async function requestOpenAiResponseFromHost(input: string, model: string): Promise<string> {
  const jarvis = globalThis.window?.jarvis;

  if (!jarvis?.generateOpenAiResponse) {
    throw new Error('OpenAI host bridge is not available.');
  }

  return jarvis.generateOpenAiResponse(input, model);
}

function extractOpenAiOutputText(body: OpenAiResponseBody): string {
  if (typeof body.output_text === 'string') {
    return body.output_text.trim();
  }

  if (!Array.isArray(body.output)) {
    return '';
  }

  const textParts = body.output.flatMap((item) => {
    if (!isRecord(item) || !Array.isArray(item.content)) {
      return [];
    }

    return item.content.flatMap((contentItem) => {
      if (!isRecord(contentItem)) {
        return [];
      }

      if (typeof contentItem.text === 'string') {
        return [contentItem.text];
      }

      return [];
    });
  });

  return textParts.join('\n').trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
