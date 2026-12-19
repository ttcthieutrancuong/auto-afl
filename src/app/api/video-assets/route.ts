import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth-server';
import { prisma } from '@/lib/db/prisma';
import { hasShopConnectionPermission } from '@/lib/tiktok-shop/access';
import { VIDEO_MIME_TYPES } from '@/lib/video-assets/config';
import { readVideoMetadata } from '@/lib/video-assets/metadata';
import {
  createAssetDownloadSignature,
  storeThumbnail,
  storeVideoFile,
} from '@/lib/video-assets/storage';

export const runtime = 'nodejs';

const listQuerySchema = z.object({
  organizationId: z.string().min(1),
  campaignId: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(25),
});

function publicAsset(asset: {
  id: string;
  campaignId: string;
  productId: string | null;
  creatorId: string | null;
  storageKey: string;
  thumbnailKey: string | null;
  checksum: string;
  mimeType: string;
  fileSizeBytes: bigint;
  width: number | null;
  height: number | null;
  frameRate: unknown;
  durationSeconds: unknown;
  version: number;
  status: string;
  validationErrors: unknown;
  createdAt: Date;
  updatedAt: Date;
}) {
  const expires = Date.now() + 15 * 60 * 1000;
  const signature = createAssetDownloadSignature(asset.id, expires);
  const query = `expires=${expires}&signature=${signature}`;
  return {
    ...asset,
    fileSizeBytes: asset.fileSizeBytes.toString(),
    storageKey: undefined,
    downloadUrl: `/api/video-assets/${asset.id}/download?${query}`,
    thumbnailUrl: asset.thumbnailKey
      ? `/api/video-assets/${asset.id}/download?variant=thumbnail&${query}`
      : null,
  };
}

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const parsed = listQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success)
    return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 });
  if (
    !(await hasShopConnectionPermission(
      session.user.id,
      parsed.data.organizationId,
    ))
  ) {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }

  const where = {
    organizationId: parsed.data.organizationId,
    ...(parsed.data.campaignId ? { campaignId: parsed.data.campaignId } : {}),
  };
  const [assets, total] = await Promise.all([
    prisma.videoAsset.findMany({
      where,
      select: {
        id: true,
        campaignId: true,
        productId: true,
        creatorId: true,
        storageKey: true,
        thumbnailKey: true,
        checksum: true,
        mimeType: true,
        fileSizeBytes: true,
        width: true,
        height: true,
        frameRate: true,
        durationSeconds: true,
        version: true,
        status: true,
        validationErrors: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: (parsed.data.page - 1) * parsed.data.pageSize,
      take: parsed.data.pageSize,
    }),
    prisma.videoAsset.count({ where }),
  ]);
  return NextResponse.json({
    items: assets.map(publicAsset),
    page: parsed.data.page,
    pageSize: parsed.data.pageSize,
    total,
  });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const form = await request.formData().catch(() => null);
  if (!form)
    return NextResponse.json(
      { error: 'INVALID_MULTIPART_FORM' },
      { status: 400 },
    );
  const fields = z
    .object({
      organizationId: z.string().min(1),
      campaignId: z.string().min(1),
      productId: z.string().min(1).optional(),
      creatorId: z.string().min(1).optional(),
    })
    .safeParse({
      organizationId: form.get('organizationId'),
      campaignId: form.get('campaignId'),
      productId: form.get('productId') || undefined,
      creatorId: form.get('creatorId') || undefined,
    });
  const file = form.get('file');
  const thumbnail = form.get('thumbnail');
  if (!fields.success || !(file instanceof File))
    return NextResponse.json(
      { error: 'FILE_AND_ASSOCIATIONS_REQUIRED' },
      { status: 400 },
    );
  if (
    !VIDEO_MIME_TYPES.includes(file.type as (typeof VIDEO_MIME_TYPES)[number])
  )
    return NextResponse.json(
      {
        error: 'UNSUPPORTED_VIDEO_TYPE',
        message: 'Only MP4 videos are accepted.',
      },
      { status: 415 },
    );
  if (
    !(await hasShopConnectionPermission(
      session.user.id,
      fields.data.organizationId,
    ))
  )
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });

  const campaign = await prisma.campaign.findFirst({
    where: {
      id: fields.data.campaignId,
      organizationId: fields.data.organizationId,
    },
    select: { id: true, shopConnectionId: true },
  });
  if (!campaign)
    return NextResponse.json({ error: 'CAMPAIGN_NOT_FOUND' }, { status: 404 });
  if (fields.data.productId) {
    const product = await prisma.product.findFirst({
      where: {
        id: fields.data.productId,
        shopConnectionId: campaign.shopConnectionId,
      },
      select: { id: true },
    });
    if (!product)
      return NextResponse.json(
        { error: 'PRODUCT_NOT_IN_CAMPAIGN_SHOP' },
        { status: 422 },
      );
  }
  if (fields.data.creatorId) {
    const creator = await prisma.creatorReference.findFirst({
      where: {
        id: fields.data.creatorId,
        organizationId: fields.data.organizationId,
      },
      select: { id: true },
    });
    if (!creator)
      return NextResponse.json({ error: 'CREATOR_NOT_FOUND' }, { status: 422 });
  }

  let stored: Awaited<ReturnType<typeof storeVideoFile>> | undefined;
  let storedThumbnailKey: string | undefined;
  try {
    stored = await storeVideoFile(file);
    const metadata = await readVideoMetadata(
      `${(await import('@/lib/video-assets/storage')).getStoredFilePath(stored.storageKey)}`,
    );
    const validationErrors: string[] = [];
    if (metadata.width < 360 || metadata.height < 360)
      validationErrors.push('Video dimensions must be at least 360x360.');
    if (
      metadata.durationSeconds !== undefined &&
      (metadata.durationSeconds < 1 || metadata.durationSeconds > 600)
    )
      validationErrors.push(
        'Video duration must be between 1 and 600 seconds.',
      );
    const duplicate = await prisma.videoAsset.findFirst({
      where: {
        campaignId: campaign.id,
        checksum: stored.checksum,
        status: { not: 'ARCHIVED' },
      },
      select: { id: true },
    });
    if (duplicate)
      return NextResponse.json(
        { error: 'DUPLICATE_VIDEO', assetId: duplicate.id },
        { status: 409 },
      );
    const latest = await prisma.videoAsset.findFirst({
      where: {
        campaignId: campaign.id,
        ...(fields.data.productId ? { productId: fields.data.productId } : {}),
      },
      orderBy: { version: 'desc' },
      select: { version: true },
    });
    let thumbnailKey: string | undefined;
    if (thumbnail instanceof File) {
      thumbnailKey = (
        await storeThumbnail(thumbnail, stored.storageKey.replace(/\.mp4$/, ''))
      ).storageKey;
      storedThumbnailKey = thumbnailKey;
    }
    const asset = await prisma.videoAsset.create({
      data: {
        organizationId: fields.data.organizationId,
        campaignId: campaign.id,
        productId: fields.data.productId,
        creatorId: fields.data.creatorId,
        uploadedById: session.user.id,
        storageKey: stored.storageKey,
        checksum: stored.checksum,
        mimeType: file.type,
        fileSizeBytes: BigInt(stored.fileSizeBytes),
        width: metadata.width,
        height: metadata.height,
        frameRate: metadata.frameRate,
        durationSeconds: metadata.durationSeconds,
        thumbnailKey,
        status: validationErrors.length ? 'VALIDATION_FAILED' : 'READY',
        validationErrors: validationErrors.length
          ? validationErrors
          : undefined,
        version: (latest?.version || 0) + 1,
      },
      select: {
        id: true,
        campaignId: true,
        productId: true,
        creatorId: true,
        storageKey: true,
        thumbnailKey: true,
        checksum: true,
        mimeType: true,
        fileSizeBytes: true,
        width: true,
        height: true,
        frameRate: true,
        durationSeconds: true,
        version: true,
        status: true,
        validationErrors: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return NextResponse.json({ asset: publicAsset(asset) }, { status: 201 });
  } catch (error: unknown) {
    if (stored) {
      const { rm } = await import('node:fs/promises');
      const { getStoredFilePath } = await import('@/lib/video-assets/storage');
      await rm(getStoredFilePath(stored.storageKey), { force: true });
      if (storedThumbnailKey)
        await rm(getStoredFilePath(storedThumbnailKey), { force: true });
    }
    return NextResponse.json(
      {
        error: 'VIDEO_VALIDATION_FAILED',
        message:
          error instanceof Error ? error.message : 'Video validation failed.',
      },
      { status: 422 },
    );
  }
}
