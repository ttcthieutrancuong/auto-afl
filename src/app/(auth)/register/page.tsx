import type { Metadata } from 'next';
import { RegisterForm } from '@/components/auth/auth-forms';
import { createPageMetadata } from '@/config/metadata.config';
import { getSafeCallbackUrl } from '@/lib/auth-redirect';

export const metadata: Metadata = createPageMetadata(
  'Đăng ký',
  'Tạo tài khoản quản trị AFF mới.',
  '/register',
);

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const params = await searchParams;
  return <RegisterForm callbackUrl={getSafeCallbackUrl(params.callbackUrl)} />;
}
