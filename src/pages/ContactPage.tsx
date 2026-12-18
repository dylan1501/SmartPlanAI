import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Clock3, Mail, MapPin, Phone } from 'lucide-react';
import { COMPANY } from '../data/legalPolicies';
import { PublicFooter } from '../components/layout/PublicFooter';
import { ZaloContactPopup } from '../components/layout/ZaloContactPopup';

export const ContactPage = () => {
  useEffect(() => {
    document.title = 'Liên hệ & hỗ trợ | SmartPlanAI';
    window.scrollTo(0, 0);
  }, []);

  const mailto = `mailto:${COMPANY.email}?subject=${encodeURIComponent('[SmartPlanAI] Yêu cầu hỗ trợ')}`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3"><img src="/logo-mark.svg" alt="SmartPlanAI" className="h-9 w-9 rounded-xl" /><span className="font-black">SmartPlan<span className="text-blue-600">AI</span></span></Link>
          <Link to="/" className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 px-3 py-2 text-xs font-black text-slate-600 hover:bg-slate-50"><ArrowLeft className="h-4 w-4" /> Về trang chủ</Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-black tracking-tight">Liên hệ & hỗ trợ</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Gửi phản ánh, yêu cầu hỗ trợ hoặc khiếu nại tới đơn vị vận hành. Thời gian phản hồi ban đầu trong 24 giờ làm việc.</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <section className="rounded-3xl border border-slate-200 bg-white p-5">
            <h2 className="text-xs font-black uppercase tracking-widest text-blue-700">Đơn vị vận hành</h2>
            <p className="mt-3 font-black text-slate-900">{COMPANY.name}</p>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {COMPANY.address}</li>
              <li className="flex items-center gap-2"><Phone className="h-4 w-4" /> {COMPANY.hotlines.map(phone => <a key={phone} href={`tel:${phone.replace(/\./g, '')}`} className="hover:text-blue-700">{phone}</a>)}</li>
              <li className="flex items-center gap-2"><Mail className="h-4 w-4" /> <a href={mailto} className="break-all hover:text-blue-700">{COMPANY.email}</a></li>
              <li className="flex items-center gap-2"><Clock3 className="h-4 w-4" /> {COMPANY.hours}</li>
            </ul>
          </section>
          <section className="rounded-3xl border border-slate-200 bg-white p-5">
            <h2 className="text-xs font-black uppercase tracking-widest text-blue-700">Gửi yêu cầu nhanh</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">Nêu rõ email tài khoản, lớp (nếu có), thời điểm và mô tả sự việc. Với lỗi thanh toán, kèm mã giao dịch.</p>
            <a href={mailto} className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-4 py-3 text-sm font-black text-white hover:bg-blue-800"><Mail className="h-4 w-4" /> Mở email soạn sẵn</a>
            <div className="mt-4 space-y-2 text-xs font-semibold">
              <Link to="/chinh-sach/khieu-nai" className="block text-blue-700 hover:underline">Quy trình khiếu nại</Link>
              <Link to="/chinh-sach/phan-anh" className="block text-blue-700 hover:underline">Kênh tiếp nhận phản ánh</Link>
              <Link to="/chinh-sach/bao-mat" className="block text-blue-700 hover:underline">Chính sách bảo mật</Link>
            </div>
          </section>
        </div>
      </main>
      <PublicFooter />
      <ZaloContactPopup />
    </div>
  );
};
