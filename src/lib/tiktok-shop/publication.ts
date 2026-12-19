import { createHash } from 'node:crypto';
import { prisma } from '@/lib/db/prisma';

const TIKTOK_VIDEO_ID = /\/video\/(\d+)/i;

export function normalizeTikTokVideoUrl(value: string): string {
  const url = new URL(value);
  if (
    ![
      'www.tiktok.com',
      'm.tiktok.com',
      'vm.tiktok.com',
      'vt.tiktok.com',
    ].includes(url.hostname)
  ) {
    throw new Error('Only TikTok video URLs are accepted.');
  }
  return url.toString();
}

export function extractTikTokVideoId(
  providerVideoId: string | undefined,
  providerUrl: string | undefined,
): string {
  const explicit = providerVideoId?.trim();
  if (explicit) return explicit;
  if (providerUrl) {
    const match = providerUrl.match(TIKTOK_VIDEO_ID);
    if (match?.[1]) return match[1];
  }
  throw new Error('A TikTok video ID or a TikTok video URL is required.');
}

export function publicationPayloadHash(payload: unknown): string {
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

export async function linkManualPublication(input: {
  userId: string;
  organizationId: string;
  videoAssetId: string;
  providerVideoId?: string;
  providerUrl?: string;
  embedUrl?: string;
  creatorId?: string;
  publicationState:
    'PENDING' | 'PRIVATE' | 'PUBLIC' | 'FAILED' | 'REMOVED' | 'UNKNOWN';
  publishedAt?: Date;
  failureReason?: string;
}) {
  const asset = await prisma.videoAsset.findFirst({
    where: { id: input.videoAssetId, organizationId: input.organizationId },
    select: { id: true, campaignId: true, status: true },
  });
  if (!asset) throw new Error('Video asset not found in this organization.');
  if (asset.status !== 'READY')
    throw new Error(
      'Only a technically valid video asset can be linked to TikTok.',
    );

  const providerUrl = input.providerUrl
    ? normalizeTikTokVideoUrl(input.providerUrl)
    : undefined;
  const providerVideoId = extractTikTokVideoId(
    input.providerVideoId,
    providerUrl,
  );
  if (input.creatorId) {
    const creator = await prisma.creatorReference.findFirst({
      where: { id: input.creatorId, organizationId: input.organizationId },
      select: { id: true },
    });
    if (!creator) throw new Error('Creator is not part of this organization.');
  }

  return prisma.$transaction(async (transaction) => {
    const existing = await transaction.tikTokVideoReference.findUnique({
      where: { providerVideoId },
      select: { id: true, videoAssetId: true },
    });
    if (existing && existing.videoAssetId !== asset.id)
      throw new Error(
        'This TikTok video is already linked to another AFF asset.',
      );
    const reference = await transaction.tikTokVideoReference.upsert({
      where: { providerVideoId },
      create: {
        videoAssetId: asset.id,
        providerVideoId,
        publicationState: input.publicationState,
        providerUrl,
        embedUrl: input.embedUrl,
        publishedAt: input.publishedAt,
        lastSyncedAt: new Date(),
        sourcePayloadHash: publicationPayloadHash(input),
        failureReason: input.failureReason,
        source: 'MANUAL',
        creatorId: input.creatorId,
      },
      update: {
        publicationState: input.publicationState,
        providerUrl,
        embedUrl: input.embedUrl,
        publishedAt: input.publishedAt,
        lastSyncedAt: new Date(),
        sourcePayloadHash: publicationPayloadHash(input),
        failureReason: input.failureReason,
        creatorId: input.creatorId,
      },
      select: {
        id: true,
        videoAssetId: true,
        providerVideoId: true,
        publicationState: true,
        providerUrl: true,
        embedUrl: true,
        publishedAt: true,
        lastSyncedAt: true,
        source: true,
        creatorId: true,
        failureReason: true,
      },
    });
    await transaction.auditLog.create({
      data: {
        organizationId: input.organizationId,
        actorId: input.userId,
        action: existing
          ? 'TIKTOK_PUBLICATION_UPDATED'
          : 'TIKTOK_PUBLICATION_LINKED',
        entityType: 'TikTokVideoReference',
        entityId: reference.id,
        metadata: {
          source: 'MANUAL',
          publicationState: input.publicationState,
          providerVideoId,
        },
      },
    });
    return reference;
  });
}
