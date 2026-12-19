import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth-server';
import { hasShopConnectionPermission } from '@/lib/tiktok-shop/access';
import { prisma } from '@/lib/db/prisma';
import { linkManualPublication } from '@/lib/tiktok-shop/publication';

const bodySchema = z.object({
  organizationId: z.string().min(1),
  providerVideoId: z.string().trim().min(1).max(100).optional(),
  providerUrl: z.string().url().optional(),
  embedUrl: z.string().url().optional(),
  creatorId: z.string().min(1).optional(),
  publicationState: z
    .enum(['PENDING', 'PRIVATE', 'PUBLIC', 'FAILED', 'REMOVED', 'UNKNOWN'])
    .default('PUBLIC'),
  publishedAt: z.coerce.date().optional(),
  failureReason: z.string().trim().max(500).optional(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const { id } = await context.params;
  const organizationId = new URL(request.url).searchParams.get(
    'organizationId',
  );
  if (!organizationId)
    return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 });
  if (!(await hasShopConnectionPermission(session.user.id, organizationId)))
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  const asset = await prisma.videoAsset.findFirst({
    where: { id, organizationId },
    select: {
      id: true,
      tikTokReferences: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          providerVideoId: true,
          providerPublishId: true,
          publicationState: true,
          providerUrl: true,
          embedUrl: true,
          publishedAt: true,
          lastSyncedAt: true,
          source: true,
          creatorId: true,
          failureReason: true,
        },
      },
    },
  });
  if (!asset) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  return NextResponse.json({ items: asset.tikTokReferences });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const { id } = await context.params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: 'INVALID_REQUEST', details: parsed.error.flatten() },
      { status: 400 },
    );
  if (
    !(await hasShopConnectionPermission(
      session.user.id,
      parsed.data.organizationId,
    ))
  )
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  try {
    const { organizationId, ...publicationInput } = parsed.data;
    const reference = await linkManualPublication({
      userId: session.user.id,
      organizationId,
      videoAssetId: id,
      ...publicationInput,
    });
    return NextResponse.json({ reference }, { status: 201 });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Publication link failed.';
    const status = message.includes('already linked')
      ? 409
      : message.includes('not found')
        ? 404
        : 422;
    return NextResponse.json(
      { error: 'PUBLICATION_LINK_FAILED', message },
      { status },
    );
  }
}
