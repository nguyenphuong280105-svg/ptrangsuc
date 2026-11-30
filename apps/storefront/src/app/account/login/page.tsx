'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, UserRound, ArrowRight, ShieldCheck } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4088/api/v1';
const ADMIN_APP_URL = process.env.NEXT_PUBLIC_ADMIN_URL || (
  process.env.NODE_ENV === 'development' ? 'http://localhost:3089' : ''
);

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[85vh] bg-[#F5F0E8] flex items-center justify-center text-sm text-[#2A2820]">Đang tải...</div>}>
      <LoginPageContent />
    </Suspense>
  );
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRedirect = searchParams.get('redirect') || '/';
  const redirectUrl = requestedRedirect.startsWith('/')
    && !requestedRedirect.startsWith('//')
    && !/^\/admin(?:\/|$)/.test(requestedRedirect)
    ? requestedRedirect
    : '/';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!identifier.trim() || !password) {
      setErrorMessage('Vui lòng nhập tên đăng nhập hoặc email và mật khẩu.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/unified-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ identifier: identifier.trim(), password, rememberMe }),
      });

      const responseData = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(responseData.message || 'Tên đăng nhập hoặc mật khẩu không chính xác.');
      }

      const data = responseData.data ?? responseData;
      if (data.accountType === 'admin') {
        const adminUrl = ADMIN_APP_URL
          ? `${ADMIN_APP_URL.replace(/\/+$/, '')}/admin`
          : '/admin';
        window.location.assign(adminUrl);
        return;
      }

      if (data.accountType !== 'customer' || !data.user) {
        throw new Error('Không thể xác định loại tài khoản. Vui lòng thử lại.');
      }

      localStorage.setItem('pts_user', JSON.stringify(data.user));
      window.dispatchEvent(new Event('pts_auth_change'));
      router.push(redirectUrl);
    } catch (err: any) {
      setErrorMessage(err.message || 'Đăng nhập không thành công. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    // Open Google OAuth or simulate mock in development
    const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (googleClientId && googleClientId !== 'your_google_client_id_here.apps.googleusercontent.com') {
      window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${googleClientId}&redirect_uri=${encodeURIComponent(
        window.location.origin + '/api/auth/callback/google'
      )}&response_type=token&scope=email%20profile`;
    } else {
      // Demo mock Google auth for testing without live GCP credentials
      setLoading(true);
      fetch(`${API_BASE_URL}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          idToken: 'mock.eyJlbWFpbCI6Imdvb2dsZS51c2VyQHB0cmFuZ3N1Yy52biIsInN1YiI6IjEyMzQ1Njc4OTAiLCJuYW1lIjoiS2jDoWNoIEjDoG5nIEdvb2dsZSJ9.mock',
        }),
      })
        .then((r) => r.json())
        .then((responseData) => {
          const data = responseData.data ?? responseData;
          if (data.user) {
            localStorage.setItem('pts_user', JSON.stringify(data.user));
            window.dispatchEvent(new Event('pts_auth_change'));
            router.push(redirectUrl);
          }
        })
        .catch(() => {
          setErrorMessage('Không thể kết nối đến máy chủ Google OAuth.');
        })
        .finally(() => setLoading(false));
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#F5F0E8] py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E5E0D5] p-8 sm:p-10 shadow-sm rounded-none">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-block mb-3">
            <span className="font-serif text-3xl font-bold tracking-wide text-[#3F1713]">ptrangsuc</span>
          </Link>
          <h1 className="text-xl font-serif font-semibold text-[#2A2820]">Đăng nhập</h1>
          <p className="text-xs text-[#8A8578] mt-1">
            Dùng tài khoản khách hàng hoặc quản trị viên; hệ thống sẽ chuyển bạn đến đúng khu vực.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-[#E5E0D5] mb-6">
          <button
            type="button"
            className="flex-1 pb-3 text-sm font-medium border-b-2 border-[#B8965A] text-[#3F1713] rounded-none cursor-pointer"
          >
            Đăng nhập
          </button>
          <Link
            href={`/account/register${redirectUrl !== '/' ? `?redirect=${encodeURIComponent(redirectUrl)}` : ''}`}
            className="flex-1 pb-3 text-sm font-medium text-center text-[#8A8578] hover:text-[#2A2820] border-b-2 border-transparent transition-colors rounded-none"
          >
            Tạo tài khoản mới
          </Link>
        </div>

        {/* Error notification */}
        {errorMessage && (
          <div className="mb-5 p-3.5 bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] text-xs font-medium rounded-none flex items-start gap-2">
            <span className="shrink-0 font-bold">⚠️</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label className="block text-xs font-semibold text-[#2A2820] mb-1.5 uppercase tracking-wider">
              Tên đăng nhập hoặc email <span className="text-red-700">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Tên đăng nhập hoặc email"
                className="w-full bg-[#FAF8F5] border border-[#E5E0D5] px-3.5 py-2.5 text-sm text-[#2A2820] placeholder-[#B5B0A4] focus:outline-none focus:border-[#B8965A] rounded-none transition-colors"
              />
              <UserRound className="w-4 h-4 text-[#8A8578] absolute right-3 top-3 pointer-events-none" />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-semibold text-[#2A2820] uppercase tracking-wider">
                Mật khẩu <span className="text-red-700">*</span>
              </label>
              <Link
                href="/account/forgot-password"
                className="text-xs text-[#B8965A] hover:underline"
              >
                Quên mật khẩu?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="w-full bg-[#FAF8F5] border border-[#E5E0D5] px-3.5 py-2.5 text-sm text-[#2A2820] placeholder-[#B5B0A4] focus:outline-none focus:border-[#B8965A] rounded-none transition-colors pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-[#8A8578] hover:text-[#2A2820] cursor-pointer"
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-[#2A2820]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 accent-[#B8965A] rounded-none cursor-pointer"
              />
              <span>Ghi nhớ đăng nhập (30 ngày)</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#3F1713] hover:bg-[#5B2420] text-[#F1E6D0] font-medium py-3 px-4 text-sm tracking-wide transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed rounded-none shadow-sm"
          >
            {loading ? 'Đang xử lý...' : 'Đăng nhập'}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#E5E0D5]"></div>
          </div>
          <span className="relative bg-[#FFFFFF] px-3 text-[11px] uppercase tracking-wider text-[#8A8578]">
            Hoặc tiếp tục với
          </span>
        </div>

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full border border-[#E5E0D5] bg-[#FFFFFF] hover:bg-[#FAF8F5] text-[#2A2820] py-2.5 px-4 text-sm font-medium transition-colors flex items-center justify-center gap-3 cursor-pointer rounded-none"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Đăng nhập với Google</span>
        </button>

        {/* Security Assurance */}
        <div className="mt-8 pt-4 border-t border-[#E5E0D5] flex items-center justify-center gap-2 text-[11px] text-[#8A8578]">
          <ShieldCheck className="w-4 h-4 text-[#4A5240]" />
          <span>Bảo mật chuẩn JWT HttpOnly &amp; mã hóa mật khẩu Argon2</span>
        </div>
      </div>
    </div>
  );
}
