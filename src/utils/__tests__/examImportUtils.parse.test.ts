import { beforeEach, describe, expect, it, vi } from 'vitest';

const deps = vi.hoisted(() => ({
  readExamText: vi.fn(),
  pdfToImages: vi.fn(),
  callAI: vi.fn(),
  callAIWithVision: vi.fn(),
  uploadString: vi.fn(),
  getDownloadURL: vi.fn(),
  cleanImageBase64: vi.fn(async (value: string) => value),
}));

vi.mock('../examFileText', () => ({
  readExamText: deps.readExamText,
  MAX_EXAM_TEXT_CHARS: 120_000,
}));
vi.mock('../pdfToImages', () => ({ pdfToImages: deps.pdfToImages }));
vi.mock('../../lib/aiProviders', () => ({ callAI: deps.callAI, callAIWithVision: deps.callAIWithVision }));
vi.mock('../../lib/firebase', () => ({ storage: {} }));
vi.mock('firebase/storage', () => ({
  ref: (_storage: unknown, path: string) => path,
  uploadString: deps.uploadString,
  getDownloadURL: deps.getDownloadURL,
}));
vi.mock('../imageCleanup', () => ({ cleanImageBase64: deps.cleanImageBase64 }));

import { parseExamFromFiles } from '../examImportUtils';

const settings = {} as never;
const file = (name: string) => new File(['x'], name);
const aiJson = (questions: unknown[]) => JSON.stringify(questions);

beforeEach(() => {
  vi.clearAllMocks();
  deps.uploadString.mockResolvedValue(undefined);
  deps.getDownloadURL.mockResolvedValue('https://storage.example/img.png');
  deps.cleanImageBase64.mockImplementation(async (value: string) => value);
});

describe('parseExamFromFiles', () => {
  it('PDF có lớp chữ đi đường văn bản, prompt nhận nguyên văn có xuống dòng', async () => {
    deps.readExamText.mockResolvedValue({ text: 'Câu 1. Cho hàm số\nCâu 2. Tìm m', pages: ['Câu 1. Cho hàm số\nCâu 2. Tìm m'], isScan: false, images: [] });
    deps.callAI.mockResolvedValue(aiJson([
      { type: 'essay', content: 'Câu 1. Cho hàm số', points: 5 },
      { type: 'essay', content: 'Câu 2. Tìm m', points: 5 },
    ]));

    const questions = await parseExamFromFiles(file('de.pdf'), null, settings);

    expect(deps.callAIWithVision).not.toHaveBeenCalled();
    expect(deps.callAI).toHaveBeenCalledTimes(1);
    expect(deps.callAI.mock.calls[0][0]).toContain('Câu 1. Cho hàm số\nCâu 2. Tìm m');
    expect(questions.map(q => q.id)).toEqual(['q1', 'q2']);
  });

  it('PDF scan (không có lớp chữ) tự chuyển sang đọc ảnh, không gọi AI chữ', async () => {
    deps.readExamText.mockResolvedValue({ text: '', pages: ['', '', ''], isScan: true, images: [] });
    deps.pdfToImages.mockResolvedValue(['data:image/jpeg;base64,AA', 'data:image/jpeg;base64,BB', 'data:image/jpeg;base64,CC']);
    deps.callAIWithVision.mockResolvedValue(aiJson([{ type: 'essay', content: 'Câu 1', points: 10 }]));

    const questions = await parseExamFromFiles(file('scan.pdf'), null, settings);

    expect(deps.callAI).not.toHaveBeenCalled();
    expect(deps.pdfToImages).toHaveBeenCalledWith(expect.any(File), undefined, false, [1, 2, 3]);
    expect(deps.callAIWithVision).toHaveBeenCalledTimes(1);
    expect(deps.callAIWithVision.mock.calls[0][1]).toHaveLength(3);
    expect(questions).toHaveLength(1);
  });

  it('PDF ảnh hơn 6 trang đọc theo lô 6 trang và gộp câu với id tuần tự duy nhất', async () => {
    const pages = Array.from({ length: 8 }, (_, i) => `Trang ${i + 1}`);
    deps.readExamText.mockResolvedValue({ text: pages.join('\n\n'), pages, isScan: false, images: [] });
    deps.pdfToImages
      .mockResolvedValueOnce(['data:image/jpeg;base64,B1'])
      .mockResolvedValueOnce(['data:image/jpeg;base64,B2']);
    deps.callAIWithVision
      .mockResolvedValueOnce(aiJson([{ id: 'q1', type: 'essay', content: 'Câu 1', points: 2 }]))
      .mockResolvedValueOnce(aiJson([{ id: 'q1', type: 'essay', content: 'Câu 7', points: 2 }]));

    const questions = await parseExamFromFiles(file('dai.pdf'), null, settings, { forceVision: true });

    expect(deps.pdfToImages.mock.calls.map(call => call[3])).toEqual([[1, 2, 3, 4, 5, 6], [7, 8]]);
    expect(deps.callAIWithVision).toHaveBeenCalledTimes(2);
    expect(deps.callAIWithVision.mock.calls[0][0]).toContain('PHẦN 1/2');
    expect(deps.callAIWithVision.mock.calls[1][0]).toContain('PHẦN 2/2');
    expect(questions.map(q => q.id)).toEqual(['q1', 'q2']);
    expect(questions[1].content).toBe('Câu 7');
  });

  it('Word có ảnh gửi kèm ảnh + marker [HÌNH n]; imageIndex gắn ảnh vào câu hỏi', async () => {
    deps.readExamText.mockResolvedValue({
      text: 'Câu 1.[HÌNH 1]',
      pages: [],
      isScan: false,
      images: ['data:image/png;base64,AAA='],
    });
    deps.callAIWithVision.mockResolvedValue(aiJson([{ type: 'essay', content: 'Câu 1.', points: 10, imageIndex: 1 }]));

    const [question] = await parseExamFromFiles(file('de.docx'), null, settings);

    expect(deps.callAI).not.toHaveBeenCalled();
    expect(deps.callAIWithVision.mock.calls[0][0]).toContain('[HÌNH 1]');
    expect(deps.callAIWithVision.mock.calls[0][0]).toContain('imageIndex');
    expect(deps.callAIWithVision.mock.calls[0][1]).toEqual(['data:image/png;base64,AAA=']);
    expect(deps.uploadString).toHaveBeenCalledWith(
      expect.stringMatching(/^exam-images\/\d+_docx_q1\.png$/u),
      'AAA=',
      'base64',
      { contentType: 'image/png' },
    );
    expect(question.imageUrl).toBe('https://storage.example/img.png');
  });

  it('chữ vượt giới hạn báo lỗi rõ thay vì âm thầm cắt', async () => {
    deps.readExamText.mockResolvedValue({ text: 'x'.repeat(120_001), pages: ['x'], isScan: false, images: [] });
    await expect(parseExamFromFiles(file('de.pdf'), null, settings)).rejects.toThrow(/vượt giới hạn/u);
    expect(deps.callAI).not.toHaveBeenCalled();
  });
});
