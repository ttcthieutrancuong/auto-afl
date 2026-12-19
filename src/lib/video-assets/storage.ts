import {
  createHash,
  createHmac,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { getTokenEncryptionKey } from '@/lib/tiktok-shop/config';
import { getVideoAssetConfig } from '@/lib/video-assets/config';

export type StoredFile = {
  storageKey: string;
  checksum: string;
  fileSizeBytes: number;
};

function safeStoragePath(storageKey: string) {
  const config = getVideoAssetConfig();
  const root = path.resolve(config.storagePath);
  const target = path.resolve(root, storageKey);
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
    throw new Error('Invalid video storage key.');
  }
  return target;
}

export async function storeVideoFile(file: File): Promise<StoredFile> {
  const config = getVideoAssetConfig();
  if (file.size <= 0) throw new Error('Video file is empty.');
  if (file.size > config.maxFileSizeBytes) {
    throw new Error(
      `Video file exceeds the ${Math.floor(config.maxFileSizeBytes / 1024 / 1024)} MB limit.`,
    );
  }

  const storageKey = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}.mp4`;
  const target = safeStoragePath(storageKey);
  const temporary = `${target}.uploading`;
  await mkdir(path.dirname(target), { recursive: true });
  const hash = createHash('sha256');
  let bytes = 0;
  const limiter = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      bytes += chunk.length;
      if (bytes > config.maxFileSizeBytes) {
        callback(new Error('Video file exceeds the configured size limit.'));
        return;
      }
      hash.update(chunk);
      callback(null, chunk);
    },
  });

  try {
    await pipeline(
      Readable.fromWeb(file.stream() as never),
      limiter,
      createWriteStream(temporary, { flags: 'wx' }),
    );
    await rename(temporary, target);
    return { storageKey, checksum: hash.digest('hex'), fileSizeBytes: bytes };
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

export async function storeThumbnail(
  file: File,
  storageKeyPrefix: string,
): Promise<{ storageKey: string; mimeType: string }> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Thumbnail must be a JPEG, PNG, or WebP image.');
  }
  if (file.size <= 0 || file.size > 10 * 1024 * 1024)
    throw new Error('Thumbnail must be between 1 byte and 10 MB.');
  const extension =
    file.type === 'image/png'
      ? 'png'
      : file.type === 'image/webp'
        ? 'webp'
        : 'jpg';
  const storageKey = `${storageKeyPrefix}/thumbnail.${extension}`;
  const target = safeStoragePath(storageKey);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, Buffer.from(await file.arrayBuffer()), {
    flag: 'wx',
  });
  return { storageKey, mimeType: file.type };
}

export function createAssetDownloadSignature(
  assetId: string,
  expiresAt: number,
): string {
  return createHmac('sha256', getTokenEncryptionKey())
    .update(`${assetId}.${expiresAt}`)
    .digest('hex');
}

export function verifyAssetDownloadSignature(
  assetId: string,
  expiresAt: number,
  signature: string,
): boolean {
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  const expected = createAssetDownloadSignature(assetId, expiresAt);
  const actualBuffer = Buffer.from(signature, 'hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  return (
    actualBuffer.length === expectedBuffer.length &&
    timingSafeEqual(actualBuffer, expectedBuffer)
  );
}

export function getStoredFilePath(storageKey: string) {
  return safeStoragePath(storageKey);
}

export function openStoredFile(storageKey: string) {
  return createReadStream(getStoredFilePath(storageKey));
}

export async function storedFileExists(storageKey: string) {
  try {
    await stat(getStoredFilePath(storageKey));
    return true;
  } catch {
    return false;
  }
}
