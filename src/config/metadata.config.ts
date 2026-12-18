import type { Metadata, Viewport } from 'next';

const siteUrl = process.env.BETTER_AUTH_URL || 'http://localhost:3000';

export const siteMetadata = {
  name: 'AFF',
  description: 'Nền tảng quản trị AFF hiện đại, an toàn và hiệu quả.',
  url: siteUrl,
  locale: 'vi_VN',
} as const;

export const rootMetadata: Metadata = {
  metadataBase: new URL(siteMetadata.url),
  title: {
    default: 'AFF | Nền tảng quản trị',
    template: '%s | AFF',
  },
  description: siteMetadata.description,
  applicationName: siteMetadata.name,
  authors: [{ name: 'AFF' }],
  creator: 'AFF',
  publisher: 'AFF',
  alternates: { canonical: '/' },
  robots: { index: false, follow: false },
  openGraph: {
    type: 'website',
    locale: siteMetadata.locale,
    siteName: siteMetadata.name,
    title: 'AFF | Nền tảng quản trị',
    description: siteMetadata.description,
    url: '/',
  },
  twitter: {
    card: 'summary',
    title: 'AFF | Nền tảng quản trị',
    description: siteMetadata.description,
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
};

export const appViewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F7FB' },
    { media: '(prefers-color-scheme: dark)', color: '#0B1020' },
  ],
};

export function createPageMetadata(
  title: string,
  description: string,
  canonicalPath: string,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    robots: { index: false, follow: false },
    openGraph: {
      type: 'website',
      locale: siteMetadata.locale,
      siteName: siteMetadata.name,
      title: `${title} | AFF`,
      description,
      url: canonicalPath,
    },
    twitter: {
      card: 'summary',
      title: `${title} | AFF`,
      description,
    },
  };
}
