# Rà soát kiến trúc & thiết kế quản trị SmartPlanAI

> Cập nhật: 17/12/2026 · Phạm vi: toàn repo · Mức độ: đề xuất (chưa thay đổi runtime)

## 1. Ảnh chụp hiện trạng

| Lớp | Hiện tại |
|---|---|
| Frontend | React 19 SPA, Vite, Tailwind v4; 1 `App.tsx` ~1.000 dòng; tab lazy-load |
| Dữ liệu | Firebase Auth (Google), Firestore, Storage; rules + pilot test |
| API | 85 file trong `api/` (Vercel functions), helper `_*.ts`; một phần chuyển Cloud Run |
| AI | Đa nhà cung cấp (Gemini/OpenAI/Claude/Grok/DeepSeek/Vilao/Gateway), pool khoá, ví |
| Kiểm thử | Vitest, rules emulator, E2E Playwright/Puppeteer |
| Quản trị | `AdminTab` + `AiBillingAdminPanel`, chỉ email trong `ADMIN_EMAILS`, kiểm quyền phía server |

**Điểm mạnh:** tách tab, lazy-load, error boundary chống màn trắng, type-check cả API, nhiều test hồi quy nội dung Toán, quy trình review chặt.

**Điểm rủi ro chính (xếp hạng):**

1. **Bundle lớn:** nhiều chunk > 500 kB; `App.tsx` kiêm routing/state/layout/banner khó bảo trì.
2. **Hai nền tảng API:** song song Vercel functions và Cloud Run, dễ lệch hành vi/timeout/secret.
3. **Quản trị tập trung một người:** allowlist email tĩnh, không có vai trò/audit/2FA.
4. **SEO phụ thuộc client:** không có prerender; metadata tĩnh chỉ đúng trang chủ.
5. **Dữ liệu Firestore tự do:** kiểu dữ liệu app không ràng buộc schema server; dễ trôi dữ liệu cũ/mới.
6. **Thiếu observability frontend:** lỗi runtime chỉ console; không có mã tương quan request.

## 2. Đề xuất cải tiến hệ thống

### P0 — ổn định (1–2 tuần)

- Tách `App.tsx` thành `AppShell`, `AppRouter`, `useAppBootstrap`, `useApiKeyBanner`; route bằng `react-router` để có deep-link và tách chunk theo route.
- Giới hạn bundle: `manualChunks` cho firebase/AI editor/katex; cảnh báo CI khi chunk chính tăng >10%.
- Hợp nhất API: giữ Cloud Run làm backend duy nhất cho chấm bài dài; Vercel chỉ phục vụ static + route ngắn, hoặc proxy.
- Chuẩn hoá response lỗi `{ code, message, requestId }`; thêm requestId vào log server/frontend.
- Sentry (hoặc tương đương) cho frontend + API, che dữ liệu học sinh.

### P1 — chất lượng (3–5 tuần)

- Sinh type Firestore từ collection thực tế; migration có phiên bản (`schemaVersion`) và script kiểm tra.
- Feature flags server-side để bật/tắt từng provider AI, tab mới, giới hạn theo trường.
- Design system tối thiểu: Button/Modal/EmptyState/PageHeader dùng chung, thay các khối lặp.
- Accessibility: focus ring, `aria-*`, đối chiếu WCAG AA cho form/soạn thảo.
- E2E: nhập đề PDF/DOCX, chấm ảnh, phát hành thi, cổng phụ huynh.

### P2 — mở rộng (sau P1)

- Offline-first cho bài làm ngắn; hàng đợi đồng bộ.
- Đa trường: tenant, branding, chính sách dữ liệu riêng.
- Kho câu hỏi có phiên bản và lịch sử sử dụng.
- Phân tích học tập có mã hoá danh tính (pseudonym).

## 3. Thiết kế quản trị

### 3.1 Vai trò & quyền

| Vai trò | Người dùng | Lớp | Nội dung | Ví/AI | Cấu hình | Audit |
|---|---|---|---|---|---|---|
| `owner` | CRUD, impersonate | toàn bộ | toàn bộ | toàn bộ | toàn bộ | xem |
| `admin` | CRUD | toàn bộ | duyệt/chia sẻ | đọc + điều chỉnh | hạn mức | xem |
| `support` | đọc, reset PIN | xem lớp được giao | xem | xem | — | xem giới hạn |
| `teacher` | lớp của mình | lớp của mình | nội dung của mình | ví của mình | AI của mình | — |

Quyền lưu ở collection `adminRoles/{uid}`: `{ role, scopes[], schoolIds[], expiresAt }`; server kiểm mỗi request, UI chỉ ẩn/hiện.

### 3.2 Màn hình

1. **Tổng quan vận hành:** hàng đợi chấm, tỷ lệ lỗi AI 24h, độ trễ P95, chi phí hôm nay, cảnh báo.
2. **Người dùng & lớp:** lọc theo trường/giáo viên; hành động: reset PIN, khoá, bàn giao lớp, impersonate (có banner thoát).
3. **Chi phí & ví:** bảng theo ngày/provider/giáo viên; duyệt hoàn tiền; hạn mức.
4. **Cấu hình AI:** pool khoá, model theo tác vụ, feature flag, kill-switch provider.
5. **Audit log:** ai làm gì, đối tượng nào, trước/sau, IP, requestId; chỉ đọc, lưu 90 ngày.
6. **Sức khoẻ hệ thống:** health Vercel/Cloud Run/Firebase, phiên bản deploy, job cron gần nhất.

### 3.3 API & bảo mật

- Namespace `admin*` hiện có giữ nguyên; bổ sung middleware `requireScope(scope)` trước handler.
- Mọi hành động ghi bắt buộc `requestId` + `reason` (tối thiểu 5 ký tự), ghi audit nguyên tử cùng transaction.
- Impersonate: token hạn 30 phút, banner “đang xem thay”, mọi ghi chú actor gốc.
- Bắt buộc 2FA (TOTP) cho `owner/admin`; allowlist IP tuỳ chọn; phiên admin 8 giờ.
- Tách project Firebase staging/production trước khi mở rộng quyền.

### 3.4 Lộ trình

1. Tuần 1: bảng `adminRoles` + middleware scope, chuyển 2 email hiện tại thành `owner`.
2. Tuần 2: audit log + màn hình audit (chỉ đọc).
3. Tuần 3: màn hình vận hành/sức khoẻ; impersonate có banner.
4. Tuần 4: 2FA + review quyền; mở `admin` cho 1–2 người tin cậy.

**Tiêu chí nghiệm thu:** mọi route `admin*` có test 403 khi thiếu scope; 100% hành động ghi có audit; owner/admin bắt buộc 2FA; không lộ email admin trong bundle.

## 4. Kế hoạch SEO

- Prerender `/`, `/lop`, `/ph` (Vite prerender hoặc route tĩnh Vercel) để bot nhận HTML đầy đủ.
- Mỗi trang công khai có `title`, description, canonical, OG riêng; app dùng `document.title` theo tab (đã có).
- Giữ `robots.txt` + `sitemap.xml`; thêm trang chính sách/quyền riêng tư để tăng tín hiệu E-E-A-T.
- Đo Core Web Vitals (LCP/INP/CLS) trước/sau; mục tiêu LCP < 2.5s trên 4G.
- Kiểm tra bằng Lighthouse CI và Google Rich Results Test.

## 5. Việc nên làm ngay trong codebase

- [x] Metadata SEO nền tảng, OG image, robots, sitemap, JSON-LD.
- [x] Banner API key có nút ẩn tạm thời theo phiên.
- [ ] Tách `App.tsx` và `manualChunks`.
- [ ] `adminRoles` + audit log.
- [ ] Sentry + requestId.
