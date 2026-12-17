import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { getAiKeyStatus, type AiKeyStatus } from '../../../lib/ai/aiBillingApi';
import { aiBannerMessage } from '../../../lib/ai/aiBanner';
import { TopupDialog } from './TopupDialog';

const DISMISS_KEY = 'aiBannerDismissed';

const wasDismissed = (): boolean => {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
};

/**
 * Báo khi giáo viên đăng nhập: bài học sinh đang chờ vì AI tạm dừng, chưa chọn cách dùng AI (khoá riêng / đồng ý
 * trả phí), hoặc ví sắp/đã hết. "Để sau" chỉ ẩn trong phiên này — lần đăng nhập sau vẫn nhắc.
 */
export const AiBlockedBanner = ({ onOpen }: { onOpen: () => void }) => {
  const [status, setStatus] = useState<AiKeyStatus | null>(null);
  const [dismissed, setDismissed] = useState(wasDismissed);
  const [topupOpen, setTopupOpen] = useState(false);

  useEffect(() => {
    getAiKeyStatus().then(setStatus).catch(() => setStatus(null));
  }, []);

  const message = status ? aiBannerMessage(status) : null;
  if (!message || dismissed) return null;

  const dismiss = () => {
    try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch { /* chỉ ẩn tạm trong trang này */ }
    setDismissed(true);
  };

  return (
    <div className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 shadow-sm sm:px-4 ${message.urgent ? 'border-amber-200/80 bg-gradient-to-r from-amber-50 via-orange-50/60 to-white shadow-amber-100/60' : 'border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-blue-50/60 to-white shadow-blue-100/60'}`}>
      <p className={`flex min-w-0 flex-1 items-start gap-2.5 text-xs font-bold leading-5 sm:items-center sm:text-[13px] ${message.urgent ? 'text-amber-900' : 'text-indigo-900'}`}>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${message.urgent ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'}`}>
          <AlertTriangle className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 break-words">{message.text}</span>
      </p>
      <div className="flex shrink-0 items-center gap-1.5">
        <button type="button" onClick={dismiss} className="rounded-xl px-2.5 py-2 text-xs font-bold text-slate-500 transition hover:bg-white/80 hover:text-slate-700">Để sau</button>
        {message.topup && status && (
          <button type="button" onClick={() => setTopupOpen(true)} className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-black text-white shadow-sm shadow-emerald-200 transition hover:bg-emerald-700">Nạp ngay (QR)</button>
        )}
        <button type="button" onClick={onOpen} className={`rounded-xl px-3 py-2 text-xs font-black text-white shadow-sm transition ${message.urgent ? 'bg-amber-600 shadow-amber-200 hover:bg-amber-700' : 'bg-indigo-600 shadow-indigo-200 hover:bg-indigo-700'}`}>Mở Chi phí AI</button>
      </div>
      {topupOpen && status && <TopupDialog status={status} onClose={() => setTopupOpen(false)} onUpdated={setStatus} />}
    </div>
  );
};
