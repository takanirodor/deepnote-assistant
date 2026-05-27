import { extractUrlCandidate } from './browserUrl';

export type BookmarkAddCommand =
  | {
      ok: true;
      bookmark: {
        key: string;
        label: string;
        url: string;
        aliases: string[];
      };
    }
  | {
      ok: false;
      error: 'invalid_add_format';
    };

export type BookmarkRemoveCommand =
  | {
      ok: true;
      key: string;
    }
  | {
      ok: false;
      error: 'invalid_remove_format';
    };

const addPrefixes = ['ブックマークに追加', 'bookmark add', 'サイト追加'];
const removePrefixes = ['ブックマークから削除', 'bookmark remove', 'サイト削除'];

export function parseBookmarkAddCommand(input: string): BookmarkAddCommand {
  const commandBody = stripCommandPrefix(input, addPrefixes);
  const url = extractUrlCandidate(commandBody);
  if (!url) {
    return { ok: false, error: 'invalid_add_format' };
  }

  const beforeUrl = commandBody.slice(0, commandBody.indexOf(url)).trim();
  const [key, ...labelParts] = beforeUrl.split(/\s+/).filter(Boolean);
  const label = labelParts.join(' ').trim();

  if (!key || !label) {
    return { ok: false, error: 'invalid_add_format' };
  }

  return {
    ok: true,
    bookmark: {
      key,
      label,
      url,
      aliases: [key, label]
    }
  };
}

export function parseBookmarkRemoveCommand(input: string): BookmarkRemoveCommand {
  const commandBody = stripCommandPrefix(input, removePrefixes);
  const [key] = commandBody.split(/\s+/).filter(Boolean);

  if (!key) {
    return { ok: false, error: 'invalid_remove_format' };
  }

  return {
    ok: true,
    key
  };
}

function stripCommandPrefix(input: string, prefixes: string[]): string {
  const trimmedInput = input.trim();
  const prefix = prefixes.find((candidate) =>
    trimmedInput.toLowerCase().startsWith(candidate.toLowerCase())
  );

  return prefix ? trimmedInput.slice(prefix.length).trim() : trimmedInput;
}
