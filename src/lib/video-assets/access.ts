import { prisma } from '@/lib/db/prisma';

export async function canAccessVideoAsset(userId: string, assetId: string) {
  const asset = await prisma.videoAsset.findFirst({
    where: {
      id: assetId,
      organization: { memberships: { some: { userId, status: 'ACTIVE' } } },
    },
    select: {
      id: true,
      organizationId: true,
      storageKey: true,
      thumbnailKey: true,
      mimeType: true,
      status: true,
    },
  });
  return asset;
}
