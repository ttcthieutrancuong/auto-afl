import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth-server';
import { hasTestActionPermission } from '@/lib/tiktok-shop/access';
import { prisma } from '@/lib/db/prisma';
import { createVideoTest } from '@/lib/video-tests/rules';

const ruleSchema = z.object({
  key: z.string().min(1).max(120),
  label: z.string().min(1).max(240),
  category: z.enum([
    'VIDEO_FILE',
    'VIDEO_METADATA',
    'PRODUCT_ASSOCIATION',
    'CREATOR_AUTHORIZATION',
    'PUBLICATION_STATE',
    'PERFORMANCE_THRESHOLD',
    'ATTRIBUTION_THRESHOLD',
  ]),
  operator: z.enum([
    'EQUALS',
    'NOT_EQUALS',
    'GREATER_THAN',
    'GREATER_THAN_OR_EQUAL',
    'LESS_THAN',
    'LESS_THAN_OR_EQUAL',
    'IN',
    'EXISTS',
  ]),
  expectedValue: z.unknown(),
  unit: z.string().max(40).optional(),
  severity: z.enum(['BLOCKING', 'WARNING', 'OPTIONAL']).default('BLOCKING'),
});
const schema = z.object({
  organizationId: z.string().min(1),
  campaignId: z.string().min(1),
  videoAssetId: z.string().min(1),
  productId: z.string().min(1),
  name: z.string().min(1).max(160),
  variantKey: z.string().max(120).optional(),
  rules: z.array(ruleSchema).min(1).max(50),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: 'INVALID_REQUEST', details: parsed.error.flatten() },
      { status: 400 },
    );
  if (
    !(await hasTestActionPermission(
      session.user.id,
      parsed.data.organizationId,
    ))
  )
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  try {
    return NextResponse.json(await createVideoTest(parsed.data), {
      status: 201,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: 'VIDEO_TEST_CREATE_FAILED',
        message:
          error instanceof Error
            ? error.message
            : 'Video test creation failed.',
      },
      { status: 400 },
    );
  }
}

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const organizationId = new URL(request.url).searchParams.get(
    'organizationId',
  );
  if (!organizationId)
    return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 });
  if (!(await hasTestActionPermission(session.user.id, organizationId)))
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  const tests = await prisma.videoTest.findMany({
    where: { campaign: { organizationId } },
    include: {
      rules: { where: { isActive: true }, orderBy: { key: 'asc' } },
      videoAsset: { select: { id: true, status: true, version: true } },
      campaign: { select: { id: true, name: true } },
      product: { select: { id: true, title: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ tests });
}
