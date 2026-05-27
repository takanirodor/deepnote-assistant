import { describe, expect, it } from 'vitest';
import { classifyAssistantIntent } from './intentRouter';

describe('classifyAssistantIntent', () => {
  it.each([
    ['今日の予定は？', 'calendar'],
    ['カレンダーを確認して', 'calendar'],
    ['未読メールある？', 'email'],
    ['メールを確認して', 'email'],
    ['この画面を見て', 'screen'],
    ['今の画面を要約して', 'screen'],
    ['AIニュースを調べて', 'webSearch'],
    ['OpenAIについて検索して', 'webSearch'],
    ['最新ニュースを教えて', 'news'],
    ['今日の天気は？', 'weather'],
    ['東京の天気は？', 'weather'],
    ['https://example.com を開いて', 'openUrl'],
    ['このURLを開いて https://example.com', 'openUrl'],
    ['OpenAIを開いて', 'openUrl'],
    ['Notionを開いて', 'openUrl'],
    ['Notion開いて', 'openUrl'],
    ['notionを開いて', 'openUrl'],
    ['Google開いて', 'openUrl'],
    ['Googleを開いて', 'openUrl'],
    ['GitHubを開いて', 'openUrl'],
    ['GitHub開いて', 'openUrl'],
    ['Notionを開けて', 'openUrl'],
    ['何を開ける？', 'bookmarkList'],
    ['開けるサイトを教えて', 'bookmarkList'],
    ['登録済みブックマークを教えて', 'bookmarkList'],
    ['ブックマーク一覧', 'bookmarkList'],
    ['使えるサイト一覧', 'bookmarkList'],
    ['ブックマークに追加 openai OpenAI https://openai.com', 'bookmarkAdd'],
    ['bookmark add openai OpenAI https://openai.com', 'bookmarkAdd'],
    ['サイト追加 openai OpenAI https://openai.com', 'bookmarkAdd'],
    ['ブックマークから削除 openai', 'bookmarkRemove'],
    ['bookmark remove openai', 'bookmarkRemove'],
    ['サイト削除 openai', 'bookmarkRemove'],
    ['こんにちは', 'general']
  ] as const)('%s -> %s', (input, expectedIntent) => {
    expect(classifyAssistantIntent(input)).toBe(expectedIntent);
  });
});
