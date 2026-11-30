'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, CheckCircle2, Lock } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-[85vh] bg-[#F5F0E8] flex items-center justify-center text-sm text-[#2A2820]">Đang tải...</div>}>
      <ResetPasswordPageContent />
    </Suspense>
  );
}

function ResetPasswordPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [inputToken, setInputToken] = useState(token);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!inputToken.trim()) {
      setErrorMessage('Thiếu mã xác thực (token). Vui lòng kiểm tra lại liên kết trong email.');
      return;
    }
    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
      setErrorMessage('Mật khẩu mới phải có tối thiểu 8 ký tự, gồm cả chữ và số.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Xác nhận mật khẩu mới không khớp.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: inputToken.trim(),
          password,
          confirmPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Mã xác thực không hợp lệ hoặc đã hết hạn.');
      }

      setSuccess(true);
      setTimeout(() => {
        router.push('/account/login');
      }, 2000);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#F5F0E8] py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E5E0D5] p-8 sm:p-10 shadow-sm rounded-none">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Đặt lại mật khẩu</h1>
          <p className="text-xs text-[#8A8578] mt-1.5 leading-relaxed">
            Nhập mật khẩu mới an toàn cho tài khoản ptrangsuc của bạn.
          </p>
        </div>

        {errorMessage && (
          <div className="mb-5 p-3.5 bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] text-xs font-medium rounded-none">
            {errorMessage}
          </div>
        )}

        {success ? (
          <div className="p-5 bg-[#ECFDF3] border border-[#A6F4C5] text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-[#027A48] mx-auto" />
            <h3 className="font-serif font-semibold text-sm text-[#027A48]">Cập nhật mật khẩu thành công</h3>
            <p className="text-xs text-[#8A8578]">Đang chuyển hướng về trang Đăng nhập...</p>
            <div className="pt-2">
              <Link
                href="/account/login"
                className="inline-block bg-[#3F1713] text-[#F1E6D0] py-2 px-5 text-xs font-medium rounded-none hover:bg-[#5B2420]"
              >
                Đăng nhập ngay
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!token && (
              <div>
                <label className="block text-xs font-semibold text-[#2A2820] mb-1.5 uppercase tracking-wider">
                  Mã xác thực Token <span className="text-red-700">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={inputToken}
                  onChange={(e) => setInputToken(e.target.value)}
                  placeholder="Dán mã token từ email"
                  className="w-full bg-[#FAF8F5] border border-[#E5E0D5] px-3.5 py-2.5 text-sm text-[#2A2820] placeholder-[#B5B0A4] focus:outline-none focus:border-[#B8965A] rounded-none transition-colors"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#2A2820] mb-1.5 uppercase tracking-wider">
                Mật khẩu mới <span className="text-red-700">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 8 ký tự, gồm cả chữ và số"
                  className="w-full bg-[#FAF8F5] border border-[#E5E0D5] px-3.5 py-2.5 text-sm text-[#2A2820] placeholder-[#B5B0A4] focus:outline-none focus:border-[#B8965A] rounded-none transition-colors pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-[#8A8578] hover:text-[#2A2820] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2A2820] mb-1.5 uppercase tracking-wider">
                Xác nhận mật khẩu mới <span className="text-red-700">*</span>
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="w-full bg-[#FAF8F5] border border-[#E5E0D5] px-3.5 py-2.5 text-sm text-[#2A2820] placeholder-[#B5B0A4] focus:outline-none focus:border-[#B8965A] rounded-none transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#3F1713] hover:bg-[#5B2420] text-[#F1E6D0] font-medium py-3 px-4 text-sm tracking-wide transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 rounded-none shadow-sm"
            >
              {loading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
