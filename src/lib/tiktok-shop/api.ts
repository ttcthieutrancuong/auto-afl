import { decryptSecret } from '@/lib/tiktok-shop/crypto';
import { getTikTokShopOAuthConfig } from '@/lib/tiktok-shop/config';
import {
  buildTikTokShopSignature,
  refreshSellerToken,
} from '@/lib/tiktok-shop/oauth';
import { prisma } from '@/lib/db/prisma';
import { getRequestId, logger } from '@/lib/observability/logger';

type TikTokShopRequest = {
  organizationId: string;
  shopConnectionId: string;
  path: string;
  method?: 'GET' | 'POST' | 'PUT';
  query?: Record<string, string | undefined>;
  body?: unknown;
  requestId?: string;
};

export class TikTokShopApiError extends Error {
  constructor(
    message: string,
    readonly code?: number,
    readonly requestId?: string,
    readonly httpStatus?: number,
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

  try {
    await refreshSellerToken(shopConnectionId, organizationId);
  } catch (error) {
    await prisma.shopConnection.updateMany({
      where: { id: shopConnectionId, organizationId },
      data: {
        status: 'REAUTH_REQUIRED',
        lastSyncErrorCode: 'TOKEN_REFRESH_FAILED',
        lastSyncErrorMessage:
          error instanceof Error
            ? error.message.slice(0, 500)
            : 'Token refresh failed.',
      },
    });
    throw error;
  }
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
  const requestId = input.requestId || getRequestId();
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

  const maxAttempts = input.method === 'PUT' ? 1 : 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    const startedAt = Date.now();
    try {
      const response = await fetch(url, {
        method: input.method || 'GET',
        headers: {
          'content-type': 'application/json',
          'x-tts-access-token': accessToken,
        },
        body:
          input.method === 'POST' || input.method === 'PUT' ? body : undefined,
        cache: 'no-store',
        signal: controller.signal,
      });
      const payload = (await response.json().catch(() => null)) as {
        code?: number;
        message?: string;
        request_id?: string;
        data?: T;
      } | null;
      const retryable = response.status === 429 || response.status >= 500;
      if (response.ok && payload?.code === 0 && payload.data !== undefined) {
        logger.info('tiktok_shop_api_success', {
          requestId,
          path: input.path,
          method: input.method || 'GET',
          status: response.status,
          providerRequestId: payload.request_id,
          attempt,
          durationMs: Date.now() - startedAt,
        });
        return payload.data;
      }
      if (retryable && attempt < maxAttempts) {
        const retryAfter = Number(response.headers.get('retry-after'));
        const delay =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.min(retryAfter * 1000, 2_000)
            : Math.min(250 * 2 ** (attempt - 1), 2_000);
        logger.warn('tiktok_shop_api_retry', {
          requestId,
          path: input.path,
          status: response.status,
          attempt,
          delayMs: delay,
          providerRequestId: payload?.request_id,
        });
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw new TikTokShopApiError(
        payload?.message || `TikTok Shop API returned HTTP ${response.status}.`,
        payload?.code,
        payload?.request_id,
        response.status,
      );
    } catch (error) {
      const retryableError =
        error instanceof TypeError ||
        (error instanceof Error && error.name === 'AbortError');
      if (retryableError && attempt < maxAttempts) {
        const delay = Math.min(250 * 2 ** (attempt - 1), 2_000);
        logger.warn('tiktok_shop_api_network_retry', {
          requestId,
          path: input.path,
          attempt,
          delayMs: delay,
        });
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      logger.error('tiktok_shop_api_failure', {
        requestId,
        path: input.path,
        method: input.method || 'GET',
        attempt,
        durationMs: Date.now() - startedAt,
        providerRequestId:
          error instanceof TikTokShopApiError ? error.requestId : undefined,
        errorCode:
          error instanceof TikTokShopApiError ? error.code : 'NETWORK_ERROR',
      });
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
  throw new TikTokShopApiError(
    'TikTok Shop API request exhausted its retry budget.',
  );
}
