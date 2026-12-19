import { z } from 'zod';

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url().optional().or(z.literal('')),
  BETTER_AUTH_SECRET: z.string().min(32).optional().or(z.literal('')),
  BETTER_AUTH_URL: z.string().url().optional().or(z.literal('')),
  RESEND_API_KEY: z.string().optional().or(z.literal('')),
  AUTH_EMAIL_FROM: z.string().optional().or(z.literal('')),
  API_BASE_URL: z.string().url().optional().or(z.literal('')),
  TIKTOK_SHOP_APP_KEY: z.string().optional().or(z.literal('')),
  TIKTOK_SHOP_APP_SECRET: z.string().optional().or(z.literal('')),
  TIKTOK_SHOP_SERVICE_ID: z.string().optional().or(z.literal('')),
  TIKTOK_SHOP_AUTHORIZATION_URL: z.string().url().optional().or(z.literal('')),
  TIKTOK_SHOP_TOKEN_URL: z.string().url().optional().or(z.literal('')),
  TIKTOK_SHOP_REFRESH_URL: z.string().url().optional().or(z.literal('')),
  TIKTOK_SHOP_REDIRECT_URI: z.string().url().optional().or(z.literal('')),
  TIKTOK_SHOP_API_BASE_URL: z.string().url().optional().or(z.literal('')),
  TIKTOK_SHOP_WEBHOOK_URL: z.string().url().optional().or(z.literal('')),
  TOKEN_ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/)
    .optional()
    .or(z.literal('')),
  VIDEO_STORAGE_PATH: z.string().optional().or(z.literal('')),
  VIDEO_MAX_FILE_SIZE_BYTES: z.coerce.number().int().positive().optional(),
  VIDEO_ASSET_RETENTION_DAYS: z.coerce.number().int().positive().optional(),
  WEBHOOK_EVENT_RETENTION_DAYS: z.coerce.number().int().positive().optional(),
  AUDIT_LOG_RETENTION_DAYS: z.coerce.number().int().positive().optional(),
});
export const env = serverEnvSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  AUTH_EMAIL_FROM: process.env.AUTH_EMAIL_FROM,
  API_BASE_URL: process.env.API_BASE_URL,
  TIKTOK_SHOP_APP_KEY: process.env.TIKTOK_SHOP_APP_KEY,
  TIKTOK_SHOP_APP_SECRET: process.env.TIKTOK_SHOP_APP_SECRET,
  TIKTOK_SHOP_SERVICE_ID: process.env.TIKTOK_SHOP_SERVICE_ID,
  TIKTOK_SHOP_AUTHORIZATION_URL: process.env.TIKTOK_SHOP_AUTHORIZATION_URL,
  TIKTOK_SHOP_TOKEN_URL: process.env.TIKTOK_SHOP_TOKEN_URL,
  TIKTOK_SHOP_REFRESH_URL: process.env.TIKTOK_SHOP_REFRESH_URL,
  TIKTOK_SHOP_REDIRECT_URI: process.env.TIKTOK_SHOP_REDIRECT_URI,
  TIKTOK_SHOP_API_BASE_URL: process.env.TIKTOK_SHOP_API_BASE_URL,
  TIKTOK_SHOP_WEBHOOK_URL: process.env.TIKTOK_SHOP_WEBHOOK_URL,
  TOKEN_ENCRYPTION_KEY: process.env.TOKEN_ENCRYPTION_KEY,
  VIDEO_STORAGE_PATH: process.env.VIDEO_STORAGE_PATH,
  VIDEO_MAX_FILE_SIZE_BYTES: process.env.VIDEO_MAX_FILE_SIZE_BYTES,
  VIDEO_ASSET_RETENTION_DAYS: process.env.VIDEO_ASSET_RETENTION_DAYS,
  WEBHOOK_EVENT_RETENTION_DAYS: process.env.WEBHOOK_EVENT_RETENTION_DAYS,
  AUDIT_LOG_RETENTION_DAYS: process.env.AUDIT_LOG_RETENTION_DAYS,
});
