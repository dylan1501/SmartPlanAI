import { useState } from 'react';
import { Clock3, MessageCircle, Phone, X } from 'lucide-react';

const ZALO_PHONE = '094.324.6678';
const ZALO_URL = 'https://zalo.me/0943246678';

/** Nút nổi mở thẻ liên hệ Zalo cho các trang công khai ngoài landing. */
export const ZaloContactPopup = () => {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <section aria-label="Liên hệ Zalo" className="w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-2xl shadow-blue-900/20">
          <div className="flex items-start justify-between gap-3 bg-[#0068FF] px-5 py-4 text-white">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-blue-100">Hỗ trợ nhanh</p>
              <h2 className="mt-1 flex items-center gap-2 text-lg font-black"><MessageCircle className="h-5 w-5" /> Chat Zalo</h2>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Đóng hỗ trợ Zalo" className="rounded-xl bg-white/15 p-2 text-white hover:bg-white/25">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-4 p-5">
            <p className="text-sm font-semibold leading-6 text-slate-600">Nhắn tin cho đơn vị vận hành để được hỗ trợ về tài khoản, thanh toán hoặc dữ liệu.</p>
            <a href={`tel:${ZALO_PHONE.replace(/\./g, '')}`} className="flex items-center gap-2 text-base font-black text-slate-900 hover:text-blue-700">
              <Phone className="h-4 w-4 text-blue-700" /> {ZALO_PHONE}
            </a>
            <p className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Clock3 className="h-4 w-4" /> Thứ 2 – Chủ nhật: 08:00 – 21:00</p>
            <a href={ZALO_URL} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0068FF] px-4 py-3 text-sm font-black text-white hover:bg-blue-700">
              <MessageCircle className="h-4 w-4" /> Mở Zalo
            </a>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-expanded={open}
        aria-label={open ? 'Thu gọn hỗ trợ Zalo' : 'Mở hỗ trợ Zalo'}
        className="flex h-14 w-14 items-center justify-center gap-2 rounded-full bg-[#0068FF] px-0 text-sm font-black text-white shadow-xl shadow-blue-900/30 transition hover:-translate-y-0.5 hover:bg-blue-700 sm:w-auto sm:px-5"
      >
        <span aria-hidden="true" className="grid h-6 w-6 place-items-center rounded-full bg-white text-[10px] font-black text-[#0068FF]">Zalo</span>
        {!open && <span className="hidden sm:inline">Hỗ trợ Zalo</span>}
      </button>
    </div>
  );
};
