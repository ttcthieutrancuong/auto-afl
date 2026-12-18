import { Card, Empty, Flex, Typography } from 'antd';

export default function DashboardPage() {
  return (
    <Flex vertical gap="large">
      <Flex vertical gap="small">
        <Typography.Title level={2} style={{ margin: 0 }}>
          Dashboard
        </Typography.Title>
        <Typography.Text type="secondary">
          Your workspace foundation is ready for the first real feature.
        </Typography.Text>
      </Flex>
      <Card>
        <Empty description="No dashboard data yet" />
      </Card>
    </Flex>
  );
}
