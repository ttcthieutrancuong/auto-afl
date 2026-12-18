import { VerifyEmailForm } from '@/components/auth/auth-forms';

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; token?: string }>;
}) {
  const params = await searchParams;
  return <VerifyEmailForm email={params.email} token={params.token} />;
}
