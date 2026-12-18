'use client';

import { DashboardOutlined } from '@ant-design/icons';
import { Card, Flex, Layout, Space, Typography, theme } from 'antd';
import type { ReactNode } from 'react';

const { Content } = Layout;

export function AuthShell({ children }: { children: ReactNode }) {
  const { token } = theme.useToken();

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Content style={{ padding: 24 }}>
        <Flex align="center" justify="center" style={{ minHeight: '100%' }}>
          <Flex vertical gap="large" style={{ width: '100%', maxWidth: 440 }}>
            <Flex align="center" justify="center" gap="small">
              <DashboardOutlined
                style={{ color: token.colorPrimary, fontSize: 28 }}
              />
              <Typography.Title level={3} style={{ margin: 0 }}>
                AFF
              </Typography.Title>
            </Flex>
            <Card styles={{ body: { padding: 32 } }}>{children}</Card>
            <Typography.Text type="secondary" style={{ textAlign: 'center' }}>
              Khu vực truy cập an toàn
            </Typography.Text>
          </Flex>
        </Flex>
      </Content>
    </Layout>
  );
}

export function AuthFooter({ children }: { children: ReactNode }) {
  return (
    <Space
      align="center"
      orientation="vertical"
      size="small"
      style={{ display: 'flex', marginTop: 24 }}
    >
      {children}
    </Space>
  );
}
