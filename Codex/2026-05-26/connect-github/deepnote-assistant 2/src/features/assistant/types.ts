import type { ConnectorResult } from '../connectors/types';

export interface AssistantReplyResult {
  message: string;
  connectorResult: ConnectorResult;
}
