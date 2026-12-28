import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

// pdfjs cần DOMMatrix của trình duyệt; trang chỉ nạp nó gián tiếp qua useAppState → fileUtils.
vi.mock('pdfjs-dist', () => ({ GlobalWorkerOptions: {}, version: 'test', getDocument: vi.fn() }));

import { DocumentWorksheetPage } from './DocumentWorksheetPage';

describe('DocumentWorksheetPage', () => {
  it('hiện vùng chọn tài liệu, loại phiếu và nút tạo bị khoá khi chưa có tài liệu', () => {
    const html = renderToStaticMarkup(<MemoryRouter><DocumentWorksheetPage /></MemoryRouter>);

    expect(html).toContain('Tạo phiếu từ tài liệu');
    expect(html).toContain('accept=".pdf,.docx,.doc,.txt,.md,.png,.jpg,.jpeg,.webp"');
    expect(html).toContain('Phiếu học tập tại lớp');
    expect(html).toContain('Phiếu bài tập về nhà');
    expect(html).toContain('touch-readable');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>(?:(?!<\/button>).)*Tạo phiếu bằng AI/);
    expect(html).toContain('href="/"');
  });
});
