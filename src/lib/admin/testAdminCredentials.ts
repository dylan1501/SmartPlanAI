/**
 * Cổng "Đăng nhập Admin test" ở trang chào — CHỈ dùng cho môi trường test.
 *
 * CẢNH BÁO: đây là đăng nhập demo phía client, KHÔNG phải bảo mật thật.
 * - Tên/mật khẩu nằm sẵn trong mã JS gửi xuống trình duyệt; ai đọc bundle cũng thấy.
 * - Đăng nhập đúng chỉ mở phiên khách ẩn danh có cờ demo admin (hiện tab Quản trị để xem giao diện).
 *   Máy chủ (`api/_admin.ts` → `requireAdmin`) vẫn từ chối mọi API quản trị với phiên này:
 *   quyền thật chỉ dành cho token Google đã xác minh email nằm trong `ADMIN_EMAILS`.
 * - Không dùng tên/mật khẩu này ở API/máy chủ, không thêm provider email/password của Firebase.
 * - Phải tắt trước khi phát hành thật: bản build chỉ hiện form khi `VITE_ENABLE_TEST_ADMIN_LOGIN=true`.
 */
export const TEST_ADMIN_USERNAME = 'admin';
export const TEST_ADMIN_PASSWORD = '123456';

/** Phần của `import.meta.env` mà cổng test cần — nhận qua tham số để test không phụ thuộc Vite. */
export interface TestAdminEnv {
  DEV?: boolean;
  VITE_ENABLE_TEST_ADMIN_LOGIN?: string;
}

/** Bật khi chạy `npm run dev`, hoặc khi bản build được dựng với `VITE_ENABLE_TEST_ADMIN_LOGIN=true`. */
export const isTestAdminLoginEnabled = (env: TestAdminEnv): boolean =>
  env.DEV === true || env.VITE_ENABLE_TEST_ADMIN_LOGIN === 'true';

/** So khớp chính xác: phân biệt hoa thường, không tự cắt khoảng trắng. */
export const isValidTestAdminCredential = (username: string, password: string): boolean =>
  username === TEST_ADMIN_USERNAME && password === TEST_ADMIN_PASSWORD;
