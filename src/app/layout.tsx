import { AntdRegistry } from '@ant-design/nextjs-registry';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { appViewport, rootMetadata } from '@/config/metadata.config';
import { AppProvider } from '@/providers/app-provider';
import './globals.css';
export const metadata: Metadata = rootMetadata;
export const viewport = appViewport;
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
