import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { DashboardShell } from '@/components/layouts/dashboard/dashboard-shell';
import { createPageMetadata } from '@/config/metadata.config';
import { requireSession } from '@/lib/auth-server';

export const metadata: Metadata = createPageMetadata(
  'Tổng quan',
  'Tổng quan hệ thống quản trị AFF.',
  '/dashboard',
);

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireSession();
  return <DashboardShell>{children}</DashboardShell>;
}
