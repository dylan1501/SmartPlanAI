<div align="center">

<img src="public/logo.svg" alt="SmartPlanAI" width="360">

### Trợ lý AI cho giáo viên THPT Việt Nam

Soạn giáo án · Tạo đề kiểm tra · Chấm tự luận · Quản lý lớp học — trên một nền tảng.

[![Live](https://img.shields.io/badge/Production-smartplanai.vercel.app-2563EB?style=flat-square)](https://smartplanai.vercel.app)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%C2%B7%20Firestore%20%C2%B7%20Storage-FFCA28?style=flat-square&logo=firebase)](https://firebase.google.com)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel%20%2B%20Cloud%20Run-000000?style=flat-square&logo=vercel)](https://vercel.com)

</div>

---

## Giới thiệu

SmartPlanAI giúp giáo viên giảm thời gian cho việc hành chính để dành nhiều hơn cho học sinh: AI soạn bản nháp giáo án theo CV 5512, tạo đề theo ma trận, chấm tự luận theo rubric, trong khi giáo viên luôn giữ quyền duyệt và chỉnh sửa cuối cùng. Ứng dụng còn có quản lý lớp, sổ điểm, cổng học sinh/phụ huynh, bài học tương tác và thư viện tài liệu.

**Hơn 1000 giáo viên THPT đã tin dùng SmartPlanAI.**

<div align="center">
<img src="docs/screenshots/landing.png" alt="Trang chủ SmartPlanAI" width="880">
</div>

## Tính năng chính

| Nhóm | Chức năng |
|---|---|
| **Soạn giáo án** | Giáo án CV 5512, giáo án Toán và mẫu tuỳ chỉnh; AI đề xuất, giáo viên biên tập |
| **Bảng Kiểm tra** | Tạo đề theo ma trận Bloom, soát lỗi, trộn đề; nhập đề từ PDF / DOCX / Excel; nhận ảnh Toán → LaTeX |
| **Chấm điểm AI** | Nhận ảnh bài nộp, chấm theo rubric, gợi ý nhận xét; duyệt và sửa trước khi trả bài |
| **Lớp học** | Học sinh, mã PIN, bài giao, sổ điểm nhiều chiều, đồng bộ Google Sheet, cổng phụ huynh |
| **Bài học tương tác** | Bài học nhiều bước, luyện tập phân hoá, chế độ trình chiếu |
| **Thư viện & mẫu** | Lưu giáo án cá nhân, mẫu dùng chung, kho tài liệu tái sử dụng |
| **Xuất bản** | Word (.docx) · PDF · LaTeX / Overleaf, bố cục A4 chuẩn |
| **Gia sư AI** | Chat, công cụ AI, giải đề có lời giải chi tiết |
| **Dự giờ** | Biên bản dự giờ theo Danielson, tự đánh giá và lưu trữ |
| **Cổng học sinh** | Vào lớp bằng mã, làm bài, xem kết quả và nhận xét |

<div align="center">
<img src="docs/screenshots/dashboard.png" alt="Bảng điều khiển SmartPlanAI" width="880">
</div>

> **Nguyên tắc:** AI là người soạn nháp — giáo viên là người quyết định. Mọi điểm và nội dung đều có thể xem lại trước khi gửi học sinh.

## Kiến trúc

```mermaid
flowchart LR
  T[Giáo viên / Học sinh / Phụ huynh] --> SPA[React SPA · Vite]
  SPA -->|Firebase SDK| FB[(Firebase Auth · Firestore · Storage)]
  SPA -->|/api| VF[API Vercel]
  VF --> FB
  VF --> AI{AI Providers<br/>Gemini · OpenAI · Claude<br/>Vilao · Gateway}
  VF --> CR[Cloud Run<br/>chấm bài dài]
  CR --> FB
  CR --> AI
  VF --> GSheet[Google Sheets]
```

- **Frontend:** React 19, TypeScript strict, Vite, Tailwind CSS v4, Motion, KaTeX.
- **Dữ liệu:** Firebase Auth (Google), Firestore (rules + pilot tests), Cloud Storage; không có backend CRUD riêng cho dữ liệu trường.
- **API:** thư mục `api/` (Vercel functions) + `server/` (Cloud Run) cho tác vụ chấm bài dài và cron.
- **Kiểm thử:** Vitest (đơn vị/tích hợp), Firebase Emulator cho rules, Playwright + Puppeteer cho luồng E2E.
- **Chất lượng:** `tsc --noEmit` cho cả app và API trong CI, quy chuẩn commit và review thủ công.

## Bắt đầu

**Yêu cầu:** Node.js 22+, project Firebase (Auth + Firestore + Storage) và một API key AI.

```bash
git clone https://github.com/dylan1501/SmartPlanAI.git
cd SmartPlanAI
npm ci
cp .env.example .env.local
```

Điền các biến bắt buộc trong `.env.local` (xem hướng dẫn chi tiết: [`docs/HUONG_DAN_CAU_HINH_VERCEL_VA_API_KEY.md`](docs/HUONG_DAN_CAU_HINH_VERCEL_VA_API_KEY.md)):

- Firebase Web SDK: `VITE_FIREBASE_*`
- `GEMINI_API_KEY` (hoặc `GRADING_GEMINI_API_KEY`)
- Chạy `npm run dev` → http://localhost:3000

> Localhost mặc định gọi API production. Đặt `VITE_API_TARGET` nếu muốn trỏ backend khác; thao tác lưu/nộp/chấm sẽ tác động dữ liệu thật.

### Scripts

| Lệnh | Mô tả |
|---|---|
| `npm run dev` | Dev server (cổng 3000) |
| `npm run lint` | Type-check toàn app |
| `npm run lint:api` | Type-check thư mục `api/` |
| `npm run build` | Build production (chunk tách theo tab) |
| `npm run test` | Vitest (đơn vị / tích hợp) |
| `npm run test:rules` | Firestore + Storage rules qua emulator |
| `npm run build:cloudrun` | Build app + server cho Cloud Run |

## Kiểm thử & chất lượng

```bash
npm run lint && npm run lint:api
npm run test
npm run build
```

- Không commit khi `lint`, `lint:api` hoặc `build` còn lỗi.
- UI thay đổi phải được kiểm trên trình duyệt thật ở desktop và mobile (320–1920px).
- Quy ước nhánh: `feat/*`, `fix/*`; merge vào `main` qua PR hoặc review trực tiếp.

## Triển khai

- **Vercel:** repo được kết nối sẵn; cấu hình `vercel.json` dùng `maxDuration` 60s cho gói Hobby.
- **Cloud Run:** tác vụ chấm bài dài/cron chạy tại service riêng (`scripts/cloudrun-deploy.py`).
- **Biến môi trường:** thêm trong Vercel → Settings → Environment Variables; `VITE_*` cần redeploy.
- **Kiểm tra sau deploy:** `curl -s https://smartplanai.vercel.app/api/health/firebase-admin` phải trả `{"ok":true}`.
- Chi tiết đầy đủ + cách lấy từng API key: [`docs/HUONG_DAN_CAU_HINH_VERCEL_VA_API_KEY.md`](docs/HUONG_DAN_CAU_HINH_VERCEL_VA_API_KEY.md).

## Quản trị

Tab **Quản trị** chỉ hiện với email trong danh sách admin (kiểm cả ở máy chủ). Hiện có: người dùng, lớp theo giáo viên, mã lớp, dùng thử/ví AI, chi phí token, tỷ giá VCB, cấu hình AI và ví.

Đề xuất mở rộng (vai trò, audit log, phân quyền, 2FA): xem [`docs/DE_XUAT_KIEN_TRUC_VA_ADMIN.md`](docs/DE_XUAT_KIEN_TRUC_VA_ADMIN.md).

## SEO

- Metadata đầy đủ trong `index.html`: canonical, Open Graph, Twitter Card, robots, structured data (`SoftwareApplication`, `Organization`, `WebSite`).
- `public/robots.txt`, `public/sitemap.xml`, ảnh chia sẻ `public/og-image.png`.
- SPA cập nhật `document.title` theo tab; đề xuất prerender/SSR nằm trong tài liệu kiến trúc.

## Cấu trúc repo

```
src/
  components/tabs/       Mỗi file = một tab chức năng
  components/features/   Thành phần theo tính năng
  components/layout/     Sidebar, Header
  hooks/                 State & luồng dữ liệu
  lib/                   AI providers, Firebase, classroom, dewey...
  utils/                 Export, chấm điểm, nhập đề...
  pages/                 Cổng học sinh, phụ huynh, live lesson
  types.ts               Kiểu dữ liệu dùng chung
api/                     API Vercel + helper `_*.ts` + test
server/                  Cloud Run entry
docs/                    Đặc tả, kế hoạch, hướng dẫn, báo cáo QA
public/                  Logo, font, mẫu, ảnh marketing
```

## Tài liệu

- [Hướng dẫn cấu hình Vercel & API key](docs/HUONG_DAN_CAU_HINH_VERCEL_VA_API_KEY.md)
- [Kiến trúc & đề xuất nâng cấp](docs/DE_XUAT_KIEN_TRUC_VA_ADMIN.md)
- [Đặc tả bài học thích ứng](docs/adaptive_learning_design.md)
- [Quy trình thiết kế bài học](docs/QUY_TRINH_THIET_KE_BAI_HOC_ADAPTIVE.md)
- [Báo cáo QA production](docs/BAOCAO_KIEMTHU_Production.md)

<div align="center">
<img src="docs/screenshots/testing.png" alt="Bảng Kiểm tra SmartPlanAI" width="880">

<sub>Bảng Kiểm tra: nhập đề, ma trận, soát lỗi và trộn đề trong một màn hình.</sub>
</div>

## Lộ trình gần

- [ ] Prerender trang công khai, tách route theo tính năng, giảm bundle >500 kB.
- [ ] Chuẩn hoá admin theo vai trò + audit log.
- [ ] Hợp nhất API Vercel/Cloud Run, thêm giới hạn & retry thống nhất.
- [ ] Bổ sung accessibility (focus ring, ARIA) và E2E cho luồng nhập đề/chấm bài.
- [ ] Dashboard quản trị: hàng đợi chấm, sức khoẻ dịch vụ, sao lưu.

## Giấy phép

Phần mềm nội bộ của chủ dự án SmartPlanAI. Liên hệ qua GitHub Issues của repo để được cấp quyền sử dụng.

---

<div align="center">
<sub>Made for giáo viên Việt Nam · Chương trình GDPT 2018</sub>
</div>
