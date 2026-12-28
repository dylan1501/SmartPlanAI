// Fixture admin cho test; production lấy danh sách từ biến môi trường (xem .env.example).
// Gán đè để test không phụ thuộc biến môi trường của máy đang chạy.
process.env.ADMIN_EMAILS = 'admin@example.com,school-admin@example.com';
process.env.PRIMARY_ADMIN_EMAIL = 'admin@example.com';
import.meta.env.VITE_ADMIN_EMAILS = 'admin@example.com,school-admin@example.com';
import.meta.env.VITE_PRIMARY_ADMIN_EMAIL = 'admin@example.com';
