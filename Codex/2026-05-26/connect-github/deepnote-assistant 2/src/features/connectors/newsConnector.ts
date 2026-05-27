import type { ConnectorResult } from './types';

export async function getNewsContext(_input: string): Promise<ConnectorResult> {
  return {
    connector: 'news',
    status: 'mock',
    message: 'ニュース取得機能はまだ未接続です。今後ここに最新ニュースを表示します。'
  };
}
