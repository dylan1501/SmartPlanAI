// Fixture admin cho test; production lấy danh sách từ biến môi trường (xem .env.example).
process.env.ADMIN_EMAILS ||= 'congapro60@gmail.com,cuong.vuviet@thedeweyschools.edu.vn';
process.env.PRIMARY_ADMIN_EMAIL ||= 'congapro60@gmail.com';
import.meta.env.VITE_ADMIN_EMAILS ||= 'congapro60@gmail.com,cuong.vuviet@thedeweyschools.edu.vn';
import.meta.env.VITE_PRIMARY_ADMIN_EMAIL ||= 'congapro60@gmail.com';
