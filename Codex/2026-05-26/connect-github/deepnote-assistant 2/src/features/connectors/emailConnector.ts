import type { ConnectorResult } from './types';

export async function getEmailContext(_input: string): Promise<ConnectorResult> {
  return {
    connector: 'email',
    status: 'mock',
    message: 'メール連携はまだ未接続です。今後ここに未読メールや重要メールを表示します。'
  };
}
