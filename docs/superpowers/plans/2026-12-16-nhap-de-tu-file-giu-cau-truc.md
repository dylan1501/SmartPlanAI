# Nhập đề từ file giữ cấu trúc (PDF + Word) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Khi giáo viên nhập đề từ PDF/DOCX, AI nhận đủ chữ của toàn bộ đề theo đúng dòng/bảng/công thức, PDF scan tự đi đường ảnh, PDF ảnh dài hơn 6 trang không bị cắt, và ảnh nhúng trong Word được gắn vào đúng câu hỏi.

**Architecture:** Thêm `src/utils/examFileText.ts` làm điểm duy nhất đọc chữ có cấu trúc: PDF dùng `pdfjs-dist` + `pdfItemsToText` (giữ xuống dòng, đọc hết mọi trang), DOCX dùng `JSZip` + `word/document.xml` + `docxXmlToText` (giữ hàng bảng, chữ công thức `m:t`, đánh dấu `[HÌNH n]` cho ảnh nhúng), TXT đọc thẳng. `parseExamFromFiles` chọn đường văn bản hay ảnh dựa trên kết quả đọc, chia PDF ảnh thành lô 6 trang/call và gộp câu với id tuần tự. `ImportExamModal` chỉ còn lo ảnh nền cho công cụ cắt tay và gọi API mới.

**Tech Stack:** TypeScript, React, `pdfjs-dist`, `JSZip`, `mammoth` (bỏ khỏi luồng này), Vitest (môi trường `node`), Firebase Storage (giữ nguyên upload ảnh).

**Không làm / không đụng:**
- Không port code từ `D:\Code\math-question-bank` (AGPL-3.0).
- Không thêm dependency mới (`pdfjs-dist`, `jszip` đã có trong `package.json`).
- Không đổi luồng Excel (`parseExcelFile`), không đổi `saveExam`, không đổi cấu trúc `Exam`/`ExamQuestion`.
- Không đổi hành vi của `docxXmlToText` khi gọi không truyền options (flow mã đề lớp học giữ nguyên).
- `ExamEditorView`/`pageImages` giữ nguyên; ảnh nền PDF cho công cụ cắt tay tăng từ 6 lên 20 trang.

**Giả định đã kiểm bằng code (16/12/2026):**
- `parseExamFromFiles` chỉ có một caller: `src/components/features/testing/ImportExamModal.tsx:260`.
- `extractTextFromFile` không còn caller ngoài `examImportUtils.ts` (vẫn giữ export để không phá vỡ import tương lai).
- `docxXmlToText` + `pdfItemsToText` đã có trong `src/lib/classroom/examVariants.ts` và đã có test tại `examVariants.test.ts`.
- Node 24: `File` và `btoa` có sẵn trong môi trường test `node`.

---

## Task 0: Tạo nhánh làm việc

**Files:** không đổi file.

- [ ] **Step 1: Tạo nhánh feature từ `main`**

Run:
```bash
git switch -c feat/nhap-de-giu-cau-truc
```
Expected: `Switched to a new branch 'feat/nhap-de-giu-cau-truc'`.

Lưu ý: `AGENTS.md` đang có sửa đổi local — KHÔNG `git add -A`, luôn `git add` đúng đường dẫn của từng task.

---

## Task 1: `docxXmlToText` đánh dấu ảnh + module `examFileText.ts`

**Files:**
- Modify: `src/lib/classroom/examVariants.ts` (hàm `docxXmlToText` và regex `TAG`)
- Create: `src/utils/examFileText.ts`
- Test: `src/lib/classroom/examVariants.test.ts`, `src/utils/__tests__/examFileText.test.ts`

- [ ] **Step 1: Viết test fail cho marker ảnh trong `docxXmlToText`**

Thêm vào `src/lib/classroom/examVariants.test.ts` trong `describe('đọc Word giữ cấu trúc bảng', ...)`:

```ts
  it('đánh dấu ảnh nhúng [HÌNH n] tại đúng đoạn khi truyền imageMarker; không truyền thì giữ nguyên', () => {
    const xml = `<w:document><w:body>`
      + `<w:p><w:r><w:t>Câu 1.</w:t></w:r><w:r><w:drawing><a:blip r:embed="rId7"/></w:drawing></w:r></w:p>`
      + `<w:p><w:r><w:t>Câu 2.</w:t></w:r><w:r><w:drawing><a:blip r:embed="rId9"/></w:drawing></w:r></w:p>`
      + `</w:body></w:document>`;
    const markers: Record<string, string> = { rId7: '[HÌNH 1]', rId9: '[HÌNH 2]' };
    expect(docxXmlToText(xml, { imageMarker: id => markers[id] ?? '' }))
      .toBe('Câu 1.[HÌNH 1]\nCâu 2.[HÌNH 2]');
    expect(docxXmlToText(xml)).toBe('Câu 1.\nCâu 2.');
  });
```

- [ ] **Step 2: Chạy test để thấy fail**

Run:
```bash
npx vitest run src/lib/classroom/examVariants.test.ts
```
Expected: FAIL — `docxXmlToText` chưa nhận tham số `options` / chưa có marker.

- [ ] **Step 3: Sửa `docxXmlToText`**

Trong `src/lib/classroom/examVariants.ts`, đổi regex `TAG`:

```ts
const TAG = /<(\/?)(w:tbl|w:tr|w:tc|w:p|w:t|m:t|w:tab|w:br|w:cr|a:blip|v:imagedata)(?=[\s/>])[^>]*?(\/?)>/gu;
```

Đổi chữ ký hàm:

```ts
export const docxXmlToText = (xml: string, options: { imageMarker?: (relId: string) => string } = {}): string => {
```

Trong vòng lặp `for (let match = TAG.exec(body); ...)`, chèn nhánh này ngay trước `} else if (name === 'w:tab') {`:

```ts
    } else if (name === 'a:blip' || name === 'v:imagedata') {
      if (closing) continue;
      const relId = match[0].match(/\br:(?:embed|id)="([^"]+)"/u)?.[1];
      const marker = relId ? options.imageMarker?.(relId) : undefined;
      if (marker) paragraph += marker;
    } else if (name === 'w:tab') {
```

- [ ] **Step 4: Chạy lại test `examVariants`**

Run:
```bash
npx vitest run src/lib/classroom/examVariants.test.ts
```
Expected: PASS (toàn file).

- [ ] **Step 5: Viết test fail cho `examFileText.ts`**

Tạo `src/utils/__tests__/examFileText.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest';
import JSZip from 'jszip';

const pdfState = vi.hoisted(() => ({
  pages: Array.from({ length: 7 }, (_, i) => ([
    { str: `Câu ${i + 1}. Cho hàm số y = x^2`, transform: [1, 0, 0, 1, 0, 700], hasEOL: true },
    { str: `Câu ${i + 1}b.`, transform: [1, 0, 0, 1, 0, 650] },
    { str: ' Tìm m', transform: [1, 0, 0, 1, 0, 650], hasEOL: true },
  ])),
  scanPages: null as Record<string, unknown>[][] | null,
}));

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: { workerSrc: '' },
  version: '5.0.0',
  getDocument: () => ({
    promise: Promise.resolve({
      numPages: (pdfState.scanPages ?? pdfState.pages).length,
      getPage: async (n: number) => ({
        getTextContent: async () => ({ items: (pdfState.scanPages ?? pdfState.pages)[n - 1] }),
      }),
      destroy: async () => {},
    }),
  }),
}));

import { MAX_EXAM_TEXT_CHARS, MIN_PDF_TEXT_CHARS, readExamText } from '../examFileText';

const PNG_1PX = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const makeDocx = async (xml: string, extra: Record<string, string> = {}): Promise<File> => {
  const zip = new JSZip();
  zip.file('word/document.xml', xml);
  for (const [path, content] of Object.entries(extra)) zip.file(path, content);
  return new File([await zip.generateAsync({ type: 'arraybuffer' })], 'de.docx');
};

const paragraph = (text: string) => `<w:p><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`;
const cell = (text: string) => `<w:tc><w:tcPr/><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:tc>`;

describe('readExamText', () => {
  it('PDF đọc hết MỌI trang, giữ xuống dòng theo toạ độ (không cắt ở 6 trang)', async () => {
    pdfState.scanPages = null;
    const result = await readExamText(new File(['x'], 'de.pdf'));
    expect(result.pages).toHaveLength(7);
    expect(result.text).toContain('Câu 7. Cho hàm số y = x^2');
    expect(result.text).toContain('Câu 1b. Tìm m');
    expect(result.text === result.text.normalize('NFC')).toBe(true);
    expect(result.isScan).toBe(false);
    expect(result.images).toEqual([]);
  });

  it('PDF không có lớp chữ (scan) → isScan = true', async () => {
    pdfState.scanPages = [[], [], []];
    const result = await readExamText(new File(['x'], 'scan.pdf'));
    expect(result.isScan).toBe(true);
    expect(result.pages).toHaveLength(3);
    expect(result.text).toBe('');
    pdfState.scanPages = null;
  });

  it('DOCX giữ hàng bảng, chữ công thức m:t và đánh dấu [HÌNH n] kèm data URL ảnh nhúng', async () => {
    const xml = `<w:document><w:body>`
      + `${paragraph('Câu 1. Cho bảng đáp án:')}`
      + `<w:tbl><w:tr>${cell('Câu')}${cell('Đáp án')}</w:tr><w:tr>${cell('1')}${cell('A')}</w:tr></w:tbl>`
      + `<w:p><w:r><w:t>Giải phương trình </w:t></w:r><m:oMath><m:r><m:t>x+1=0</m:t></m:r></m:oMath></w:p>`
      + `<w:p><w:r><w:t>Câu 2. Hình vẽ:</w:t></w:r><w:r><w:drawing><a:blip r:embed="rId7"/></w:drawing></w:r></w:p>`
      + `</w:body></w:document>`;
    const rels = `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
      + `<Relationship Id="rId7" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.png"/>`
      + `</Relationships>`;
    const file = await makeDocx(xml, {
      'word/_rels/document.xml.rels': rels,
      'word/media/image1.png': Uint8Array.from(atob(PNG_1PX), c => c.charCodeAt(0)),
    });
    const result = await readExamText(file);
    expect(result.text).toContain('Câu | Đáp án');
    expect(result.text).toContain('1 | A');
    expect(result.text).toContain('Giải phương trình x+1=0');
    expect(result.text).toContain('Câu 2. Hình vẽ:[HÌNH 1]');
    expect(result.images).toEqual([`data:image/png;base64,${PNG_1PX}`]);
    expect(result.isScan).toBe(false);
  });

  it('TXT đọc thẳng nội dung; hằng số giới hạn đúng', async () => {
    const result = await readExamText(new File(['Câu 1. Nội dung'], 'de.txt'));
    expect(result.text).toBe('Câu 1. Nội dung');
    expect(result.images).toEqual([]);
    expect(MAX_EXAM_TEXT_CHARS).toBe(120_000);
    expect(MIN_PDF_TEXT_CHARS).toBe(50);
  });
});
```

- [ ] **Step 6: Chạy test để thấy fail**

Run:
```bash
npx vitest run src/utils/__tests__/examFileText.test.ts
```
Expected: FAIL — không tìm thấy module `../examFileText`.

- [ ] **Step 7: Tạo `src/utils/examFileText.ts`**

```ts
import JSZip from 'jszip';
import * as pdfjsLib from 'pdfjs-dist';
import { docxXmlToText, pdfItemsToText, type PdfTextItem } from '../lib/classroom/examVariants';

if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.mjs`;
}

/** Giới hạn chữ gửi AI cho một lần nhập đề (đề 30–40 trang vẫn dưới ngưỡng này). */
export const MAX_EXAM_TEXT_CHARS = 120_000;
/** Dưới ngưỡng này coi như PDF scan (không có lớp chữ) — cùng ngưỡng với readExamSourceFile. */
export const MIN_PDF_TEXT_CHARS = 50;

export interface ExamFileText {
  /** PDF: các trang cách nhau dòng trống. Word: mỗi đoạn/hàng bảng một dòng, ảnh là [HÌNH n]. */
  text: string;
  /** PDF: chữ từng trang (đúng thứ tự, rỗng nếu trang scan). Word/TXT: mảng rỗng. */
  pages: string[];
  /** PDF không có lớp chữ (scan) → phải đi đường ảnh. */
  isScan: boolean;
  /** Ảnh nhúng trong Word (data URL), theo đúng thứ tự [HÌNH 1], [HÌNH 2]… trong `text`. */
  images: string[];
}

const IMAGE_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
};

const extOf = (file: File): string => file.name.split('.').pop()?.toLowerCase() ?? '';

const bytesToBase64 = (bytes: Uint8Array): string => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};

const resolveWordTarget = (target: string): string => {
  const cleaned = target.replace(/^\/+/u, '');
  if (cleaned.startsWith('word/')) return cleaned;
  return `word/${cleaned.replace(/^(\.\.\/)+/u, '')}`;
};

const readDocxContent = async (file: File): Promise<{ text: string; images: string[] }> => {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const documentFile = zip.file('word/document.xml');
  if (!documentFile) throw new Error('Không đọc được nội dung file Word (.docx). Hãy mở bằng Word và lưu lại dạng .docx.');
  const xml = await documentFile.async('string');

  const relsFile = zip.file('word/_rels/document.xml.rels');
  const relsXml = relsFile ? await relsFile.async('string') : '';
  const targets = new Map<string, string>();
  for (const tag of relsXml.match(/<Relationship\b[^>]*>/gu) ?? []) {
    const id = tag.match(/\bId="([^"]+)"/u)?.[1];
    const target = tag.match(/\bTarget="([^"]+)"/u)?.[1];
    if (id && target && tag.includes('/image')) targets.set(id, target);
  }

  const relOrder: string[] = [];
  for (const match of xml.matchAll(/<(?:a:blip|v:imagedata)\b[^>]*\br:(?:embed|id)="([^"]+)"/gu)) {
    const id = match[1];
    if (targets.has(id) && !relOrder.includes(id)) relOrder.push(id);
  }

  const images: string[] = [];
  const markerByRel = new Map<string, string>();
  for (const relId of relOrder) {
    const path = resolveWordTarget(targets.get(relId)!);
    const mime = IMAGE_MIME[path.split('.').pop()?.toLowerCase() ?? ''];
    const media = zip.file(path);
    if (!media || !mime) continue; // EMF/WMF/SVG… không gửi vision được: bỏ marker
    images.push(`data:${mime};base64,${bytesToBase64(await media.async('uint8array'))}`);
    markerByRel.set(relId, `[HÌNH ${images.length}]`);
  }

  const text = docxXmlToText(xml, { imageMarker: relId => markerByRel.get(relId) ?? '' });
  return { text, images };
};

const readPdfPages = async (file: File): Promise<string[]> => {
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  try {
    const pages: string[] = [];
    for (let n = 1; n <= pdf.numPages; n += 1) {
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();
      pages.push(pdfItemsToText(content.items as PdfTextItem[]));
    }
    return pages;
  } finally {
    await pdf.destroy();
  }
};

export const readExamText = async (file: File): Promise<ExamFileText> => {
  const ext = extOf(file);
  if (ext === 'docx') {
    const { text, images } = await readDocxContent(file);
    return { text, pages: [], isScan: false, images };
  }
  if (ext === 'doc') {
    throw new Error('File Word định dạng cũ (.doc) chưa đọc trực tiếp được. Hãy mở bằng Word, lưu thành .docx rồi nhập lại.');
  }
  if (ext === 'pdf') {
    const pages = await readPdfPages(file);
    const text = pages.join('\n\n').trim();
    return { text, pages, isScan: text.length < MIN_PDF_TEXT_CHARS, images: [] };
  }
  return { text: await file.text(), pages: [], isScan: false, images: [] };
};
```

- [ ] **Step 8: Chạy lại test**

Run:
```bash
npx vitest run src/utils/__tests__/examFileText.test.ts src/lib/classroom/examVariants.test.ts
```
Expected: PASS cả hai file.

- [ ] **Step 9: Commit**

```bash
git add src/lib/classroom/examVariants.ts src/lib/classroom/examVariants.test.ts src/utils/examFileText.ts src/utils/__tests__/examFileText.test.ts
git commit -m "feat(exam-import): đọc chữ PDF/DOCX có cấu trúc, đánh dấu ảnh nhúng Word"
```

---

## Task 2: `parseExamFromFiles` dùng chữ có cấu trúc, tự vision cho scan, chia lô PDF ảnh, gắn ảnh Word

**Files:**
- Modify: `src/utils/examImportUtils.ts`
- Test: `src/utils/__tests__/examImportUtils.parse.test.ts`

- [ ] **Step 1: Viết test fail cho `parseExamFromFiles`**

Tạo `src/utils/__tests__/examImportUtils.parse.test.ts`:

```ts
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
```

- [ ] **Step 2: Chạy test để thấy fail**

Run:
```bash
npx vitest run src/utils/__tests__/examImportUtils.parse.test.ts
```
Expected: FAIL — module `../examFileText` trong `examImportUtils` chưa tồn tại / chữ ký `parseExamFromFiles` cũ.

- [ ] **Step 3: Sửa `src/utils/examImportUtils.ts`**

Bỏ các import cũ:

```ts
// XÓA
import * as mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
```

Thêm import mới (giữ `pdfToImages` vì còn dùng để render ảnh cho vision và re-export):

```ts
import { pdfToImages } from './pdfToImages';
export { pdfToImages } from './pdfToImages';
import { MAX_EXAM_TEXT_CHARS, readExamText } from './examFileText';
```

Thay `uploadBase64` (hỗ trợ đúng MIME thay vì luôn `image/jpeg`):

```ts
const MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const uploadBase64 = async (base64: string, name: string): Promise<string> => {
  const match = base64.match(/^data:([^;,]+);base64,(.*)$/su);
  const mime = match?.[1] ?? 'image/jpeg';
  const ext = MIME_EXT[mime] ?? 'jpg';
  const path = `exam-images/${Date.now()}_${name}.${ext}`;
  const storageRef = ref(storage, path);
  await uploadString(storageRef, match ? match[2] : base64.split(',')[1], 'base64', { contentType: mime });
  return getDownloadURL(storageRef);
};
```

Thay `extractTextFromFile` thành wrapper (giữ export):

```ts
/** Extract plain text from PDF / DOCX / TXT (best-effort, giữ cấu trúc dòng/bảng). */
export const extractTextFromFile = async (file: File): Promise<string> => (await readExamText(file)).text;
```

Thay `buildImportPrompt` bằng bản có chế độ hình ảnh:

```ts
type FigureMode = 'none' | 'page' | 'docx';

const buildImportPrompt = (examText: string, answerKeyText: string, figureMode: FigureMode, note = ''): string => `
BẠN LÀ CHUYÊN GIA PHÂN TÍCH ĐỀ THI VIỆT NAM.
NHIỆM VỤ: Chuyển đổi ${figureMode !== 'none' ? 'ẢNH đề thi đính kèm' : 'nội dung đề thi'} thành mảng JSON câu hỏi.
${note ? `\n${note}\n` : ''}
${answerKeyText ? `=== ĐÁP ÁN (FILE RIÊNG) ===\n${answerKeyText}\n\n` : ''}
${figureMode === 'page'
  ? `⚠️ Đề thi đính kèm dạng ẢNH. ${examText ? `Dưới đây là văn bản trích xuất được (có thể dùng để tham khảo nội dung nhanh hơn):\n\n=== VĂN BẢN ===\n${examText}\n\n` : ''}Hãy kết hợp văn bản trên và ẢNH đính kèm để phân tích.`
  : `=== ĐỀ THI ===\n${examText}`
}

QUY TẮC PHÂN TÍCH:
1. NHẬN DIỆN CÂU HỎI: Quét toàn bộ văn bản, nhận diện theo "Câu 1", "Câu 2"...
2. PHÂN LOẠI TYPE: "multiple_choice", "true_false" (4 ý a,b,c,d), "short_answer", "essay".
3. HÌNH ẢNH (QUAN TRỌNG):
${figureMode === 'docx'
  ? `   - Văn bản có các đánh dấu [HÌNH n]; ảnh đính kèm theo đúng thứ tự đó (HÌNH 1 là ảnh thứ nhất).
   - Nếu câu hỏi dùng hình [HÌNH n], trả về trường \`imageIndex\`: n (số nguyên, bắt đầu từ 1). Không trả \`imageBox\`.`
  : `   - Nếu một câu hỏi có hình minh họa (đồ thị, hình học, bảng biến thiên...), hãy tìm tọa độ của hình đó trên ảnh.
   - Trả về trường \`imageBox\`: [ymin, xmin, ymax, xmax] với các giá trị 0-1000.
   - Nếu ảnh trải dài trên nhiều trang, hãy chỉ định trang chứa hình trong trường \`pageIndex\` (0-based).`}
4. CÔNG THỨC TOÁN: Mọi công thức Toán BẮT BUỘC phải được bao bọc trong cặp dấu $...$ (inline) hoặc $$...$$ (block), kể cả trong nội dung và các phương án A, B, C, D. ĐẢM BẢO escape dấu gạch chéo ngược trong JSON (ví dụ viết \\\\frac thay vì \\frac).
5. CÂU HỎI ĐÚNG/SAI (PHẦN II): ĐẢM BẢO trích xuất 4 mệnh đề vào mảng "options" (ví dụ: ["a. ...", "b. ...", "c. ...", "d. ..."]). Đáp án "correctAnswer" phải là chuỗi 4 ký tự Đ hoặc S cách nhau bởi dấu phẩy (ví dụ: "Đ,S,S,Đ").
6. OUTPUT BẮT BUỘC: Chỉ trả về mảng JSON thuần. Tuyệt đối không có văn bản thừa ngoài mảng JSON. Đảm bảo JSON hợp lệ, không có dấu phẩy thừa ở cuối mảng/đối tượng.

Ví dụ format:
[
  {
    "id":"q1",
    "type":"multiple_choice",
    "content":"Cho đồ thị hàm số như hình vẽ...",
    ${figureMode === 'docx' ? '"imageIndex": 1,' : '"imageBox": [120, 450, 380, 850],\n    "pageIndex": 0,'}
    "options":["A. ...","B. ...","C. ...","D. ..."],
    "correctAnswer":"B",
    "points":0.25
  }
]
`.trim();
```

Thêm `imageIndex?: number;` vào `RawQ`.

Thêm hàm dựng câu hỏi dùng chung cho mọi đường đi (đặt sau `extractJSON`):

```ts
const PDF_VISION_BATCH = 6;

interface ParsedBatch { raw: RawQ[]; pages: string[]; docxImages: string[] }
interface QuestionSources { pages: string[]; docxImages: string[] }

const toExamQuestion = async (raw: RawQ, index: number, total: number, sources: QuestionSources): Promise<ExamQuestion> => {
  const type = normalizeType(raw.type, Array.isArray(raw.options) && raw.options.length > 0);
  const fallbackPoints = Math.max(0.25, Math.round((10 / Math.max(1, total)) * 4) / 4);
  const question: ExamQuestion = {
    id: `q${index + 1}`,
    type,
    content: (raw.content ?? raw.text ?? '').toString().trim(),
    points: typeof raw.points === 'number' && raw.points > 0
      ? raw.points
      : (type === 'true_false' ? 1.0 : fallbackPoints),
  };

  if (sources.pages.length && Array.isArray(raw.imageBox) && raw.imageBox.length === 4) {
    try {
      const sourceImage = sources.pages[raw.pageIndex ?? 0] || sources.pages[0];
      const croppedBase64 = await cropImage(sourceImage, raw.imageBox);
      question.imageUrl = await uploadBase64(croppedBase64, `auto_${question.id}`);
    } catch (err) {
      console.error('Auto-crop failed for', question.id, err);
    }
  } else if (sources.docxImages.length && typeof raw.imageIndex === 'number') {
    const image = sources.docxImages[raw.imageIndex - 1];
    if (image) {
      try {
        question.imageUrl = await uploadBase64(image, `docx_${question.id}`);
      } catch (err) {
        console.error('DOCX image upload failed for', question.id, err);
      }
    }
  }

  if (type === 'multiple_choice' && Array.isArray(raw.options)) {
    question.options = raw.options.map(o => o.toString());
    const ans = (raw.correctAnswer ?? raw.answer ?? '').toString().trim();
    if (ans) question.correctAnswer = ans;
  } else if (type === 'true_false') {
    const ans = (raw.correctAnswer ?? raw.answer ?? '').toString().trim();
    if (Array.isArray(raw.options) && raw.options.length > 0) {
      question.options = raw.options.map(o => o.toString());
      question.correctAnswer = raw.options.length === 4
        ? (ans.includes(',') ? ans : ans.split('').join(','))
        : ans;
    } else {
      question.correctAnswer = /^(đ|d|t|true|1)/i.test(ans) ? 'Đúng' : 'Sai';
    }
  } else if (type === 'short_answer') {
    question.correctAnswer = (raw.correctAnswer ?? raw.answer ?? '').toString().trim();
  }

  if (raw.explanation) question.explanation = raw.explanation.toString();
  return question;
};
```

Thay toàn bộ `parseExamFromFiles` bằng:

```ts
export interface ParseExamOptions {
  forceVision?: boolean;
  autoClean?: boolean;
}

const extOf = (file: File): string => file.name.split('.').pop()?.toLowerCase() ?? '';

/**
 * Parse exam questions from uploaded files.
 * @param examFile      - file containing the exam (PDF/DOCX/TXT/image)
 * @param answerKeyFile - optional separate answer key; pass null if included in exam file
 * @param settings      - AI provider settings
 * @param options       - forceVision: buộc đọc ảnh với PDF; autoClean: làm sạch ảnh trước khi gửi AI
 */
export const parseExamFromFiles = async (
  examFile: File,
  answerKeyFile: File | null,
  settings: Settings,
  options: ParseExamOptions = {},
): Promise<ExamQuestion[]> => {
  const { forceVision = false, autoClean = false } = options;
  const ext = extOf(examFile);
  const isImage = IMAGE_EXTS.includes(ext);
  const fileText = isImage ? null : await readExamText(examFile);

  if (fileText && fileText.text.length > MAX_EXAM_TEXT_CHARS) {
    throw new Error(`File có ${fileText.text.length.toLocaleString('vi-VN')} ký tự chữ, vượt giới hạn ${MAX_EXAM_TEXT_CHARS.toLocaleString('vi-VN')}. Hãy tách đề thành nhiều file nhỏ hơn.`);
  }

  const answerKeyText = answerKeyFile && !IMAGE_EXTS.includes(extOf(answerKeyFile))
    ? (await readExamText(answerKeyFile)).text
    : '';

  const useVision = isImage
    || (ext === 'pdf' && (forceVision || Boolean(fileText?.isScan)))
    || (ext === 'docx' && (fileText?.images.length ?? 0) > 0);

  const batches: ParsedBatch[] = [];

  if (!useVision) {
    const prompt = buildImportPrompt(fileText?.text ?? '', answerKeyText, 'none');
    const response = await callAI(prompt, settings);
    if (!response) throw new Error('AI không trả về dữ liệu.');
    batches.push({ raw: extractJSON(response), pages: [], docxImages: [] });
  } else if (isImage) {
    let page = await fileToDataUrl(examFile);
    if (autoClean) page = await cleanImageBase64(page);
    const response = await callAIWithVision(buildImportPrompt('', answerKeyText, 'page'), [page], settings);
    batches.push({ raw: extractJSON(response), pages: [page], docxImages: [] });
  } else if (ext === 'docx' && fileText) {
    const response = await callAIWithVision(
      buildImportPrompt(fileText.text, answerKeyText, 'docx'),
      fileText.images,
      settings,
    );
    batches.push({ raw: extractJSON(response), pages: [], docxImages: fileText.images });
  } else if (ext === 'pdf' && fileText) {
    const pageNumbers = Array.from({ length: fileText.pages.length }, (_, k) => k + 1);
    if (!pageNumbers.length) throw new Error('File PDF không có trang nào.');
    for (let start = 0; start < pageNumbers.length; start += PDF_VISION_BATCH) {
      const slice = pageNumbers.slice(start, start + PDF_VISION_BATCH);
      const images = await pdfToImages(examFile, undefined, autoClean, slice);
      const batchCount = Math.ceil(pageNumbers.length / PDF_VISION_BATCH);
      const note = pageNumbers.length > PDF_VISION_BATCH
        ? `Đây là PHẦN ${start / PDF_VISION_BATCH + 1}/${batchCount} của đề, gồm trang ${slice[0]}–${slice[slice.length - 1]}. Chỉ lấy các câu xuất hiện trong phần này; pageIndex đánh lại từ 0 theo các ảnh đính kèm.`
        : '';
      const batchText = slice.map(n => fileText.pages[n - 1]).filter(Boolean).join('\n\n');
      const response = await callAIWithVision(
        buildImportPrompt(batchText, answerKeyText, 'page', note),
        images,
        settings,
      );
      batches.push({ raw: extractJSON(response), pages: images, docxImages: [] });
    }
  } else {
    throw new Error(`Chưa hỗ trợ định dạng .${ext}.`);
  }

  const flat = batches.flatMap(batch => batch.raw.map(raw => ({ raw, pages: batch.pages, docxImages: batch.docxImages })));
  const questions = await Promise.all(flat.map((item, idx) => toExamQuestion(item.raw, idx, flat.length, item)));
  return validateExamQuestions(questions);
};
```

Kiểm tra không còn import/tham chiếu `mammoth`, `pdfjsLib`, `MAX_PDF_PAGES` trong file này (`grep -n "mammoth\|pdfjs\|MAX_PDF_PAGES" src/utils/examImportUtils.ts` → rỗng).

- [ ] **Step 4: Chạy test**

Run:
```bash
npx vitest run src/utils/__tests__/examImportUtils.parse.test.ts src/utils/__tests__/examFileText.test.ts
```
Expected: PASS cả hai file.

- [ ] **Step 5: Commit**

```bash
git add src/utils/examImportUtils.ts src/utils/__tests__/examImportUtils.parse.test.ts
git commit -m "feat(exam-import): tự vision cho PDF scan, đọc PDF ảnh theo lô 6 trang, gắn ảnh nhúng Word"
```

---

## Task 3: `ImportExamModal` dùng API mới và ảnh nền PDF tối đa 20 trang

**Files:**
- Modify: `src/components/features/testing/ImportExamModal.tsx` (quanh `handleAIParse`, `handleReset`)

- [ ] **Step 1: Thêm hằng số và sửa `handleAIParse`**

Gần đầu file (sau các import), thêm:

```ts
/** Số trang PDF render làm ảnh nền cho công cụ cắt tay (AI vẫn đọc đủ mọi trang theo lô trong parseExamFromFiles). */
const PREVIEW_PDF_PAGES = 20;
```

Trong `handleAIParse`, đổi nhánh render ảnh nền PDF:

```ts
      if (ext === 'pdf') {
        setProgressLabel('Đang chuẩn bị ảnh nền PDF...');
        imgs = await pdfToImages(examFile, (p) => {
          setProgress(5 + Math.round(p * 0.25)); // 5% -> 30%
        }, undefined, undefined, { maxPages: PREVIEW_PDF_PAGES });
        setPageImages(imgs);
      } else {
        setPageImages([]);
        setProgress(30);
      }
```

Đổi lời gọi parse:

```ts
      let parsed;
      try {
        parsed = await parseExamFromFiles(examFile, answerFile, settings, { forceVision, autoClean });
      } finally {
        clearInterval(interval);
      }
```

Trong `handleReset`, thêm `setPageImages([]);` cùng chỗ reset các state khác.

- [ ] **Step 2: Kiểm tra không còn caller truyền `preRenderedPages`**

Run:
```bash
grep -rn "parseExamFromFiles(" src --include=*.ts --include=*.tsx
```
Expected: chỉ còn `ImportExamModal.tsx` với object options `{ forceVision, autoClean }`.

- [ ] **Step 3: Chạy lint**

Run:
```bash
npm run lint
```
Expected: 0 lỗi TypeScript.

- [ ] **Step 4: Commit**

```bash
git add src/components/features/testing/ImportExamModal.tsx
git commit -m "feat(exam-import): modal dùng API đọc file mới, ảnh nền PDF 20 trang"
```

---

## Task 4: Kiểm chứng và smoke thật

**Files:** không tạo file mới; cập nhật `tasks/todo.md` khi xong.

- [ ] **Step 1: Chạy test liên quan**

Run:
```bash
npx vitest run src/lib/classroom/examVariants.test.ts src/utils/__tests__/examFileText.test.ts src/utils/__tests__/examImportUtils.parse.test.ts
```
Expected: PASS toàn bộ.

- [ ] **Step 2: Lint + build theo CLAUDE.md**

Run:
```bash
npm run lint && npm run build
```
Expected: `tsc --noEmit` 0 lỗi; `vite build` thành công.

- [ ] **Step 3: Smoke trình duyệt thật (bắt buộc — UI là mặt cần nghiệm thu)**

Chuẩn bị 3 file thật:
1. PDF có lớp chữ ≥ 8 trang (word xuất PDF hoặc in đề nhiều trang).
2. PDF scan ≥ 8 trang (chụp/scan hoặc in ra rồi scan; không có lớp chữ).
3. DOCX có một bảng đáp án + một công thức OMML + một hình ảnh chèn giữa bài.

Run:
```bash
npm run dev
```
Mở `http://localhost:3000` → tab Đề thi → Nhập đề từ file → chọn từng file → Xem trước:
- (1) Đủ câu của cả 8 trang (không mất các câu trang 7–8); câu hỏi giữ công thức `$...$`.
- (2) Tự đọc bằng ảnh, kết quả đủ câu của cả 8 trang; progress không kẹt.
- (3) Bảng đáp án được hiểu đúng cột; công thức Word còn chữ trong câu; câu có hình được gắn `imageUrl` (ảnh hiện trong bản xem trước) — nếu ảnh không hiện, xem console lỗi upload.
- Tắt/bật "Đọc ảnh đề PDF" (`forceVision`) vẫn chạy đúng.
- Nút Hủy rồi nhập lại file khác: không còn ảnh nền PDF cũ.

- [ ] **Step 4: Cập nhật `tasks/todo.md`**

Đánh dấu `[x]` các task 1–4 trong mục "2026-12-16 — Nhập đề từ file giữ cấu trúc (PDF + Word)" và ghi kết quả test/build/smoke thực tế.

- [ ] **Step 5: Commit cuối**

```bash
git add tasks/todo.md
git commit -m "docs: ghi kết quả nghiệm thu nhập đề từ file giữ cấu trúc"
```

---

## Self-review (đã chạy khi viết plan)

- **Spec coverage:** (a) PDF text layer không bị cắt 6 trang + giữ dòng → Task 1 (`readPdfPages` + `pdfItemsToText`) + Task 2 (text path dùng `readExamText`). PDF scan tự vision → Task 2 (`isScan`). PDF ảnh > 6 trang → Task 2 (lô 6 trang). (b) Word giữ bảng + công thức chữ → Task 1 (`docxXmlToText`). Word giữ hình → Task 1 (ảnh + `[HÌNH n]`), Task 2 (`imageIndex` → upload).
- **Placeholder scan:** không có "TBD/TODO/tương tự Task…"; mọi bước sửa code đều có code đầy đủ.
- **Type consistency:** `ExamFileText { text, pages, isScan, images }`, `ParseExamOptions { forceVision?, autoClean? }`, `FigureMode = 'none' | 'page' | 'docx'`, `RawQ.imageIndex?`, `docxXmlToText(xml, { imageMarker? })` được dùng nhất quán giữa Task 1–3.
- **Rủi ro đã biết:**
  - Ảnh Word có thể là logo/viền trang làm AI nhầm `imageIndex`; prompt nêu thứ tự rõ và vẫn có nút cắt ảnh tay ở bước xem trước. Nếu thực tế lỗi nhiều, bỏ `imageIndex` và giữ đường text-only cho DOCX.
  - PDF scan > 6 trang tốn nhiều token hơn (mỗi lô 6 ảnh + chữ); không có giới hạn cứng số lô — file đã bị chặn 20MB ở `MAX_IMPORT_MB`.
  - Ảnh nền cho công cụ cắt tay chỉ 20 trang PDF; câu ở trang > 20 vẫn được AI cắt tự động vì parse render riêng theo lô, nhưng không cắt tay lại được.
