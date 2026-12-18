'use client';

import { DashboardOutlined } from '@ant-design/icons';
import { Card, Flex, Layout, Space, Typography, theme } from 'antd';
import type { ReactNode } from 'react';

const { Content } = Layout;

export function AuthShell({ children }: { children: ReactNode }) {
  const { token } = theme.useToken();

  return (
    <Layout style={{ minHeight: '100vh', width: '100vw', overflowX: 'hidden' }}>
      <Content style={{ width: '100%', padding: 32 }}>
        <Flex
          align="center"
          justify="center"
          style={{ width: '100%', minHeight: 'calc(100vh - 64px)' }}
        >
          <Flex
            align="center"
            vertical
            gap={28}
            style={{ width: '100%', maxWidth: 440 }}
          >
            <Flex align="center" justify="center" gap={10}>
              <DashboardOutlined
                style={{ color: token.colorPrimary, fontSize: 28 }}
              />
              <Typography.Title level={3} style={{ margin: 0 }}>
                AFF
              </Typography.Title>
            </Flex>
            <Card style={{ width: '100%' }} styles={{ body: { padding: 32 } }}>
              {children}
            </Card>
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
