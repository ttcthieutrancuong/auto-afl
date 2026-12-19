import { env } from '@/config/env';

const DEFAULT_TOKEN_URL = 'https://auth.tiktok-shops.com/api/v2/token/get';
const DEFAULT_REFRESH_URL =
  'https://auth.tiktok-shops.com/api/v2/token/refresh';
const DEFAULT_API_BASE_URL = 'https://open-api.tiktokglobalshop.com';

export class TikTokShopConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TikTokShopConfigurationError';
  }
}

export function getTikTokShopOAuthConfig() {
  const missing = [
    ['TIKTOK_SHOP_APP_KEY', env.TIKTOK_SHOP_APP_KEY],
    ['TIKTOK_SHOP_APP_SECRET', env.TIKTOK_SHOP_APP_SECRET],
    ['TIKTOK_SHOP_SERVICE_ID', env.TIKTOK_SHOP_SERVICE_ID],
    ['TIKTOK_SHOP_AUTHORIZATION_URL', env.TIKTOK_SHOP_AUTHORIZATION_URL],
    ['TIKTOK_SHOP_REDIRECT_URI', env.TIKTOK_SHOP_REDIRECT_URI],
  ]
    .filter(([, value]) => !value)
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new TikTokShopConfigurationError(
      `TikTok Shop OAuth is not configured. Missing: ${missing.join(', ')}`,
    );
  }

  return {
    appKey: env.TIKTOK_SHOP_APP_KEY as string,
    appSecret: env.TIKTOK_SHOP_APP_SECRET as string,
    serviceId: env.TIKTOK_SHOP_SERVICE_ID as string,
    authorizationUrl: env.TIKTOK_SHOP_AUTHORIZATION_URL as string,
    redirectUri: env.TIKTOK_SHOP_REDIRECT_URI as string,
    tokenUrl: env.TIKTOK_SHOP_TOKEN_URL || DEFAULT_TOKEN_URL,
    refreshUrl: env.TIKTOK_SHOP_REFRESH_URL || DEFAULT_REFRESH_URL,
    apiBaseUrl: env.TIKTOK_SHOP_API_BASE_URL || DEFAULT_API_BASE_URL,
    webhookUrl: env.TIKTOK_SHOP_WEBHOOK_URL || '',
  };
}

export function getTokenEncryptionKey(): Buffer {
  if (!env.TOKEN_ENCRYPTION_KEY) {
    throw new TikTokShopConfigurationError(
      'TOKEN_ENCRYPTION_KEY must be configured before storing TikTok Shop credentials.',
    );
  }

  return Buffer.from(env.TOKEN_ENCRYPTION_KEY, 'hex');
}
