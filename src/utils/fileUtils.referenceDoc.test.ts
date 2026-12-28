import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_DATA } from '../types';

const f = vi.hoisted(() => ({
  pageText: '',
  pdfToImages: vi.fn(),
  vision: vi.fn(),
}));

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: {},
  version: 'test',
  getDocument: () => ({
    promise: Promise.resolve({
      numPages: 1,
      getPage: async () => ({ getTextContent: async () => ({ items: f.pageText ? [{ str: f.pageText }] : [] }) }),
    }),
  }),
}));
vi.mock('./examImportUtils', () => ({ pdfToImages: f.pdfToImages }));
vi.mock('../lib/aiProviders', () => ({ callAI: vi.fn(), callAIWithVision: f.vision }));

import { extractReferenceDocument, processUploadedFile } from './fileUtils';
import { MATH_OCR_SYSTEM_PROMPT } from './examUtils';

// Node không có FileReader: đọc data URL như trình duyệt.
class FakeFileReader {
  result: string | null = null;
  onload: (() => void) | null = null;
  onerror: ((error: unknown) => void) | null = null;
  readAsDataURL(file: Blob) {
    file.arrayBuffer().then(buffer => {
      this.result = `data:${file.type};base64,${Buffer.from(buffer).toString('base64')}`;
      this.onload?.();
    }, error => this.onerror?.(error));
  }
}

const settings = DEFAULT_DATA.settings;

beforeEach(() => {
  f.pageText = '';
  f.pdfToImages.mockReset().mockResolvedValue(['data:image/jpeg;base64,UEFHRTE=', 'data:image/jpeg;base64,UEFHRTI=']);
  f.vision.mockReset();
  vi.stubGlobal('FileReader', FakeFileReader);
});

describe('processUploadedFile — txt/md', () => {
  it('đọc .txt UTF-8, bỏ BOM, dựng skeleton cho tài liệu tham khảo', async () => {
    const file = new File(['\uFEFFHàm số bậc hai\ny = ax² + bx + c'], 'bai-hoc.txt', { type: 'text/plain' });
    const [doc] = await processUploadedFile(file, 'lesson_doc', 0);
    expect(doc.type).toBe('txt');
    expect(doc.content).toBe('Hàm số bậc hai\ny = ax² + bx + c');
    expect(doc.skeleton).toBeDefined();
  });

  it('đọc .md giữ nguyên Markdown', async () => {
    const file = new File(['# Bài 3\n\n- Ý 1\n- $x^2$'], 'bai-3.md', { type: 'text/markdown' });
    const [doc] = await processUploadedFile(file, 'lesson_doc', 0);
    expect(doc.type).toBe('md');
    expect(doc.content).toBe('# Bài 3\n\n- Ý 1\n- $x^2$');
  });

  it('ảnh: làm sạch lỗi (không có canvas/Image) thì giữ ảnh gốc, không làm hỏng lượt tải', async () => {
    const file = new File(['abc'], 'trang.png', { type: 'image/png' });
    const [doc] = await processUploadedFile(file, 'lesson_doc', 0, true);
    expect(doc.content).toBe('data:image/png;base64,YWJj');
  });
});

describe('extractReferenceDocument — tài liệu tham khảo dạng chữ', () => {
  it('tệp có chữ: trả nguyên văn, không gọi AI', async () => {
    const doc = await extractReferenceDocument(new File(['Định lí Pythagore'], 'a.txt'), 0, settings);
    expect(doc.content).toBe('Định lí Pythagore');
    expect(doc.category).toBe('lesson_doc');
    expect(f.vision).not.toHaveBeenCalled();
  });

  it('tệp rỗng: báo lỗi rõ, không trả tệp rỗng', async () => {
    await expect(extractReferenceDocument(new File(['  \n '], 'rong.txt'), 0, settings)).rejects.toThrow('Không có chữ đọc được');
    expect(f.vision).not.toHaveBeenCalled();
  });

  it('PDF scan: chuyển trang thành ảnh rồi OCR thành chữ, không để base64 vào nội dung', async () => {
    f.vision.mockResolvedValue('  Câu 1. Tính $\\sqrt{16}$.  ');
    const doc = await extractReferenceDocument(new File(['%PDF'], 'scan.pdf'), 2, settings);
    expect(f.pdfToImages).toHaveBeenCalledOnce();
    expect(f.vision).toHaveBeenCalledWith(MATH_OCR_SYSTEM_PROMPT, ['data:image/jpeg;base64,UEFHRTE=', 'data:image/jpeg;base64,UEFHRTI='], settings);
    expect(doc).toMatchObject({ name: 'scan.pdf', type: 'txt', content: 'Câu 1. Tính $\\sqrt{16}$.', category: 'lesson_doc' });
    expect(doc.content).not.toContain('data:image');
  });

  it('PDF có chữ: không render ảnh, không OCR', async () => {
    f.pageText = 'Bài 1. Mệnh đề và tập hợp — nội dung đủ dài để coi là PDF có lớp chữ thật.';
    const doc = await extractReferenceDocument(new File(['%PDF'], 'sgk.pdf'), 0, settings);
    expect(doc.content).toContain('Mệnh đề và tập hợp');
    expect(f.pdfToImages).not.toHaveBeenCalled();
    expect(f.vision).not.toHaveBeenCalled();
  });

  it('thiếu API key khi cần OCR: giữ nguyên lỗi (tên + lời hướng dẫn) để giao diện chỉ vào Cài đặt', async () => {
    const missingKey = Object.assign(new Error('Chưa có API key. Vào Cài đặt…'), { name: 'MissingApiKeyError' });
    f.vision.mockRejectedValue(missingKey);
    await expect(extractReferenceDocument(new File(['%PDF'], 'scan.pdf'), 0, settings)).rejects.toBe(missingKey);
  });

  it('OCR trả rỗng: báo lỗi thay vì thêm tệp rỗng', async () => {
    f.vision.mockResolvedValue('   ');
    await expect(extractReferenceDocument(new File(['abc'], 'mo.jpg', { type: 'image/jpeg' }), 0, settings))
      .rejects.toThrow('AI không đọc được chữ');
    expect(f.vision).toHaveBeenCalledWith(MATH_OCR_SYSTEM_PROMPT, ['data:image/jpeg;base64,YWJj'], settings);
  });
});
