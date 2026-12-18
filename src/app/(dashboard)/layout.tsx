import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layouts/dashboard/dashboard-shell';
import { requireSession } from '@/lib/auth-server';

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireSession();
  return <DashboardShell>{children}</DashboardShell>;
}
