/**
 * Quyền quản trị của CHỦ DỰ ÁN. Dùng chung cho giao diện (ẩn/hiện tab) và máy chủ (kiểm thật).
 * Giao diện chỉ để ẩn tab — quyền thật luôn được kiểm lại ở máy chủ bằng token Google đã xác minh.
 */
/**
 * Danh sách email admin lấy từ biến môi trường phía client, không hardcode trong mã.
 * Đây chỉ là danh sách để ẩn/hiện giao diện; máy chủ kiểm lại bằng `ADMIN_EMAILS` riêng.
 */
const parseEmails = (raw: string | undefined): readonly string[] =>
  String(raw || '').split(',').map(email => email.trim().toLowerCase()).filter(email => email.includes('@'));

export const ADMIN_EMAILS: readonly string[] = parseEmails(
  (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_ADMIN_EMAILS,
);

/** Tài khoản chính: mọi mail admin khác được gộp phiên vào uid của mail này (xem api/_admin-link.ts). */
export const PRIMARY_ADMIN_EMAIL: string = (
  (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_PRIMARY_ADMIN_EMAIL
  || ADMIN_EMAILS[0]
  || ''
).trim().toLowerCase();

export const isAdminEmail = (email: string | null | undefined): boolean =>
  typeof email === 'string' && ADMIN_EMAILS.includes(email.trim().toLowerCase());

/**
 * Ngày bộ đếm token bắt đầu chạy trên production (commit 00ceefc, 24/09/2026, giờ VN).
 * Trước ngày này app KHÔNG có số token theo người — chỉ phân bổ ƯỚC TÍNH từ tổng Google thực thu.
 */
export const METERING_START_DAY = '2026-09-24';

/** Folder Drive "Lộ trình Toán THPT": mỗi lớp 1 Google Sheet "26-27-<Lớp>-<Giáo viên>" (tab MOET/TDS). */
export const CLASS_FILES_FOLDER_ID = '1D4kbvNEPJhk63G98AYhdcGCqUnaZRv0c';
