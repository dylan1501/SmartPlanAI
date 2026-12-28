import { useEffect, useId, useState, type DragEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { ArrowLeft, Copy, Download, FileUp, Loader2, Sparkles, X } from 'lucide-react';
import { AiTaskStatus } from '../components/features/ai/AiTaskStatus';
import { auth } from '../lib/firebase';
import { callAI, isMissingApiKeyError } from '../lib/aiProviders';
import { readCachedSettings } from '../lib/cachedSettings';
import { DEFAULT_DATA, type TemplateFile } from '../types';
import {
  DOCUMENT_WORKSHEET_ACCEPT,
  DOCUMENT_WORKSHEET_KIND_LABELS,
  DOCUMENT_WORKSHEET_MAX_FILES,
  buildDocumentWorksheetPrompt,
  validateDocumentFile,
  type DocumentWorksheetKind,
} from '../lib/documentWorksheet';

const errorText = (error: unknown): string => (error instanceof Error ? error.message : String(error));
const KEY_INVALID_RE = /API key not valid|API_KEY_INVALID|UNAUTHENTICATED|ACCESS_TOKEN_TYPE_UNSUPPORTED|"(401|403)"/i;
const friendlyFailure = (error: unknown): string => KEY_INVALID_RE.test(errorText(error))
  ? 'Khoá AI đã lưu không hợp lệ hoặc đã bị thu hồi. Vào Cài đặt để dán khoá mới rồi thử lại.'
  : errorText(error);

const FIELD = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-400 focus:outline-none';

/** Upload tài liệu → AI soạn phiếu học tập/bài tập về nhà bám sát tài liệu, không cần giáo án trước. */
export const DocumentWorksheetPage = () => {
  const inputId = useId();
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [docs, setDocs] = useState<TemplateFile[]>([]);
  const [kind, setKind] = useState<DocumentWorksheetKind>('inclass');
  const [grade, setGrade] = useState('');
  const [subject, setSubject] = useState('');
  const [isReading, setIsReading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState('');
  const [failedAction, setFailedAction] = useState<'read' | 'generate' | null>(null);
  const [needsKey, setNeedsKey] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [result, setResult] = useState<{ kind: DocumentWorksheetKind; content: string } | null>(null);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  const busy = isReading || isGenerating;

  const flagMissingKey = (failure: unknown) => {
    if (isMissingApiKeyError(failure) || KEY_INVALID_RE.test(errorText(failure))) setNeedsKey(true);
  };

  const addFiles = async (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length === 0 || busy) return;
    setError(null); setNeedsKey(false); setNotice(null); setFailedAction(null);
    if (docs.length + files.length > DOCUMENT_WORKSHEET_MAX_FILES) {
      setError(`Mỗi phiếu dùng tối đa ${DOCUMENT_WORKSHEET_MAX_FILES} tệp tài liệu.`);
      return;
    }
    const invalid = files.map(validateDocumentFile).filter((message): message is string => message !== null);
    if (invalid.length > 0) { setError(invalid.join('\n')); return; }

    setIsReading(true);
    try {
      const { extractReferenceDocument } = await import('../utils/fileUtils');
      const settings = readCachedSettings(user?.uid);
      const read: TemplateFile[] = [];
      const failures: string[] = [];
      for (const [offset, file] of files.entries()) {
        try {
          setPhase(`Đang đọc tệp ${offset + 1}/${files.length}: ${file.name}`);
          read.push(await extractReferenceDocument(file, docs.length + offset, settings));
        } catch (failure) {
          flagMissingKey(failure);
          failures.push(`${file.name}: ${friendlyFailure(failure)}`);
        }
      }
      setDocs(previous => [...previous, ...read]);
      if (failures.length > 0) { setError(failures.join('\n')); setFailedAction('read'); }
    } catch (failure) {
      setError(friendlyFailure(failure));
      setFailedAction('read');
    } finally {
      setIsReading(false);
      setPhase('');
    }
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    void addFiles(event.dataTransfer.files);
  };

  const generate = async () => {
    if (docs.length === 0 || busy) return;
    const sourceText = docs.map(doc => `### Tệp: ${doc.name}\n${doc.content}`).join('\n\n---\n\n');
    const { prompt, isTruncated } = buildDocumentWorksheetPrompt({ kind, sourceText, grade, subject });
    setError(null); setNeedsKey(false); setFailedAction(null);
    setPhase('Đang chuẩn bị tài liệu và yêu cầu...');
    setNotice(isTruncated ? 'Tài liệu dài: AI chỉ đọc phần đầu (khoảng 30.000 ký tự). Muốn phủ đủ, hãy tách tài liệu và tạo từng phiếu.' : null);
    setIsGenerating(true);
    try {
      setPhase('Đang gửi tài liệu cho AI và chờ kết quả...');
      const content = (await callAI(prompt, readCachedSettings(user?.uid))).trim();
      setPhase('Đang hoàn thiện phiếu...');
      if (!content) throw new Error('AI trả về kết quả rỗng. Thử lại sau ít phút.');
      setResult({ kind, content });
    } catch (failure) {
      flagMissingKey(failure);
      setError(friendlyFailure(failure));
      setFailedAction('generate');
    } finally {
      setIsGenerating(false);
      setPhase('');
    }
  };

  const copyResult = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.content);
      setNotice('Đã sao chép nội dung phiếu (Markdown).');
    } catch {
      setNotice('Trình duyệt chặn sao chép. Hãy bôi đen nội dung phiếu rồi sao chép thủ công.');
    }
  };

  const exportWord = async () => {
    if (!result) return;
    const { exportToWordA4 } = await import('../utils/wordExportA4');
    const source = docs[0]?.name.replace(/\.[^.]+$/, '');
    await exportToWordA4(
      { title: `${DOCUMENT_WORKSHEET_KIND_LABELS[result.kind]}${source ? ` - ${source}` : ''}`, content: result.content },
      message => setNotice(message),
      'portrait',
    );
  };

  return (
    <main className="touch-readable min-h-dvh bg-slate-50 text-slate-800">
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-600">
          <ArrowLeft className="h-4 w-4" /> Về trang chính
        </Link>

        <header className="space-y-1">
          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Tạo phiếu từ tài liệu</h1>
          <p className="text-sm leading-6 text-slate-600">
            Tải tài liệu (SGK, bài đọc, đề cương…) lên, AI soạn phiếu học tập bám sát nội dung tài liệu — không cần soạn giáo án trước.
          </p>
        </header>

        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <label
            htmlFor={inputId}
            onDragOver={event => { event.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
              isDragging ? 'border-blue-500 bg-blue-50' : 'border-slate-300 hover:border-blue-400 hover:bg-blue-50/50'
            } ${busy ? 'pointer-events-none opacity-60' : ''}`}
          >
            {isReading ? <Loader2 className="h-8 w-8 animate-spin text-blue-600" /> : <FileUp className="h-8 w-8 text-blue-600" />}
            <span className="text-sm font-bold text-slate-800">
              {isReading ? 'Đang đọc tài liệu… (ảnh/PDF scan cần AI đọc chữ, có thể mất ít phút)' : 'Kéo thả hoặc bấm để chọn tài liệu'}
            </span>
            <span className="text-xs text-slate-500">
              PDF, DOCX, DOC, TXT, MD, ảnh PNG/JPG/WEBP · tối đa {DOCUMENT_WORKSHEET_MAX_FILES} tệp, mỗi tệp ≤ 10 MB · PDF scan đọc 6 trang đầu
            </span>
          </label>
          <input
            id={inputId}
            type="file"
            multiple
            accept={DOCUMENT_WORKSHEET_ACCEPT}
            className="sr-only"
            disabled={busy}
            onChange={event => { void addFiles(event.target.files); event.target.value = ''; }}
          />

          {docs.length > 0 && (
            <ul className="space-y-2">
              {docs.map(doc => (
                <li key={doc.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate font-semibold">{doc.name}</span>
                  <span className="shrink-0 text-xs text-slate-500">{doc.content.length.toLocaleString('vi-VN')} ký tự</span>
                  <button
                    type="button"
                    onClick={() => setDocs(previous => previous.filter(item => item.id !== doc.id))}
                    disabled={busy}
                    aria-label={`Bỏ ${doc.name}`}
                    className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <fieldset className="space-y-2 sm:col-span-3">
              <legend className="text-xs font-bold uppercase tracking-wider text-slate-500">Loại phiếu</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(Object.keys(DOCUMENT_WORKSHEET_KIND_LABELS) as DocumentWorksheetKind[]).map(option => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={kind === option}
                    onClick={() => setKind(option)}
                    className={`rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors ${
                      kind === option ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300'
                    }`}
                  >
                    {DOCUMENT_WORKSHEET_KIND_LABELS[option]}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="space-y-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              Lớp (tuỳ chọn)
              <select value={grade} onChange={event => setGrade(event.target.value)} className={FIELD}>
                <option value="">Không chọn</option>
                {Array.from({ length: 12 }, (_, index) => String(index + 1)).map(value => <option key={value} value={value}>Lớp {value}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              Môn (tuỳ chọn)
              <select value={subject} onChange={event => setSubject(event.target.value)} className={FIELD}>
                <option value="">Không chọn</option>
                {DEFAULT_DATA.subjects.map(item => <option key={item.id} value={item.name}>{item.name}</option>)}
              </select>
            </label>
            <div className="flex items-end">
              <button
                type="button"
                onClick={generate}
                disabled={busy || docs.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {isGenerating ? 'AI đang soạn phiếu…' : 'Tạo phiếu bằng AI'}
              </button>
            </div>
          </div>

          {docs.length === 0 && !isReading && (
            <p className="text-xs text-slate-500">Chọn ít nhất một tài liệu có chữ đọc được thì mới tạo được phiếu.</p>
          )}

          {(isReading || isGenerating || error) && (
            <AiTaskStatus
              active={isReading || isGenerating}
              title={isGenerating ? 'Đang soạn phiếu học tập' : isReading ? 'Đang đọc tài liệu' : 'Soạn phiếu học tập'}
              phase={phase}
              error={error}
              onRetry={failedAction === 'generate' ? generate : undefined}
            />
          )}
          {needsKey && (
            <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <p>
                Cần cấu hình lại AI: về trang chính, mở <b>Cài đặt</b> (biểu tượng bánh răng cuối menu trái), chọn nhà cung cấp và dán khoá mới (hoặc thay khoá đã bị thu hồi), rồi quay lại trang này.
                {!user && ' Bạn cũng cần đăng nhập để dùng key đã lưu.'}
              </p>
              <Link to="/" className="inline-flex items-center gap-1 font-bold text-amber-900 underline">Về trang chính để mở Cài đặt</Link>
            </div>
          )}
          {notice && <p className="rounded-xl bg-blue-50 p-3 text-sm text-blue-800">{notice}</p>}
        </section>

        {result && (
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-lg font-black text-slate-900">{DOCUMENT_WORKSHEET_KIND_LABELS[result.kind]}</h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={copyResult} className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200">
                  <Copy className="h-4 w-4" /> Sao chép
                </button>
                <button type="button" onClick={exportWord} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700">
                  <Download className="h-4 w-4" /> Xuất Word A4
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-500">Nội dung do AI tạo từ tài liệu của bạn — hãy soát lại đáp án trước khi phát cho học sinh.</p>
            <div className="prose prose-slate max-w-none overflow-x-auto break-words markdown-body">
              <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{result.content}</ReactMarkdown>
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
