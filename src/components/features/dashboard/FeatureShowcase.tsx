import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play, Sparkles } from 'lucide-react';

const SLIDES = [
  {
    id: 'lesson',
    image: '/feature-slides/lesson-plan.svg',
    alt: 'Minh họa trình soạn giáo án bằng AI với các hoạt động dạy học',
    eyebrow: 'Soạn giáo án AI',
    title: 'Tạo giáo án chuẩn CV 5512 trong vài phút',
    desc: 'Chọn mục tiêu, chương trình và tài liệu tham khảo — AI soạn bản nháp đầy đủ hoạt động, thầy cô chỉnh sửa rồi xuất Word/PDF.',
    tags: ['CV 5512', 'Toán 10–12', 'Word · PDF · LaTeX'],
  },
  {
    id: 'exam',
    image: '/feature-slides/exam-builder.svg',
    alt: 'Minh họa tạo đề kiểm tra theo ma trận Bloom',
    eyebrow: 'Bảng Kiểm tra',
    title: 'Ra đề theo ma trận, nhập đề từ PDF/Word/Excel',
    desc: 'AI phân tích đề mẫu, giữ cấu trúc và sinh đáp án kèm ma trận nhận biết – thông hiểu – vận dụng.',
    tags: ['Ma trận Bloom', 'Nhập PDF/Word', 'Trộn đề'],
  },
  {
    id: 'grading',
    image: '/feature-slides/ai-grading.svg',
    alt: 'Minh họa chấm bài tự luận bằng AI kèm nhận xét',
    eyebrow: 'Chấm điểm AI',
    title: 'Chấm tự luận nhanh, thầy cô vẫn kiểm soát điểm cuối',
    desc: 'Nhận ảnh bài làm, chấm theo rubric và gợi ý nhận xét; thầy cô duyệt, chỉnh sửa trước khi trả cho học sinh.',
    tags: ['Rubric tự động', 'Nhận xét chi tiết', 'Duyệt trước khi trả'],
  },
  {
    id: 'classroom',
    image: '/feature-slides/classroom.svg',
    alt: 'Minh họa quản lý lớp học và tiến độ nộp bài',
    eyebrow: 'Lớp học & tiến độ',
    title: 'Quản lý lớp, bài giao và sổ điểm trên một màn hình',
    desc: 'Theo dõi học sinh nộp bài, trạng thái chấm, đồng bộ Google Sheet và chia sẻ báo cáo với phụ huynh bằng mã PIN.',
    tags: ['Sổ điểm', 'Cổng học sinh & phụ huynh', 'Google Sheet'],
  },
];

const AUTO_ADVANCE_MS = 4500;

export const FeatureShowcase = () => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduceMotion(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReduceMotion(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (paused || reduceMotion) return;
    const timer = window.setInterval(() => {
      setIndex(current => (current + 1) % SLIDES.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [paused, reduceMotion]);

  const slide = SLIDES[index];
  const goPrev = () => setIndex(current => (current - 1 + SLIDES.length) % SLIDES.length);
  const goNext = () => setIndex(current => (current + 1) % SLIDES.length);

  return (
    <section
      ref={containerRef}
      aria-roledescription="carousel"
      aria-label="Giới thiệu các chức năng chính của SmartPlanAI"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="relative overflow-hidden rounded-[32px] border border-blue-100 bg-white shadow-[0_24px_70px_-48px_rgba(49,130,206,0.85)]"
    >
      <div className="grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <div className="flex min-w-0 flex-col justify-between gap-6 p-6 sm:p-8 lg:p-10">
          <div className="flex items-start justify-between gap-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.16em] text-blue-700">
              <Sparkles className="h-3.5 w-3.5" /> Khám phá SmartPlanAI
            </span>
            <span className="hidden shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500 sm:inline-flex">
              {index + 1}/{SLIDES.length}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="min-w-0 space-y-3"
            >
              <p className="text-xs font-black uppercase tracking-[0.18em] text-blue-600">{slide.eyebrow}</p>
              <h3 className="break-words text-2xl font-black leading-tight tracking-tight text-slate-950 sm:text-[1.7rem]">
                {slide.title}
              </h3>
              <p className="break-words text-sm font-medium leading-7 text-slate-600">{slide.desc}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {slide.tags.map(tag => (
                  <span key={tag} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-bold text-slate-600">
                    {tag}
                  </span>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Chọn slide giới thiệu">
              {SLIDES.map((item, dotIndex) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={dotIndex === index}
                  aria-label={`Xem ${item.eyebrow}`}
                  onClick={() => setIndex(dotIndex)}
                  className={`h-2 rounded-full transition-all ${dotIndex === index ? 'w-7 bg-blue-600' : 'w-2 bg-slate-300 hover:bg-slate-400'}`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaused(current => !current)}
                aria-label={paused ? 'Tiếp tục tự động chuyển' : 'Tạm dừng tự động chuyển'}
                title={paused ? 'Tiếp tục tự động chuyển' : 'Tạm dừng'}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
              >
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Slide trước"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Slide tiếp theo"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="relative min-w-0 border-t border-blue-50 bg-gradient-to-br from-blue-50/60 via-white to-cyan-50/50 p-4 sm:p-6 lg:border-l lg:border-t-0">
          <div className="relative aspect-[5/3] w-full overflow-hidden rounded-2xl border border-blue-100/80 bg-white shadow-lg shadow-blue-100/40">
            <AnimatePresence mode="wait">
              <motion.img
                key={slide.id}
                src={slide.image}
                alt={slide.alt}
                loading="lazy"
                initial={reduceMotion ? false : { opacity: 0, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="h-full w-full object-cover"
              />
            </AnimatePresence>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 px-1">
            <p className="text-[11px] font-bold text-slate-500">
              <span className="text-blue-700">{slide.eyebrow}</span>
              <span className="mx-1.5 text-slate-300">•</span>
              Tự động chuyển mỗi {AUTO_ADVANCE_MS / 1000} giây
            </p>
            <div className="flex items-center gap-1" aria-hidden="true">
              {SLIDES.map((item, dotIndex) => (
                <span key={item.id} className={`h-1.5 rounded-full transition-all ${dotIndex === index ? 'w-4 bg-blue-600' : 'w-1.5 bg-blue-200'}`} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
