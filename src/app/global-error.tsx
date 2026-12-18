'use client';
import { Result } from 'antd';
export default function GlobalError() {
  return (
    <html lang="vi">
      <body>
        <Result
          status="error"
          title="Đã xảy ra lỗi hệ thống"
          subTitle="Vui lòng tải lại trang và thử lại."
        />
      </body>
    </html>
  );
}
