import { Card, Typography } from 'antd';
export default function DashboardPage() {
  return (
    <>
      <Typography.Title level={2}>Dashboard</Typography.Title>
      <Typography.Paragraph type="secondary">
        Your workspace foundation is ready for the first real feature.
      </Typography.Paragraph>
      <Card title="Getting started">
        <Typography.Text>
          Connect a feature module when a product requirement is available.
        </Typography.Text>
      </Card>
    </>
  );
}
