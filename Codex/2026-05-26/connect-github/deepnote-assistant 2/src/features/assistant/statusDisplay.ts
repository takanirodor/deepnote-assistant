import type { ConnectorName, ConnectorStatus } from '../connectors/types';

export function getStatusBadgeLabel(
  connector: ConnectorName,
  status: ConnectorStatus
): string {
  return `${connector} / ${status}`;
}

export function getStatusBadgeClassName(status: ConnectorStatus): string {
  return `message-meta ${status}`;
}
