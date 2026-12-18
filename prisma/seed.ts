import 'dotenv/config';
import { hashPassword } from 'better-auth/crypto';
import { randomUUID } from 'node:crypto';
import { prisma } from '@/lib/db/prisma';

const ADMIN_EMAIL = 'admin@aff.com';
const ADMIN_PASSWORD = '123456';
const ADMIN_NAME = 'Quản trị viên AFF';

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The development seed must not run in production.');
  }

  const now = new Date();
  const password = await hashPassword(ADMIN_PASSWORD);
  const existingUser = await prisma.user.findUnique({
    where: { email: ADMIN_EMAIL },
  });

  if (existingUser) {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: existingUser.id },
        data: { emailVerified: true, name: ADMIN_NAME, updatedAt: now },
      }),
      prisma.account.updateMany({
        where: { userId: existingUser.id, providerId: 'credential' },
        data: { password, updatedAt: now },
      }),
    ]);
    console.info(`Seeded existing account: ${ADMIN_EMAIL}`);
    return;
  }

  const userId = randomUUID();

  await prisma.user.create({
    data: {
      id: userId,
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: userId,
          providerId: 'credential',
          password,
          createdAt: now,
          updatedAt: now,
        },
      },
    },
  });

  console.info(`Seeded account: ${ADMIN_EMAIL}`);
}

main()
  .catch((error: unknown) => {
    console.error('Database seed failed.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
