import bookmarkConfig from './bookmarks.json';
import { isSafeExternalUrl } from './browserUrl';

export interface Bookmark {
  key: string;
  label: string;
  url: string;
  aliases: string[];
}

export type BookmarkValidationError =
  | 'entry_not_object'
  | 'key_required'
  | 'label_required'
  | 'url_required'
  | 'url_unsafe'
  | 'aliases_required';

export type BookmarkValidationResult =
  | {
      valid: true;
      bookmark: Bookmark;
    }
  | {
      valid: false;
      errors: BookmarkValidationError[];
    };

export type BookmarkResolution = {
  key: string;
  label: string;
  url: string;
};

export function getBookmarks(source: unknown = bookmarkConfig): Bookmark[] {
  if (!Array.isArray(source)) {
    return [];
  }

  const usedKeys = new Set<string>();
  const usedAliases = new Set<string>();
  const bookmarks: Bookmark[] = [];

  for (const entry of source) {
    const validation = validateBookmarkEntry(entry);
    if (!validation.valid) {
      continue;
    }

    if (usedKeys.has(validation.bookmark.key)) {
      continue;
    }

    const aliases = validation.bookmark.aliases.filter((alias) => {
      const normalizedAlias = normalizeBookmarkQuery(alias);
      if (usedAliases.has(normalizedAlias)) {
        return false;
      }

      usedAliases.add(normalizedAlias);
      return true;
    });

    if (aliases.length === 0) {
      continue;
    }

    usedKeys.add(validation.bookmark.key);
    bookmarks.push({
      ...validation.bookmark,
      aliases
    });
  }

  return bookmarks;
}

export function getBookmarkLabels(): string[] {
  return getBookmarks().map((bookmark) => bookmark.label);
}

export function resolveBookmark(
  input: string,
  source: unknown = bookmarkConfig
): BookmarkResolution | null {
  const normalizedInput = normalizeBookmarkQuery(input);

  const bookmark = getBookmarks(source).find((candidate) =>
    [candidate.key, candidate.label, ...candidate.aliases].some((term) =>
      matchesBookmarkAlias(normalizedInput, term)
    )
  );

  if (!bookmark) {
    return null;
  }

  return {
    key: bookmark.key,
    label: bookmark.label,
    url: bookmark.url
  };
}

export function resolveBookmarkUrl(input: string): string | null {
  return resolveBookmark(input)?.url ?? null;
}

export function validateBookmarkEntry(value: unknown): BookmarkValidationResult {
  if (!isRecord(value)) {
    return {
      valid: false,
      errors: ['entry_not_object']
    };
  }

  const key = typeof value.key === 'string' ? value.key.trim() : '';
  const label = typeof value.label === 'string' ? value.label.trim() : '';
  const url = typeof value.url === 'string' ? value.url.trim() : '';
  const aliases = Array.isArray(value.aliases)
    ? value.aliases
        .filter((alias): alias is string => typeof alias === 'string')
        .map((alias) => alias.trim())
        .filter((alias) => alias.length > 0)
    : [];
  const errors: BookmarkValidationError[] = [];

  if (!key) {
    errors.push('key_required');
  }

  if (!label) {
    errors.push('label_required');
  }

  if (!url) {
    errors.push('url_required');
  } else if (!isSafeExternalUrl(url)) {
    errors.push('url_unsafe');
  }

  if (!Array.isArray(value.aliases) || aliases.length === 0) {
    errors.push('aliases_required');
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors
    };
  }

  return {
    valid: true,
    bookmark: {
      key,
      label,
      url,
      aliases: dedupeAliases(aliases)
    }
  };
}

function matchesBookmarkAlias(normalizedInput: string, alias: string): boolean {
  const normalizedAlias = normalizeBookmarkQuery(alias);

  if (normalizedAlias.length === 1) {
    return normalizedInput === normalizedAlias;
  }

  return normalizedInput.includes(normalizedAlias);
}

export function normalizeBookmarkQuery(value: string): string {
  return value
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[　をにへで開いて開く]/g, '');
}

function dedupeAliases(aliases: string[]): string[] {
  const usedAliases = new Set<string>();
  const result: string[] = [];

  for (const alias of aliases) {
    const normalizedAlias = normalizeBookmarkQuery(alias);
    if (usedAliases.has(normalizedAlias)) {
      continue;
    }

    usedAliases.add(normalizedAlias);
    result.push(alias);
  }

  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
