import { describe, expect, it } from 'vitest';
import {
  parseBookmarkAddCommand,
  parseBookmarkRemoveCommand
} from './bookmarkCommandParser';

describe('bookmarkCommandParser', () => {
  it.each([
    'ブックマークに追加 openai OpenAI https://openai.com',
    'bookmark add openai OpenAI https://openai.com',
    'サイト追加 openai OpenAI https://openai.com'
  ])('parses add command: %s', (input) => {
    expect(parseBookmarkAddCommand(input)).toEqual({
      ok: true,
      bookmark: {
        key: 'openai',
        label: 'OpenAI',
        url: 'https://openai.com',
        aliases: ['openai', 'OpenAI']
      }
    });
  });

  it('returns error for invalid add command', () => {
    expect(parseBookmarkAddCommand('ブックマークに追加 openai')).toEqual({
      ok: false,
      error: 'invalid_add_format'
    });
  });

  it.each([
    'ブックマークから削除 openai',
    'bookmark remove openai',
    'サイト削除 openai'
  ])('parses remove command: %s', (input) => {
    expect(parseBookmarkRemoveCommand(input)).toEqual({
      ok: true,
      key: 'openai'
    });
  });

  it('returns error for invalid remove command', () => {
    expect(parseBookmarkRemoveCommand('ブックマークから削除')).toEqual({
      ok: false,
      error: 'invalid_remove_format'
    });
  });
});
