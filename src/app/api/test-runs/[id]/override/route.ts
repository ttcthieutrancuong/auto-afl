import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth-server';
import { hasTestActionPermission } from '@/lib/tiktok-shop/access';
import { prisma } from '@/lib/db/prisma';
import { overrideTestResult } from '@/lib/video-tests/rules';

const schema = z.object({
  organizationId: z.string().min(1),
  testResultId: z.string().min(1),
  status: z.enum(['PASSED', 'FAILED', 'WARNING', 'BLOCKED', 'NOT_APPLICABLE']),
  reason: z.string().min(1).max(1000),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 });
  if (
    !(await hasTestActionPermission(
      session.user.id,
      parsed.data.organizationId,
    ))
  )
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  const owned = await prisma.testRun.findFirst({
    where: {
      id,
      videoTest: { campaign: { organizationId: parsed.data.organizationId } },
    },
    select: { id: true },
  });
  if (!owned)
    return NextResponse.json({ error: 'TEST_RUN_NOT_FOUND' }, { status: 404 });
  try {
    return NextResponse.json(
      await overrideTestResult({
        testRunId: id,
        testResultId: parsed.data.testResultId,
        userId: session.user.id,
        status: parsed.data.status,
        reason: parsed.data.reason,
      }),
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: 'OVERRIDE_FAILED',
        message: error instanceof Error ? error.message : 'Override failed.',
      },
      { status: 400 },
    );
  }
}
