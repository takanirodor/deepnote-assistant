import type { ConnectorResult } from './types';
import { extractUrlCandidate, isSafeExternalUrl } from './browserUrl';
import { getBookmarks, normalizeBookmarkQuery, resolveBookmark } from './bookmarks';
import { loadBookmarks } from './bookmarkManager';

const UNSAFE_URL_MESSAGE = '安全でないURLのため開けませんでした。';
const URL_NOT_FOUND_MESSAGE = '登録済みブックマークまたはURLが見つかりませんでした。';
const OPEN_EXTERNAL_UNAVAILABLE_MESSAGE = 'URLを開くためのブラウザ連携が利用できません。';
const OPEN_EXTERNAL_FAILED_MESSAGE = 'URLを開けませんでした。';

type OpenUrlInBrowserOptions = {
  openExternalUrl?: (url: string) => Promise<unknown>;
  loadBookmarks?: () => Promise<unknown>;
};

export async function openUrlInBrowser(
  input: string,
  options: OpenUrlInBrowserOptions = {}
): Promise<ConnectorResult> {
  const directUrl = extractUrlCandidate(input);
  const bookmarkSource = directUrl ? [] : await loadBookmarkSource(options);
  const loadedBookmarks = getBookmarks(bookmarkSource);

  debugBrowserConnector('input', {
    input: sanitizeDebugInput(input),
    resolveTarget: normalizeBookmarkQuery(input)
  });
  debugBrowserConnector('loaded bookmark keys', {
    keys: loadedBookmarks.map((bookmark) => bookmark.key)
  });

  const bookmark = directUrl ? null : resolveBookmark(input, bookmarkSource);
  const url = directUrl ?? bookmark?.url ?? null;

  debugBrowserConnector('resolvedUrl', {
    resolvedUrl: url,
    resolvedDomain: url ? getSafeDomain(url) : null,
    source: bookmark ? 'bookmark' : directUrl ? 'directUrl' : null,
    bookmarkKey: bookmark?.key
  });

  if (!url) {
    return createBrowserErrorResult(URL_NOT_FOUND_MESSAGE, 'bookmark not found');
  }

  if (!isSafeExternalUrl(url)) {
    return createBrowserErrorResult(UNSAFE_URL_MESSAGE, 'unsafe URL', {
      resolvedUrl: url
    });
  }

  const openExternalUrl = options.openExternalUrl ?? globalThis.window?.jarvis?.openExternalUrl;
  const hasOpenExternalApi = typeof openExternalUrl === 'function';

  debugBrowserConnector('hasOpenExternalApi', {
    hasOpenExternalApi
  });

  if (!hasOpenExternalApi) {
    return createBrowserErrorResult(
      OPEN_EXTERNAL_UNAVAILABLE_MESSAGE,
      'openExternal API is not available',
      { resolvedUrl: url }
    );
  }

  try {
    const openExternalResult = await openExternalUrl(url);

    debugBrowserConnector('openExternal result', {
      openExternalResult: normalizeDebugValue(openExternalResult)
    });

    if (openExternalResult === false) {
      return createBrowserErrorResult(
        OPEN_EXTERNAL_FAILED_MESSAGE,
        'failed to open external URL',
        { resolvedUrl: url }
      );
    }

    return {
      connector: 'browser',
      status: 'connected',
      message: bookmark ? `${bookmark.label}をブラウザで開きます。` : 'ブラウザでURLを開きます。',
      metadata: {
        resolvedUrl: url,
        source: bookmark ? 'bookmark' : 'directUrl',
        ...(bookmark ? { bookmarkKey: bookmark.key } : {})
      }
    };
  } catch (error) {
    debugBrowserConnector('openExternal error', {
      error: error instanceof Error ? error.message : String(error)
    });

    return createBrowserErrorResult(
      OPEN_EXTERNAL_FAILED_MESSAGE,
      'failed to open external URL',
      { resolvedUrl: url }
    );
  }
}

async function loadBookmarkSource(options: OpenUrlInBrowserOptions): Promise<unknown> {
  try {
    return await (options.loadBookmarks ?? loadBookmarks)();
  } catch {
    return undefined;
  }
}

function createBrowserErrorResult(
  message: string,
  error: string,
  metadata?: Record<string, unknown>
): ConnectorResult {
  return {
    connector: 'browser',
    status: 'error',
    message,
    error,
    ...(metadata ? { metadata } : {})
  };
}

function debugBrowserConnector(label: string, details: Record<string, unknown>): void {
  if (!import.meta.env.DEV) {
    return;
  }

  console.debug(`[browserConnector] ${label}:`, details);
}

function normalizeDebugValue(value: unknown): unknown {
  if (
    value === undefined ||
    value === null ||
    typeof value === 'boolean' ||
    typeof value === 'number' ||
    typeof value === 'string'
  ) {
    return value;
  }

  return typeof value;
}

function sanitizeDebugInput(input: string): string {
  return input.replace(/https?:\/\/\S+/gi, '[url]').slice(0, 200);
}

function getSafeDomain(url: string): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}
