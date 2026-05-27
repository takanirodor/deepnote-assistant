import { describe, expect, it } from 'vitest';
import {
  getOpenAiModel,
  getWebSearchProvider,
  hasOpenAiApiKey,
  hasWebSearchApiKey
} from './env';

describe('env', () => {
  it('detects missing OpenAI API key', () => {
    expect(hasOpenAiApiKey({ openAiApiKey: '' })).toBe(false);
  });

  it('detects configured OpenAI API key', () => {
    expect(hasOpenAiApiKey({ openAiApiKey: 'test-key' })).toBe(true);
  });

  it('detects configured OpenAI API key by renderer flag', () => {
    expect(hasOpenAiApiKey({ hasOpenAiApiKey: true })).toBe(true);
  });

  it('returns default OpenAI model when missing', () => {
    expect(getOpenAiModel({})).toBe('gpt-4.1-mini');
  });

  it('returns configured OpenAI model', () => {
    expect(getOpenAiModel({ openAiModel: 'custom-model' })).toBe('custom-model');
  });

  it('detects missing web search API key', () => {
    expect(hasWebSearchApiKey({ webSearchApiKey: '' })).toBe(false);
  });

  it('detects configured web search API key', () => {
    expect(hasWebSearchApiKey({ webSearchApiKey: 'test-key' })).toBe(true);
  });

  it('detects configured web search API key by renderer flag', () => {
    expect(hasWebSearchApiKey({ hasWebSearchApiKey: true })).toBe(true);
  });

  it('returns tavily as the default web search provider', () => {
    expect(getWebSearchProvider({})).toBe('tavily');
  });
});
