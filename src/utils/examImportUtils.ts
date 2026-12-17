import { pdfToImages } from './pdfToImages';
export { pdfToImages } from './pdfToImages';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { storage } from '../lib/firebase';
import { callAI, callAIWithVision } from '../lib/aiProviders';
import { AppData, ExamQuestion, QuestionType } from '../types';
import { cleanImageBase64 } from './imageCleanup';
import { validateExamQuestions } from './examScoring';
import { MAX_EXAM_TEXT_CHARS, readExamText } from './examFileText';

type Settings = AppData['settings'];

const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

const extOf = (file: File): string => file.name.split('.').pop()?.toLowerCase() ?? '';

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export const MAX_IMPORT_MB = 20;

/** Crop image from data URL and bounding box [ymin, xmin, ymax, xmax] (0-1000) */
export const cropImage = async (dataUrl: string, box: number[]): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const [ymin, xmin, ymax, xmax] = box;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      const w = img.width;
      const h = img.height;
      const left = (xmin / 1000) * w;
      const top = (ymin / 1000) * h;
      const width = ((xmax - xmin) / 1000) * w;
      const height = ((ymax - ymin) / 1000) * h;

      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, left, top, width, height, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.9));
    };
    img.src = dataUrl;
  });
};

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

/** Extract plain text from PDF / DOCX / TXT (best-effort, giữ cấu trúc dòng/bảng). */
export const extractTextFromFile = async (file: File): Promise<string> => (await readExamText(file)).text;

// ─── AI prompt ───────────────────────────────────────────────────────────────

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

// ─── Types ───────────────────────────────────────────────────────────────────

interface RawQ {
  id?: string | number;
  type?: string;
  content?: string;
  text?: string;
  options?: string[];
  correctAnswer?: string;
  answer?: string;
  points?: number;
  explanation?: string;
  imageBox?: number[];
  pageIndex?: number;
  imageIndex?: number;
}

const normalizeType = (t: string | undefined, hasOptions: boolean): QuestionType => {
  const s = (t ?? '').toLowerCase();
  if (s.includes('multi') || s === 'mcq') return 'multiple_choice';
  if (s.includes('true') || s.includes('false') || s.includes('đúng') || s.includes('sai')) return 'true_false';
  if (s.includes('short') || s.includes('điền') || s.includes('ngắn')) return 'short_answer';
  if (s.includes('essay') || s.includes('luận')) return 'essay';
  return hasOptions ? 'multiple_choice' : 'essay';
};

const extractJSON = (raw: string): RawQ[] => {
  try {
    const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
    const src = fence ? fence[1] : raw;
    const arrMatch = src.match(/\[[\s\S]*\]/);
    if (!arrMatch) throw new Error('AI không trả về mảng JSON câu hỏi hợp lệ.');

    const rawJSON = arrMatch[0];

    // Attempt 1: Standard parse
    try {
      return JSON.parse(rawJSON);
    } catch (e) {
      console.warn("Raw JSON parse failed, attempting repair...", e);
    }

    // Attempt 2: Aggressive repair
    const fixed = rawJSON
      // 1. Fix unescaped backslashes (LaTeX like \frac, \sqrt).
      //    Allow \\ \/ \" and single-char escapes ONLY when not followed by a letter
      //    (so \f formfeed is kept but \frac is escaped).
      .replace(/\\(?!["\\\/]|(?:[bfnrt])(?![a-zA-Z])|u[0-9a-fA-F]{4})/g, "\\\\")
      // 2. Remove trailing commas (AI often adds these)
      .replace(/,\s*([\]}])/g, "$1")
      // 3. Fix unescaped newlines inside strings (experimental)
      .replace(/(\"[\s\S]*?\")/g, (match) => match.replace(/\n/g, "\\n").replace(/\r/g, ""));

    try {
      return JSON.parse(fixed);
    } catch (err: any) {
      console.error("JSON Final Parse Error:", err, fixed);
      throw new Error(`Lỗi định dạng JSON tại vị trí ${err.message.match(/position (\d+)/)?.[1] || 'không xác định'}. Vui lòng thử lại hoặc dùng Magic Mode.`);
    }
  } catch (err: any) {
    throw err;
  }
};

// ─── Main export ─────────────────────────────────────────────────────────────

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

export interface ParseExamOptions {
  forceVision?: boolean;
  autoClean?: boolean;
}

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

/** Count question types for display in the review step */
export const summarizeQuestions = (questions: ExamQuestion[]) => ({
  total: questions.length,
  mcq: questions.filter(q => q.type === 'multiple_choice').length,
  trueFalse: questions.filter(q => q.type === 'true_false').length,
  shortAnswer: questions.filter(q => q.type === 'short_answer').length,
  essay: questions.filter(q => q.type === 'essay').length,
  maxScore: questions.reduce((s, q) => s + (q.points ?? 0), 0),
});
