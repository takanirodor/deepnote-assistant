import type { ConnectorName, ConnectorStatus } from '../connectors/types';

export type AssistantStatus = 'Ready' | 'Thinking';

export type ConversationMessage = {
  role: 'user' | 'assistant';
  text: string;
  connector?: ConnectorName;
  status?: ConnectorStatus;
  error?: string;
};

export const SLOW_RESPONSE_NOTICE_DELAY_MS = 3000;

export function canSubmitPrompt(input: string, status: AssistantStatus): boolean {
  return input.trim().length > 0 && status !== 'Thinking';
}

export function shouldShowSlowResponseNotice(
  status: AssistantStatus,
  elapsedMs: number,
  delayMs = SLOW_RESPONSE_NOTICE_DELAY_MS
): boolean {
  return status === 'Thinking' && elapsedMs >= delayMs;
}

export function createCancelledAssistantMessage(): ConversationMessage {
  return {
    role: 'assistant',
    text: '回答をキャンセルしました。'
  };
}
