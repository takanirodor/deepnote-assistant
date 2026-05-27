import { isSafeExternalUrl } from '../src/features/connectors/browserUrl';

type OpenExternal = (url: string) => Promise<unknown>;

export async function handleOpenUrlRequest(
  request: { url?: unknown },
  openExternal: OpenExternal
): Promise<unknown> {
  const url = typeof request.url === 'string' ? request.url : '';

  if (!isSafeExternalUrl(url)) {
    throw new Error('Unsafe external URL was blocked.');
  }

  return openExternal(url);
}
