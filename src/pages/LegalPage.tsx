import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Clock3, FileText, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { COMPANY, LEGAL_BY_SLUG, LEGAL_POLICIES } from '../data/legalPolicies';
import { PublicFooter } from '../components/layout/PublicFooter';
import { ZaloContactPopup } from '../components/layout/ZaloContactPopup';

const PolicyNav = ({ active }: { active: string }) => (
  <>
    <nav className="mt-4 space-y-1.5">
      {LEGAL_POLICIES.filter(item => item.slug !== 'chinh-sach').map(item => (
        <Link key={item.slug} to={`/chinh-sach/${item.slug}`} className={`block rounded-xl px-4 py-3 text-sm font-semibold leading-5 ${item.slug === active ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
          {item.title}
        </Link>
      ))}
    </nav>
    <Link to="/chinh-sach" className="mt-4 block rounded-xl border border-slate-200 px-4 py-3 text-sm font-black text-slate-600 hover:bg-slate-50">
      ← Tất cả chính sách
    </Link>
  </>
);

export const LegalPage = () => {
  const { slug } = useParams();
  const policy = LEGAL_BY_SLUG.get(slug || 'chinh-sach') ?? LEGAL_BY_SLUG.get('chinh-sach')!;
  const isIndex = policy.slug === 'chinh-sach';

  useEffect(() => {
    document.title = `${policy.title} | SmartPlanAI`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', policy.summary);
    window.scrollTo(0, 0);
  }, [policy]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <img src="/logo-mark.svg" alt="SmartPlanAI" className="h-10 w-10 rounded-xl" />
            <span className="text-lg font-black">SmartPlan<span className="text-blue-600">AI</span></span>
          </Link>
          <Link to="/" className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-black text-slate-600 hover:bg-slate-50 sm:px-4">
            <ArrowLeft className="h-4 w-4" /> Về trang chủ
          </Link>
        </div>
      </header>

      {isIndex ? (
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-blue-700">
              <ShieldCheck className="h-4 w-4" /> Chính sách công khai
            </p>
            <h1 className="mt-6 text-balance text-4xl font-black leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Minh bạch cách SmartPlanAI vận hành lớp học của thầy cô
            </h1>
            <p className="mt-5 max-w-2xl text-base font-semibold leading-8 text-slate-600 sm:text-lg">
              Toàn bộ điều khoản, chính sách dữ liệu, thanh toán, khiếu nại và hoàn tiền đang áp dụng. Mỗi mục ghi ngày cập nhật và giữ nguyên đường dẫn để thầy cô và phụ huynh tra cứu lại.
            </p>
            <p className="mt-4 text-sm font-semibold text-slate-400">Cập nhật {policy.updated}. Bản tiếng Việt là bản chính thức.</p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LEGAL_POLICIES.filter(item => item.slug !== 'chinh-sach').map(item => (
              <Link
                key={item.slug}
                to={`/chinh-sach/${item.slug}`}
                className="group flex min-h-[190px] flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-100/60"
              >
                <span className="text-[11px] font-black uppercase tracking-[0.16em] text-blue-700">Chính sách</span>
                <h2 className="mt-3 text-xl font-black leading-7 tracking-tight text-slate-900 group-hover:text-blue-800">{item.title}</h2>
                <p className="mt-3 flex-1 text-sm leading-6 text-slate-500">{item.summary}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-black text-blue-700">
                  Đọc chính sách <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            ))}
          </div>

          <section className="mt-10 rounded-3xl border border-blue-100 bg-blue-50/70 p-6 sm:p-8">
            <h2 className="text-xl font-black text-slate-900">Cần hỏi về một chính sách?</h2>
            <p className="mt-2 max-w-2xl text-base leading-7 text-slate-600">
              Gửi câu hỏi hoặc khiếu nại tới đơn vị vận hành. Thời gian phản hồi ban đầu trong 24 giờ làm việc.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/lien-he" className="inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-5 py-3 text-sm font-black text-white hover:bg-blue-800">
                <Mail className="h-4 w-4" /> Liên hệ &amp; khiếu nại
              </Link>
              <Link to="/chinh-sach/khieu-nai" className="inline-flex items-center gap-2 rounded-2xl border border-blue-200 bg-white px-5 py-3 text-sm font-black text-blue-700 hover:bg-blue-50">
                Xem quy trình khiếu nại
              </Link>
            </div>
          </section>
        </main>
      ) : (
        <main className="mx-auto grid w-full max-w-7xl flex-1 gap-3 px-4 py-10 lg:gap-8 sm:px-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:px-8 lg:py-14">
          <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-5 lg:sticky lg:top-28">
            <p className="hidden items-center gap-2 text-xs font-black uppercase tracking-widest text-blue-700 lg:flex"><FileText className="h-4 w-4" /> Chính sách</p>
            <details className="lg:hidden">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm font-black text-slate-700">
                <FileText className="h-4 w-4 text-blue-700" /> Mục lục chính sách
              </summary>
              <PolicyNav active={policy.slug} />
            </details>
            <div className="hidden lg:block">
              <PolicyNav active={policy.slug} />
            </div>
          </aside>

          <article className="min-w-0 rounded-[2rem] border border-slate-200 bg-white p-6 sm:p-10 lg:p-12">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-widest text-slate-400">
              <span>Cập nhật {policy.updated}</span>
              <span className="h-1 w-1 rounded-full bg-slate-300" />
              <span>Bản chính thức</span>
            </div>
            <h1 className="mt-4 break-words text-balance text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-5xl">{policy.title}</h1>
            <p className="mt-4 text-base font-semibold leading-8 text-slate-600 sm:text-lg">{policy.summary}</p>

            <div className="mt-8 space-y-5 border-t border-slate-100 pt-8 text-base leading-8 text-slate-700">
              {policy.body.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            </div>

            <div className="mt-10 space-y-10">
              {policy.sections.map(section => (
                <section key={section.heading}>
                  <h2 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">{section.heading}</h2>
                  {section.paragraphs?.map(paragraph => <p key={paragraph} className="mt-3 text-base leading-8 text-slate-700">{paragraph}</p>)}
                  {section.bullets && (
                    <ul className="mt-4 space-y-3 text-base leading-8 text-slate-700">
                      {section.bullets.map(bullet => (
                        <li key={bullet} className="flex gap-3">
                          <span className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            <section className="mt-12 rounded-2xl border border-blue-100 bg-blue-50/60 p-5 text-sm leading-7 text-slate-600">
              <p className="font-black text-slate-800">Đơn vị vận hành</p>
              <p className="mt-1">{COMPANY.name}</p>
              <p className="flex items-start gap-2"><MapPin className="mt-1 h-4 w-4 shrink-0" /> {COMPANY.address}</p>
              <p className="flex items-center gap-2"><Phone className="h-4 w-4" /> {COMPANY.hotlines.join(' · ')}</p>
              <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {COMPANY.email}</p>
              <p className="flex items-center gap-2"><Clock3 className="h-4 w-4" /> {COMPANY.hours}</p>
              <Link to="/lien-he" className="mt-3 inline-block font-black text-blue-700 hover:underline">Gửi liên hệ / khiếu nại →</Link>
            </section>
          </article>
        </main>
      )}

      <PublicFooter />
      <ZaloContactPopup />
    </div>
  );
};
