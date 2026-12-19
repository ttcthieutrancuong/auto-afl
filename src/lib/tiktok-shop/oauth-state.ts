import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '@/lib/db/prisma';

const STATE_TTL_MS = 10 * 60 * 1000;
const PROVIDER = 'TIKTOK_SHOP_SELLER';

function hashState(state: string): string {
  return createHash('sha256').update(state).digest('hex');
}

function normalizeReturnPath(returnPath: string | null | undefined): string {
  if (
    !returnPath ||
    !returnPath.startsWith('/') ||
    returnPath.startsWith('//')
  ) {
    return '/dashboard';
  }

  return returnPath;
}

export async function createOAuthState(input: {
  organizationId: string;
  userId: string;
  returnPath?: string | null;
}): Promise<string> {
  const state = randomBytes(32).toString('base64url');

  await prisma.oAuthAuthorizationState.create({
    data: {
      provider: PROVIDER,
      stateHash: hashState(state),
      organizationId: input.organizationId,
      userId: input.userId,
      returnPath: normalizeReturnPath(input.returnPath),
      expiresAt: new Date(Date.now() + STATE_TTL_MS),
    },
  });

  return state;
}

export async function consumeOAuthState(state: string) {
  const stateRecord = await prisma.oAuthAuthorizationState.findUnique({
    where: { stateHash: hashState(state) },
  });

  if (!stateRecord || stateRecord.provider !== PROVIDER) {
    throw new Error('Invalid TikTok Shop authorization state.');
  }

  const consumed = await prisma.oAuthAuthorizationState.updateMany({
    where: {
      id: stateRecord.id,
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    data: { consumedAt: new Date() },
  });

  if (consumed.count !== 1) {
    throw new Error(
      'TikTok Shop authorization state is expired or already used.',
    );
  }

  return stateRecord;
}
