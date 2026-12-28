import { useId, useState, type FormEvent } from 'react';
import { ChevronDown, Loader2, ShieldCheck } from 'lucide-react';
import { isValidTestAdminCredential } from '../../../lib/admin/testAdminCredentials';

interface TestAdminLoginProps {
  /** Gọi khi nhập đúng tài khoản test — App truyền `() => handleDemoLogin(true)`. */
  onSuccess: () => Promise<void> | void;
}

const inputClass = 'mt-1 block min-h-11 w-full rounded-xl border border-[#c0c7d3] bg-white px-3 text-base font-semibold text-[#0d1c2e] outline-none transition focus:border-[#005ea1] focus:ring-2 focus:ring-[#005ea1]/20 sm:text-sm';

/**
 * Form "Đăng nhập Admin test" ở trang chào. App chỉ render khi `isTestAdminLoginEnabled(import.meta.env)`.
 * Cổng demo phía client, không phải bảo mật — xem cảnh báo ở `lib/admin/testAdminCredentials.ts`.
 */
export const TestAdminLogin = ({ onSuccess }: TestAdminLoginProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formId = useId();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidTestAdminCredential(username, password)) {
      setError('Sai tên đăng nhập hoặc mật khẩu test.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await onSuccess();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-dashed border-blue-200 bg-blue-50/60">
      <button
        type="button"
        onClick={() => setIsOpen(open => !open)}
        aria-expanded={isOpen}
        aria-controls={formId}
        className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-black text-blue-700"
      >
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0" /> Đăng nhập Admin test
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-blue-500">
          {isOpen ? 'Đóng' : 'Mở'}
          <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {isOpen && (
        <form id={formId} onSubmit={handleSubmit} className="space-y-3 border-t border-dashed border-blue-200 px-4 pb-4 pt-3">
          <p className="text-xs font-semibold leading-5 text-blue-900/80">
            Chỉ có ở môi trường test. Phiên này chỉ để xem giao diện Quản trị; dữ liệu quản trị thật vẫn cần đăng nhập Google bằng email quản trị.
          </p>
          <label className="block text-xs font-black text-[#414751]">
            Tên đăng nhập
            <input
              value={username}
              onChange={e => { setUsername(e.target.value); setError(null); }}
              autoFocus
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className={inputClass}
            />
          </label>
          <label className="block text-xs font-black text-[#414751]">
            Mật khẩu
            <input
              type="password"
              value={password}
              onChange={e => { setPassword(e.target.value); setError(null); }}
              autoComplete="off"
              className={inputClass}
            />
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#005ea1] px-4 text-sm font-black text-white shadow-sm shadow-blue-100 transition hover:bg-[#2178c3] disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />} Đăng nhập test
          </button>
        </form>
      )}
    </div>
  );
};
