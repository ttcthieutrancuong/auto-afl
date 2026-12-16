import { z } from 'zod';

const serverEnvSchema = z.object({
  API_BASE_URL: z.string().url().optional().or(z.literal('')),
});
export const env = serverEnvSchema.parse({
  API_BASE_URL: process.env.API_BASE_URL,
});
