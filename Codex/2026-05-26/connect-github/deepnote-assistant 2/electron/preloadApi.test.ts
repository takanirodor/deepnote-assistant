import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('preload API surface', () => {
  it('exposes bookmark IPC helpers without exposing fs directly', () => {
    const preloadSource = fs.readFileSync(path.join(__dirname, 'preload.ts'), 'utf8');

    expect(preloadSource).toContain('bookmarks:');
    expect(preloadSource).toContain('jarvis:bookmarks:read');
    expect(preloadSource).toContain('jarvis:bookmarks:write');
    expect(preloadSource).toContain('webSearch:');
    expect(preloadSource).toContain('searchWeb:');
    expect(preloadSource).toContain('jarvis:web-search');
    expect(preloadSource).not.toContain("from 'node:fs");
    expect(preloadSource).not.toContain("from 'fs");
  });

  it('exposes openExternalUrl with the same name used by browserConnector', () => {
    const preloadSource = fs.readFileSync(path.join(__dirname, 'preload.ts'), 'utf8');
    const browserConnectorSource = fs.readFileSync(
      path.join(__dirname, '../src/features/connectors/browserConnector.ts'),
      'utf8'
    );

    expect(preloadSource).toContain('openExternalUrl:');
    expect(preloadSource).toContain('jarvis:open-url');
    expect(browserConnectorSource).toContain('jarvis?.openExternalUrl');
  });
});
