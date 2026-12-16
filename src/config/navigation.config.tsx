import { AppstoreOutlined } from '@ant-design/icons';
import type { ReactNode } from 'react';

export type NavigationItem = {
  key: string;
  label: string;
  href: string;
  icon: ReactNode;
};
export const navigationItems: NavigationItem[] = [
  {
    key: '/dashboard',
    label: 'Dashboard',
    href: '/dashboard',
    icon: <AppstoreOutlined />,
  },
];
