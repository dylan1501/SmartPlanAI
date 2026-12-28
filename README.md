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

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
