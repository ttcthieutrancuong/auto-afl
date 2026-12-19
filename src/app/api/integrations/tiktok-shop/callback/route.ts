import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getTikTokShopOAuthConfig } from '@/lib/tiktok-shop/config';
import { authorizeSeller } from '@/lib/tiktok-shop/oauth';
import { consumeOAuthState } from '@/lib/tiktok-shop/oauth-state';
import { getRequestId, logger } from '@/lib/observability/logger';

const callbackSchema = z.object({
  code: z.string().min(1).optional(),
  state: z.string().min(1).optional(),
  error: z.string().optional(),
  error_description: z.string().optional(),
});

function redirectWithError(
  returnPath: string,
  errorCode: string,
): NextResponse {
  const config = getTikTokShopOAuthConfig();
  const destination = new URL(returnPath, config.redirectUri);
  destination.searchParams.set('tiktokShopError', errorCode);
  return NextResponse.redirect(destination);
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const parsed = callbackSchema.safeParse({
    code: requestUrl.searchParams.get('code') || undefined,
    state: requestUrl.searchParams.get('state') || undefined,
    error: requestUrl.searchParams.get('error') || undefined,
    error_description:
      requestUrl.searchParams.get('error_description') || undefined,
  });

  if (!parsed.success || !parsed.data.state) {
    return NextResponse.json({ error: 'INVALID_CALLBACK' }, { status: 400 });
  }

  let stateRecord: Awaited<ReturnType<typeof consumeOAuthState>>;

  try {
    stateRecord = await consumeOAuthState(parsed.data.state);
  } catch {
    return NextResponse.json(
      { error: 'INVALID_OR_EXPIRED_STATE' },
      { status: 400 },
    );
  }

  try {
    if (parsed.data.error || !parsed.data.code) {
      return redirectWithError(
        stateRecord.returnPath,
        'USER_DENIED_AUTHORIZATION',
      );
    }

    const result = await authorizeSeller(
      parsed.data.code,
      stateRecord.organizationId,
      stateRecord.userId,
    );
    const config = getTikTokShopOAuthConfig();
    const destination = new URL(stateRecord.returnPath, config.redirectUri);
    destination.searchParams.set('tiktokShopConnected', '1');
    destination.searchParams.set('shopCount', String(result.shopCount));

    return NextResponse.redirect(destination);
  } catch (error: unknown) {
    logger.error('tiktok_shop_authorization_callback_failed', {
      requestId: getRequestId(request),
      errorCode: error instanceof Error ? error.name : 'UNKNOWN',
    });

    try {
      return redirectWithError(stateRecord.returnPath, 'AUTHORIZATION_FAILED');
    } catch {
      return NextResponse.json(
        { error: 'AUTHORIZATION_FAILED' },
        { status: 502 },
      );
    }
  }
}
