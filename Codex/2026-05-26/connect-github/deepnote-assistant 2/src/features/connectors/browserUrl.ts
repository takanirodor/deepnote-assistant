const urlCandidatePattern = /[a-z][a-z0-9+.-]*:[^\s]+/i;
const trailingPunctuationPattern = /[)\]}>。、，．,]+$/;

export function extractUrlCandidate(input: string): string | null {
  const match = input.match(urlCandidatePattern);
  if (!match) {
    return null;
  }

  return match[0].replace(trailingPunctuationPattern, '');
}

export function isSafeExternalUrl(url: string): boolean {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:';
  } catch {
    return false;
  }
}
