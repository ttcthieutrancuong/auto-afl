import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/auth/auth-forms';
import { createPageMetadata } from '@/config/metadata.config';

export const metadata: Metadata = createPageMetadata(
  'Quên mật khẩu',
  'Khôi phục quyền truy cập tài khoản AFF.',
  '/forgot-password',
);

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
