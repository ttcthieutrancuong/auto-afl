import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/auth-forms';
import { createPageMetadata } from '@/config/metadata.config';
import { getSafeCallbackUrl } from '@/lib/auth-redirect';

export const metadata: Metadata = createPageMetadata(
  'Đăng nhập',
  'Đăng nhập vào nền tảng quản trị AFF.',
  '/login',
);

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; reset?: string }>;
}) {
  const params = await searchParams;
  return (
    <LoginForm
      callbackUrl={getSafeCallbackUrl(params.callbackUrl)}
      showPasswordResetSuccess={params.reset === 'success'}
    />
  );
}
