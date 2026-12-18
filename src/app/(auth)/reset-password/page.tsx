import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/components/auth/auth-forms';
import { createPageMetadata } from '@/config/metadata.config';

export const metadata: Metadata = createPageMetadata(
  'Đặt lại mật khẩu',
  'Thiết lập mật khẩu mới cho tài khoản AFF.',
  '/reset-password',
);

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  return <ResetPasswordForm token={params.token} />;
}
