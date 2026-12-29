import { motion, AnimatePresence } from 'motion/react';
import { Edit3, FileText, Calendar, User, ClipboardList, Home, X, FileDown, FileOutput, Wand2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import dayjs from 'dayjs';
import { AppData, LessonPlan } from '../../types';
import * as exportUtils from '../../utils/exportUtils';
import * as worksheetUtils from '../../utils/worksheetUtils';
import * as scormUtils from '../../utils/scormUtils';
import { Presentation, Loader2, FilePenLine, Package } from 'lucide-react';
import { useState } from 'react';
import { withGuardrail } from '../../utils/guardrailUtils';
import { AiTaskStatus } from '../features/ai/AiTaskStatus';
import { friendlyAiError } from '../../lib/aiProviders';

type AiAction = 'inclass' | 'homework' | 'pptx';

const AI_ACTION_TITLES: Record<AiAction, string> = {
  inclass: 'Tạo phiếu học tập',
  homework: 'Tạo bài tập về nhà',
  pptx: 'Tạo slide PPTX',
};

interface ViewPlanModalProps {
  plan: LessonPlan | null;
  data: AppData;
  showToast: (msg: string, type?: any) => void;
  onClose: () => void;
  onEdit: (plan: LessonPlan) => void;
}

export const ViewPlanModal = ({ plan, data, showToast, onClose, onEdit }: ViewPlanModalProps) => {
  const [isGeneratingSlide, setIsGeneratingSlide] = useState(false);
  const [aiAction, setAiAction] = useState<AiAction | null>(null);
  const [phase, setPhase] = useState('');
  const [aiError, setAiError] = useState('');

  const handleGeneratePPTX = async () => {
    if (!plan) return;
    setPhase('AI đang dựng slide…');
    const slides = await exportUtils.generateSlideData(plan, data, setIsGeneratingSlide, showToast, setPhase, { throwOnError: true });
    if (slides) {
      setIsGeneratingSlide(true);
      setPhase('Đang render công thức và đóng gói PPTX…');
      showToast('Đang tạo file PPTX (đang render công thức Toán)...', 'info');
      await exportUtils.downloadPPTX(slides, plan.title || 'baigiang');
      showToast('Đã lưu file trình chiếu!', 'success');
    } else {
      throw new Error('AI không dựng được slide hợp lệ. Thử lại, hoặc kiểm tra khoá AI trong Cài đặt.');
    }
  };

  const handleGenerateWorksheet = async (kind: 'inclass' | 'homework') => {
    if (!plan) return;
    setPhase('AI đang soạn phiếu…');
    const content = kind === 'inclass'
      ? await worksheetUtils.generateInclassWorksheetMarkdown(plan, data, showToast, true)
      : await worksheetUtils.generateHomeworkWorksheetMarkdown(plan, data, showToast, true);
    if (content) {
      setPhase('Đang xuất Word A4…');
      const suffix = kind === 'inclass' ? ' - Phieu hoc tap tai lop' : ' - Bai tap ve nha';
      const fakePlan = { ...plan, title: (plan.title || 'GiaoAn') + suffix, content };
      const { exportToWordA4 } = await import('../../utils/wordExportA4');
      await exportToWordA4(fakePlan as any, showToast, 'portrait');
    } else {
      throw new Error('AI không trả về nội dung phiếu. Thử lại, hoặc kiểm tra khoá AI trong Cài đặt.');
    }
  };

  const runAiAction = async (action: AiAction) => {
    if (!plan) return;
    setAiAction(action);
    setAiError('');
    setPhase('Đang chuẩn bị nội dung…');
    setIsGeneratingSlide(true);
    try {
      if (action === 'pptx') await handleGeneratePPTX();
      else await handleGenerateWorksheet(action);
      setAiAction(null);
    } catch (e) {
      console.error(e);
      setAiError(friendlyAiError(e));
    } finally {
      setIsGeneratingSlide(false);
      setPhase('');
    }
  };

  const triggerAiAction = (action: AiAction) => {
    if (!plan) return;
    return withGuardrail(plan.content, data.templates?.find(t => t.id === plan.templateId)?.files?.find(f => !!f.skeleton)?.skeleton, 'export_word', () => runAiAction(action));
  };

  const handleExportSCORM = async () => {
    if (!plan) return;
    await scormUtils.exportToSCORM(plan, showToast);
  };

  return (
    <AnimatePresence>
      {plan && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="shrink-0 border-b border-slate-200 bg-white">
              <div className="flex items-start gap-3 px-4 py-4 sm:px-6 sm:py-5">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-600">Xem trước giáo án</p>
                  <h3 className="mt-1 break-words text-lg font-black leading-tight text-slate-900 sm:text-xl">{plan.title}</h3>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 uppercase text-blue-700">Lớp {plan.grade || '?'}</span>
                    <span className="rounded-md bg-orange-50 px-2 py-0.5 uppercase text-orange-700">Tuần {plan.week || '?'}</span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-slate-500"><User className="h-3 w-3" /> {plan.authorName || 'Ẩn danh'}</span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-slate-500"><Calendar className="h-3 w-3" /> {dayjs(plan.updatedAt).format('DD/MM/YYYY')}</span>
                  </div>
                </div>
                <button type="button" onClick={onClose} aria-label="Đóng xem trước" className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto border-t border-slate-100 bg-slate-50/80 px-4 py-2.5 sm:px-6">
                <span className="hidden shrink-0 items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 sm:inline-flex"><Wand2 className="h-3.5 w-3.5" /> Tạo tài liệu</span>
                <button
                  type="button"
                  onClick={() => triggerAiAction('inclass')}
                  disabled={isGeneratingSlide}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
                  title="Dùng AI sinh Phiếu học tập tại lớp"
                >
                  {isGeneratingSlide && aiAction === 'inclass' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ClipboardList className="h-3.5 w-3.5" />} Phiếu học tập
                </button>
                <button
                  type="button"
                  onClick={() => triggerAiAction('homework')}
                  disabled={isGeneratingSlide}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-orange-200 bg-white px-3 py-2 text-xs font-bold text-orange-700 transition hover:bg-orange-50 disabled:opacity-50"
                  title="Dùng AI sinh Phiếu bài tập về nhà"
                >
                  {isGeneratingSlide && aiAction === 'homework' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Home className="h-3.5 w-3.5" />} Bài tập về nhà
                </button>
                <button
                  type="button"
                  onClick={() => triggerAiAction('pptx')}
                  disabled={isGeneratingSlide}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-50 disabled:opacity-50"
                >
                  {isGeneratingSlide && aiAction === 'pptx' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Presentation className="h-3.5 w-3.5" />} Slide PPTX
                </button>

                <span className="mx-1 hidden h-5 w-px shrink-0 bg-slate-200 sm:block" />
                <button
                  type="button"
                  onClick={() => withGuardrail(plan.content, data.templates?.find(t => t.id === plan.templateId)?.files?.find(f => !!f.skeleton)?.skeleton, 'export_pdf', () => exportUtils.exportToPDF(plan, showToast, 'portrait'))}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
                >
                  <FileDown className="h-3.5 w-3.5" /> PDF
                </button>
                <button
                  type="button"
                  onClick={() => withGuardrail(plan.content, data.templates?.find(t => t.id === plan.templateId)?.files?.find(f => !!f.skeleton)?.skeleton, 'export_word', () => {
                    import('../../utils/wordExportA4').then(m => m.exportToWordA4(plan, showToast, 'portrait'));
                  })}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
                >
                  <FileOutput className="h-3.5 w-3.5" /> Word
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(plan)}
                  className="ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-black text-white shadow-sm transition hover:bg-blue-700"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Chỉnh sửa
                </button>
              </div>
              {aiAction && (
                <div className="border-t border-slate-100 px-4 py-2.5 sm:px-6">
                  <AiTaskStatus
                    compact
                    active={isGeneratingSlide}
                    title={AI_ACTION_TITLES[aiAction]}
                    phase={phase}
                    error={aiError}
                    onRetry={() => triggerAiAction(aiAction)}
                  />
                </div>
              )}
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto bg-slate-100 p-3 sm:p-6">
              <div data-testid="lesson-plan-preview" className="markdown-body prose prose-slate mx-auto min-w-0 max-w-4xl overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-10">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm, remarkMath]}
                  rehypePlugins={[rehypeKatex]}
                >
                  {plan.content || 'Chưa có nội dung giáo án.'}
                </ReactMarkdown>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
