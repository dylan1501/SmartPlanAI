<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/6c839a1d-7797-4bd5-81c8-52a829fe6610

## Tính năng: soạn từ tài liệu có sẵn

| Luồng | Vào từ đâu | Định dạng | Ghi chú |
|---|---|---|---|
| Soạn giáo án từ tài liệu tham khảo | Menu **Soạn giáo án** → mục *Tài liệu tham khảo* → **+ Thêm** | PDF, DOCX, XLSX/XLS, TXT, MD, ảnh PNG/JPG/WEBP | Ảnh và PDF scan được AI đọc chữ (OCR, cần API key). Tệp không lấy được chữ thì báo tên tệp và lý do, không thêm vào. Tài liệu dài chỉ dùng khoảng 30.000 ký tự đầu. |
| Nâng cấp giáo án từ file giáo án | Menu **Nâng cấp giáo án** | DOCX, PDF (DOC nếu thực chất là DOCX) | Giữ layout gốc chỉ khi tải lên `.docx`. |
| Tạo phiếu trực tiếp từ tài liệu | Menu **Tạo phiếu từ tài liệu** (`/tai-lieu/phieu-hoc-tap`) | PDF, DOCX, DOC, TXT, MD, ảnh PNG/JPG/WEBP | Không cần giáo án trước. Tối đa 5 tệp, mỗi tệp ≤ 10 MB. Chọn *Phiếu học tập tại lớp* hoặc *Phiếu bài tập về nhà*, lớp/môn tuỳ chọn. Xem trước, Sao chép, Xuất Word A4. |
| Bài giảng từ tài liệu (`/lesson-gen`) | Menu **Bài giảng từ tài liệu** | DOCX, PDF có chữ, XLSX/XLS, TXT, MD | Tối đa 10 MB và 150.000 ký tự. Chưa nhận ảnh/PDF scan. |

Chung cho OCR: PDF có dưới 50 ký tự chữ được coi là bản scan; hệ thống đọc 6 trang đầu. File `.doc` đời cũ (Word 97-2003) cần lưu lại thành `.docx`.

## Trạng thái và lỗi tác vụ AI

- Các luồng AI chính hiển thị bước đang chạy, số giây đã chờ và cảnh báo khi quá 20/60 giây thay vì chỉ xoay vòng.
- Khi lỗi, thẻ chuyển đỏ, giữ thông báo và có nút **Thử lại**.
- Áp dụng: Soạn giáo án, Bảng Kiểm tra, tạo phiếu từ tài liệu, phân tích cả lớp, AI tự giải đề.
- Component dùng chung: `src/components/features/ai/AiTaskStatus.tsx`.

## Triển khai Vercel

- Gói Hobby giới hạn hàm tối đa **60 giây**. `vercel.json` đang khai 60 cho `api/grade-homework.ts` và `api/ai-relay.ts`; khai 840/300 sẽ làm Vercel từ chối deployment trước khi build.
- Muốn chấm bài dài hoặc relay AI quá 60 giây phải nâng gói Pro rồi tăng lại `maxDuration` và cập nhật test tương ứng.
- Form Admin test chỉ có trên bản build khi đặt `VITE_ENABLE_TEST_ADMIN_LOGIN=true`; không đặt biến này trên Production.

## Trang Quản trị

**Vào từ đâu:** menu trái → **Quản trị** (mục cuối; trên điện thoại bấm **Menu** ở thanh dưới). Mục này chỉ hiện khi:

- đăng nhập Google bằng email đã xác minh nằm trong `VITE_ADMIN_EMAILS` (giao diện) và `ADMIN_EMAILS` (máy chủ), hoặc
- đang ở phiên demo admin (xem *Đăng nhập Admin test* bên dưới).

**Cấu hình bắt buộc:** đặt các biến sau trong `.env.local` khi chạy máy và Environment Variables trên Vercel (Production + Preview):
```bash
VITE_ADMIN_EMAILS=admin1@example.com,admin2@example.com
VITE_PRIMARY_ADMIN_EMAIL=admin1@example.com
ADMIN_EMAILS=admin1@example.com,admin2@example.com
PRIMARY_ADMIN_EMAIL=admin1@example.com
```
Thiếu biến thì tab Quản trị ẩn và API quản trị từ chối mọi người.

**Quyền thật nằm ở máy chủ:** mọi action `admin*` của `/api/classroom` đi qua `requireAdmin` (`api/_admin.ts`), chỉ nhận token Google đã xác minh email, không ẩn danh, email thuộc `ADMIN_EMAILS` (biến môi trường). Phiên demo admin chỉ xem được khung trang; dữ liệu bị từ chối ("Cần đăng nhập tài khoản quản trị.").

| Mục | Làm được |
|---|---|
| 1. Ai đã dùng web | Xem tài khoản giáo viên (tên, email, ngày tạo, đăng nhập/hoạt động gần nhất, số lớp) và số phiên học sinh ẩn danh. **Chỉ đọc.** |
| 2. Lớp học theo giáo viên | Xem sĩ số, bài giao/nộp/AI đã chấm, Sheet đã nối; cảnh báo mã lớp trùng. **Chỉ đọc.** |
| 3. Cài đặt tính tiền | Sửa tỷ giá USD, % phí dịch vụ ví, tổng chi trước ngày có bộ đếm. |
| 4. Chi phí AI theo giáo viên | Tính tiền theo khoảng ngày, xuất bảng kê CSV. |
| 5. Chuẩn bị lớp từ folder Drive | Tạo lớp cho một giáo viên từ Sheet trong Drive, nối file điểm thi. |
| 6–10 và công cụ vận hành | Nhóm email dùng khoá AI chung, tài khoản nhận tiền nạp, mã giảm giá, điều chỉnh ví giáo viên, sao kê tháng, nhiều khoá Gemini, đo model chấm, các bảng khôi phục sự cố. |

**Chưa có:** tạo, khoá/mở khoá, xoá tài khoản giáo viên; đổi quyền (thêm hoặc hạ admin). Máy chủ có trả trường `disabled` nhưng giao diện không hiện và chưa có API đổi. Giáo viên tự có tài khoản khi đăng nhập Google lần đầu; muốn thêm admin phải cập nhật `ADMIN_EMAILS`/`VITE_ADMIN_EMAILS` trong môi trường rồi phát hành lại. Email **không** còn hardcode trong mã.

### Đăng nhập Admin test (chỉ môi trường test)

- Tài khoản: **`admin` / `123456`**, form "Đăng nhập Admin test" ở trang chào (dưới nút "Xem chế độ demo").
- Hiện khi chạy `npm run dev`, hoặc khi bản build được dựng với `VITE_ENABLE_TEST_ADMIN_LOGIN=true`. Bản build thiếu biến này không hiện form.
- Đăng nhập đúng = vào phiên khách ẩn danh có cờ demo admin (`handleDemoLogin(true)`), thấy tab Quản trị nhưng không đọc/sửa được dữ liệu quản trị thật.
- ⚠️ Không phải bảo mật: tên/mật khẩu nằm trong mã JS gửi xuống trình duyệt (`src/lib/admin/testAdminCredentials.ts`), không dùng ở máy chủ. **Tắt** bằng cách xoá biến hoặc để trống rồi build lại; không bật trên bản phát hành thật.

## Run Locally

**Prerequisites:** Node.js 22 (xem `.nvmrc` / `engines` trong `package.json`)


1. Install dependencies:
   `npm install`
2. Đặt `VITE_GEMINI_API_KEY` trong `.env.local` (và các biến admin nếu cần)
3. Run the app:
   `npm run dev`
