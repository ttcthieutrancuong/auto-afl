'use client';

import {
  BellOutlined,
  DashboardOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  MoonOutlined,
  SunOutlined,
  UserOutlined,
} from '@ant-design/icons';
import {
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  Drawer,
  Dropdown,
  Flex,
  Grid,
  Layout,
  Menu,
  Space,
  Typography,
  theme,
} from 'antd';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { navigationItems } from '@/config/navigation.config';
import { useTheme } from '@/providers/theme-provider';

const { Header, Sider, Content } = Layout;

export function DashboardShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { mode, toggle } = useTheme();
  const { token } = theme.useToken();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.lg;
  const menu = (
    <Menu
      mode="inline"
      theme={mode}
      selectedKeys={[pathname]}
      items={navigationItems.map((item) => ({
        key: item.key,
        icon: item.icon,
        label: (
          <Link href={item.href} onClick={() => setMobileMenuOpen(false)}>
            {item.label}
          </Link>
        ),
      }))}
    />
  );

  return (
    <Layout>
      <Sider
        breakpoint="lg"
        collapsedWidth={0}
        collapsible
        collapsed={isMobile || collapsed}
        trigger={null}
        theme={mode}
      >
        <Flex
          align="center"
          gap="small"
          style={{ height: 64, paddingInline: 20 }}
        >
          <DashboardOutlined
            style={{ color: token.colorPrimary, fontSize: 22 }}
          />
          {!collapsed && (
            <Typography.Text
              strong
              style={{ color: token.colorWhite, fontSize: 17 }}
            >
              auto-afl
            </Typography.Text>
          )}
        </Flex>
        {menu}
      </Sider>
      <Layout>
        <Header
          style={{
            background: token.colorBgContainer,
            paddingInline: isMobile ? 16 : 24,
          }}
        >
          <Flex
            align="center"
            justify="space-between"
            style={{ height: '100%' }}
          >
            <Space size="middle">
              <Button
                type="text"
                aria-label={
                  isMobile
                    ? 'Open navigation'
                    : collapsed
                      ? 'Expand sidebar'
                      : 'Collapse sidebar'
                }
                icon={
                  isMobile ? (
                    <MenuOutlined />
                  ) : collapsed ? (
                    <MenuUnfoldOutlined />
                  ) : (
                    <MenuFoldOutlined />
                  )
                }
                onClick={() =>
                  isMobile
                    ? setMobileMenuOpen(true)
                    : setCollapsed((value) => !value)
                }
              />
              <Typography.Text strong>Dashboard</Typography.Text>
            </Space>
            <Space size="small">
              <Button
                type="text"
                aria-label="Notifications"
                icon={
                  <Badge dot>
                    <BellOutlined />
                  </Badge>
                }
              />
              <Button
                type="text"
                aria-label="Toggle theme"
                icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
                onClick={toggle}
              />
              <Dropdown
                menu={{
                  items: [
                    {
                      key: 'profile',
                      icon: <UserOutlined />,
                      label: 'Profile',
                    },
                  ],
                }}
                trigger={['click']}
              >
                <Button type="text" aria-label="Open user menu">
                  <Space>
                    <Avatar size="small" icon={<UserOutlined />} />
                    {!isMobile && <Typography.Text>Admin</Typography.Text>}
                  </Space>
                </Button>
              </Dropdown>
            </Space>
          </Flex>
        </Header>
        <Content
          style={{
            background: token.colorBgLayout,
            padding: isMobile ? 16 : 24,
          }}
        >
          <Flex vertical gap="large">
            <Breadcrumb items={[{ title: 'Dashboard' }]} />
            {children}
          </Flex>
        </Content>
      </Layout>
      <Drawer
        title="Navigation"
        placement="left"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        styles={{ body: { padding: 0 } }}
      >
        {menu}
      </Drawer>
    </Layout>
  );
}
