import { z } from 'zod';

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url().optional().or(z.literal('')),
  BETTER_AUTH_SECRET: z.string().min(32).optional().or(z.literal('')),
  BETTER_AUTH_URL: z.string().url().optional().or(z.literal('')),
  RESEND_API_KEY: z.string().optional().or(z.literal('')),
  AUTH_EMAIL_FROM: z.string().optional().or(z.literal('')),
  API_BASE_URL: z.string().url().optional().or(z.literal('')),
});
export const env = serverEnvSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  AUTH_EMAIL_FROM: process.env.AUTH_EMAIL_FROM,
  API_BASE_URL: process.env.API_BASE_URL,
});
