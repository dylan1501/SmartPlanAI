import { useState, useRef, useEffect, useCallback, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Swal from 'sweetalert2';
import {
  ArrowRight,
  BookOpenCheck,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  KeyRound,
  Library,
  NotebookPen,
  PlayCircle,
  ShieldCheck,
  Star,
  Users,
  WandSparkles,
  X,
} from 'lucide-react';

// Hooks
import { useAuth } from './hooks/useAuth';
import { useAppState } from './hooks/useAppState';
import { useLessonCreator } from './hooks/useLessonCreator';
import { useChat } from './hooks/useChat';
import { useLessonPlanActions } from './hooks/useLessonPlanActions';
import { usePpctQueue } from './hooks/usePpctQueue';
import { useSavedExams, estimateQuestionCount } from './hooks/useSavedExams';
import { isAdminEmail } from './lib/admin/adminConfig';

// Components
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { FloatingChatWidget } from './components/layout/FloatingChatWidget';
import { DashboardTab } from './components/tabs/DashboardTab';
import { AiKeyGateModal } from './components/features/aiBilling/AiKeyGateModal';
import { AiBlockedBanner } from './components/features/aiBilling/AiBlockedBanner';
import { AiWalletChip } from './components/features/aiBilling/AiWalletChip';
import { installAiKeyFetchGate } from './lib/ai/aiKeyGate';
import { useAiModeSnapshot } from './lib/ai/aiModeStore';

// Lazy-loaded tabs (splits heavy chunks, loaded on first visit)
const API_BANNER_DISMISSED_KEY = 'smartplanai:api-banner-dismissed';

const TAB_TITLES: Record<string, string> = {
  dashboard: 'Bảng điều khiển',
  classes: 'Lớp học',
  creator: 'Soạn giáo án',
  testing: 'Bảng Kiểm tra',
  grading: 'Chấm điểm AI',
  exams: 'Thi online',
  duGio: 'Dự giờ',
  lessonSchedule: 'Lịch báo giảng',
  adaptiveLessons: 'Quản lý bài học',
  aiTools: 'Công cụ AI',
  library: 'Thư viện',
  templates: 'Mẫu giáo án',
  chat: 'AI Tutor',
  aiBilling: 'Chi phí AI',
  lessonUpgrade: 'Nâng cấp giáo án',
  admin: 'Quản trị',
};

const CreatorTab = lazy(() => import('./components/tabs/CreatorTab').then(m => ({ default: m.CreatorTab })));
const LibraryTab = lazy(() => import('./components/tabs/LibraryTab').then(m => ({ default: m.LibraryTab })));
const TemplatesTab = lazy(() => import('./components/tabs/TemplatesTab').then(m => ({ default: m.TemplatesTab })));
const ChatTab = lazy(() => import('./components/tabs/ChatTab').then(m => ({ default: m.ChatTab })));
const TestingTab = lazy(() => import('./components/tabs/TestingTab').then(m => ({ default: m.TestingTab })));
const GradingTab = lazy(() => import('./components/tabs/GradingTab').then(m => ({ default: m.GradingTab })));
const ExamsTab = lazy(() => import('./components/tabs/ExamsTab').then(m => ({ default: m.ExamsTab })));
const AdaptiveLearningTab = lazy(() => import('./components/tabs/AdaptiveLearningTab').then(m => ({ default: m.AdaptiveLearningTab })));
const AdaptiveLessonListPage = lazy(() => import('./pages/AdaptiveLessonListPage').then(m => ({ default: m.AdaptiveLessonListPage })));
const AdaptiveLessonBuilderPage = lazy(() => import('./pages/AdaptiveLessonBuilderPage').then(m => ({ default: m.AdaptiveLessonBuilderPage })));
const LiveLessonLauncher = lazy(() => import('./components/liveLesson/LiveLessonLauncher').then(m => ({ default: m.LiveLessonLauncher })));
// Trang dự giờ kéo theo xlsx + jszip nên tách gói riêng, đừng nhồi vào bundle chính.
const DuGioPage = lazy(() => import('./pages/DuGioPage').then(m => ({ default: m.DuGioPage })));
const AIToolsTab = lazy(() => import('./components/tabs/AIToolsTab').then(m => ({ default: m.AIToolsTab })));
const ClassesTab = lazy(() => import('./components/tabs/ClassesTab').then(m => ({ default: m.ClassesTab })));
const LessonUpgradeTab = lazy(() => import('./components/tabs/LessonUpgradeTab').then(m => ({ default: m.LessonUpgradeTab })));
const LessonScheduleTab = lazy(() => import('./components/tabs/LessonScheduleTab').then(m => ({ default: m.LessonScheduleTab })));
const AdminTab = lazy(() => import('./components/tabs/AdminTab').then(m => ({ default: m.AdminTab })));
const AiBillingTab = lazy(() => import('./components/tabs/AiBillingTab').then(m => ({ default: m.AiBillingTab })));
const PpctBulkPanel = lazy(() => import('./components/features/creator/PpctBulkPanel').then(m => ({ default: m.PpctBulkPanel })));
const SettingsModal = lazy(() => import('./components/modals/SettingsModal').then(m => ({ default: m.SettingsModal })));
const LatexModal = lazy(() => import('./components/modals/LatexModal').then(m => ({ default: m.LatexModal })));

// Utils
const loadFileUtils = () => import('./utils/fileUtils');
// Tải module xuất (kéo theo pptxgenjs, docx…) chỉ khi bấm xuất — không nằm trong bundle ban đầu.
const loadExportUtils = () => import('./utils/exportUtils');

// Types
import { TemplateFile } from './types';
import type { AdaptiveLesson } from './lib/adaptive/types';
import { listAccessibleClasses } from './lib/classroom/classroomService';
import { teacherClassFromServer } from './lib/classroom/teacherClassFromServer';
import type { TeacherClass } from './types';

export default function App() {
  const { user, isAuthLoading, handleLogin, handleLogout, handleDemoLogin, showToast } = useAuth();
  const {
    data, setData, communityPlans, isLoading, setIsLoading,
    fetchCommunityPlans, updateTemplate, updateTemplateFileSkeleton, addTemplate, deleteTemplate, deleteFile,
    setAuthorName, addDistribution, deleteDistribution,
    loadMorePlans, hasMorePlans, loadMoreCommunity, hasMoreCommunity,
    saveGradingSession, deleteGradingSession, deleteGradingResult,
  } = useAppState(user, showToast);
  
  const [activeTab, setActiveTab] = useState<'dashboard' | 'classes' | 'creator' | 'library' | 'chat' | 'templates' | 'testing' | 'grading' | 'exams' | 'adaptiveLessons' | 'aiTools' | 'lessonUpgrade' | 'duGio' | 'lessonSchedule' | 'aiBilling' | 'admin'>('dashboard');
  // Chỉ để hiện mục Quản trị; quyền thật kiểm lại ở máy chủ (email Google đã xác minh).
  const isAdmin = Boolean(user && !user.isAnonymous && user.emailVerified && isAdminEmail(user.email));
  const isTeacherSignedIn = Boolean(user && !user.isAnonymous);
  // Ví web đang trả thay cho khoá Gemini (chế độ "chỉ ví"/"cả hai", web đã bật tính phí) → không nhắc nhập khoá Gemini.
  const aiMode = useAiModeSnapshot();
  const walletCoversGemini = Boolean(aiMode?.gateEnabled && aiMode.mode !== 'own');
  // Bảng điều khiển → "Việc cần xử lý" → mở lớp ở tab Bài nộp, bung khung việc tồn.
  const [classFocus, setClassFocus] = useState<{ classId: string; nonce: number; studentId?: string } | null>(null);
  const headerStudentClassesPromise = useRef<Promise<TeacherClass[]> | null>(null);
  useEffect(() => { headerStudentClassesPromise.current = null; }, [user?.uid]);
  const loadHeaderStudentClasses = useCallback(() => {
    if (!headerStudentClassesPromise.current) {
      const request = listAccessibleClasses().then(remoteClasses => remoteClasses.map(remote => teacherClassFromServer(remote)));
      headerStudentClassesPromise.current = request;
      request.catch(() => { if (headerStudentClassesPromise.current === request) headerStudentClassesPromise.current = null; });
    }
    return headerStudentClassesPromise.current;
  }, []);
  // Máy chủ trả 402 khi AI của giáo viên tạm dừng → mở hộp xử lý rồi tự gửi lại yêu cầu.
  useEffect(() => { if (isTeacherSignedIn) installAiKeyFetchGate(); }, [isTeacherSignedIn]);
  const [apiBannerDismissed, setApiBannerDismissed] = useState(() => {
    try { return sessionStorage.getItem(API_BANNER_DISMISSED_KEY) === '1'; } catch { return false; }
  });
  const dismissApiBanner = () => {
    setApiBannerDismissed(true);
    try { sessionStorage.setItem(API_BANNER_DISMISSED_KEY, '1'); } catch {}
  };

  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    if (window.innerWidth < 768) return false;
    try {
      const saved = localStorage.getItem('smartplanai:sidebar-open');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (window.innerWidth < 768) return;
    try { localStorage.setItem('smartplanai:sidebar-open', isSidebarOpen ? '1' : '0'); } catch {}
  }, [isSidebarOpen]);

  useEffect(() => {
    document.title = user
      ? `${TAB_TITLES[activeTab] ?? 'SmartPlanAI'} | SmartPlanAI`
      : 'SmartPlanAI — Soạn giáo án, tạo đề, chấm bài bằng AI';
  }, [user, activeTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'b') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      e.preventDefault();
      setIsSidebarOpen(v => !v);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Chuyển sang kích thước mobile (xoay/ngang hoặc thu nhỏ cửa sổ) thì đóng lớp phủ sidebar.
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent) => { if (e.matches) setIsSidebarOpen(false); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [libraryTab, setLibraryTab] = useState<'personal' | 'community'>('personal');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLatexModalOpen, setIsLatexModalOpen] = useState(false);
  const [latexContent, setLatexContent] = useState('');
  const [testingInitialContent, setTestingInitialContent] = useState<string | undefined>();
  const [testingInitialResult, setTestingInitialResult] = useState<string | undefined>();
  const [adaptiveWorkspaceLessonId, setAdaptiveWorkspaceLessonId] = useState<string | null>(null);
  const [liveLessonToLaunch, setLiveLessonToLaunch] = useState<AdaptiveLesson | null>(null);
  const [isAdaptiveStatsOpen, setIsAdaptiveStatsOpen] = useState(false);

  const navigateToTesting = (lessonContent: string, lessonTitle: string) => {
    setTestingInitialResult(undefined);
    setTestingInitialContent(`Soạn đề kiểm tra từ giáo án: "${lessonTitle}"\n\nNội dung bài học:\n${lessonContent}`);
    setActiveTab('testing');
  };
  const [uploadingFiles, setUploadingFiles] = useState<{ category: TemplateFile['category']; templateId?: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null!);

  // Sync EVERYTHING to Cloud periodically or on major change (already handled in useAppState)

  const creator = useLessonCreator(data, setData, setIsLoading, showToast, setIsSettingsOpen);
  const chat = useChat(
    data, 
    setIsLoading, 
    showToast,
    () => activeTab === 'creator' ? creator.currentPlan.content || null : null,
    (newContent) => creator.setCurrentPlan(prev => ({ ...prev, content: newContent }))
  );

  const { saveLessonPlan, saveOnePlan, saveBulkPlans, duplicatePlan, deletePlan, updatePlanMetadata, toggleSharePlan } =
    useLessonPlanActions({ user, data, setData, showToast, setIsLoading, setActiveTab, setAuthorName, creator });

  // Hàng đợi soạn theo PPCT: gọi lại ĐÚNG đường soạn đơn của creator rồi lưu ngay từng tiết.
  const ppctQueue = usePpctQueue({
    userId: user?.uid,
    soanMotTiet: (job) => creator.handleCreateLesson({
      title: job.title,
      requirement: job.requirement,
      keHoach: job.keHoach,
      grade: String(creator.currentPlan.grade || ''),
      week: String(job.week),
    }),
    luuGiaoAn: saveOnePlan,
    showToast,
    builtinFormat: creator.builtinFormat,
    subjectId: creator.currentPlan.subjectId,
    grade: Number(creator.currentPlan.grade) || 10,
  });

  const { savedExams, communityExams, fetchCommunityExams, saveExam: saveExamToLib, deleteExam: deleteExamFromLib, toggleShareExam } =
    useSavedExams(user);

  const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const handleSaveExam = async (content: string, _hint: string) => {
    if (!user) { showToast('Vui lòng đăng nhập để lưu đề thi.', 'error'); return; }
    const { value: formValues } = await Swal.fire({
      title: 'Lưu đề thi vào Thư viện',
      html: `
        <input id="ex-title" class="swal2-input" placeholder="Tên đề thi (VD: Đề kiểm tra HK2 Toán 12)">
        <select id="ex-subject" class="swal2-input">${data.subjects.map(s => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`).join('')}</select>
        <select id="ex-grade" class="swal2-input">${[...Array(12)].map((_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('')}</select>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Lưu',
      cancelButtonText: 'Hủy',
      preConfirm: () => ({
        title: (document.getElementById('ex-title') as HTMLInputElement).value.trim(),
        subject: (document.getElementById('ex-subject') as HTMLSelectElement).value,
        grade: (document.getElementById('ex-grade') as HTMLSelectElement).value,
      }),
    });
    if (!formValues || !formValues.title) return;
    const now = new Date().toISOString();
    try {
      await saveExamToLib({
        id: `savedExam-${Date.now()}`,
        title: formValues.title,
        content,
        subject: formValues.subject,
        grade: formValues.grade,
        authorName: data.authorName || user.displayName || 'Giáo viên',
        userId: user.uid,
        isPublic: false,
        questionCount: estimateQuestionCount(content),
        createdAt: now,
        updatedAt: now,
      });
      showToast(`Đã lưu "${formValues.title}" vào Thư viện!`, 'success');
    } catch (e: any) {
      showToast(`Lỗi lưu: ${e.message}`, 'error');
    }
  };

  // Tự động tải Kho chung khi vào tab tương ứng
  useEffect(() => {
    if (activeTab === 'library' && libraryTab === 'community') {
      fetchCommunityPlans();
    }
  }, [activeTab, libraryTab, fetchCommunityPlans]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !uploadingFiles) return;

    setIsLoading(true);
    try {
      const processedFiles: TemplateFile[] = [];
      for (let i = 0; i < files.length; i++) {
        const { processUploadedFile } = await loadFileUtils();
        const resultFiles = await processUploadedFile(files[i], uploadingFiles.category, i);
        processedFiles.push(...resultFiles);
      }

      if (uploadingFiles.category === 'lesson_doc') {
        creator.setLessonDocs(prev => [...prev, ...processedFiles]);
      } else if (uploadingFiles.category === 'distribution') {
        const newDist = {
          id: `dist-${Date.now()}`,
          name: files[0].name,
          subjectId: creator.currentPlan.subjectId || 'math',
          grade: creator.currentPlan.grade || '10',
          content: processedFiles[0].content,
          createdAt: new Date().toISOString(),
          userId: user.uid
        };
        addDistribution(newDist);
      } else if (uploadingFiles.templateId) {
        const tId = uploadingFiles.templateId;
        const template = data.templates.find(t => t.id === tId);
        if (!template) throw new Error('Không tìm thấy bộ mẫu để lưu tệp.');
        const saved = await updateTemplate(tId, { files: [...(template.files || []), ...processedFiles] });
        if (!saved) throw new Error('Không lưu được tệp mẫu lên Cloud.');
      }
      showToast('Tải tệp lên thành công!');
    } catch (error: any) {
      showToast(error.message, 'error');
    } finally {
      setIsLoading(false);
      setUploadingFiles(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Auth Guard
  if (isAuthLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    const heroPoints = [
      'Soạn giáo án theo CV 5512 và môn Toán',
      'Tạo đề, chấm bài và quản lý lớp học',
      'Xuất Word / PDF / LaTeX chuẩn A4',
    ];
    const features = [
      {
        icon: WandSparkles,
        title: 'Soạn giáo án bằng AI',
        desc: 'Tạo giáo án CV 5512, Toán hoặc mẫu riêng theo mục tiêu, thời lượng và tài liệu tham khảo trong vài phút.',
        tone: 'bg-blue-50 text-blue-700',
      },
      {
        icon: NotebookPen,
        title: 'Ma trận đề & thi online',
        desc: 'Dựng đề theo ma trận, nhập đề từ PDF/Word, phát hành mã thi và trộn đề tự động.',
        tone: 'bg-violet-50 text-violet-700',
      },
      {
        icon: ClipboardCheck,
        title: 'Chấm tự luận bằng AI',
        desc: 'Nhận ảnh bài làm, chấm theo rubric; giáo viên xem lại và chỉnh nhận xét trước khi trả bài.',
        tone: 'bg-emerald-50 text-emerald-700',
      },
      {
        icon: Users,
        title: 'Quản lý lớp & sổ điểm',
        desc: 'Lớp học, bài tập, sổ điểm nhiều chiều, đồng bộ Google Sheet và chia sẻ với phụ huynh.',
        tone: 'bg-amber-50 text-amber-700',
      },
      {
        icon: BookOpenCheck,
        title: 'Bài học tương tác',
        desc: 'Bài học nhiều bước với mô phỏng, luyện tập cá nhân hoá theo năng lực từng học sinh.',
        tone: 'bg-rose-50 text-rose-700',
      },
      {
        icon: Library,
        title: 'Thư viện & mẫu tài liệu',
        desc: 'Lưu giáo án cá nhân, chia sẻ cộng đồng và tái sử dụng mẫu đã được giáo viên duyệt.',
        tone: 'bg-cyan-50 text-cyan-700',
      },
    ];
    const steps = [
      { n: '01', title: 'Chọn mục tiêu & chương trình', desc: 'Chọn lớp, môn, tuần học theo PPCT và tải tài liệu tham khảo nếu có.' },
      { n: '02', title: 'AI soạn bản nháp', desc: 'SmartPlanAI tạo giáo án, đề kiểm tra hoặc nhận xét theo đúng mẫu bạn chọn.' },
      { n: '03', title: 'Kiểm tra & giao việc', desc: 'Biên tập trực tiếp, xuất Word/PDF hoặc giao bài, phát đề cho học sinh.' },
    ];

    return (
      <div className="min-h-screen w-full scroll-smooth overflow-x-hidden bg-[#f6f8fc] font-sans text-slate-900">
        <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
            <a href="#top" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <img src="/logo-mark.svg" alt="SmartPlanAI" className="h-9 w-9 shrink-0 rounded-2xl shadow-lg shadow-blue-200 sm:h-10 sm:w-10" />
              <span className="flex min-w-0 flex-col leading-none">
                <span className="text-[15px] font-black tracking-tight text-slate-950 sm:text-[17px]">
                  SmartPlan<span className="text-blue-600">AI</span>
                </span>
                <span className="mt-1 hidden text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 sm:block">Trợ lý sư phạm</span>
              </span>
            </a>

            <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
              <a href="#features" className="transition hover:text-blue-700">Tính năng</a>
              <a href="#workflow" className="transition hover:text-blue-700">Quy trình</a>
              <a href="#cta" className="transition hover:text-blue-700">Bắt đầu</a>
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={handleDemoLogin}
                className="hidden rounded-xl px-4 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:inline-flex"
              >
                Dùng thử
              </button>
              <button
                onClick={handleLogin}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-700 px-3 py-2.5 text-[13px] font-bold text-white shadow-sm shadow-blue-200 transition hover:bg-blue-800 sm:gap-2 sm:px-4 sm:text-sm"
              >
                Đăng nhập
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main id="top">
          <section className="relative overflow-hidden">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_85%_15%,rgba(37,99,235,0.16),transparent_60%),radial-gradient(45%_45%_at_10%_60%,rgba(34,211,238,0.12),transparent_65%)]" />
            <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-14 pt-10 sm:gap-12 sm:px-6 sm:pb-16 sm:pt-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-8 lg:px-8 lg:pb-24 lg:pt-20 xl:gap-12">
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="min-w-0 space-y-6 sm:space-y-7">
                <div className="inline-flex max-w-full items-start gap-2 rounded-2xl border border-blue-200/80 bg-white/80 px-3.5 py-1.5 text-[10px] font-bold uppercase leading-snug tracking-[0.1em] text-blue-700 shadow-sm sm:items-center sm:rounded-full sm:px-4 sm:text-xs sm:tracking-[0.14em]">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600 sm:mt-0" />
                  <span className="min-w-0 break-words">Nền tảng AI cho giáo viên Việt Nam</span>
                </div>

                <div className="space-y-4 sm:space-y-5">
                  <h1 className="max-w-3xl break-words text-balance text-[2rem] font-black leading-[1.1] tracking-[-0.03em] text-slate-950 sm:text-5xl sm:leading-[1.08] lg:text-[2.75rem] xl:text-[3.4rem]">
                    Soạn giáo án, tạo đề và chấm bài{' '}
                    <span className="bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-500 bg-clip-text text-transparent">
                      nhanh hơn, gọn hơn.
                    </span>
                  </h1>
                  <p className="max-w-2xl break-words text-[15px] leading-7 text-slate-600 sm:text-lg sm:leading-8">
                    SmartPlanAI đồng hành cùng giáo viên từ khâu chuẩn bị bài dạy, ra đề kiểm tra, chấm tự luận bằng AI
                    đến quản lý lớp học và theo dõi tiến bộ của học sinh — tất cả trong một workspace rõ ràng.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    onClick={handleLogin}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-700 px-5 py-3.5 text-sm font-black text-white shadow-xl shadow-blue-200/70 transition hover:-translate-y-0.5 hover:bg-blue-800 sm:w-auto sm:px-6 sm:py-4"
                  >
                    Đăng nhập với Google
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={handleDemoLogin}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-black text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 sm:w-auto sm:px-6 sm:py-4"
                  >
                    <PlayCircle className="h-5 w-5" />
                    Xem chế độ demo
                  </button>
                </div>

                <ul className="grid gap-2.5 pt-1 sm:max-w-2xl">
                  {heroPoints.map(point => (
                    <li key={point} className="flex items-center gap-2.5 text-sm font-semibold text-slate-600">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      {point}
                    </li>
                  ))}
                </ul>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="relative w-full min-w-0 max-w-xl mx-auto lg:mx-0">
                <div className="overflow-hidden rounded-[1.5rem] border border-slate-200/80 bg-white p-2 shadow-[0_30px_90px_-40px_rgba(30,64,175,0.55)] sm:rounded-[2rem] sm:p-3">
                  <div className="flex items-center gap-2 border-b border-slate-100 px-3 pb-3 pt-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <div className="ml-3 flex-1 rounded-lg bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-400">
                      smartplanai.vercel.app
                    </div>
                  </div>

                  <div className="mt-2 flex min-w-0 gap-2 rounded-[1.1rem] bg-slate-50/80 p-2 sm:mt-3 sm:gap-3 sm:rounded-[1.35rem] sm:p-3">
                    <div className="hidden w-14 flex-col items-center gap-3 rounded-2xl bg-white py-4 shadow-sm sm:flex">
                      <img src="/logo-mark.svg" alt="" className="h-8 w-8 rounded-xl" />
                      {[FileText, Users, ClipboardCheck, Library].map((Icon, index) => (
                        <span
                          key={index}
                          className={`flex h-8 w-8 items-center justify-center rounded-xl ${index === 0 ? 'bg-blue-50 text-blue-700' : 'text-slate-400'}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                      ))}
                    </div>

                    <div className="min-w-0 flex-1 space-y-2.5 sm:space-y-3">
                      <div className="flex items-center justify-between gap-2 rounded-2xl bg-white p-3 shadow-sm sm:gap-3 sm:p-4">
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Bảng điều khiển</p>
                          <p className="mt-1 text-sm font-black text-slate-900">Chào thầy cô, hôm nay thầy cô dạy bài gì vậy?</p>
                        </div>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-200">
                          <GraduationCap className="h-4 w-4" />
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                        {[
                          ['Giáo án', '12', 'text-blue-700', 'bg-blue-50'],
                          ['Đề thi', '05', 'text-violet-700', 'bg-violet-50'],
                          ['Đã chấm', '48', 'text-emerald-700', 'bg-emerald-50'],
                        ].map(([label, value, textTone, bgTone]) => (
                          <div key={label} className="min-w-0 rounded-2xl bg-white p-2 shadow-sm sm:p-3">
                            <p className="truncate text-[9px] font-bold uppercase tracking-wider text-slate-400 sm:text-[10px]">{label}</p>
                            <p className={`mt-1 inline-flex rounded-lg px-1.5 py-0.5 text-base font-black ${bgTone} ${textTone} sm:px-2 sm:text-lg`}>{value}</p>
                          </div>
                        ))}
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        <div className="rounded-2xl bg-white p-3.5 shadow-sm">
                          <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                              <FileText className="h-3.5 w-3.5" />
                            </span>
                            <p className="text-xs font-black text-slate-800">Giáo án Toán 12</p>
                          </div>
                          <p className="mt-2 text-[11px] leading-5 text-slate-500">Ứng dụng đạo hàm tìm giá trị lớn nhất, nhỏ nhất.</p>
                          <div className="mt-2.5 h-1.5 rounded-full bg-slate-100">
                            <div className="h-1.5 w-4/5 rounded-full bg-blue-600" />
                          </div>
                        </div>
                        <div className="rounded-2xl bg-white p-3.5 shadow-sm">
                          <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                              <ShieldCheck className="h-3.5 w-3.5" />
                            </span>
                            <p className="text-xs font-black text-slate-800">Chấm bài tự luận</p>
                          </div>
                          <p className="mt-2 text-[11px] leading-5 text-slate-500">AI chấm theo rubric, thầy cô duyệt trước khi trả.</p>
                          <div className="mt-2.5 flex items-center gap-1.5 text-[10px] font-bold text-emerald-600">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Sẵn sàng trả bài
                          </div>
                        </div>
                      </div>

                      <div className="flex min-w-0 items-center gap-2 rounded-2xl bg-slate-900 p-2.5 text-white shadow-lg shadow-slate-300/60 sm:gap-2.5 sm:p-3.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10">
                          <Bot className="h-4 w-4" />
                        </span>
                        <p className="min-w-0 flex-1 truncate text-[11px] font-semibold text-white/80">
                          Tạo hoạt động khởi động 5 phút, phân hoá 3 nhóm năng lực...
                        </p>
                        <ArrowRight className="h-4 w-4 shrink-0 text-white/60" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="absolute -right-3 -top-4 hidden rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-xl shadow-blue-100/70 sm:flex sm:items-center sm:gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Đã chấm hôm nay</p>
                    <p className="text-sm font-black text-slate-900">12 bài</p>
                  </div>
                </div>
              </motion.div>
            </div>
          </section>

          <section className="border-y border-slate-200/70 bg-white/70">
            <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
              {[
                { icon: GraduationCap, title: 'Chương trình GDPT 2018', desc: 'PPCT lớp 10–12, CV 5512' },
                { icon: FileText, title: 'Xuất bản chuẩn A4', desc: 'Word · PDF · LaTeX' },
                { icon: ClipboardCheck, title: 'Chấm bài bằng AI', desc: 'Rubric và nhận xét chi tiết' },
                { icon: Users, title: 'Lớp học & phụ huynh', desc: 'Bài tập, sổ điểm, cổng thông tin' },
              ].map(item => (
                <div key={item.title} className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                    <item.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-black text-slate-900">{item.title}</p>
                    <p className="text-xs font-semibold text-slate-500">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section id="features" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-blue-700">Tính năng</p>
              <h2 className="mt-3 text-balance text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                Một nền tảng cho toàn bộ công việc giảng dạy
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-600">
                Giảm thao tác lặp lại, tăng thời gian cho việc dạy học và phản hồi học sinh.
              </p>
            </div>

            <div className="mt-9 grid gap-4 sm:mt-12 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
              {features.map(feature => (
                <div
                  key={feature.title}
                  className="group min-w-0 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_40px_-30px_rgba(15,23,42,0.5)] transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_20px_50px_-30px_rgba(37,99,235,0.55)] sm:p-6"
                >
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${feature.tone}`}>
                    <feature.icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-5 text-lg font-black text-slate-950">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{feature.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section id="workflow" className="border-y border-slate-200/70 bg-white">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
              <div className="grid gap-8 sm:gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.18em] text-blue-700">Quy trình</p>
                  <h2 className="mt-3 text-balance text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                    Từ ý tưởng đến tiết dạy hoàn chỉnh trong ba bước
                  </h2>
                  <p className="mt-4 text-base leading-7 text-slate-600">
                    Giáo viên luôn giữ quyền kiểm soát cuối cùng: AI đề xuất, thầy cô duyệt và chỉnh sửa trước khi xuất bản hoặc giao cho học sinh.
                  </p>
                </div>

                <div className="space-y-4">
                  {steps.map(step => (
                    <div key={step.n} className="flex min-w-0 gap-4 rounded-3xl border border-slate-200/80 bg-slate-50/70 p-4 transition hover:border-blue-200 hover:bg-white sm:gap-5 sm:p-5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-700 text-sm font-black text-white shadow-md shadow-blue-200">
                        {step.n}
                      </span>
                      <div>
                        <h3 className="text-base font-black text-slate-950">{step.title}</h3>
                        <p className="mt-1 text-sm leading-6 text-slate-600">{step.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section id="trust" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <div className="flex flex-col items-center gap-4 rounded-[2rem] border border-slate-200/80 bg-white px-5 py-8 text-center shadow-[0_20px_60px_-45px_rgba(15,23,42,0.6)] sm:gap-5 sm:px-8">
              <div className="flex -space-x-3">
                {[
                  { src: '/avatars/study-uni-female.webp', alt: 'Nguyễn Minh Anh — Sinh viên năm nhất Đại học Kinh tế' },
                  { src: '/avatars/study-uni-male.webp', alt: 'Lê Tuấn Kiệt — Sinh viên khối Kỹ thuật & CNTT' },
                  { src: '/avatars/study-thpt-female.webp', alt: 'Phạm Ngọc Hân — Học sinh lớp 12 ôn thi THPT' },
                  { src: '/avatars/study-thpt-male.webp', alt: 'Đặng Gia Huy — Học sinh lớp 12 ôn thi THPT' },
                  { src: '/avatars/study-cert-female.webp', alt: 'Võ Thảo Vy — Học viên ôn thi chứng chỉ ngoại ngữ & tin học' },
                ].map(person => (
                  <img
                    key={person.src}
                    src={person.src}
                    alt={person.alt}
                    loading="lazy"
                    className="h-11 w-11 rounded-full border-2 border-white bg-slate-100 object-cover shadow-sm sm:h-12 sm:w-12"
                  />
                ))}
              </div>
              <p className="max-w-xl text-balance text-lg font-black text-slate-950 sm:text-xl">
                <span className="text-blue-700">Hơn 1000 giáo viên THPT</span> đã tin dùng SmartPlanAI.
              </p>
              <div className="flex items-center gap-1 text-amber-400" role="img" aria-label="Đánh giá 5 trên 5 sao">
                {[0, 1, 2, 3, 4].map(i => <Star key={i} className="h-4 w-4 fill-current" />)}
              </div>
              <p className="max-w-2xl text-xs font-semibold leading-6 text-slate-500 sm:text-sm">
                Đồng hành cùng thầy cô từ soạn giáo án, ra đề kiểm tra, chấm tự luận đến quản lý lớp học — giảm việc hành chính để dành thời gian cho học sinh.
              </p>
              <div className="flex flex-wrap justify-center gap-2 text-[11px] font-bold text-slate-600">
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">Soạn giáo án AI</span>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">Chấm bài rubric</span>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">Ngân hàng đề</span>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">Cổng phụ huynh</span>
              </div>
            </div>
          </section>

          <section id="cta" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-blue-800 via-blue-700 to-cyan-600 px-5 py-12 text-center shadow-[0_30px_80px_-40px_rgba(29,78,216,0.9)] sm:rounded-[2.25rem] sm:px-12 sm:py-14">
              <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-cyan-300/20 blur-3xl" />
              <div className="relative mx-auto max-w-2xl">
                <h2 className="break-words text-balance text-2xl font-black tracking-tight text-white sm:text-4xl">
                  Bắt đầu tiết dạy nhẹ nhàng hơn ngay hôm nay
                </h2>
                <p className="mt-4 text-base leading-7 text-blue-100">
                  Đăng nhập bằng Google để lưu giáo án của bạn, hoặc trải nghiệm nhanh với chế độ demo.
                </p>
                <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-8 sm:flex-row sm:items-center">
                  <button
                    onClick={handleLogin}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-black text-blue-800 shadow-xl shadow-blue-900/30 transition hover:-translate-y-0.5 hover:bg-blue-50 sm:px-6 sm:py-4"
                  >
                    Đăng nhập với Google
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={handleDemoLogin}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 py-3.5 text-sm font-black text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/20 sm:px-6 sm:py-4"
                  >
                    <PlayCircle className="h-5 w-5" />
                    Xem chế độ demo
                  </button>
                </div>
              </div>
            </div>
          </section>
        </main>

        <footer className="border-t border-slate-200/70 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
              <div className="min-w-0 space-y-4">
                <div className="flex items-center gap-3">
                  <img src="/logo-mark.svg" alt="SmartPlanAI" className="h-10 w-10 rounded-xl shadow-md shadow-blue-100" />
                  <div>
                    <p className="text-base font-black tracking-tight text-slate-950">
                      SmartPlan<span className="text-blue-600">AI</span>
                    </p>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Trợ lý sư phạm</p>
                  </div>
                </div>
                <p className="max-w-sm text-sm leading-6 text-slate-600">
                  Nền tảng AI giúp giáo viên THPT soạn giáo án, tạo đề kiểm tra, chấm bài và quản lý lớp học trên cùng một workspace.
                </p>
                <div className="flex flex-wrap gap-2 text-[11px] font-bold text-slate-500">
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">Chương trình GDPT 2018</span>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">CV 5512</span>
                </div>
              </div>

              <div className="min-w-0">
                <h3 className="text-xs font-black uppercase tracking-[0.16em] text-slate-900">Sản phẩm</h3>
                <ul className="mt-4 space-y-2.5 text-sm font-semibold text-slate-600">
                  <li><a href="#features" className="transition hover:text-blue-700">Soạn giáo án bằng AI</a></li>
                  <li><a href="#features" className="transition hover:text-blue-700">Bảng Kiểm tra &amp; thi online</a></li>
                  <li><a href="#features" className="transition hover:text-blue-700">Chấm tự luận bằng AI</a></li>
                  <li><a href="#features" className="transition hover:text-blue-700">Lớp học &amp; sổ điểm</a></li>
                  <li><a href="#features" className="transition hover:text-blue-700">Thư viện &amp; mẫu tài liệu</a></li>
                </ul>
              </div>

              <div className="min-w-0">
                <h3 className="text-xs font-black uppercase tracking-[0.16em] text-slate-900">Tính năng nổi bật</h3>
                <ul className="mt-4 space-y-2.5 text-sm font-semibold text-slate-600">
                  <li><a href="#features" className="transition hover:text-blue-700">Nhập đề từ PDF / Word / Excel</a></li>
                  <li><a href="#features" className="transition hover:text-blue-700">Ma trận Bloom &amp; trộn đề</a></li>
                  <li><a href="#features" className="transition hover:text-blue-700">Xuất Word · PDF · LaTeX</a></li>
                  <li><a href="#features" className="transition hover:text-blue-700">Bài học tương tác</a></li>
                  <li><a href="#features" className="transition hover:text-blue-700">Cổng học sinh &amp; phụ huynh</a></li>
                </ul>
              </div>

              <div className="min-w-0">
                <h3 className="text-xs font-black uppercase tracking-[0.16em] text-slate-900">Bắt đầu sử dụng</h3>
                <ul className="mt-4 space-y-2.5 text-sm font-semibold text-slate-600">
                  <li><button type="button" onClick={handleLogin} className="text-left transition hover:text-blue-700">Đăng nhập với Google</button></li>
                  <li><button type="button" onClick={handleDemoLogin} className="text-left transition hover:text-blue-700">Trải nghiệm chế độ demo</button></li>
                  <li><a href="#workflow" className="transition hover:text-blue-700">Quy trình 3 bước</a></li>
                  <li><a href="#trust" className="transition hover:text-blue-700">Được giáo viên tin dùng</a></li>
                  <li><a href="#cta" className="transition hover:text-blue-700">Bắt đầu miễn phí</a></li>
                </ul>
              </div>
            </div>

            <div className="mt-10 flex flex-col gap-4 border-t border-slate-200/70 pt-6 md:flex-row md:items-center md:justify-between">
              <p className="text-xs font-semibold text-slate-500">© 2026 SmartPlanAI · Tất cả quyền được bảo lưu.</p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-slate-500">
                <a href="#features" className="transition hover:text-blue-700">Tính năng</a>
                <a href="#workflow" className="transition hover:text-blue-700">Quy trình</a>
                <a href="#trust" className="transition hover:text-blue-700">Giáo viên</a>
                <a href="#cta" className="transition hover:text-blue-700">Bắt đầu</a>
              </div>
            </div>
            <p className="mt-4 text-[11px] leading-5 text-slate-400">
              Dữ liệu được lưu trữ và bảo mật trên Firebase. Nội dung do AI đề xuất chỉ mang tính hỗ trợ — giáo viên luôn là người duyệt cuối cùng trước khi sử dụng.
            </p>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="h-screen w-full flex bg-slate-50 font-sans overflow-hidden">
      <input type="file" ref={fileInputRef} onChange={handleFileUpload} multiple className="hidden" />
      {liveLessonToLaunch && <LiveLessonLauncher lesson={liveLessonToLaunch} user={user} classes={data.classes} onClose={() => setLiveLessonToLaunch(null)} />}
      
      {/* Mobile backdrop — closes sidebar when tapping outside */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <Sidebar
        activeTab={activeTab} setActiveTab={setActiveTab}
        onCreatorTabClick={() => {
          setActiveTab('creator');
        }}
        isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen}
        setIsSettingsOpen={setIsSettingsOpen} handleLogout={handleLogout}
        isAdmin={isAdmin}
      />

      <main className="flex-1 flex flex-col overflow-hidden relative">
        <Header
          activeTab={activeTab} data={data} userId={user?.uid} setIsSettingsOpen={setIsSettingsOpen} setActiveTab={setActiveTab}
          onMenuClick={() => setIsSidebarOpen(v => !v)} isSidebarOpen={isSidebarOpen}
          onStudentSearchSelect={(classId, studentId) => {
            void loadHeaderStudentClasses().then(loaded => setData(prev => ({ ...prev, classes: [...prev.classes, ...loaded.filter(cls => !prev.classes.some(local => local.id === cls.id))] }))).catch(() => {});
            setClassFocus({ classId, studentId, nonce: Date.now() });
            setActiveTab('classes');
          }}
          loadStudentSearchClasses={loadHeaderStudentClasses}
          isAdmin={isAdmin}
          aiChip={isTeacherSignedIn ? <AiWalletChip onOpenBilling={() => setActiveTab('aiBilling')} /> : undefined}
        />
        {/* Banner nhắc nhập API Key khi chưa cấu hình */}
          {user && !apiBannerDismissed && (() => {
            const s = data.settings;
          const activeProvider = s.selectedProvider || 'gemini';
          if (activeProvider === 'vercel-gateway') return null;
          if (activeProvider === 'gemini' && walletCoversGemini) return null;
          const allEmpty = !s.geminiApiKey && !s.claudeApiKey && !s.openaiApiKey && !s.grokApiKey && !s.deepseekApiKey && !s.openaiCompatibleApiKey && !s.vilaoApiKey;
          const providerKey: Record<string, string | undefined> = { gemini: s.geminiApiKey, claude: s.claudeApiKey, openai: s.openaiApiKey, grok: s.grokApiKey, deepseek: s.deepseekApiKey, 'openai-compatible': s.openaiCompatibleApiKey, vilao: s.vilaoApiKey };
          const providerLabel: Record<string, string> = { gemini: 'Google Gemini', claude: 'Claude', openai: 'OpenAI', grok: 'Grok', deepseek: 'DeepSeek', 'openai-compatible': 'Custom API', vilao: 'Vilao' };
          const activeKeyMissing = !allEmpty && !providerKey[activeProvider];
          if (!allEmpty && !activeKeyMissing) return null;
          return (
            <div className="mx-4 mt-3 flex items-center gap-3 rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50 via-orange-50/60 to-white px-3 py-2.5 shadow-sm shadow-amber-100/60 sm:mx-6 sm:px-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <KeyRound className="h-4 w-4" />
              </span>
              <p className="min-w-0 flex-1 text-xs font-bold leading-5 text-amber-900 sm:text-[13px]">
                {allEmpty ? 'Chưa có API Key cho các tính năng AI.' : `Thiếu API Key cho ${providerLabel[activeProvider] || activeProvider} (đang chọn).`}
                <span className="ml-1 hidden font-medium text-amber-700/90 md:inline">Vào Cài đặt để chọn nhà cung cấp và dán key — Gemini có key miễn phí.</span>
              </p>
              <button onClick={() => setIsSettingsOpen(true)} className="shrink-0 whitespace-nowrap rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-white shadow-sm shadow-amber-200 transition-colors hover:bg-amber-600">Cài đặt</button>
              <button
                type="button"
                onClick={dismissApiBanner}
                title="Ẩn tạm thời thông báo"
                aria-label="Ẩn tạm thời thông báo"
                className="shrink-0 rounded-xl p-2 text-amber-700 transition hover:bg-amber-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })()}

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          {isTeacherSignedIn && activeTab !== 'aiBilling' && <AiBlockedBanner onOpen={() => setActiveTab('aiBilling')} />}
          <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>}>
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <DashboardTab
                data={data} setCurrentPlan={creator.setCurrentPlan} setActiveTab={setActiveTab}
                onOpenClassBacklog={isTeacherSignedIn ? (classId) => { setClassFocus({ classId, nonce: Date.now() }); setActiveTab('classes'); } : undefined}
              />
            )}

            {activeTab === 'classes' && (
              <ClassesTab data={data} setData={setData} user={user} showToast={showToast} focus={classFocus} onFocusApplied={() => setClassFocus(null)} />
            )}

            {activeTab === 'creator' && (
              <CreatorTab
                {...creator} data={data} isLoading={isLoading} setIsLoading={setIsLoading} fileInputRef={fileInputRef}
                setUploadingFiles={setUploadingFiles} showToast={showToast}
                saveLessonPlan={saveLessonPlan} saveBulkPlans={saveBulkPlans}
                deleteDistribution={deleteDistribution}
                ppctBulkPanel={(
                  <PpctBulkPanel
                    grade={creator.currentPlan.grade || '10'}
                    tienDo={ppctQueue.tienDo}
                    ketQua={ppctQueue.ketQua}
                    banGhi={ppctQueue.banGhi}
                    onChay={(plan, lo, chayTiep) =>
                      ppctQueue.chay(plan, { ...lo, keHoachMacDinh: creator.toanKeHoach }, chayTiep)}
                    onDung={ppctQueue.dung}
                    onXoaTienDo={ppctQueue.xoaTienDo}
                  />
                )}
                exportToPDF={(orientation) => loadExportUtils().then(m => m.exportToPDF(creator.currentPlan, showToast, orientation))}
                exportToLaTeX={() => loadExportUtils().then(m => m.exportToLaTeX(creator.currentPlan, data, setIsLoading, setIsSettingsOpen, showToast, setLatexContent, setIsLatexModalOpen))}
                onCreateExam={() => navigateToTesting(creator.currentPlan.content || '', creator.currentPlan.title || '')}
                onSaveDriveFolder={(key, folderId) => setData(prev => ({
                  ...prev,
                  settings: { ...prev.settings, driveFolders: { ...prev.settings.driveFolders, [key]: folderId } },
                }))}
              />
            )}

            {activeTab === 'testing' && (
              <TestingTab
                data={data} user={user} isLoading={isLoading} setIsLoading={setIsLoading} showToast={showToast}
                initialContent={testingInitialContent}
                onConsumeInitialContent={() => setTestingInitialContent(undefined)}
                initialResult={testingInitialResult}
                onConsumeInitialResult={() => setTestingInitialResult(undefined)}
                onSaveExam={handleSaveExam}
              />
            )}

            {activeTab === 'grading' && (
              <GradingTab
                data={data} setData={setData} isLoading={isLoading} setIsLoading={setIsLoading} showToast={showToast}
                user={user} saveGradingSession={saveGradingSession}
                deleteGradingSession={deleteGradingSession} deleteGradingResult={deleteGradingResult}
              />
            )}

            {activeTab === 'exams' && (
              <ExamsTab user={user} data={data} showToast={showToast} />
            )}

            {activeTab === 'duGio' && <DuGioPage embedded user={user} />}

            {activeTab === 'lessonSchedule' && <LessonScheduleTab data={data} user={user} showToast={showToast} />}

            {activeTab === 'adaptiveLessons' && (
              isAdaptiveStatsOpen ? (
                <div className="space-y-5">
                  <button
                    type="button"
                    onClick={() => setIsAdaptiveStatsOpen(false)}
                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-black text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                  >
                    ← Quay lại quản lý bài học
                  </button>
                  <AdaptiveLearningTab user={user} />
                </div>
              ) : adaptiveWorkspaceLessonId ? (
                <AdaptiveLessonBuilderPage
                  embedded
                  lessonId={adaptiveWorkspaceLessonId}
                  settings={data.settings}
                  lessonPlans={data.lessonPlans}
                  onBackToList={() => setAdaptiveWorkspaceLessonId(null)}
                  onPreviewLesson={(lessonId) => window.open(`/adaptive-portal/${encodeURIComponent(lessonId)}`, '_blank', 'noopener,noreferrer')}
                  onNeedSettings={() => setIsSettingsOpen(true)}
                  showToast={showToast}
                />
              ) : (
                <AdaptiveLessonListPage
                  embedded
                  onCreateLesson={() => setAdaptiveWorkspaceLessonId('new')}
                  onOpenLesson={setAdaptiveWorkspaceLessonId}
                  onPreviewLesson={(lessonId) => window.open(`/adaptive-portal/${encodeURIComponent(lessonId)}`, '_blank', 'noopener,noreferrer')}
                  onOpenLiveLesson={setLiveLessonToLaunch}
                  classes={data.classes}
                  onOpenLearnerStats={() => setIsAdaptiveStatsOpen(true)}
                />
              )
            )}

            {activeTab === 'aiTools' && (
              <AIToolsTab data={data} isLoading={isLoading} setIsLoading={setIsLoading} showToast={showToast} setActiveTab={setActiveTab} onOpenSettings={() => setIsSettingsOpen(true)} />
            )}

            {activeTab === 'lessonUpgrade' && (
              <LessonUpgradeTab data={data} isLoading={isLoading} setIsLoading={setIsLoading} showToast={showToast} />
            )}

            {activeTab === 'library' && (
              <LibraryTab
                libraryTab={libraryTab} setLibraryTab={setLibraryTab}
                searchQuery={searchQuery} setSearchQuery={setSearchQuery}
                setActiveTab={setActiveTab} data={data} communityPlans={communityPlans}
                setCurrentPlan={creator.setCurrentPlan} toggleSharePlan={toggleSharePlan}
                deletePlan={deletePlan} duplicatePlan={duplicatePlan}
                updatePlanMetadata={updatePlanMetadata} user={user}
                loadMorePlans={loadMorePlans} hasMorePlans={hasMorePlans}
                loadMoreCommunity={loadMoreCommunity} hasMoreCommunity={hasMoreCommunity}
                savedExams={savedExams}
                communityExams={communityExams}
                onDeleteExam={deleteExamFromLib}
                onToggleShareExam={toggleShareExam}
                onFetchCommunityExams={fetchCommunityExams}
                onOpenExamInEditor={(exam) => {
                  setTestingInitialContent(undefined);
                  setTestingInitialResult(exam.content);
                  setActiveTab('testing');
                }}
                showToast={showToast}
              />
            )}

            {activeTab === 'templates' && (
              <TemplatesTab 
                data={data} fileInputRef={fileInputRef} setUploadingFiles={setUploadingFiles}
                addTemplate={() => {
                  Swal.fire({
                    title: 'Thêm mẫu mới',
                    html: `<input id="tpl-name" class="swal2-input" placeholder="Tên mẫu"><select id="tpl-subject" class="swal2-input">${data.subjects.map(s => `<option value="${escapeHtml(String(s.id))}">${escapeHtml(s.name)}</option>`).join('')}</select>`,
                    preConfirm: () => ({ name: (document.getElementById('tpl-name') as HTMLInputElement).value, subjectId: (document.getElementById('tpl-subject') as HTMLSelectElement).value })
                  }).then(res => {
                    if (res.isConfirmed && res.value.name) {
                      const newId = `tpl-${Date.now()}`;
                      addTemplate({
                        id: newId,
                        name: res.value.name,
                        subjectId: res.value.subjectId,
                        files: [],
                        createdAt: new Date().toISOString()
                      });
                      creator.setCurrentPlan(prev => ({...prev, templateId: newId}));
                    }
                  });
                }}
                deleteTemplate={id => Swal.fire({title: 'Xóa mẫu?', showCancelButton: true}).then(res => { if (res.isConfirmed) deleteTemplate(id); })}
                deleteFile={(tId, fId) => deleteFile(tId, fId)}
                updateFileSkeleton={updateTemplateFileSkeleton}
              />
            )}

            {activeTab === 'chat' && <ChatTab {...chat} isLoading={isLoading} />}
            {activeTab === 'aiBilling' && <AiBillingTab user={user} onOpenSettings={() => setIsSettingsOpen(true)} />}
            {activeTab === 'admin' && isAdmin && <AdminTab />}
          </AnimatePresence>
          </Suspense>
        </div>
      </main>

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} data={data} setData={setData} showToast={showToast} isAdmin={isAdmin} />
      
      <LatexModal 
        isOpen={isLatexModalOpen} onClose={() => setIsLatexModalOpen(false)} 
        latexContent={latexContent} currentPlan={creator.currentPlan}
        downloadLaTeXFile={() => loadFileUtils().then(({ downloadBlob, safeFilename }) => downloadBlob(new Blob([latexContent], {type: 'text/plain;charset=utf-8'}), `${safeFilename(creator.currentPlan.title)}.tex`))}
        openInOverleaf={() => loadExportUtils().then(m => m.openInOverleaf(latexContent, creator.currentPlan, showToast))}
        showToast={showToast}
      />
      <FloatingChatWidget {...chat} isLoading={isLoading} />
      {isTeacherSignedIn && <AiKeyGateModal />}
    </div>
  );
}
