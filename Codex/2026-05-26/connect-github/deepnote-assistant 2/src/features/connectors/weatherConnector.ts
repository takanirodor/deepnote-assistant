import type { ConnectorResult } from './types';

export async function getWeatherContext(_input: string): Promise<ConnectorResult> {
  return {
    connector: 'weather',
    status: 'mock',
    message: '天気取得機能はまだ未接続です。今後ここに天気情報を表示します。'
  };
}
