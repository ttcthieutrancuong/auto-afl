'use client';

import { LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, Button, Form, Input, Result, Space, Typography } from 'antd';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AuthFooter } from '@/components/auth/auth-shell';
import { authClient } from '@/lib/auth-client';
import { getSafeCallbackUrl } from '@/lib/auth-redirect';

type AuthFormValues = {
  name?: string;
  email: string;
  password?: string;
  confirmPassword?: string;
};

function getErrorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message.length > 0) {
      const normalizedMessage = message.toLowerCase();
      if (normalizedMessage.includes('invalid email or password'))
        return 'Email hoặc mật khẩu không chính xác.';
      if (normalizedMessage.includes('email not verified'))
        return 'Email của bạn chưa được xác minh.';
      if (normalizedMessage.includes('already exists'))
        return 'Email này đã được đăng ký.';
      if (normalizedMessage.includes('password'))
        return 'Mật khẩu chưa đáp ứng yêu cầu hoặc không hợp lệ.';
      if (
        normalizedMessage.includes('token') ||
        normalizedMessage.includes('expired')
      )
        return 'Liên kết đã hết hạn hoặc không hợp lệ.';
      if (normalizedMessage.includes('network'))
        return 'Không thể kết nối đến hệ thống. Vui lòng thử lại.';
    }
  }

  return 'Đã xảy ra lỗi. Vui lòng thử lại sau.';
}

function FormHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Space
      orientation="vertical"
      size={4}
      style={{ display: 'flex', marginBottom: 24 }}
    >
      <Typography.Title level={3} style={{ margin: 0 }}>
        {title}
      </Typography.Title>
      <Typography.Text type="secondary">{description}</Typography.Text>
    </Space>
  );
}

function FormError({ message }: { message: string | null }) {
  return message ? <Alert showIcon type="error" message={message} /> : null;
}

export function LoginForm({
  callbackUrl = '/dashboard',
  showPasswordResetSuccess = false,
}: {
  callbackUrl?: string;
  showPasswordResetSuccess?: boolean;
}) {
  const router = useRouter();
  const [form] = Form.useForm<AuthFormValues>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(values: AuthFormValues) {
    setError(null);
    setLoading(true);
    const result = await authClient.signIn.email({
      email: values.email,
      password: values.password ?? '',
      rememberMe: true,
      callbackURL: getSafeCallbackUrl(callbackUrl),
    });
    setLoading(false);

    if (result.error) {
      setError(getErrorMessage(result.error));
      return;
    }

    router.replace(getSafeCallbackUrl(callbackUrl));
    router.refresh();
  }

  return (
    <>
      <FormHeading
        title="Chào mừng bạn trở lại"
        description="Đăng nhập để tiếp tục sử dụng hệ thống."
      />
      {showPasswordResetSuccess && (
        <Alert
          showIcon
          type="success"
          message="Mật khẩu đã được cập nhật. Vui lòng đăng nhập lại."
          style={{ marginBottom: 16 }}
        />
      )}
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        requiredMark={false}
      >
        <Form.Item
          label="Địa chỉ email"
          name="email"
          rules={[
            { required: true, message: 'Vui lòng nhập địa chỉ email.' },
            { type: 'email', message: 'Vui lòng nhập email hợp lệ.' },
          ]}
        >
          <Input
            prefix={<MailOutlined />}
            placeholder="email@vidu.com"
            autoComplete="email"
            size="large"
          />
        </Form.Item>
        <Form.Item
          label="Mật khẩu"
          name="password"
          rules={[{ required: true, message: 'Vui lòng nhập mật khẩu.' }]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            placeholder="Nhập mật khẩu"
            autoComplete="current-password"
            size="large"
          />
        </Form.Item>
        <FormError message={error} />
        <Button
          block
          htmlType="submit"
          type="primary"
          size="large"
          loading={loading}
          style={{ marginTop: 16 }}
        >
          Đăng nhập
        </Button>
      </Form>
      <AuthFooter>
        <Link href="/forgot-password">Quên mật khẩu?</Link>
        <Typography.Text type="secondary">
          Chưa có tài khoản?{' '}
          <Link
            href={`/register?callbackUrl=${encodeURIComponent(getSafeCallbackUrl(callbackUrl))}`}
          >
            Đăng ký ngay
          </Link>
        </Typography.Text>
      </AuthFooter>
    </>
  );
}

export function RegisterForm({
  callbackUrl = '/dashboard',
}: {
  callbackUrl?: string;
}) {
  const router = useRouter();
  const [form] = Form.useForm<AuthFormValues>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(values: AuthFormValues) {
    setError(null);
    setLoading(true);
    const result = await authClient.signUp.email({
      name: values.name ?? '',
      email: values.email,
      password: values.password ?? '',
      callbackURL: `/verify-email?email=${encodeURIComponent(values.email)}&callbackUrl=${encodeURIComponent(getSafeCallbackUrl(callbackUrl))}`,
    });
    setLoading(false);

    if (result.error) {
      setError(getErrorMessage(result.error));
      return;
    }

    router.push(
      `/verify-email?email=${encodeURIComponent(values.email)}&callbackUrl=${encodeURIComponent(getSafeCallbackUrl(callbackUrl))}`,
    );
  }

  return (
    <>
      <FormHeading
        title="Tạo tài khoản"
        description="Đăng ký tài khoản để truy cập hệ thống an toàn."
      />
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        requiredMark={false}
      >
        <Form.Item
          label="Họ và tên"
          name="name"
          rules={[{ required: true, message: 'Vui lòng nhập họ và tên.' }]}
        >
          <Input
            prefix={<UserOutlined />}
            placeholder="Nguyễn Văn A"
            autoComplete="name"
            size="large"
          />
        </Form.Item>
        <Form.Item
          label="Địa chỉ email"
          name="email"
          rules={[
            { required: true, message: 'Vui lòng nhập địa chỉ email.' },
            { type: 'email', message: 'Vui lòng nhập email hợp lệ.' },
          ]}
        >
          <Input
            prefix={<MailOutlined />}
            placeholder="email@vidu.com"
            autoComplete="email"
            size="large"
          />
        </Form.Item>
        <Form.Item
          label="Mật khẩu"
          name="password"
          rules={[
            { required: true, message: 'Vui lòng tạo mật khẩu.' },
            { min: 8, message: 'Mật khẩu cần tối thiểu 8 ký tự.' },
          ]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            placeholder="Tối thiểu 8 ký tự"
            autoComplete="new-password"
            size="large"
          />
        </Form.Item>
        <Form.Item
          label="Xác nhận mật khẩu"
          name="confirmPassword"
          dependencies={['password']}
          rules={[
            { required: true, message: 'Vui lòng xác nhận mật khẩu.' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                return !value || getFieldValue('password') === value
                  ? Promise.resolve()
                  : Promise.reject(new Error('Mật khẩu xác nhận không khớp.'));
              },
            }),
          ]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            placeholder="Nhập lại mật khẩu"
            autoComplete="new-password"
            size="large"
          />
        </Form.Item>
        <FormError message={error} />
        <Button
          block
          htmlType="submit"
          type="primary"
          size="large"
          loading={loading}
          style={{ marginTop: 16 }}
        >
          Tạo tài khoản
        </Button>
      </Form>
      <AuthFooter>
        <Typography.Text type="secondary">
          Đã có tài khoản? <Link href="/login">Đăng nhập</Link>
        </Typography.Text>
      </AuthFooter>
    </>
  );
}

export function ForgotPasswordForm() {
  const [form] = Form.useForm<AuthFormValues>();
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(values: AuthFormValues) {
    setError(null);
    setLoading(true);
    const result = await authClient.requestPasswordReset({
      email: values.email,
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);

    if (result.error) {
      setError(getErrorMessage(result.error));
      return;
    }

    setSubmitted(true);
  }

  if (submitted) {
    return (
      <Result
        status="success"
        title="Kiểm tra email của bạn"
        subTitle="Nếu email tồn tại trong hệ thống, chúng tôi đã gửi liên kết đặt lại mật khẩu."
        extra={
          <Link href="/login">
            <Button type="primary">Quay lại đăng nhập</Button>
          </Link>
        }
      />
    );
  }

  return (
    <>
      <FormHeading
        title="Đặt lại mật khẩu"
        description="Nhập email để nhận liên kết đặt lại mật khẩu an toàn."
      />
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        requiredMark={false}
      >
        <Form.Item
          label="Địa chỉ email"
          name="email"
          rules={[
            { required: true, message: 'Vui lòng nhập địa chỉ email.' },
            { type: 'email', message: 'Vui lòng nhập email hợp lệ.' },
          ]}
        >
          <Input
            prefix={<MailOutlined />}
            placeholder="email@vidu.com"
            autoComplete="email"
            size="large"
          />
        </Form.Item>
        <FormError message={error} />
        <Button
          block
          htmlType="submit"
          type="primary"
          size="large"
          loading={loading}
          style={{ marginTop: 16 }}
        >
          Gửi liên kết đặt lại
        </Button>
      </Form>
      <AuthFooter>
        <Link href="/login">Quay lại đăng nhập</Link>
      </AuthFooter>
    </>
  );
}

export function ResetPasswordForm({ token }: { token?: string }) {
  const router = useRouter();
  const [form] = Form.useForm<AuthFormValues>();
  const [error, setError] = useState<string | null>(
    token ? null : 'Liên kết đặt lại mật khẩu không tồn tại hoặc không hợp lệ.',
  );
  const [loading, setLoading] = useState(false);

  async function handleSubmit(values: AuthFormValues) {
    if (!token) return;
    setError(null);
    setLoading(true);
    const result = await authClient.resetPassword({
      newPassword: values.password ?? '',
      token,
    });
    setLoading(false);

    if (result.error) {
      setError(getErrorMessage(result.error));
      return;
    }

    router.replace('/login?reset=success');
  }

  return (
    <>
      <FormHeading
        title="Tạo mật khẩu mới"
        description="Sử dụng mật khẩu mạnh và không dùng lại ở nơi khác."
      />
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        requiredMark={false}
      >
        <Form.Item
          label="Mật khẩu mới"
          name="password"
          rules={[
            { required: true, message: 'Vui lòng nhập mật khẩu mới.' },
            { min: 8, message: 'Mật khẩu cần tối thiểu 8 ký tự.' },
          ]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            autoComplete="new-password"
            size="large"
          />
        </Form.Item>
        <Form.Item
          label="Xác nhận mật khẩu"
          name="confirmPassword"
          dependencies={['password']}
          rules={[
            { required: true, message: 'Vui lòng xác nhận mật khẩu.' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                return !value || getFieldValue('password') === value
                  ? Promise.resolve()
                  : Promise.reject(new Error('Mật khẩu xác nhận không khớp.'));
              },
            }),
          ]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            autoComplete="new-password"
            size="large"
          />
        </Form.Item>
        <FormError message={error} />
        <Button
          block
          htmlType="submit"
          type="primary"
          size="large"
          loading={loading}
          disabled={!token}
          style={{ marginTop: 16 }}
        >
          Cập nhật mật khẩu
        </Button>
      </Form>
      <AuthFooter>
        <Link href="/login">Quay lại đăng nhập</Link>
      </AuthFooter>
    </>
  );
}

export function VerifyEmailForm({
  email,
  token,
  callbackUrl = '/dashboard',
}: {
  email?: string;
  token?: string;
  callbackUrl?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    void authClient.verifyEmail({ query: { token } }).then((result) => {
      if (cancelled) return;
      setLoading(false);
      if (result.error) setError(getErrorMessage(result.error));
      else router.replace(getSafeCallbackUrl(callbackUrl));
    });

    return () => {
      cancelled = true;
    };
  }, [callbackUrl, router, token]);

  async function resend() {
    if (!email) return;
    setError(null);
    setLoading(true);
    const result = await authClient.sendVerificationEmail({
      email,
      callbackURL: getSafeCallbackUrl(callbackUrl),
    });
    setLoading(false);
    if (result.error) setError(getErrorMessage(result.error));
    else setSent(true);
  }

  if (token && loading)
    return (
      <Result
        status="info"
        title="Đang xác minh email"
        subTitle="Vui lòng chờ trong giây lát."
      />
    );

  return (
    <Result
      status={error ? 'error' : 'info'}
      title={error ? 'Không thể xác minh email' : 'Xác minh email'}
      subTitle={
        error ?? `Liên kết xác minh đã được gửi${email ? ` đến ${email}` : ''}.`
      }
      extra={
        <Space>
          {email && (
            <Button type="primary" onClick={resend} loading={loading}>
              {sent ? 'Đã gửi email' : 'Gửi lại email'}
            </Button>
          )}
          <Link href="/login">
            <Button>Quay lại đăng nhập</Button>
          </Link>
        </Space>
      }
    />
  );
}
