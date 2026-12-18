import { z } from 'zod';

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url().optional().or(z.literal('')),
  API_BASE_URL: z.string().url().optional().or(z.literal('')),
});
export const env = serverEnvSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  API_BASE_URL: process.env.API_BASE_URL,
});
