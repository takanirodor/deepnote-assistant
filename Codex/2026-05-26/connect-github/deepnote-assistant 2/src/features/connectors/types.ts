export type ConnectorStatus = 'mock' | 'connected' | 'error';

export type ConnectorName =
  | 'calendar'
  | 'email'
  | 'screen'
  | 'webSearch'
  | 'news'
  | 'weather'
  | 'browser'
  | 'bookmark'
  | 'llm';

export interface ConnectorResult {
  connector: ConnectorName;
  status: ConnectorStatus;
  message: string;
  error?: string;
  sources?: unknown[];
  metadata?: Record<string, unknown>;
}
