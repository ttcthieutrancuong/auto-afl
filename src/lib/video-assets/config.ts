import path from 'node:path';
import { env } from '@/config/env';

const DEFAULT_MAX_FILE_SIZE = 200 * 1024 * 1024;

export const VIDEO_MIME_TYPES = ['video/mp4'] as const;

export function getVideoAssetConfig() {
  const storagePath =
    env.VIDEO_STORAGE_PATH || path.join(process.cwd(), '.data', 'video-assets');
  const maxFileSizeBytes =
    env.VIDEO_MAX_FILE_SIZE_BYTES || DEFAULT_MAX_FILE_SIZE;
  return { storagePath, maxFileSizeBytes };
}
