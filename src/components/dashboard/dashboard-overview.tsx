'use client';

import { CheckCircleOutlined, SafetyOutlined } from '@ant-design/icons';
import { Card, Empty, Flex, Tag, Typography } from 'antd';

export function DashboardOverview() {
  return (
    <Flex
      align="center"
      vertical
      gap="large"
      style={{ width: '100%', maxWidth: 1040, marginInline: 'auto' }}
    >
      <Flex vertical align="center" gap="small" style={{ textAlign: 'center' }}>
        <Typography.Title level={2} style={{ margin: 0 }}>
          Tổng quan
        </Typography.Title>
        <Typography.Text type="secondary">
          Chào mừng bạn đến với không gian quản trị AFF.
        </Typography.Text>
      </Flex>
      <Card
        style={{ width: '100%' }}
        styles={{
          body: { minHeight: 220, display: 'grid', placeItems: 'center' },
        }}
      >
        <Empty description="Chưa có dữ liệu hiển thị" />
      </Card>
      <Card title="Trạng thái hệ thống" style={{ width: '100%' }}>
        <Flex align="center" justify="space-between" wrap gap="middle">
          <Flex align="center" gap="middle">
            <SafetyOutlined style={{ fontSize: 24 }} />
            <Flex vertical gap={2}>
              <Typography.Text strong>Nền tảng xác thực</Typography.Text>
              <Typography.Text type="secondary">
                Đăng nhập và phiên làm việc đang hoạt động ổn định.
              </Typography.Text>
            </Flex>
          </Flex>
          <Tag icon={<CheckCircleOutlined />} color="success">
            Sẵn sàng
          </Tag>
        </Flex>
      </Card>
    </Flex>
  );
}
