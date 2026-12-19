import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth-server';
import { hasTestActionPermission } from '@/lib/tiktok-shop/access';
import { prisma } from '@/lib/db/prisma';
import { replaceVideoTestRules } from '@/lib/video-tests/rules';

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

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const { id } = await context.params;
  const parsed = z
    .object({
      organizationId: z.string().min(1),
      rules: z.array(ruleSchema).min(1).max(50),
    })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 });
  if (
    !(await hasTestActionPermission(
      session.user.id,
      parsed.data.organizationId,
    ))
  )
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  const owned = await prisma.videoTest.findFirst({
    where: { id, campaign: { organizationId: parsed.data.organizationId } },
    select: { id: true },
  });
  if (!owned)
    return NextResponse.json(
      { error: 'VIDEO_TEST_NOT_FOUND' },
      { status: 404 },
    );
  try {
    return NextResponse.json(
      await replaceVideoTestRules(id, parsed.data.rules),
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: 'RULE_UPDATE_FAILED',
        message: error instanceof Error ? error.message : 'Rule update failed.',
      },
      { status: 400 },
    );
  }
}
