import { Link } from 'react-router-dom';
import { COMPANY } from '../../data/legalPolicies';

/** Footer công khai dùng chung cho landing và các trang ngoài workspace. */
export const PublicFooter = () => (
  <footer className="mt-auto border-t border-slate-200/70 bg-white">
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="grid gap-10 md:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr]">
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
          <div className="space-y-1 text-[11px] font-semibold text-slate-500">
            <p className="font-black text-slate-700">{COMPANY.name}</p>
            <p>{COMPANY.address}</p>
            <p>{COMPANY.hotlines.join(' · ')} · <a href={`mailto:${COMPANY.email}`} className="hover:text-blue-700">{COMPANY.email}</a></p>
            <p>{COMPANY.hours}</p>
          </div>
        </div>

        <div className="min-w-0">
          <h3 className="text-xs font-black uppercase tracking-[0.16em] text-slate-900">Sản phẩm</h3>
          <ul className="mt-4 space-y-2.5 text-sm font-semibold text-slate-600">
            <li><a href="/#features" className="transition hover:text-blue-700">Soạn giáo án bằng AI</a></li>
            <li><a href="/#features" className="transition hover:text-blue-700">Bảng Kiểm tra &amp; thi online</a></li>
            <li><a href="/#features" className="transition hover:text-blue-700">Chấm tự luận bằng AI</a></li>
            <li><a href="/#features" className="transition hover:text-blue-700">Lớp học &amp; sổ điểm</a></li>
            <li><a href="/#features" className="transition hover:text-blue-700">Thư viện &amp; mẫu tài liệu</a></li>
          </ul>
        </div>

        <div className="min-w-0">
          <h3 className="text-xs font-black uppercase tracking-[0.16em] text-slate-900">Chính sách</h3>
          <ul className="mt-4 space-y-2.5 text-sm font-semibold text-slate-600">
            <li><Link to="/chinh-sach/dieu-khoan" className="transition hover:text-blue-700">Điều khoản sử dụng</Link></li>
            <li><Link to="/chinh-sach/bao-mat" className="transition hover:text-blue-700">Bảo mật</Link></li>
            <li><Link to="/chinh-sach/thanh-toan" className="transition hover:text-blue-700">Thanh toán</Link></li>
            <li><Link to="/chinh-sach/cham-dut-hoan-tien" className="transition hover:text-blue-700">Hoàn tiền</Link></li>
            <li><Link to="/chinh-sach" className="font-black text-blue-700 hover:underline">Tất cả chính sách</Link></li>
            <li><Link to="/lien-he" className="transition hover:text-blue-700">Liên hệ &amp; hỗ trợ</Link></li>
          </ul>
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-4 border-t border-slate-200/70 pt-6 md:flex-row md:items-center md:justify-between">
        <p className="text-xs font-semibold text-slate-500">© 2026 SmartPlanAI · {COMPANY.name} · Bảo lưu mọi quyền.</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-slate-500">
          <a href="/#features" className="transition hover:text-blue-700">Tính năng</a>
          <a href="/#workflow" className="transition hover:text-blue-700">Quy trình</a>
          <a href="/#trust" className="transition hover:text-blue-700">Giáo viên</a>
          <a href="/#cta" className="transition hover:text-blue-700">Bắt đầu</a>
          <Link to="/lien-he" className="transition hover:text-blue-700">Liên hệ</Link>
        </div>
      </div>
      <p className="mt-4 text-[11px] leading-5 text-slate-400">
        Dữ liệu được lưu trữ và bảo mật trên Firebase. Nội dung do AI đề xuất chỉ mang tính hỗ trợ — giáo viên luôn là người duyệt cuối cùng trước khi sử dụng.
      </p>
    </div>
  </footer>
);
