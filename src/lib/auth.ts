import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { env } from '@/config/env';
import { prisma } from '@/lib/db/prisma';
import { sendAuthEmail } from '@/lib/auth-email';

const authSecret =
  env.BETTER_AUTH_SECRET ||
  (process.env.NODE_ENV === 'production'
    ? (() => {
        throw new Error('BETTER_AUTH_SECRET must be configured in production.');
      })()
    : 'auto-afl-local-development-secret-change-before-production');

const baseURL = env.BETTER_AUTH_URL || 'http://localhost:3000';

export const auth = betterAuth({
  appName: 'AFF',
  baseURL,
  secret: authSecret,
  trustedOrigins: [baseURL],
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      void sendAuthEmail({
        to: user.email,
        subject: 'Đặt lại mật khẩu AFF',
        url,
        actionLabel: 'Đặt lại mật khẩu',
      }).catch((error: unknown) => {
        console.error('[auto-afl auth] password reset email failed', error);
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      void sendAuthEmail({
        to: user.email,
        subject: 'Xác minh địa chỉ email AFF',
        url,
        actionLabel: 'Xác minh địa chỉ email',
      }).catch((error: unknown) => {
        console.error('[auto-afl auth] verification email failed', error);
      });
    },
  },
});
