import { Result } from 'antd';
export default function NotFound() {
  return (
    <Result
      status="404"
      title="Không tìm thấy trang"
      subTitle="Trang bạn đang tìm kiếm không tồn tại hoặc đã được di chuyển."
    />
  );
}
