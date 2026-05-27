import { describe, expect, it } from 'vitest';
import {
  createSafeAssistantReplyResult,
  generateAssistantReply,
  generateAssistantReplyResult
} from './assistantService';

const safeConnectorErrorMessage =
  '現在、この機能の取得中に問題が発生しました。少し時間を置いて再度お試しください。';

describe('assistantService', () => {
  it('returns calendar disconnected message for calendar intent', async () => {
    await expect(generateAssistantReply('今日の予定は？')).resolves.toBe(
      'カレンダー連携はまだ未接続です。今後ここに今日の予定や次の会議情報を表示します。'
    );
  });

  it('returns email disconnected message for email intent', async () => {
    await expect(generateAssistantReply('未読メールある？')).resolves.toBe(
      'メール連携はまだ未接続です。今後ここに未読メールや重要メールを表示します。'
    );
  });

  it('returns screen disconnected message for screen intent', async () => {
    await expect(generateAssistantReply('この画面を見て')).resolves.toBe(
      '画面認識はまだ未接続です。今後ここに現在の画面内容の要約や助言を表示します。'
    );
  });

  it('returns web search disconnected message for webSearch intent', async () => {
    await expect(generateAssistantReply('OpenAIについて検索して')).resolves.toBe(
      'Web検索機能はモック応答です。WEB_SEARCH_API_KEYを設定すると検索結果を取得できます。'
    );
  });

  it('returns news disconnected message for news intent', async () => {
    await expect(generateAssistantReply('最新ニュースを教えて')).resolves.toBe(
      'ニュース取得機能はまだ未接続です。今後ここに最新ニュースを表示します。'
    );
  });

  it('returns weather disconnected message for weather intent', async () => {
    await expect(generateAssistantReply('今日の天気は？')).resolves.toBe(
      '天気取得機能はまだ未接続です。今後ここに天気情報を表示します。'
    );
  });

  it('returns browser connected message for openUrl intent when browser bridge succeeds', async () => {
    await expect(
      generateAssistantReply('https://example.com を開いて', {
        openUrl: async () => ({
          connector: 'browser',
          status: 'connected',
          message: 'ブラウザでURLを開きます。'
        })
      })
    ).resolves.toBe(
      'ブラウザでURLを開きます。'
    );
  });

  it('returns browser connected message for bookmark openUrl intent', async () => {
    await expect(
      generateAssistantReply('OpenAIを開いて', {
        openUrl: async () => ({
          connector: 'browser',
          status: 'connected',
          message: 'OpenAIをブラウザで開きます。'
        })
      })
    ).resolves.toBe(
      'OpenAIをブラウザで開きます。'
    );
  });

  it('returns bookmark list for bookmarkList intent', async () => {
    await expect(generateAssistantReply('ブックマーク一覧')).resolves.toBe(
      '現在開けるサイトは、OpenAI、ChatGPT、Google、GitHub、Gmail、Google Calendar、YouTube、X です。'
    );
  });

  it('routes bookmarkAdd through default connector without passing request options as manager', async () => {
    await expect(
      generateAssistantReplyResult(
        'ブックマークに追加 notion Notion https://notion.so',
        {},
        { signal: new AbortController().signal }
      )
    ).resolves.toMatchObject({
      message: 'Notionをブックマークに追加しました。',
      connectorResult: {
        connector: 'bookmark',
        status: 'connected',
        message: 'Notionをブックマークに追加しました。'
      }
    });
  });

  it('routes bookmarkRemove through default connector without passing request options as manager', async () => {
    await expect(
      generateAssistantReplyResult(
        'ブックマークから削除 notion',
        {},
        { signal: new AbortController().signal }
      )
    ).resolves.toMatchObject({
      message: 'notionをブックマークから削除しました。',
      connectorResult: {
        connector: 'bookmark',
        status: 'connected',
        message: 'notionをブックマークから削除しました。'
      }
    });
  });

  it('returns llm mock response for general intent', async () => {
    await expect(
      generateAssistantReply('こんにちは', {
        general: async () => ({
          connector: 'llm',
          status: 'mock',
          message: '現在はモック応答です。OpenAI APIキーを設定すると実際のAI回答に切り替えられます。'
        })
      })
    ).resolves.toBe(
      '現在はモック応答です。OpenAI APIキーを設定すると実際のAI回答に切り替えられます。'
    );
  });

  it('returns connectorResult in detailed reply result', async () => {
    const result = await generateAssistantReplyResult('今日の予定は？');

    expect(result.message).toBe(
      'カレンダー連携はまだ未接続です。今後ここに今日の予定や次の会議情報を表示します。'
    );
    expect(result.connectorResult).toEqual({
      connector: 'calendar',
      status: 'mock',
      message: 'カレンダー連携はまだ未接続です。今後ここに今日の予定や次の会議情報を表示します。'
    });
  });

  it('keeps connector-provided safe error message when connectorResult has error status', () => {
    const result = createSafeAssistantReplyResult({
      connector: 'calendar',
      status: 'error',
      message: 'カレンダーを確認できませんでした。',
      error: 'API unavailable'
    });

    expect(result.message).toBe('カレンダーを確認できませんでした。');
    expect(result.connectorResult).toEqual({
      connector: 'calendar',
      status: 'error',
      message: 'カレンダーを確認できませんでした。',
      error: 'API unavailable'
    });
  });

  it('does not return empty UI message when connectorResult message is empty', () => {
    const result = createSafeAssistantReplyResult({
      connector: 'email',
      status: 'mock',
      message: ''
    });

    expect(result.message).toBe(safeConnectorErrorMessage);
    expect(result.connectorResult.message).toBe(safeConnectorErrorMessage);
  });

  it('does not reject generateAssistantReplyResult when connector throws', async () => {
    await expect(
      generateAssistantReplyResult('今日の予定は？', {
        calendar: async () => {
          throw new Error('Calendar API failed');
        }
      })
    ).resolves.toMatchObject({
      message: safeConnectorErrorMessage,
      connectorResult: {
        connector: 'calendar',
        status: 'error',
        message: safeConnectorErrorMessage,
        error: 'Calendar API failed'
      }
    });
  });

  it('does not reject generateAssistantReply when connector throws', async () => {
    await expect(
      generateAssistantReply('今日の予定は？', {
        calendar: async () => {
          throw new Error('Calendar API failed');
        }
      })
    ).resolves.toBe(safeConnectorErrorMessage);
  });

  it('uses LLM connector only for general intent', async () => {
    const calls: string[] = [];

    await generateAssistantReplyResult('こんにちは', {
      general: async (input) => {
        calls.push(`general:${input}`);
        return {
          connector: 'llm',
          status: 'connected',
          message: 'general reply'
        };
      }
    });

    expect(calls).toEqual(['general:こんにちは']);
  });

  it.each([
    ['今日の予定は？', 'calendar', 'calendar reply'],
    ['未読メールある？', 'email', 'email reply'],
    ['この画面を見て', 'screen', 'screen reply'],
    ['OpenAIについて検索して', 'webSearch', 'webSearch reply'],
    ['最新ニュースを教えて', 'news', 'news reply'],
    ['今日の天気は？', 'weather', 'weather reply'],
    ['https://example.com を開いて', 'browser', 'browser reply'],
    ['Notionを開いて', 'browser', 'browser reply'],
    ['Notion開いて', 'browser', 'browser reply'],
    ['notionを開いて', 'browser', 'browser reply'],
    ['Googleを開いて', 'browser', 'browser reply'],
    ['GitHub開いて', 'browser', 'browser reply'],
    ['ブックマーク一覧', 'bookmark', 'bookmark reply'],
    ['ブックマークに追加 docs Docs https://docs.example.com', 'bookmark', 'bookmark add reply'],
    ['ブックマークから削除 docs', 'bookmark', 'bookmark remove reply']
  ] as const)('does not use LLM connector for %s', async (input, expectedConnector, expectedMessage) => {
    const calls: string[] = [];

    const result = await generateAssistantReplyResult(input, {
      calendar: async (input) => {
        calls.push(`calendar:${input}`);
        return {
          connector: 'calendar',
          status: 'mock',
          message: 'calendar reply'
        };
      },
      email: async (input) => {
        calls.push(`email:${input}`);
        return {
          connector: 'email',
          status: 'mock',
          message: 'email reply'
        };
      },
      screen: async (input) => {
        calls.push(`screen:${input}`);
        return {
          connector: 'screen',
          status: 'mock',
          message: 'screen reply'
        };
      },
      webSearch: async (input) => {
        calls.push(`webSearch:${input}`);
        return {
          connector: 'webSearch',
          status: 'mock',
          message: 'webSearch reply'
        };
      },
      news: async (input) => {
        calls.push(`news:${input}`);
        return {
          connector: 'news',
          status: 'mock',
          message: 'news reply'
        };
      },
      weather: async (input) => {
        calls.push(`weather:${input}`);
        return {
          connector: 'weather',
          status: 'mock',
          message: 'weather reply'
        };
      },
      openUrl: async (input) => {
        calls.push(`browser:${input}`);
        return {
          connector: 'browser',
          status: 'mock',
          message: 'browser reply'
        };
      },
      bookmarkList: async (input) => {
        calls.push(`bookmark:${input}`);
        return {
          connector: 'bookmark',
          status: 'connected',
          message: 'bookmark reply'
        };
      },
      bookmarkAdd: async (input) => {
        calls.push(`bookmark:${input}`);
        return {
          connector: 'bookmark',
          status: 'connected',
          message: 'bookmark add reply'
        };
      },
      bookmarkRemove: async (input) => {
        calls.push(`bookmark:${input}`);
        return {
          connector: 'bookmark',
          status: 'connected',
          message: 'bookmark remove reply'
        };
      },
      general: async (input) => {
        calls.push(`general:${input}`);
        return {
          connector: 'llm',
          status: 'connected',
          message: 'general reply'
        };
      }
    });

    expect(result.message).toBe(expectedMessage);
    expect(result.connectorResult.connector).toBe(expectedConnector);
    expect(calls).toEqual([`${expectedConnector}:${input}`]);
  });
});
