import type { ConnectorResult } from './types';

export async function getScreenContext(_input: string): Promise<ConnectorResult> {
  return {
    connector: 'screen',
    status: 'mock',
    message: '画面認識はまだ未接続です。今後ここに現在の画面内容の要約や助言を表示します。'
  };
}
