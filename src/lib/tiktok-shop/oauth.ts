import { createHmac } from 'node:crypto';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { encryptSecret } from '@/lib/tiktok-shop/crypto';
import { getTikTokShopOAuthConfig } from '@/lib/tiktok-shop/config';

const tokenResponseSchema = z.object({
  code: z.number(),
  message: z.string().optional(),
  data: z.object({
    access_token: z.string().min(1),
    refresh_token: z.string().min(1),
    open_id: z.string().optional(),
    user_type: z.union([z.number(), z.string()]),
    granted_scopes: z.union([z.array(z.string()), z.string()]).optional(),
    access_token_expire_in: z.number().optional(),
    refresh_token_expire_in: z.number().optional(),
  }),
});

const authorizedShopsResponseSchema = z.object({
  code: z.number(),
  message: z.string().optional(),
  data: z.object({
    shops: z.array(
      z.object({
        shop_id: z.union([z.string(), z.number()]),
        shop_cipher: z.string().min(1),
        shop_name: z.string().optional(),
        region: z.string().optional(),
      }),
    ),
  }),
});

type TokenData = z.infer<typeof tokenResponseSchema>['data'];

function parseScopes(scopes: TokenData['granted_scopes']): string[] {
  if (Array.isArray(scopes)) return scopes;
  if (!scopes) return [];

  return scopes
    .split(/[\s,]+/)
    .map((scope) => scope.trim())
    .filter(Boolean);
}

function parseExpiry(seconds: number | undefined): Date | undefined {
  if (!seconds || seconds <= 0) return undefined;
  return new Date(Date.now() + seconds * 1000);
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      `TikTok Shop authorization request failed with HTTP ${response.status}.`,
    );
  }

  return body;
}

function assertSuccess(code: number, message: string | undefined): void {
  if (code !== 0) {
    throw new Error(
      `TikTok Shop authorization failed: ${message || 'provider error'}.`,
    );
  }
}

export function buildSellerAuthorizationUrl(state: string): string {
  const config = getTikTokShopOAuthConfig();
  const url = new URL(config.authorizationUrl);
  url.searchParams.set('service_id', config.serviceId);
  url.searchParams.set('state', state);
  return url.toString();
}

async function exchangeAuthorizationCode(code: string): Promise<TokenData> {
  const config = getTikTokShopOAuthConfig();
  const url = new URL(config.tokenUrl);
  url.searchParams.set('app_key', config.appKey);
  url.searchParams.set('app_secret', config.appSecret);
  url.searchParams.set('auth_code', code);
  url.searchParams.set('grant_type', 'authorized_code');

  const response = await fetch(url, { method: 'GET', cache: 'no-store' });
  const parsed = tokenResponseSchema.parse(await parseJsonResponse(response));
  assertSuccess(parsed.code, parsed.message);

  if (String(parsed.data.user_type) !== '0') {
    throw new Error(
      'TikTok Shop authorization returned a non-seller identity.',
    );
  }

  return parsed.data;
}

export function buildTikTokShopSignature(input: {
  appSecret: string;
  path: string;
  query: Record<string, string>;
  body?: string;
}): string {
  const canonicalQuery = Object.entries(input.query)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}${value}`)
    .join('');
  const payload = `${input.appSecret}${input.path}${canonicalQuery}${input.body || ''}${input.query.timestamp}${input.appSecret}`;

  return createHmac('sha256', input.appSecret).update(payload).digest('hex');
}

async function getAuthorizedShops(accessToken: string) {
  const config = getTikTokShopOAuthConfig();
  const path = '/authorization/202309/shops';
  const query = {
    app_key: config.appKey,
    timestamp: String(Math.floor(Date.now() / 1000)),
  };
  const url = new URL(`${config.apiBaseUrl}${path}`);
  Object.entries(query).forEach(([key, value]) =>
    url.searchParams.set(key, value),
  );
  url.searchParams.set(
    'sign',
    buildTikTokShopSignature({ appSecret: config.appSecret, path, query }),
  );

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'content-type': 'application/json',
      'x-tts-access-token': accessToken,
    },
    cache: 'no-store',
  });
  const parsed = authorizedShopsResponseSchema.parse(
    await parseJsonResponse(response),
  );
  assertSuccess(parsed.code, parsed.message);
  return parsed.data.shops;
}

export async function authorizeSeller(
  code: string,
  organizationId: string,
  actorId?: string,
) {
  const tokenData = await exchangeAuthorizationCode(code);
  const shops = await getAuthorizedShops(tokenData.access_token);
  const scopes = parseScopes(tokenData.granted_scopes);
  const now = new Date();

  if (shops.length === 0) {
    throw new Error('TikTok Shop authorization returned no authorized shops.');
  }

  return prisma.$transaction(async (transaction) => {
    for (const shop of shops) {
      const providerShopId = String(shop.shop_id);
      const existing = await transaction.shopConnection.findUnique({
        where: {
          provider_providerShopId: { provider: 'TIKTOK_SHOP', providerShopId },
        },
        select: { organizationId: true },
      });

      if (existing && existing.organizationId !== organizationId) {
        throw new Error(
          'TikTok Shop is already connected to another organization.',
        );
      }

      const connection = await transaction.shopConnection.upsert({
        where: {
          provider_providerShopId: { provider: 'TIKTOK_SHOP', providerShopId },
        },
        create: {
          organizationId,
          provider: 'TIKTOK_SHOP',
          providerShopId,
          providerUserId: tokenData.open_id,
          providerUserType: Number(tokenData.user_type),
          shopCipher: shop.shop_cipher,
          marketCode: shop.region || 'UNKNOWN',
          displayName: shop.shop_name,
          status: 'ACTIVE',
          grantedScopes: scopes,
          tokenExpiresAt: parseExpiry(tokenData.access_token_expire_in),
          refreshTokenExpiresAt: parseExpiry(tokenData.refresh_token_expire_in),
          lastSyncedAt: now,
        },
        update: {
          providerUserId: tokenData.open_id,
          providerUserType: Number(tokenData.user_type),
          shopCipher: shop.shop_cipher,
          marketCode: shop.region || 'UNKNOWN',
          displayName: shop.shop_name,
          status: 'ACTIVE',
          grantedScopes: scopes,
          tokenExpiresAt: parseExpiry(tokenData.access_token_expire_in),
          refreshTokenExpiresAt: parseExpiry(tokenData.refresh_token_expire_in),
          lastSyncedAt: now,
          lastSyncErrorCode: null,
          lastSyncErrorMessage: null,
        },
        select: { id: true },
      });

      await transaction.shopCredential.upsert({
        where: { shopConnectionId: connection.id },
        create: {
          shopConnectionId: connection.id,
          encryptedAccessToken: encryptSecret(tokenData.access_token),
          encryptedRefreshToken: encryptSecret(tokenData.refresh_token),
        },
        update: {
          encryptedAccessToken: encryptSecret(tokenData.access_token),
          encryptedRefreshToken: encryptSecret(tokenData.refresh_token),
        },
      });
    }

    if (actorId) {
      await transaction.auditLog.create({
        data: {
          organizationId,
          actorId,
          action: 'TIKTOK_SHOP_AUTHORIZED',
          entityType: 'ShopConnection',
          metadata: { shopCount: shops.length, scopeCount: scopes.length },
        },
      });
    }
    return { shopCount: shops.length };
  });
}

export async function refreshSellerToken(
  shopConnectionId: string,
  organizationId: string,
) {
  const config = getTikTokShopOAuthConfig();
  const connection = await prisma.shopConnection.findFirst({
    where: { id: shopConnectionId, organizationId },
    include: { credential: true },
  });

  if (!connection?.credential?.encryptedRefreshToken) {
    throw new Error('TikTok Shop refresh token is not available.');
  }

  const { decryptSecret } = await import('@/lib/tiktok-shop/crypto');
  const url = new URL(config.refreshUrl);
  url.searchParams.set('app_key', config.appKey);
  url.searchParams.set('app_secret', config.appSecret);
  url.searchParams.set(
    'refresh_token',
    decryptSecret(connection.credential.encryptedRefreshToken),
  );
  url.searchParams.set('grant_type', 'refresh_token');

  const response = await fetch(url, { method: 'GET', cache: 'no-store' });
  const parsed = tokenResponseSchema.parse(await parseJsonResponse(response));
  assertSuccess(parsed.code, parsed.message);

  if (String(parsed.data.user_type) !== '0') {
    throw new Error('TikTok Shop refresh returned a non-seller identity.');
  }

  const scopes = parseScopes(parsed.data.granted_scopes);
  const updated = await prisma.$transaction(async (transaction) => {
    await transaction.shopCredential.update({
      where: { shopConnectionId },
      data: {
        encryptedAccessToken: encryptSecret(parsed.data.access_token),
        encryptedRefreshToken: encryptSecret(parsed.data.refresh_token),
      },
    });

    return transaction.shopConnection.update({
      where: { id: shopConnectionId },
      data: {
        providerUserId: parsed.data.open_id,
        providerUserType: Number(parsed.data.user_type),
        grantedScopes: scopes,
        status: 'ACTIVE',
        tokenExpiresAt: parseExpiry(parsed.data.access_token_expire_in),
        refreshTokenExpiresAt: parseExpiry(parsed.data.refresh_token_expire_in),
        lastSyncErrorCode: null,
        lastSyncErrorMessage: null,
      },
      select: { id: true, status: true, grantedScopes: true },
    });
  });

  return updated;
}
