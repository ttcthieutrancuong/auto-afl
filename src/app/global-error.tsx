'use client';
import { Result } from 'antd';
export default function GlobalError() {
  return (
    <html lang="en">
      <body>
        <Result
          status="error"
          title="Unexpected application error"
          subTitle="Please reload the page."
        />
      </body>
    </html>
  );
}
