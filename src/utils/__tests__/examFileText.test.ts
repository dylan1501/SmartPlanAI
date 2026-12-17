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

const makeDocx = async (xml: string, extra: Record<string, string | Uint8Array> = {}): Promise<File> => {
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
