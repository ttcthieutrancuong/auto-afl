'use client';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MoonOutlined,
  SunOutlined,
} from '@ant-design/icons';
import { Button, Layout, Menu, theme } from 'antd';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { navigationItems } from '@/config/navigation.config';
import { useTheme } from '@/providers/theme-provider';
const { Header, Sider, Content } = Layout;
export function DashboardShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const { mode, toggle } = useTheme();
  const { token } = theme.useToken();
  return (
    <Layout className="min-h-screen">
      <Sider
        breakpoint="lg"
        collapsedWidth={0}
        collapsible
        collapsed={collapsed}
        trigger={null}
        theme={mode}
      >
        <div className="flex h-16 items-center px-5 text-lg font-semibold text-white">
          {collapsed ? 'A' : 'auto-afl'}
        </div>
        <Menu
          mode="inline"
          theme={mode}
          selectedKeys={[pathname]}
          items={navigationItems.map((item) => ({
            key: item.key,
            icon: item.icon,
            label: <Link href={item.href}>{item.label}</Link>,
          }))}
        />
      </Sider>
      <Layout>
        <Header
          className="flex items-center justify-between px-4"
          style={{ background: token.colorBgContainer }}
        >
          <Button
            type="text"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed((value) => !value)}
          />
          <Button
            type="text"
            aria-label="Toggle theme"
            icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
            onClick={toggle}
          />
        </Header>
        <Content className="p-4 md:p-6">
          <div className="mx-auto max-w-7xl">{children}</div>
        </Content>
      </Layout>
    </Layout>
  );
}
