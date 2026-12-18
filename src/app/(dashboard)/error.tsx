'use client';
import { Button, Result } from 'antd';
export default function ErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Result
      status="error"
      title="Đã xảy ra lỗi"
      subTitle="Không thể tải nội dung trang. Vui lòng thử lại."
      extra={
        <Button type="primary" onClick={reset}>
          Thử lại
        </Button>
      }
    />
  );
}
