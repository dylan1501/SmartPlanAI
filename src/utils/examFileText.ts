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
