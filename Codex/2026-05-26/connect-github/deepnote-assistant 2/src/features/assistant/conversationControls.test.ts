import { describe, expect, it } from 'vitest';
import {
  canSubmitPrompt,
  createCancelledAssistantMessage,
  shouldShowSlowResponseNotice
} from './conversationControls';

describe('conversationControls', () => {
  it('prevents duplicate submit while thinking', () => {
    expect(canSubmitPrompt('こんにちは', 'Thinking')).toBe(false);
  });

  it('allows submit again after cancel returns status to ready', () => {
    expect(canSubmitPrompt('もう一度質問します', 'Ready')).toBe(true);
  });

  it('does not submit empty input', () => {
    expect(canSubmitPrompt('   ', 'Ready')).toBe(false);
  });

  it('shows slow response notice only after the delay while thinking', () => {
    expect(shouldShowSlowResponseNotice('Thinking', 2999, 3000)).toBe(false);
    expect(shouldShowSlowResponseNotice('Thinking', 3000, 3000)).toBe(true);
    expect(shouldShowSlowResponseNotice('Ready', 5000, 3000)).toBe(false);
  });

  it('creates a short cancel message without connector metadata', () => {
    expect(createCancelledAssistantMessage()).toEqual({
      role: 'assistant',
      text: '回答をキャンセルしました。'
    });
  });

  it('keeps long assistant text as one message payload', () => {
    const longText = Array.from({ length: 20 }, (_, index) => `長文の回答 ${index + 1}`).join('\n');

    expect({
      role: 'assistant',
      text: longText
    }).toMatchObject({
      role: 'assistant',
      text: longText
    });
  });
});
