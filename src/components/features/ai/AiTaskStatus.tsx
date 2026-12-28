import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, RotateCcw, Timer } from 'lucide-react';

interface AiTaskStatusProps {
  active: boolean;
  title: string;
  /** Bước hiện tại, ví dụ "Đang đọc tệp 2/5" hoặc "Đang nhận kết quả từ AI". */
  phase?: string;
  error?: string | null;
  onRetry?: () => void;
  /** Hiện trong hộp gọn thay vì thẻ lớn. */
  compact?: boolean;
  className?: string;
}

const formatElapsed = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  return minutes > 0 ? `${minutes} phút ${seconds % 60} giây` : `${seconds} giây`;
};

/**
 * Trạng thái tác vụ AI: bước đang chạy, thời gian đã chờ, cảnh báo chậm và lỗi có nút thử lại.
 * Không bịa phần trăm tiến độ — chỉ báo thời gian thật và bước hiện tại do màn hình gửi vào.
 */
export const AiTaskStatus = ({ active, title, phase, error, onRetry, compact = false, className = '' }: AiTaskStatusProps) => {
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef<number | null>(null);

  useEffect(() => {
    if (!active) {
      startedAt.current = null;
      setElapsed(0);
      return;
    }
    startedAt.current = Date.now();
    setElapsed(0);
    const timer = window.setInterval(() => {
      if (startedAt.current) setElapsed(Math.floor((Date.now() - startedAt.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active]);

  if (error) {
    return (
      <div role="alert" className={`rounded-2xl border border-rose-200 bg-rose-50 p-4 text-left ${className}`}>
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black text-rose-800">{title} chưa hoàn tất</p>
            <p className="mt-1 whitespace-pre-line break-words text-xs font-semibold leading-5 text-rose-700">{error}</p>
            {onRetry && (
              <button type="button" onClick={onRetry} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-rose-600 px-3.5 text-xs font-black text-white hover:bg-rose-700">
                <RotateCcw className="h-3.5 w-3.5" /> Thử lại
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!active) {
    return (
      <div role="status" className={`flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 ${className}`}>
        <CheckCircle2 className="h-4 w-4 shrink-0" /> {title} đã xong.
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className={`rounded-2xl border border-blue-200 bg-blue-50/80 p-4 text-left ${className}`}>
      <div className="flex items-start gap-3">
        <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-blue-600" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="text-sm font-black text-slate-900">{title}</p>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
              <Timer className="h-3.5 w-3.5" /> {formatElapsed(elapsed)}
            </span>
          </div>
          {phase && <p className="mt-1 break-words text-xs font-semibold leading-5 text-blue-800">{phase}</p>}
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-blue-100">
            <div className="h-full w-1/3 animate-pulse rounded-full bg-blue-500" />
          </div>
          {!compact && (
            <p className="mt-2 text-[11px] leading-5 text-slate-500">
              {elapsed >= 60
                ? 'Đã chờ hơn 1 phút. Nhà cung cấp AI có thể đang chậm; đừng đóng trang, hệ thống vẫn đang chạy.'
                : elapsed >= 20
                  ? 'Đang xử lý lâu hơn thường lệ. Hệ thống vẫn chạy, vui lòng chờ thêm.'
                  : 'Đang chờ phản hồi từ AI. Trạng thái sẽ tự cập nhật khi có kết quả.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
