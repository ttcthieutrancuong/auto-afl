import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layouts/dashboard/dashboard-shell';
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
