'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Gem } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ identifier, password, rememberMe }),
      });
      const result = await response.json();
      if (!response.ok) {
        const apiMessage = result?.error?.message || result?.message;
        setErrorMessage(apiMessage || 'Tên đăng nhập hoặc mật khẩu không đúng');


        return;
      }

      const next = new URLSearchParams(window.location.search).get('redirect');
      router.replace(next?.startsWith('/admin') && next !== '/admin/login' ? next : '/admin');
      router.refresh();
    } catch {
      setErrorMessage('Không thể kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F0E8] px-4 py-10 font-serif">
      <section className="w-full max-w-md border border-[#D9B672]/70 bg-[#FFFDF8] p-7 shadow-xl sm:p-10">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center border border-[#D9B672] bg-[#3F1713] text-[#EBCB8B]">
            <Gem aria-hidden="true" className="h-7 w-7" />
          </div>
          <p className="mb-2 text-sm tracking-[0.22em] text-[#8A6420]">PTrangSuc</p>
          <h1 className="text-2xl font-bold text-[#3F1713]">Đăng nhập quản trị</h1>
          <p className="mt-2 text-sm text-[#7B5B46]">Vui lòng đăng nhập để tiếp tục.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="admin-identifier" className="mb-1.5 block text-sm font-medium text-[#3F1713]">
              Tên đăng nhập hoặc email
            </label>
            <input
              id="admin-identifier"
              type="text"
              autoComplete="username"
              required
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              className="w-full border border-[#D9D0C0] bg-white px-3 py-2.5 text-base outline-none focus:border-[#8A6420]"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium text-[#3F1713]">
              Mật khẩu
            </label>
            <div className="flex border border-[#D9D0C0] bg-white focus-within:border-[#8A6420]">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="min-w-0 flex-1 px-3 py-2.5 text-base outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="px-3 text-[#7B5B46] hover:text-[#3F1713]"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-[#594738]">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
              className="h-4 w-4 accent-[#5B2420]"
            />
            Ghi nhớ đăng nhập
          </label>

          {errorMessage && (
            <p role="alert" className="border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full border border-[#D9B672] bg-[#3F1713] px-4 py-3 text-base font-semibold text-[#F1E6D0] transition-colors hover:bg-[#5B2420] disabled:opacity-60"
          >
            {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
      </section>
    </main>
  );
}
