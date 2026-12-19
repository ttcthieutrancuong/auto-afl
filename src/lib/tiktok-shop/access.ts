import { prisma } from '@/lib/db/prisma';

export async function hasShopConnectionPermission(
  userId: string,
  organizationId: string,
): Promise<boolean> {
  const membership = await prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
    select: { status: true, role: true },
  });

  return (
    membership?.status === 'ACTIVE' &&
    (membership.role === 'ADMIN' || membership.role === 'MANAGER')
  );
}

export async function hasTestActionPermission(
  userId: string,
  organizationId: string,
): Promise<boolean> {
  const membership = await prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
    select: { status: true, role: true },
  });
  return (
    membership?.status === 'ACTIVE' &&
    ['ADMIN', 'MANAGER', 'OPERATOR'].includes(membership.role)
  );
}
