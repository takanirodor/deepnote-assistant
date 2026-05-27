import { getCalendarContext } from '../connectors/calendarConnector';
import { openUrlInBrowser } from '../connectors/browserConnector';
import {
  addBookmarkFromCommand,
  removeBookmarkFromCommand
} from '../connectors/bookmarkCommandConnector';
import { getBookmarkList } from '../connectors/bookmarkConnector';
import { getEmailContext } from '../connectors/emailConnector';
import { generateLlmReply } from '../connectors/llmConnector';
import { getNewsContext } from '../connectors/newsConnector';
import { getScreenContext } from '../connectors/screenContextConnector';
import type { ConnectorName, ConnectorResult } from '../connectors/types';
import { getWeatherContext } from '../connectors/weatherConnector';
import { getWebSearchContext } from '../connectors/webSearchConnector';
import { classifyAssistantIntent, type AssistantIntent } from './intentRouter';
import type { AssistantReplyResult } from './types';

const SAFE_CONNECTOR_ERROR_MESSAGE =
  '現在、この機能の取得中に問題が発生しました。少し時間を置いて再度お試しください。';

export type AssistantRequestOptions = {
  signal?: AbortSignal;
};

type AssistantConnector = (
  input: string,
  options?: AssistantRequestOptions
) => Promise<ConnectorResult>;

type AssistantConnectorMap = Record<AssistantIntent, AssistantConnector>;

const defaultConnectors: AssistantConnectorMap = {
  calendar: getCalendarContext,
  email: getEmailContext,
  screen: getScreenContext,
  webSearch: getWebSearchContext,
  news: getNewsContext,
  weather: getWeatherContext,
  openUrl: openUrlInBrowser,
  bookmarkList: getBookmarkList,
  bookmarkAdd: (input) => addBookmarkFromCommand(input),
  bookmarkRemove: (input) => removeBookmarkFromCommand(input),
  general: generateLlmReply
};

const connectorNamesByIntent: Record<AssistantIntent, ConnectorName> = {
  calendar: 'calendar',
  email: 'email',
  screen: 'screen',
  webSearch: 'webSearch',
  news: 'news',
  weather: 'weather',
  openUrl: 'browser',
  bookmarkList: 'bookmark',
  bookmarkAdd: 'bookmark',
  bookmarkRemove: 'bookmark',
  general: 'llm'
};

export async function generateAssistantReply(
  input: string,
  connectors: Partial<AssistantConnectorMap> = {},
  options: AssistantRequestOptions = {}
): Promise<string> {
  const result = await generateAssistantReplyResult(input, connectors, options);
  return result.message;
}

export async function generateAssistantReplyResult(
  input: string,
  connectors: Partial<AssistantConnectorMap> = {},
  options: AssistantRequestOptions = {}
): Promise<AssistantReplyResult> {
  const intent = classifyAssistantIntent(input);
  logAssistantIntent(input, intent);
  const connector = connectors[intent] ?? defaultConnectors[intent];

  try {
    const connectorResult = await connector(input, options);
    return createSafeAssistantReplyResult(connectorResult);
  } catch (error) {
    logAssistantConnectorError(intent, error);

    return createSafeAssistantReplyResult({
      connector: connectorNamesByIntent[intent],
      status: 'error',
      message: '',
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

export function createSafeAssistantReplyResult(
  connectorResult: ConnectorResult
): AssistantReplyResult {
  if (connectorResult.message.trim().length === 0) {
    return {
      message: SAFE_CONNECTOR_ERROR_MESSAGE,
      connectorResult: {
        ...connectorResult,
        message: SAFE_CONNECTOR_ERROR_MESSAGE
      }
    };
  }

  return {
    message: connectorResult.message,
    connectorResult
  };
}

function logAssistantIntent(input: string, intent: AssistantIntent): void {
  if (!import.meta.env.DEV) {
    return;
  }

  console.debug('[assistantService] input:', sanitizeDebugInput(input));
  console.debug('[assistantService] intent:', intent);
}

function logAssistantConnectorError(intent: AssistantIntent, error: unknown): void {
  if (!import.meta.env.DEV) {
    return;
  }

  const message = error instanceof Error ? error.message : String(error);
  console.error('[Jarvis Assistant] Connector failed', {
    intent,
    message
  });
}

function sanitizeDebugInput(input: string): string {
  return input.replace(/https?:\/\/\S+/gi, '[url]').slice(0, 200);
}
