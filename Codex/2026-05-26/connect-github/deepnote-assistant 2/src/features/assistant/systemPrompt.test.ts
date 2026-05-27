import { describe, expect, it } from 'vitest';
import {
  formatJarvisUserPrompt,
  getJarvisSystemPrompt,
  JARVIS_SYSTEM_PROMPT
} from './systemPrompt';

describe('systemPrompt', () => {
  it('provides a non-empty Jarvis system prompt', () => {
    expect(getJarvisSystemPrompt()).toBe(JARVIS_SYSTEM_PROMPT);
    expect(getJarvisSystemPrompt().trim().length).toBeGreaterThan(0);
  });

  it('includes Jarvis assistant behavior guidance', () => {
    expect(getJarvisSystemPrompt()).toContain('Jarvis Assistant');
    expect(getJarvisSystemPrompt()).toContain('PC作業を補助');
    expect(getJarvisSystemPrompt()).toContain('見えているふりをしない');
  });

  it('requires Japanese responses', () => {
    expect(getJarvisSystemPrompt()).toContain('日本語で回答する');
  });

  it('requires short and practical responses', () => {
    expect(getJarvisSystemPrompt()).toContain('短く');
    expect(getJarvisSystemPrompt()).toContain('実用的');
  });

  it('prevents pretending to see unavailable screen, email, or calendar data', () => {
    const prompt = getJarvisSystemPrompt();

    expect(prompt).toContain('画面');
    expect(prompt).toContain('メール');
    expect(prompt).toContain('カレンダー');
    expect(prompt).toContain('見えているふりをしない');
  });

  it('requires saying when an operation cannot be done', () => {
    expect(getJarvisSystemPrompt()).toContain('できない操作はできないと言う');
  });

  it('prevents excessive Jarvis roleplay', () => {
    expect(getJarvisSystemPrompt()).toContain('演技しすぎない');
  });

  it('formats user input for the OpenAI request', () => {
    expect(formatJarvisUserPrompt('  こんにちは  ')).toBe('ユーザーの質問:\nこんにちは');
  });
});
