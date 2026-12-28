/**
 * Email admin phía máy chủ — đọc từ biến môi trường, không hardcode trong mã.
 * `ADMIN_EMAILS`: danh sách phân tách bằng dấu phẩy. `PRIMARY_ADMIN_EMAIL`: tài khoản chính để gộp phiên.
 * Đọc tại thời điểm gọi để test có thể đổi biến môi trường mà không cần import lại module.
 */
export const adminEmails = (): readonly string[] =>
  String(process.env.ADMIN_EMAILS || '')
    .split(',')
    .map(email => email.trim().toLowerCase())
    .filter(email => email.includes('@'));

export const primaryAdminEmail = (): string =>
  String(process.env.PRIMARY_ADMIN_EMAIL || adminEmails()[0] || '').trim().toLowerCase();

export const isAdminEmail = (email: string | null | undefined): boolean =>
  typeof email === 'string' && adminEmails().includes(email.trim().toLowerCase());
