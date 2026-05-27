import type { ConnectorResult } from './types';

export async function getCalendarContext(_input: string): Promise<ConnectorResult> {
  return {
    connector: 'calendar',
    status: 'mock',
    message: 'カレンダー連携はまだ未接続です。今後ここに今日の予定や次の会議情報を表示します。'
  };
}
