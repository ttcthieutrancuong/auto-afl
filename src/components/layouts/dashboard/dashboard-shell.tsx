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
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { navigationItems } from '@/config/navigation.config';
import { authClient } from '@/lib/auth-client';
import { useTheme } from '@/providers/theme-provider';

const { Header, Sider, Content } = Layout;

export function DashboardShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { mode, toggle } = useTheme();
  const { data: session } = authClient.useSession();
  const { token } = theme.useToken();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.lg;
  const userName = session?.user.name || 'Workspace user';
  const userEmail = session?.user.email || '';

  async function handleSignOut() {
    await authClient.signOut();
    router.replace('/login');
    router.refresh();
  }

  async function handleSignOutAll() {
    await authClient.revokeSessions();
    router.replace('/login');
    router.refresh();
  }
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
    <Layout style={{ minHeight: '100vh' }}>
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
              AFF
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
              <Typography.Text strong>Tổng quan</Typography.Text>
            </Space>
            <Space size="small">
              <Button
                type="text"
                aria-label="Thông báo"
                icon={
                  <Badge dot>
                    <BellOutlined />
                  </Badge>
                }
              />
              <Button
                type="text"
                aria-label="Đổi giao diện sáng tối"
                icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
                onClick={toggle}
              />
              <Dropdown
                menu={{
                  items: [
                    {
                      key: 'profile',
                      icon: <UserOutlined />,
                      label: (
                        <Space orientation="vertical" size={0}>
                          <Typography.Text strong>{userName}</Typography.Text>
                          <Typography.Text
                            type="secondary"
                            style={{ fontSize: 12 }}
                          >
                            {userEmail}
                          </Typography.Text>
                        </Space>
                      ),
                    },
                    {
                      type: 'divider',
                    },
                    {
                      key: 'sign-out',
                      label: 'Đăng xuất thiết bị này',
                      onClick: handleSignOut,
                    },
                    {
                      key: 'sign-out-all',
                      label: 'Đăng xuất tất cả thiết bị',
                      onClick: handleSignOutAll,
                    },
                  ],
                }}
                trigger={['click']}
              >
                <Button type="text" aria-label="Mở menu tài khoản">
                  <Space>
                    <Avatar size="small" icon={<UserOutlined />} />
                    {!isMobile && <Typography.Text>{userName}</Typography.Text>}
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
            <Flex
              vertical
              gap="large"
              style={{ width: '100%', maxWidth: 1280, marginInline: 'auto' }}
            >
              <Breadcrumb items={[{ title: 'Tổng quan' }]} />
              {children}
            </Flex>
          </Flex>
        </Content>
      </Layout>
      <Drawer
        title="Điều hướng"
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
