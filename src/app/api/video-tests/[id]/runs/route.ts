import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth-server';
import { hasTestActionPermission } from '@/lib/tiktok-shop/access';
import { prisma } from '@/lib/db/prisma';
import { runVideoTest } from '@/lib/video-tests/rules';

const schema = z.object({
  organizationId: z.string().min(1),
  windowStart: z.coerce.date().optional(),
  windowEnd: z.coerce.date().optional(),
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
    parsed.data.windowStart &&
    parsed.data.windowEnd &&
    parsed.data.windowStart >= parsed.data.windowEnd
  )
    return NextResponse.json({ error: 'INVALID_DATA_WINDOW' }, { status: 400 });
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
      await runVideoTest({
        videoTestId: id,
        userId: session.user.id,
        windowStart: parsed.data.windowStart,
        windowEnd: parsed.data.windowEnd,
      }),
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: 'VIDEO_TEST_RUN_FAILED',
        message:
          error instanceof Error ? error.message : 'Video test run failed.',
      },
      { status: 400 },
    );
  }
}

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
  if (!(await hasTestActionPermission(session.user.id, organizationId)))
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  const runs = await prisma.testRun.findMany({
    where: { videoTestId: id, videoTest: { campaign: { organizationId } } },
    include: { results: { orderBy: { ruleKey: 'asc' } } },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ runs });
}
