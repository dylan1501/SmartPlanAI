import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Save, MessageSquare, Layers, Loader2, Sparkles, X, BookOpen, FilePlus, Download, Presentation, SlidersHorizontal, Lightbulb, Users, ListChecks, ChevronDown } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeRaw from 'rehype-raw';
import { AppData, LessonPlan, TemplateFile, BuiltinFormat, ToanKeHoach } from '../../types';
import * as exportUtils from '../../utils/exportUtils';
import * as worksheetUtils from '../../utils/worksheetUtils';
import { exportToWordA4 } from '../../utils/wordExportA4';
import { DiagramRenderer } from '../features/creator/DiagramRenderer';
import { imagePromptBlockquote, imagePromptParagraph, imagePromptTd } from '../features/creator/imagePromptHelpers';
import { callAI, getActiveApiKey } from '../../lib/aiProviders';
import { AudioOverview } from '../features/AudioOverview';
import { PushToDriveModal } from '../modals/PushToDriveModal';
import type { DriveFolderKey } from '../../services/pushLessonToDrive';
import { TextToSlideModal } from '../modals/TextToSlideModal';
import { withGuardrail } from '../../utils/guardrailUtils';

// Subcomponents
import { CreatorToolbar } from '../features/creator/CreatorToolbar';
import { LessonControls } from '../features/creator/LessonControls';
import { SlidePreviewBoard } from '../features/creator/SlidePreviewBoard';
import { LessonContentBoard } from '../features/creator/LessonContentBoard';

const SimulatedProgress = () => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress(p => {
        if (p < 60) return p + Math.floor(Math.random() * 8) + 2;
        if (p < 85) return p + Math.floor(Math.random() * 4) + 1;
        if (p < 99) return p + 1;
        return p;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return <span className="text-blue-600 font-black ml-1">{progress}%</span>;
};

interface CreatorTabProps {
  data: AppData;
  generationMode: 'single' | 'bulk';
  setGenerationMode: (mode: 'single' | 'bulk') => void;
  builtinFormat: BuiltinFormat;
  setBuiltinFormat: (f: BuiltinFormat) => void;
  toanKeHoach: ToanKeHoach;
  setToanKeHoach: (k: ToanKeHoach) => void;
  currentPlan: Partial<LessonPlan>;
  setCurrentPlan: React.Dispatch<React.SetStateAction<Partial<LessonPlan>>>;
  lessonDocs: TemplateFile[];
  setLessonDocs: React.Dispatch<React.SetStateAction<TemplateFile[]>>;
  singleRequirement: string;
  setSingleRequirement: (val: string) => void;
  /** Bảng soạn hàng loạt theo PPCT — dựng ở App vì cần hook hàng đợi. */
  ppctBulkPanel?: React.ReactNode;
  distributionFile: TemplateFile | null;
  setDistributionFile: (val: TemplateFile | null) => void;
  bulkCommand: string;
  setBulkCommand: (val: string) => void;
  isLoading: boolean;
  setIsLoading: (val: boolean) => void;
  bulkProgress: { current: number; total: number; currentTitle: string };
  handleCreateLesson: () => void;
  cancelBulk: () => void;
  saveLessonPlan: () => void;
  exportToPDF: (orientation: 'portrait' | 'landscape') => void;
  exportToLaTeX: () => void;
  handleReviseLesson: () => void;
  revisionPrompt: string;
  setRevisionPrompt: (val: string) => void;
  bulkResults: LessonPlan[];
  saveBulkPlans: () => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  setUploadingFiles: (val: { category: TemplateFile['category']; templateId?: string } | null) => void;
  showToast: (msg: string, type?: any) => void;
  selectedDistributionId: string;
  setSelectedDistributionId: (id: string) => void;
  deleteDistribution: (id: string) => void;
  onCreateExam?: () => void;
  onSaveDriveFolder: (key: DriveFolderKey, folderId: string) => void;
}

export const CreatorTab = (props: CreatorTabProps) => {

  const [slidePreview, setSlidePreview] = useState<any[] | null>(null);
  const [slideDeckTitle, setSlideDeckTitle] = useState('');
  const [showAudioOverview, setShowAudioOverview] = useState(false);
  const [worksheetPreview, setWorksheetPreview] = useState<{ type: 'inclass' | 'homework', title: string, content: string } | null>(null);
  const [showPushModal, setShowPushModal] = useState(false);
  const [showTextToSlideModal, setShowTextToSlideModal] = useState(false);
  const [slideGenStatus, setSlideGenStatus] = useState('');
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);

  const handleGenerateSlide = async () => {
    const slides = await exportUtils.generateSlideData(props.currentPlan, props.data, props.setIsLoading, props.showToast, setSlideGenStatus);
    if (slides) setSlidePreview(slides);
  };

  const handleDownloadSlide = async () => {
    if (slidePreview) {
      props.setIsLoading(true);
      props.showToast('Đang tạo file PPTX (đang render công thức Toán)...', 'info');
      try {
        await exportUtils.downloadPPTX(slidePreview, slideDeckTitle || props.currentPlan.title || 'baigiang');
        props.showToast('Đã lưu file trình chiếu!', 'success');
      } catch (e) {
        console.error(e);
        props.showToast('Lỗi khi tạo file PPTX, vui lòng thử lại.', 'error');
      } finally {
        props.setIsLoading(false);
        setSlidePreview(null);
        setSlideDeckTitle('');
      }
    }
  };

  const handleGenerateInclassWorksheet = async () => {
    // Giáo án ban Toán đã có sẵn phiếu ở mục phụ lục — lấy thẳng, không gọi AI lần nữa.
    // Bấm là có ngay, và phiếu khớp đúng với phiếu đã ghi trong kịch bản tiết dạy.
    const { trichPhieuHocTap } = await import('../../lib/toanSchoolForm/phieuHocTap');
    const coSan = trichPhieuHocTap(props.currentPlan.content || '');
    if (coSan) {
      setWorksheetPreview({ type: 'inclass', title: 'Phiếu học tập tại lớp', content: coSan });
      props.showToast('Đã lấy phiếu học tập từ phụ lục của giáo án.', 'success');
      return;
    }

    props.setIsLoading(true);
    const content = await worksheetUtils.generateInclassWorksheetMarkdown(props.currentPlan, props.data, props.showToast);
    if (content) {
      setWorksheetPreview({ type: 'inclass', title: 'Phiếu học tập tại lớp', content });
      props.showToast("Đã tạo Phiếu học tập tại lớp!", "success");
    }
    props.setIsLoading(false);
  };

  const handleGenerateHomeworkWorksheet = async () => {
    props.setIsLoading(true);
    const content = await worksheetUtils.generateHomeworkWorksheetMarkdown(props.currentPlan, props.data, props.showToast);
    if (content) {
      setWorksheetPreview({ type: 'homework', title: 'Phiếu bài tập về nhà', content });
      props.showToast("Đã tạo Phiếu bài tập về nhà!", "success");
    }
    props.setIsLoading(false);
  };

  const handleDownloadWorksheetWord = async () => {
    if (!worksheetPreview) return;
    const fakePlan = {
      title: `${props.currentPlan.title || 'GiaoAn'} - ${worksheetPreview.title}`,
      content: worksheetPreview.content,
      templateId: props.currentPlan.templateId,
      grade: props.currentPlan.grade,
      week: props.currentPlan.week,
      subjectId: props.currentPlan.subjectId
    };
    exportToWordA4(fakePlan, props.showToast, 'portrait');
  };

  const hasResult = (props.generationMode === 'single' && props.currentPlan.content) || (props.generationMode === 'bulk' && props.bulkResults.length > 0) || !!slidePreview;

  // Skeleton cho guardrail: lấy từ file mẫu của template đang chọn (data.templates), fallback tài liệu tham khảo có skeleton
  const selectedTemplate = props.data.templates?.find(t => t.id === props.currentPlan.templateId);
  const guardrailSkeleton = selectedTemplate?.files?.find(f => f.category === 'sample' && f.skeleton)?.skeleton
    || props.lessonDocs.find(d => d.skeleton)?.skeleton;

  return (
    <motion.div 
      key="creator"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative flex min-h-full flex-col gap-4 pb-24 md:h-auto md:min-h-0 md:flex-1 md:flex-row md:gap-0 md:pb-0"
    >
      <aside className="custom-scrollbar flex w-full flex-col gap-4 border-r border-slate-200/80 px-3 pb-1 md:max-h-full md:w-72 md:shrink-0 md:overflow-y-auto md:px-0 md:pb-0">
         <div className="flex-1 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:rounded-none md:border-0 md:border-b md:border-slate-200/80 md:shadow-none">
           <div>
             <button type="button" onClick={() => setMobileControlsOpen(value => !value)} className="flex w-full items-start gap-3 text-left md:cursor-default">
               <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
                 <SlidersHorizontal className="h-4 w-4" />
               </div>
               <div className="min-w-0 flex-1">
                 <p className="text-sm font-black text-slate-900">Thiết lập bài dạy</p>
                 <p className="mt-0.5 text-xs text-slate-500">AI bám theo đúng lớp, môn và khung năng lực.</p>
               </div>
               <ChevronDown className={`mt-1 h-4 w-4 shrink-0 text-slate-400 transition md:hidden ${mobileControlsOpen ? 'rotate-180' : ''}`} />
             </button>
             <div className={`mt-4 border-t border-slate-100 pt-4 ${mobileControlsOpen ? 'block' : 'hidden'} md:block`}>
               <LessonControls {...props} />
             </div>
           </div>
         </div>
     </aside>

      <main className="flex min-w-0 flex-1 flex-col overflow-x-hidden md:pl-4" style={{ position: 'relative' }}>
        <div className="absolute inset-0 z-0 bg-gradient-to-b from-slate-50/80 via-white to-white pointer-events-none" />

       {!hasResult && (
         <div className="relative z-10 flex flex-1 items-start justify-center overflow-y-auto p-4 custom-scrollbar sm:p-6 md:items-center">
           <div className="grid w-full max-w-6xl gap-3 py-2 md:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] md:items-stretch">
             <div className="overflow-hidden rounded-3xl border border-blue-100/80 bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/60 p-4 text-left shadow-sm sm:p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm ring-1 ring-blue-100">
                 {props.generationMode === 'single' ? <Sparkles className="h-6 w-6" /> : <Layers className="h-6 w-6" />}
               </div>
               <p className="mt-4 text-[10px] font-black uppercase tracking-[0.2em] text-blue-600">Không gian soạn bài</p>
                <h2 className="mt-1.5 text-lg font-black leading-6 tracking-tight text-slate-900">
                 {props.generationMode === 'single' ? 'Bắt đầu một giáo án mới' : 'Soạn giáo án hàng loạt'}
               </h2>
               <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500 sm:line-clamp-none">
                 {props.generationMode === 'single'
                   ? 'Mô tả mục tiêu, hoạt động và tài liệu đính kèm. AI dựng khung đầy đủ để thầy cô duyệt và chỉnh.'
                   : 'Chọn phân phối chương trình, đặt phạm vi bài và để AI soạn theo cùng một chuẩn sư phạm.'}
               </p>
               {props.generationMode === 'single' && (
                 <div className="mt-4 flex gap-2 overflow-x-auto pb-1 md:mt-5 md:flex-col md:overflow-visible md:pb-0">
                   {[
                     { icon: Users, label: 'Thêm hoạt động nhóm', text: 'Thêm một hoạt động nhóm 7 phút ở phần luyện tập, có phân vai rõ ràng.' },
                     { icon: Lightbulb, label: 'Gắn ví dụ thực tế', text: 'Mở đầu bằng một tình huống thực tế gần gũi, sau đó dẫn vào kiến thức trọng tâm.' },
                     { icon: ListChecks, label: 'Câu hỏi kiểm tra nhanh', text: 'Thêm 5 câu hỏi kiểm tra nhanh cuối bài, có đáp án và mức độ nhận biết.' },
                   ].map(item => (
                     <button
                       key={item.label}
                       type="button"
                       onClick={() => props.setSingleRequirement(value => value.trim() ? `${value.trim()}\n${item.text}` : item.text)}
                        className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-white bg-white/80 px-3 py-2.5 text-left text-xs font-bold text-slate-600 shadow-sm transition hover:border-blue-200 hover:text-blue-700 md:w-full"
                     >
                       <item.icon className="h-3.5 w-3.5 text-blue-500" /> {item.label}
                     </button>
                   ))}
                 </div>
               )}
             </div>

              <div className="flex flex-col rounded-3xl border border-slate-200/80 bg-white p-4 shadow-[0_18px_50px_-30px_rgba(15,23,42,0.35)] sm:p-5">
               <label className="flex items-center justify-between gap-3 text-sm font-bold text-slate-800">
                 <span className="flex items-center gap-2">
                   <MessageSquare className="h-4 w-4 text-blue-500" />
                   {props.generationMode === 'single' ? 'Yêu cầu cho bài soạn' : 'Lệnh soạn hàng loạt'}
                 </span>
                 <span className="text-[10px] font-semibold text-slate-400">Càng chi tiết càng sát ý</span>
               </label>
               <textarea
                 value={props.generationMode === 'single' ? props.singleRequirement : props.bulkCommand}
                 onChange={(e) => props.generationMode === 'single' ? props.setSingleRequirement(e.target.value) : props.setBulkCommand(e.target.value)}
                 placeholder={props.generationMode === 'single'
                   ? 'Ví dụ: Giáo án 45 phút cho bài Hàm số bậc hai, mở đầu bằng tình huống thực tế, có hoạt động nhóm và phiếu luyện tập phân hóa…'
                   : 'Ví dụ: Soạn các bài từ bài 10 đến 15 theo phân phối đã chọn, giữ cùng cấu trúc hoạt động…'}
                 className="mt-3 min-h-[104px] w-full flex-1 resize-y rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-sm leading-6 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-100 sm:min-h-[140px]"
                />
               <div className="mt-3 flex items-center gap-2">
                 {props.generationMode === 'single' && (
                    <button
                     type="button"
                     title="Tạo slide từ văn bản"
                     aria-label="Tạo slide từ văn bản"
                     onClick={() => setShowTextToSlideModal(true)}
                   className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-bold text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700 sm:px-4"
                   >
                     <Presentation className="h-4 w-4" /> <span className="hidden whitespace-nowrap sm:inline">Tạo slide</span>
                   </button>
                 )}
                 <button
                   type="button"
                   onClick={props.handleCreateLesson}
                   disabled={props.isLoading || (props.generationMode === 'bulk' && !props.selectedDistributionId)}
                    className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-5 py-3 text-sm font-black text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                 >
                   <Sparkles className="h-4 w-4" />
                   {props.generationMode === 'single' ? 'Soạn giáo án' : 'Soạn hàng loạt'}
                 </button>
               </div>
             </div>
           </div>
         </div>
       )}

        {/* Result Area */}
        {hasResult && (
           <motion.div 
             initial={{ opacity: 0, y: 30 }}
             animate={{ opacity: 1, y: 0 }}
             className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl md:rounded-none md:border-0"
           >
              {/* Header with actions */}
              <div className="sticky top-0 z-20 border-b border-slate-100 bg-white/95 p-3 backdrop-blur-md sm:p-4">
                 <div className="flex items-center justify-between gap-3">
                 <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-xl bg-blue-600 p-2.5">
                       <FileText className="text-white w-5 h-5" />
                    </div>
                    <div>
                       <h3 className="font-bold text-slate-900 line-clamp-1">{props.generationMode === 'single' ? props.currentPlan.title : `Kết quả soạn hàng loạt (${props.bulkResults.length} bài)`}</h3>
                       <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Lớp {props.currentPlan.grade} · Tuần {props.currentPlan.week}</p>
                    </div>
                 </div>
                 <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                       props.setCurrentPlan({ title: '', content: '', subjectId: props.currentPlan.subjectId || 'math', templateId: '', grade: props.currentPlan.grade || '10', week: props.currentPlan.week || '1' });
                       setSlidePreview(null);
                       setWorksheetPreview(null);
                       setSlideGenStatus('');
                     }}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition-all hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      title={props.isLoading ? "Đang soạn giáo án, vui lòng đợi..." : "Xóa nội dung hiện tại và soạn bài mới"}
                      disabled={props.isLoading}
                    >
                      <FilePlus className="w-4 h-4" /> Soạn bài mới
                    </button>
                    <button
                      onClick={() => props.generationMode === 'single'
                        ? withGuardrail(props.currentPlan.content, guardrailSkeleton, 'final_save', props.saveLessonPlan)
                        : props.saveBulkPlans()}
                      className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-100 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={props.isLoading}
                      title={props.isLoading ? "Đang soạn giáo án, vui lòng đợi..." : ""}
                    >
                      <Save className="w-4 h-4" />
                      {props.generationMode === 'single' ? 'Lưu bài này' : 'Lưu tất cả'}
                    </button>
                    {props.generationMode === 'single' && (
                       <CreatorToolbar
                          exportToPDF={(orientation) => withGuardrail(props.currentPlan.content, guardrailSkeleton, 'export_pdf', () => props.exportToPDF(orientation))}
                          exportToWordA4={(orientation) => withGuardrail(props.currentPlan.content, guardrailSkeleton, 'export_word', () => exportToWordA4(props.currentPlan, props.showToast, orientation))}
                          handleGenerateSlide={handleGenerateSlide}
                          exportToLaTeX={() => withGuardrail(props.currentPlan.content, guardrailSkeleton, 'export_latex', props.exportToLaTeX)}
                          handleGenerateInclassWorksheet={handleGenerateInclassWorksheet}
                          handleGenerateHomeworkWorksheet={handleGenerateHomeworkWorksheet}
                          setShowAudioOverview={setShowAudioOverview}
                          onCreateExam={props.onCreateExam}
                          onPushToDrive={() => setShowPushModal(true)}
                          isLoading={props.isLoading}
                       />
                    )}
                 </div>
              </div>

              {/* View area switching */}
              {worksheetPreview ? (
                <div className="flex-1 overflow-y-auto p-4 sm:p-10 custom-scrollbar scroll-smooth">
                  <div className="max-w-4xl mx-auto space-y-8">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-indigo-50 pb-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-100">
                          <BookOpen className="text-white w-6 h-6" />
                        </div>
                        <div>
                          <h2 className="text-2xl font-black text-slate-800 tracking-tight">{worksheetPreview.title}</h2>
                          <p className="text-sm text-slate-500 font-medium">Bản tinh hoa dành cho Học sinh (Chuẩn Sư phạm & Bộ GDĐT)</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleDownloadWorksheetWord}
                          className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition-all text-sm shadow-sm shadow-indigo-200"
                        >
                          <Download className="w-4 h-4" /> Tải Word (.docx)
                        </button>
                        <button
                          onClick={() => setWorksheetPreview(null)}
                          className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-200 transition-all text-sm"
                        >
                          <X className="w-4 h-4" /> Quay lại giáo án
                        </button>
                      </div>
                    </div>
                    
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="prose prose-indigo max-w-none markdown-body bg-white p-8 sm:p-12 rounded-[40px] border border-slate-100 shadow-xl relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full -mr-16 -mt-16 blur-2xl" />
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm, remarkMath]}
                        rehypePlugins={[rehypeRaw, rehypeKatex]}
                        components={{
                          blockquote: imagePromptBlockquote,
                          p: imagePromptParagraph,
                          td: imagePromptTd,
                          code({ node, inline, className, children, ...props }: any) {
                            const match = /language-(\w+)/.exec(className || '');
                            const lang = match ? match[1] : '';
                            const codeString = String(children).replace(/\n$/, '');

                            const isSvg = codeString.trim().startsWith('<svg') || codeString.trim().startsWith('xml <svg') || codeString.trim().startsWith('html <svg');
                            if (isSvg) {
                               const cleanSvg = codeString.replace(/^(xml|html)\s*/i, '').trim();
                               return <DiagramRenderer code={cleanSvg} type="svg" />;
                            }

                            const isTikz = codeString.includes('\\begin{tikzpicture}') || codeString.trim().startsWith('latex \\begin') || codeString.trim().startsWith('tikz \\begin');
                            if (isTikz) {
                               const cleanTikz = codeString.replace(/^(latex|tikz|tex)\s*/i, '').trim();
                               return <DiagramRenderer code={cleanTikz} type="tikz" />;
                            }

                            const isPrompt = lang === 'prompt' || /^prompt(?:\s|<br\s*\/?>)/i.test(codeString.trim());
                            if (isPrompt) {
                               return (
                                 <div className="my-4 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-start gap-3">
                                   <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl shrink-0">
                                     <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                                   </div>
                                   <div>
                                     <p className="text-sm font-bold text-indigo-900 mb-1">Gợi ý tạo ảnh minh họa (Image Prompt)</p>
                                     <p className="text-xs text-indigo-700 leading-relaxed italic">{codeString.replace(/^prompt(?:\s|<br\s*\/?>)*/i, '')}</p>
                                   </div>
                                 </div>
                               );
                            }

                            return (
                              <code className={className} {...props}>
                                {children}
                              </code>
                            );
                          }
                        }}
                      >{worksheetPreview.content}</ReactMarkdown>
                    </motion.div>
                  </div>
                </div>
              ) : slidePreview ? (
                <div className="flex-1 overflow-y-auto p-10 custom-scrollbar scroll-smooth">
                   <SlidePreviewBoard 
                      slidePreview={slidePreview} 
                      setSlidePreview={setSlidePreview} 
                      handleDownloadSlide={handleDownloadSlide} 
                   />
                </div>
              ) : (
                 <LessonContentBoard
                    generationMode={props.generationMode}
                    currentPlan={props.currentPlan}
                    setCurrentPlan={props.setCurrentPlan}
                    bulkResults={props.bulkResults}
                    revisionPrompt={props.revisionPrompt}
                    setRevisionPrompt={props.setRevisionPrompt}
                    handleReviseLesson={props.handleReviseLesson}
                    isLoading={props.isLoading}
                 />
              )}
           </motion.div>
        )}
      </main>
      
      {showAudioOverview && props.currentPlan.content && (
        <AudioOverview
          content={props.currentPlan.content}
          settings={props.data.settings}
          onClose={() => setShowAudioOverview(false)}
        />
      )}

      {showPushModal && (
        <PushToDriveModal
          currentPlan={props.currentPlan}
          settings={props.data.settings}
          onSaveFolder={props.onSaveDriveFolder}
          showToast={props.showToast}
          onClose={() => setShowPushModal(false)}
        />
      )}

      {showTextToSlideModal && (
        <TextToSlideModal
          data={props.data}
          showToast={props.showToast}
          onClose={() => setShowTextToSlideModal(false)}
          onGenerateSuccess={(slidesData, deckTitle) => {
            setSlidePreview(slidesData);
            setSlideDeckTitle(deckTitle);
          }}
          setIsLoading={props.setIsLoading}
        />
      )}
      
      {props.isLoading && (
        props.generationMode === 'bulk' && props.bulkProgress.total > 0 ? (
          /* Bulk mode: compact sticky progress bar — don't block content */
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 w-[500px] max-w-[90%] bg-white rounded-2xl shadow-2xl border border-slate-100 p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
                <span className="text-xs font-bold text-slate-700 truncate">
                  Đang soạn: {props.bulkProgress.currentTitle}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <span className="text-xs font-black text-blue-600">{props.bulkProgress.current}/{props.bulkProgress.total}</span>
                <button
                  onClick={props.cancelBulk}
                  className="p-1 bg-red-50 text-red-500 rounded-lg hover:bg-red-100 transition-colors"
                  title="Hủy soạn hàng loạt"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(props.bulkProgress.current / props.bulkProgress.total) * 100}%` }}
                className="h-full gradient-bg"
              />
            </div>
          </div>
        ) : (
          /* Single mode or parsing phase: full overlay */
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm z-50 flex items-center justify-center rounded-[40px]">
            <div className="bg-white p-8 rounded-3xl shadow-2xl flex flex-col items-center gap-4">
              <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
              <div className="text-center max-w-xs">
                {slideGenStatus ? (
                  <h3 className="font-bold text-slate-800">{slideGenStatus}</h3>
                ) : (
                  <h3 className="font-bold text-slate-800">
                    Hệ thống AI đang xử lý...
                    <SimulatedProgress />
                  </h3>
                )}
                <p className="text-sm text-slate-500 font-medium mt-1">Vui lòng không đóng trang này</p>
              </div>
            </div>
          </div>
        )
      )}
    </motion.div>
  );
};
