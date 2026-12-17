# Hướng dẫn cấu hình Vercel & API Key cho SmartPlanAI

> Cập nhật: 17/12/2026 · Áp dụng cho project Vercel `smartplanai` (production: https://smartplanai.vercel.app)

Tài liệu này liệt kê **đầy đủ biến môi trường** cần nhập vào Vercel → Project → **Settings → Environment Variables**, cách lấy từng API key, và cách kiểm tra sau khi triển khai.

---

## 1. Checklist tối thiểu để app chạy được

| # | Nhóm | Biến | Vì sao bắt buộc |
|---|---|---|---|
| 1 | Firebase Admin | `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (hoặc `FIREBASE_SERVICE_ACCOUNT_BASE64`) | Không có → mọi API trả 503, `/api/health/firebase-admin` báo `missing` |
| 2 | Firebase Web | `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Build frontend, đăng nhập Google, đọc/ghi Firestore/Storage |
| 3 | AI mặc định | `GEMINI_API_KEY` hoặc `GRADING_GEMINI_API_KEY` | Gọi AI cho các tính năng không qua ví (soạn giáo án, đề, chấm bài) |
| 4 | URL ứng dụng | `APP_ORIGIN=https://smartplanai.vercel.app` | Link chia sẻ, webhook, cổng học sinh/phụ huynh trỏ đúng domain |

> Sau khi thêm/sửa biến có tiền tố `VITE_`, **bắt buộc Redeploy** (chúng được nhúng lúc build).

---

## 2. Firebase Admin (bắt buộc)

Nguồn: Firebase Console → chọn project (vd `smartplan-ai-14200`) → ⚙️ **Project settings** → tab **Service accounts** → **Generate new private key** → tải file JSON.

### Cách A — 3 biến rời (khuyến nghị nếu dán trực tiếp trong Vercel)

| Biến | Giá trị trong file JSON | Ghi chú |
|---|---|---|
| `FIREBASE_PROJECT_ID` | `project_id` | |
| `FIREBASE_CLIENT_EMAIL` | `client_email` | |
| `FIREBASE_PRIVATE_KEY` | `private_key` | Giữ nguyên `-----BEGIN PRIVATE KEY-----` … `\n` … `-----END PRIVATE KEY-----`. Trong ô Vercel có thể dán dạng nhiều dòng hoặc dạng một dòng có `\n` — code tự đổi `\\n` thành xuống dòng. |
| `FIREBASE_STORAGE_BUCKET` | `project_id + ".firebasestorage.app"` (hoặc `".appspot.com"`) | Không bắt buộc, sẽ lấy từ `VITE_FIREBASE_STORAGE_BUCKET` nếu để trống |

### Cách B — 1 biến base64 (gọn hơn, dùng `FIREBASE_SERVICE_ACCOUNT_BASE64`)

PowerShell:
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("serviceAccount.json")) | Set-Clipboard
```
Dán vào `FIREBASE_SERVICE_ACCOUNT_BASE64`. Cũng có thể dùng `FIREBASE_SERVICE_ACCOUNT_KEY` (nguyên văn JSON).

> Không bao giờ đặt các biến này với tiền tố `VITE_` — `VITE_` lộ ra trình duyệt.

### Kiểm tra
```bash
curl -s https://smartplanai.vercel.app/api/health/firebase-admin
```
Kỳ vọng: `{"ok":true,...}`. Nếu `missing`/`invalid` thì đọc đúng trường trong JSON tương ứng.

---

## 3. Firebase Web (bắt buộc, build-time)

Nguồn: Firebase Console → Project settings → **General** → **Your apps** → chọn web app (hoặc thêm web app) → **SDK setup and configuration → Config**.

| Biến | Ví dụ |
|---|---|
| `VITE_FIREBASE_API_KEY` | `AIza...` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `smartplan-ai-14200.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | `smartplan-ai-14200` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `smartplan-ai-14200.firebasestorage.app` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `123456789012` |
| `VITE_FIREBASE_APP_ID` | `1:123456789012:web:abc123` |
| `VITE_FIREBASE_MEASUREMENT_ID` | `G-XXXXXXX` (tùy chọn) |
| `VITE_USE_EMULATOR` | để trống trên production; `1` khi chạy Firebase Emulator |

> Các khóa `VITE_FIREBASE_*` là thông tin công khai của Firebase SDK (không phải secret); quyền dữ liệu do Firestore/Storage Rules và API phía server bảo vệ.

Nếu repo deploy sang Firebase project khác: nhớ cập nhật luôn Service account (mục 2) cùng project đó, và cập nhật biến `VITE_*` rồi redeploy.

---

## 4. AI Providers & API keys

Mỗi nhóm key chỉ cần khi bật tính năng tương ứng. Giáo viên vẫn có thể dán **key riêng** trong Cài đặt → AI (lưu trên máy người dùng), không bắt buộc phải có key của chủ dự án.

### 4.1 Google Gemini (bắt buộc cho hầu hết tính năng)

| Biến | Bắt buộc | Dùng cho | Nơi lấy |
|---|---|---|---|
| `GEMINI_API_KEY` | Có (fallback chung) | Gọi AI mặc định phía server khi không có key riêng | https://aistudio.google.com/apikey → **Create API key** |
| `GRADING_GEMINI_API_KEY` | Khuyến nghị | Khoá chính cho chấm bài/soạn đề; fallback về `GEMINI_API_KEY` nếu trống. Có thể nhập nhiều khoá phân cách dấu phẩy để xoay vòng trong Cài đặt → AI | Như trên — nên tạo project Google Cloud riêng cho production |
| `GRADING_GEMINI_FALLBACK` | Không | `off` để tắt tầng Gemini fallback khi chấm bài | — |

> Lưu ý: Khoá Gemini dùng pool phía server (`api/_gemini-key-pool.ts`) hoạt động theo ngày với hạn mức free tier; nếu dùng nhiều nên thêm từ 2–3 khoá hoặc bật thanh toán Google AI.

### 4.2 Ví web — nhà cung cấp trả phí cho giáo viên

Khi giáo viên nạp ví SmartPlanAI, hệ thống gọi các nhà cung cấp dưới đây bằng khoá của chủ dự án (xem `api/ai-relay.ts`, `api/_ai-wallet.ts`).

| Biến | Bắt buộc | Dùng cho | Nơi lấy |
|---|---|---|---|
| `OPENAI_API_KEY` | Không (bật ví ChatGPT) | Để trống = chưa bật hãng trong ví | https://platform.openai.com/api-keys |
| `ANTHROPIC_API_KEY` | Không (bật ví Claude) | Để trống = chưa bật hãng trong ví | https://console.anthropic.com/settings/keys |
| `AI_GATEWAY_API_KEY` | Không (bật Ví Vercel AI Gateway) | Gọi model qua Vercel AI Gateway; không dùng `VITE_` | Vercel Dashboard → AI Gateway → API Keys |
| `AI_GATEWAY_BASE_URL` | Không | Mặc định lấy từ Vercel AI Gateway | — |
| `AI_GATEWAY_MODEL` | Không | Model mặc định của gateway | — |
| `AI_GATEWAY_DAILY_LIMIT` | Không | Hạn mức ngày gateway (mặc định `100`) | — |
| `AI_IMAGE_MODEL` | Không | Model tạo ảnh (mặc định `gpt-image-2`) | — |

### 4.3 Chấm bài — provider phụ / dự phòng (tùy chọn)

Dùng khi model chính chậm/đổi giá; không cấu hình vẫn chạy bằng Gemini.

| Biến | Dùng cho | Mặc định / nơi lấy |
|---|---|---|
| `GRADING_VILAO_API_KEY` | Chấm ảnh/chữ qua Vilao | Đăng ký tài khoản tại https://vilao.ai → tạo API key |
| `GRADING_VILAO_BASE_URL` | Base URL OpenAI-compatible của Vilao | Mặc định `https://api.vilao.ai/v1` |
| `GRADING_VILAO_MODEL` | Model Vilao mặc định | Mặc định trong code |
| `GRADING_XKIRO_API_KEY` | Provider Xkiro | https://xkiro.com (API key) |
| `GRADING_XKIRO_BASE_URL` | Base URL Xkiro | Mặc định `https://api.xkiro.com/v1` |
| `GRADING_XKIRO_MODEL` | Model Xkiro | Mặc định trong code |
| `TEXT_PSHARE_API_KEY` | Chấm tự luận text (pshare) | https://ai.psharehub.com |
| `TEXT_PSHARE_BASE_URL` | Base URL pshare | Mặc định `https://ai.psharehub.com/v1` |
| `TEXT_PSHARE_MODEL` | Model pshare | Mặc định `deepseek-ai/DeepSeek-V4.1-Flash` |
| `TEXT_OPENCODE_API_KEY` | Chấm tự luận text (opencode zen) | https://opencode.ai |
| `TEXT_OPENCODE_BASE_URL` | Base URL opencode | Mặc định `https://opencode.ai/zen/v1` |
| `TEXT_OPENCODE_MODEL` | Model opencode | Mặc định `deepseek-v4.1-flash-free` |

### 4.4 Hạn mức & giới hạn AI

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `AI_RELAY_DAILY_LIMIT` | `400` | Số request AI/ngày qua relay (chặn lạm dụng) |
| `STUDENT_AI_DAY_TOTAL` | `500` | Hạn mức tổng ngày cho học sinh |
| `AI_HOLD_RETRY_MS` | `1000` | Thời gian chờ khi giữ quota bị bận |

---

## 5. Biến hệ thống / vận hành

| Biến | Bắt buộc | Ý nghĩa / cách lấy |
|---|---|---|
| `APP_ORIGIN` | Có | Domain production: `https://smartplanai.vercel.app`. Dùng tạo link trong email/Zalo, portal học sinh/phụ huynh |
| `APP_ORIGIN_ALIASES` | Không | Danh sách domain phụ (cách nhau dấu phẩy) được coi là origin hợp lệ |
| `AUTO_GRADE_CRON_SECRET` | Khi dùng cron chấm tự động | Chuỗi bí mật ngẫu nhiên (32+ ký tự) cho endpoint cron; AI tạo bằng `openssl rand -hex 32` |
| `SEPAY_WEBHOOK_KEY` | Khi bật nạp ví | SePay Dashboard → Tích hợp Webhook → API Key (header `Authorization: Apikey <key>`) |
| `SMARTPLAN_ASSISTANT_SECRET` | Khi dùng assistant/Telegram/Zalo adapter | Chuỗi bí mật ký request |
| `ZALO_BOT_TOKEN`, `ZALO_BOT_ID` | Khi bật Zalo Bot Platform | Zalo Bot Creator cấp cho bot |
| `ZALO_BOT_ALLOWED_IDS`, `ZALO_BOT_ALLOWED_USER_IDS` | Không | Danh sách allowlist tĩnh (tùy chọn) |
| `ZALO_BOT_WEBHOOK_SECRET` | Khi dùng webhook Zalo | Chuỗi bí mật xác thực webhook |
| `ZALO_OA_ALLOWED_IDS` | Khi dùng Zalo OA | ID OA được phép |
| `ZALO_DEADLINE_ENABLED`, `ZALO_DEADLINE_REAL_APPROVED`, `ZALO_DEADLINE_QUOTA_VERIFIED` | Không | Cờ bật luồng nhắc deadline Zalo (chỉ bật khi đã xác nhận quota/duyệt) |
| `ASSISTANT_WEB_ORIGIN` | Không | Origin riêng cho assistant web (nếu khác `APP_ORIGIN`) |
| `PUPPETEER_EXECUTABLE_PATH` | Không | Đường dẫn Chromium trên serverless (nếu dùng xuất PDF phía server) |

---

## 6. Cấu hình project trên Vercel

1. **Import repo:** Vercel → Add New → Project → chọn `dylan1501/SmartPlanAI`.
2. **Framework preset:** `Other` (hoặc Vite); root directory để trống `/`.
3. **Build & Output:** đã khai báo trong `vercel.json`:
   - `installCommand`: `npm install`
   - `buildCommand`: `npm run build`
   - `outputDirectory`: `dist`
4. **Node.js Version:** 20.x hoặc 22.x (Settings → General).
5. **Hàm `maxDuration`:** `vercel.json` đang đặt tối đa **60 giây** cho `api/grade-homework.ts` và `api/ai-relay.ts` để chạy trên gói **Hobby**. Nếu deploy gói Pro trở lên mới nâng được lên 300s/800s. (Đặt 840s như trước sẽ khiến Vercel từ chối deploy ngay lập tức.)
6. **Environment Variables:** thêm theo bảng ở trên cho môi trường **Production** (và Preview nếu cần).
7. **Deploy lại:** Deployments → ⋯ → **Redeploy** (hoặc push commit mới lên `main`).

### Thêm biến bằng Vercel CLI (tùy chọn)

```bash
npm i -g vercel
vercel login
vercel link            # chọn project smartplanai
vercel env add GEMINI_API_KEY production
# nhập giá trị, rồi lặp lại cho các biến khác
vercel --prod          # deploy lại
```

---

## 7. Kiểm tra sau khi triển khai

```bash
# 1) Firebase Admin + biến môi trường
curl -s https://smartplanai.vercel.app/api/health/firebase-admin
# kỳ vọng: {"ok":true,"missing":[],"invalid":[],...}

# 2) Trang chủ
curl -s -o /dev/null -w "%{http_code}\n" https://smartplanai.vercel.app
# kỳ vọng: 200
```

Kiểm tra thủ công trên trình duyệt:
1. Mở https://smartplanai.vercel.app → thấy trang chủ SmartPlanAI.
2. **Đăng nhập với Google** → vào Bảng điều khiển.
3. Vào **Trình soạn thảo AI** → tạo thử một giáo án ngắn (kiểm tra `GEMINI_API_KEY`/`GRADING_GEMINI_API_KEY`).
4. Vào **Cài đặt → AI** → kiểm tra khoá và nhà cung cấp; thử gửi một câu hỏi ở tab AI Tutor.
5. Nếu dùng ví: kiểm tra `webhookReady` và nạp thử SePay sandbox.

---

## 8. Lỗi thường gặp

| Hiện tượng | Nguyên nhân | Cách xử lý |
|---|---|---|
| `/api/health/firebase-admin` → 503 `missing: [...]` | Chưa nhập biến Firebase Admin | Nhập đủ 3 biến hoặc `FIREBASE_SERVICE_ACCOUNT_BASE64`, sau đó redeploy |
| `invalid: ["FIREBASE_PRIVATE_KEY"]` | Dán sai/thiếu `\n` hoặc mất header | Dán lại đúng trường `private_key`; thử cách base64 |
| Đăng nhập Google bị lỗi `auth/invalid-api-key` | Thiếu `VITE_FIREBASE_*` hoặc chưa redeploy sau khi thêm | Thêm biến đúng project Firebase rồi **Redeploy** |
| AI báo lỗi thiếu key / 401 / 429 | Chưa có key server hoặc key hết hạn mức | Nhập `GEMINI_API_KEY`/`GRADING_GEMINI_API_KEY`; kiểm tra quota Google AI Studio |
| Deploy bị từ chối sau vài giây | `vercel.json` có `maxDuration` vượt gói (vd 840s) | Giữ tối đa 60s cho Hobby như hiện tại |
| Trang tải được nhưng API 404 | Thêm sai đường dẫn/không có `vercel.json` | Dùng đúng cấu trúc `api/` và `vercel.json` trong repo |
| Trang cũ chưa đổi sau khi push | Cache/CDN | Hard-refresh (`Ctrl+Shift+R`) hoặc đợi ~1 phút; kiểm tra Deployment đang là Production |

---

## 9. Lưu ý bảo mật

- Không commit `.env`, file service account JSON, hay key AI vào git.
- Chỉ đặt biến phía server (`FIREBASE_*`, `*_API_KEY`, `SEPAY_WEBHOOK_KEY`, `AUTO_GRADE_CRON_SECRET`, …) **không** có tiền tố `VITE_`.
- Khi chia sẻ ảnh chụp màn hình Vercel Settings, che giá trị của các biến chứa từ `KEY`, `SECRET`, `PRIVATE_KEY`.
- Nếu một key bị lộ: thu hồi trên trang nhà cung cấp, tạo key mới, cập nhật Vercel và redeploy.
