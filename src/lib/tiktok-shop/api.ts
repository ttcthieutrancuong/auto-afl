import { decryptSecret } from '@/lib/tiktok-shop/crypto';
import { getTikTokShopOAuthConfig } from '@/lib/tiktok-shop/config';
import {
  buildTikTokShopSignature,
  refreshSellerToken,
} from '@/lib/tiktok-shop/oauth';
import { prisma } from '@/lib/db/prisma';

type TikTokShopRequest = {
  organizationId: string;
  shopConnectionId: string;
  path: string;
  method?: 'GET' | 'POST';
  query?: Record<string, string | undefined>;
  body?: unknown;
};

export class TikTokShopApiError extends Error {
  constructor(
    message: string,
    readonly code?: number,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'TikTokShopApiError';
  }
}

async function getAccessToken(
  organizationId: string,
  shopConnectionId: string,
) {
  const connection = await prisma.shopConnection.findFirst({
    where: { id: shopConnectionId, organizationId },
    include: { credential: true },
  });

  if (!connection?.credential) {
    throw new TikTokShopApiError('TikTok Shop credentials are not available.');
  }

  if (
    connection.tokenExpiresAt &&
    connection.tokenExpiresAt.getTime() > Date.now() + 60_000
  ) {
    return {
      accessToken: decryptSecret(connection.credential.encryptedAccessToken),
      shopCipher: connection.shopCipher,
    };
  }

  await refreshSellerToken(shopConnectionId, organizationId);
  const refreshed = await prisma.shopConnection.findFirst({
    where: { id: shopConnectionId, organizationId },
    include: { credential: true },
  });

  if (!refreshed?.credential) {
    throw new TikTokShopApiError(
      'TikTok Shop token refresh did not return credentials.',
    );
  }

  return {
    accessToken: decryptSecret(refreshed.credential.encryptedAccessToken),
    shopCipher: refreshed.shopCipher,
  };
}

function serializeBody(body: unknown): string {
  return body === undefined ? '' : JSON.stringify(body);
}

export async function callTikTokShopApi<T>(
  input: TikTokShopRequest,
): Promise<T> {
  const config = getTikTokShopOAuthConfig();
  const { accessToken, shopCipher } = await getAccessToken(
    input.organizationId,
    input.shopConnectionId,
  );
  const query: Record<string, string> = {
    app_key: config.appKey,
    timestamp: String(Math.floor(Date.now() / 1000)),
    ...(shopCipher ? { shop_cipher: shopCipher } : {}),
  };

  for (const [key, value] of Object.entries(input.query || {})) {
    if (value !== undefined) query[key] = value;
  }

  const body = serializeBody(input.body);
  const url = new URL(`${config.apiBaseUrl}${input.path}`);
  for (const [key, value] of Object.entries(query)) {
    url.searchParams.set(key, value);
  }
  url.searchParams.set(
    'sign',
    buildTikTokShopSignature({
      appSecret: config.appSecret,
      path: input.path,
      query,
      body,
    }),
  );

  const response = await fetch(url, {
    method: input.method || 'GET',
    headers: {
      'content-type': 'application/json',
      'x-tts-access-token': accessToken,
    },
    body: input.method === 'POST' ? body : undefined,
    cache: 'no-store',
  });
  const payload = (await response.json().catch(() => null)) as {
    code?: number;
    message?: string;
    request_id?: string;
    data?: T;
  } | null;

  if (
    !response.ok ||
    !payload ||
    payload.code !== 0 ||
    payload.data === undefined
  ) {
    throw new TikTokShopApiError(
      payload?.message || `TikTok Shop API returned HTTP ${response.status}.`,
      payload?.code,
      payload?.request_id,
    );
  }

  return payload.data;
}
