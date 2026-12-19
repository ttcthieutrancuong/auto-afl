import {
  AppstoreOutlined,
  BarChartOutlined,
  FileOutlined,
  ProductOutlined,
  ShopOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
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
    label: 'Tổng quan',
    href: '/dashboard',
    icon: <AppstoreOutlined />,
  },
  {
    key: '/dashboard#shops',
    label: 'Kết nối & cửa hàng',
    href: '/dashboard#shops',
    icon: <ShopOutlined />,
  },
  {
    key: '/dashboard#catalog',
    label: 'Sản phẩm & creator',
    href: '/dashboard#catalog',
    icon: <ProductOutlined />,
  },
  {
    key: '/dashboard#tests',
    label: 'Video tests',
    href: '/dashboard#tests',
    icon: <FileOutlined />,
  },
  {
    key: '/dashboard#reports',
    label: 'Đơn hàng & attribution',
    href: '/dashboard#reports',
    icon: <BarChartOutlined />,
  },
  {
    key: '/dashboard#operations',
    label: 'Đồng bộ & vận hành',
    href: '/dashboard#operations',
    icon: <ThunderboltOutlined />,
  },
];
