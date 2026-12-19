import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth-server';
import { hasShopConnectionPermission } from '@/lib/tiktok-shop/access';
import { TikTokShopConfigurationError } from '@/lib/tiktok-shop/config';
import { buildSellerAuthorizationUrl } from '@/lib/tiktok-shop/oauth';
import { createOAuthState } from '@/lib/tiktok-shop/oauth-state';
import { getRequestId, logger } from '@/lib/observability/logger';

const querySchema = z.object({
  organizationId: z.string().min(1),
  returnPath: z.string().optional(),
});

export async function GET(request: Request) {
  const session = await getCurrentSession();

  if (!session) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  }

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    organizationId: url.searchParams.get('organizationId'),
    returnPath: url.searchParams.get('returnPath') || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 });
  }

  const canConnect = await hasShopConnectionPermission(
    session.user.id,
    parsed.data.organizationId,
  );

  if (!canConnect) {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }

  try {
    const state = await createOAuthState({
      organizationId: parsed.data.organizationId,
      userId: session.user.id,
      returnPath: parsed.data.returnPath,
    });

    return NextResponse.redirect(buildSellerAuthorizationUrl(state));
  } catch (error: unknown) {
    if (error instanceof TikTokShopConfigurationError) {
      return NextResponse.json(
        { error: 'INTEGRATION_NOT_CONFIGURED' },
        { status: 503 },
      );
    }

    logger.error('tiktok_shop_authorization_start_failed', {
      requestId: getRequestId(request),
      errorCode: error instanceof Error ? error.name : 'UNKNOWN',
    });
    return NextResponse.json(
      { error: 'AUTHORIZATION_START_FAILED' },
      { status: 500 },
    );
  }
}
