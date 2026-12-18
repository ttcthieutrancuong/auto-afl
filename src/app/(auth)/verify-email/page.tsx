import type { Metadata } from 'next';
import { VerifyEmailForm } from '@/components/auth/auth-forms';
import { createPageMetadata } from '@/config/metadata.config';
import { getSafeCallbackUrl } from '@/lib/auth-redirect';

export const metadata: Metadata = createPageMetadata(
  'Xác minh email',
  'Xác minh địa chỉ email để hoàn tất đăng ký AFF.',
  '/verify-email',
);

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{
    email?: string;
    token?: string;
    callbackUrl?: string;
  }>;
}) {
  const params = await searchParams;
  return (
    <VerifyEmailForm
      email={params.email}
      token={params.token}
      callbackUrl={getSafeCallbackUrl(params.callbackUrl)}
    />
  );
}
