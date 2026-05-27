import { describe, expect, it } from 'vitest';
import { getStatusBadgeClassName, getStatusBadgeLabel } from './statusDisplay';

describe('statusDisplay', () => {
  it('returns mock label', () => {
    expect(getStatusBadgeLabel('llm', 'mock')).toBe('llm / mock');
  });

  it.each([
    ['webSearch', 'webSearch / mock'],
    ['news', 'news / mock'],
    ['weather', 'weather / mock'],
    ['browser', 'browser / mock'],
    ['bookmark', 'bookmark / connected']
  ] as const)('returns web connector mock label for %s', (connector, expectedLabel) => {
    const status = connector === 'bookmark' ? 'connected' : 'mock';

    expect(getStatusBadgeLabel(connector, status)).toBe(expectedLabel);
  });

  it('returns connected label', () => {
    expect(getStatusBadgeLabel('calendar', 'connected')).toBe('calendar / connected');
  });

  it('returns error label', () => {
    expect(getStatusBadgeLabel('email', 'error')).toBe('email / error');
  });

  it.each([
    ['mock', 'message-meta mock'],
    ['connected', 'message-meta connected'],
    ['error', 'message-meta error']
  ] as const)('returns className for %s', (status, expectedClassName) => {
    expect(getStatusBadgeClassName(status)).toBe(expectedClassName);
  });
});
