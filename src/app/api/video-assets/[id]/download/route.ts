import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth-server';
import { canAccessVideoAsset } from '@/lib/video-assets/access';
import {
  getStoredFilePath,
  verifyAssetDownloadSignature,
} from '@/lib/video-assets/storage';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const runtime = 'nodejs';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const { id } = await context.params;
  const url = new URL(request.url);
  const expires = Number(url.searchParams.get('expires'));
  const signature = url.searchParams.get('signature') || '';
  if (!verifyAssetDownloadSignature(id, expires, signature))
    return NextResponse.json(
      { error: 'INVALID_OR_EXPIRED_URL' },
      { status: 403 },
    );
  const asset = await canAccessVideoAsset(session.user.id, id);
  if (!asset) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  const storageKey =
    url.searchParams.get('variant') === 'thumbnail'
      ? asset.thumbnailKey
      : asset.storageKey;
  if (!storageKey)
    return NextResponse.json({ error: 'MEDIA_NOT_AVAILABLE' }, { status: 404 });
  try {
    const filePath = getStoredFilePath(storageKey);
    const file = await readFile(filePath);
    const isThumbnail = url.searchParams.get('variant') === 'thumbnail';
    const extension = path.extname(storageKey).toLowerCase();
    const contentType = isThumbnail
      ? extension === '.png'
        ? 'image/png'
        : extension === '.webp'
          ? 'image/webp'
          : 'image/jpeg'
      : asset.mimeType;
    return new NextResponse(file, {
      status: 200,
      headers: {
        'content-type': contentType,
        'content-length': String(file.byteLength),
        'cache-control': 'private, max-age=900',
      },
    });
  } catch {
    return NextResponse.json({ error: 'MEDIA_NOT_FOUND' }, { status: 404 });
  }
}
