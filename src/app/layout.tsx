import { AntdRegistry } from '@ant-design/nextjs-registry';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AppProvider } from '@/providers/app-provider';
import './globals.css';
export const metadata: Metadata = {
  title: 'AFF | Tổng quan',
  description: 'Nền tảng quản trị AFF',
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <AntdRegistry>
          <AppProvider>{children}</AppProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
