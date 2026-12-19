'use client';

import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  DatabaseOutlined,
  ExclamationCircleOutlined,
  LinkOutlined,
  ReloadOutlined,
  ShopOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Flex,
  Row,
  Select,
  Skeleton,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
  theme,
} from 'antd';
import { useCallback, useEffect, useState } from 'react';

type DashboardData = {
  organizations: Array<{
    id: string;
    name: string;
    role: string;
    status: string;
  }>;
  selectedOrganizationId: string;
  selectedOrganizationName: string;
  stats: Record<
    | 'shops'
    | 'products'
    | 'creators'
    | 'campaigns'
    | 'assets'
    | 'tests'
    | 'runs'
    | 'orders'
    | 'snapshots'
    | 'failedWebhooks',
    number
  >;
  shops: Array<{
    id: string;
    displayName: string | null;
    providerShopId: string;
    marketCode: string;
    status: string;
    grantedScopes: string[];
    tokenExpiresAt: string | null;
    lastSyncedAt: string | null;
    lastSyncErrorCode: string | null;
    lastSyncErrorMessage: string | null;
  }>;
  jobs: Array<{
    id: string;
    type: string;
    status: string;
    startedAt: string | null;
    completedAt: string | null;
    errorCode: string | null;
    errorMessage: string | null;
  }>;
  recentRuns: Array<{
    id: string;
    resultStatus: string | null;
    executionStatus: string;
    dataWindowStart: string | null;
    dataWindowEnd: string | null;
    completedAt: string | null;
    createdAt: string;
    videoTest: { name: string; status: string };
  }>;
};

function formatDate(value: string | null) {
  return value
    ? new Intl.DateTimeFormat('vi-VN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(value))
    : 'Chưa có';
}

function statusTag(status: string | null) {
  const color: Record<string, string> = {
    ACTIVE: 'green',
    SUCCEEDED: 'green',
    PROCESSED: 'green',
    PASSED: 'green',
    PUBLIC: 'green',
    RUNNING: 'blue',
    QUEUED: 'gold',
    WARNING: 'orange',
    FAILED: 'red',
    BLOCKED: 'red',
    REAUTH_REQUIRED: 'orange',
    DISCONNECTED: 'red',
    NOT_APPLICABLE: 'default',
  };
  return (
    <Tag color={color[status || ''] || 'default'}>{status || 'Chưa có'}</Tag>
  );
}

export function DashboardOverview() {
  const { token } = theme.useToken();
  const [data, setData] = useState<DashboardData | null>(null);
  const [organizationId, setOrganizationId] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const load = useCallback(async (id?: string) => {
    setLoading(true);
    setError(undefined);
    try {
      const query = id ? `?organizationId=${encodeURIComponent(id)}` : '';
      const response = await fetch(`/api/dashboard/overview${query}`, {
        cache: 'no-store',
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(
          body.message || body.error || 'Không thể tải dữ liệu tổng quan.',
        );
      setData(body);
      setOrganizationId(body.selectedOrganizationId);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Không thể tải dữ liệu tổng quan.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  if (loading && !data)
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 12 }} />
      </Card>
    );
  if (error && !data)
    return (
      <Alert
        type="error"
        showIcon
        message="Không thể tải dashboard"
        description={error}
        action={
          <Button onClick={() => void load(organizationId)}>Thử lại</Button>
        }
      />
    );
  if (!data) return <Empty description="Chưa có tổ chức hoạt động" />;

  const statCards = [
    {
      title: 'Cửa hàng',
      value: data.stats.shops,
      icon: <ShopOutlined />,
      anchor: 'shops',
    },
    {
      title: 'Sản phẩm',
      value: data.stats.products,
      icon: <DatabaseOutlined />,
      anchor: 'catalog',
    },
    {
      title: 'Video tests',
      value: data.stats.tests,
      icon: <CheckCircleOutlined />,
      anchor: 'tests',
    },
    {
      title: 'Đơn hàng',
      value: data.stats.orders,
      icon: <LinkOutlined />,
      anchor: 'reports',
    },
  ];

  return (
    <Flex vertical gap="large" style={{ width: '100%' }}>
      <Flex align="flex-start" justify="space-between" gap="middle" wrap>
        <div>
          <Typography.Title level={2} style={{ margin: 0 }}>
            Tổng quan
          </Typography.Title>
          <Typography.Text type="secondary">
            Theo dõi kết nối, video test, đơn hàng và dữ liệu attribution của
            AFF.
          </Typography.Text>
        </div>
        <Space wrap>
          {data.organizations.length > 1 && (
            <Select
              aria-label="Chọn tổ chức"
              value={organizationId}
              onChange={(value) => {
                setOrganizationId(value);
                void load(value);
              }}
              options={data.organizations.map((org) => ({
                value: org.id,
                label: `${org.name} · ${org.role}`,
              }))}
              style={{ minWidth: 220 }}
            />
          )}
          <Button
            icon={<ReloadOutlined />}
            onClick={() => void load(organizationId)}
            loading={loading}
          >
            Làm mới
          </Button>
        </Space>
      </Flex>

      {error && (
        <Alert
          type="warning"
          showIcon
          message="Dữ liệu có thể chưa mới nhất"
          description={error}
        />
      )}

      <Row gutter={[16, 16]}>
        {statCards.map((card) => (
          <Col xs={24} sm={12} lg={6} key={card.title}>
            <Card
              hoverable
              onClick={() => {
                window.location.hash = card.anchor;
              }}
            >
              <Statistic
                title={card.title}
                value={card.value}
                prefix={card.icon}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Card
        id="shops"
        title={
          <Space>
            <ShopOutlined /> Kết nối & cửa hàng
          </Space>
        }
        extra={
          <Button type="link" href="#operations">
            Xem vận hành
          </Button>
        }
      >
        {data.shops.length === 0 ? (
          <Empty description="Chưa kết nối TikTok Shop" />
        ) : (
          <Table
            rowKey="id"
            size="small"
            pagination={{ pageSize: 5, hideOnSinglePage: true }}
            scroll={{ x: 760 }}
            dataSource={data.shops}
            columns={[
              {
                title: 'Cửa hàng',
                render: (_, row) => (
                  <Flex vertical>
                    <Typography.Text strong>
                      {row.displayName || row.providerShopId}
                    </Typography.Text>
                    <Typography.Text type="secondary">
                      {row.marketCode}
                    </Typography.Text>
                  </Flex>
                ),
              },
              { title: 'Trạng thái', dataIndex: 'status', render: statusTag },
              {
                title: 'Quyền API',
                render: (_, row) => (
                  <Typography.Text>
                    {row.grantedScopes.length || 0} scope
                  </Typography.Text>
                ),
              },
              {
                title: 'Đồng bộ gần nhất',
                dataIndex: 'lastSyncedAt',
                render: formatDate,
              },
              {
                title: 'Token',
                render: (_, row) =>
                  row.tokenExpiresAt &&
                  new Date(row.tokenExpiresAt).getTime() < Date.now() ? (
                    <Tag color="red">Cần xác thực lại</Tag>
                  ) : (
                    <Tag color="green">Đang hoạt động</Tag>
                  ),
              },
            ]}
          />
        )}
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card id="catalog" title="Sản phẩm & creator">
            <Row gutter={[16, 16]}>
              <Col span={12}>
                <Statistic
                  title="Sản phẩm đã đồng bộ"
                  value={data.stats.products}
                />
              </Col>
              <Col span={12}>
                <Statistic title="Creator" value={data.stats.creators} />
              </Col>
              <Col span={12}>
                <Statistic title="Campaign" value={data.stats.campaigns} />
              </Col>
              <Col span={12}>
                <Statistic title="Video asset" value={data.stats.assets} />
              </Col>
            </Row>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card id="tests" title="Video tests">
            <Flex vertical gap="small">
              <Typography.Text>
                Đã tạo <strong>{data.stats.tests}</strong> test và{' '}
                <strong>{data.stats.runs}</strong> lần chạy.
              </Typography.Text>
              {data.recentRuns.length === 0 ? (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="Chưa có test run"
                />
              ) : (
                data.recentRuns.slice(0, 4).map((run) => (
                  <Flex
                    key={run.id}
                    justify="space-between"
                    align="center"
                    gap="small"
                    wrap
                  >
                    <Flex vertical>
                      <Typography.Text>{run.videoTest.name}</Typography.Text>
                      <Typography.Text type="secondary">
                        {formatDate(run.createdAt)}
                      </Typography.Text>
                    </Flex>
                    {statusTag(run.resultStatus || run.executionStatus)}
                  </Flex>
                ))
              )}
            </Flex>
          </Card>
        </Col>
      </Row>

      <Card id="reports" title="Đơn hàng & attribution">
        <Row gutter={[16, 16]}>
          <Col xs={12} sm={6}>
            <Statistic title="Đơn hàng" value={data.stats.orders} />
          </Col>
          <Col xs={12} sm={6}>
            <Statistic
              title="Attribution snapshot"
              value={data.stats.snapshots}
            />
          </Col>
          <Col xs={12} sm={6}>
            <Statistic title="Campaign" value={data.stats.campaigns} />
          </Col>
          <Col xs={12} sm={6}>
            <Statistic title="Video asset" value={data.stats.assets} />
          </Col>
        </Row>
        <Alert
          style={{ marginTop: 16 }}
          type="info"
          showIcon
          message="Số liệu attribution hiển thị là số liệu TikTok cung cấp; không phải mapping chính xác từng order vào video."
        />
      </Card>

      <Card id="operations" title="Đồng bộ & vận hành">
        <Flex vertical gap="middle">
          <Flex gap="middle" wrap>
            <Tag icon={<ClockCircleOutlined />}>
              Job gần đây: {data.jobs.length}
            </Tag>
            <Tag
              icon={<WarningOutlined />}
              color={data.stats.failedWebhooks ? 'red' : 'green'}
            >
              Webhook lỗi: {data.stats.failedWebhooks}
            </Tag>
          </Flex>
          {data.jobs.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="Chưa có job đồng bộ"
            />
          ) : (
            <Table
              rowKey="id"
              size="small"
              pagination={false}
              scroll={{ x: 700 }}
              dataSource={data.jobs}
              columns={[
                { title: 'Loại', dataIndex: 'type' },
                { title: 'Trạng thái', dataIndex: 'status', render: statusTag },
                {
                  title: 'Bắt đầu',
                  dataIndex: 'startedAt',
                  render: formatDate,
                },
                {
                  title: 'Lỗi',
                  render: (_, row) =>
                    row.errorCode ? (
                      <Typography.Text type="danger">
                        {row.errorCode}
                      </Typography.Text>
                    ) : (
                      <Typography.Text type="secondary">
                        Không có
                      </Typography.Text>
                    ),
                },
              ]}
            />
          )}
        </Flex>
      </Card>

      <Card>
        <Flex align="center" gap="middle">
          <ExclamationCircleOutlined
            style={{ color: token.colorTextSecondary }}
          />
          <Typography.Text type="secondary">
            Các thao tác kết nối, đồng bộ và override đều được bảo vệ bằng quyền
            server-side. Dữ liệu nhạy cảm không được hiển thị trên dashboard.
          </Typography.Text>
        </Flex>
      </Card>
    </Flex>
  );
}
