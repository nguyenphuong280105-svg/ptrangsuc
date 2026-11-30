'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    setLoading(true);
    try {
      await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      // Always show success message per security guidelines
      setSubmitted(true);
    } catch (err: any) {
      setSubmitted(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] bg-[#F5F0E8] py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E5E0D5] p-8 sm:p-10 shadow-sm rounded-none">
        <div className="mb-6">
          <Link
            href="/account/login"
            className="inline-flex items-center gap-1.5 text-xs text-[#8A8578] hover:text-[#2A2820] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại trang Đăng nhập</span>
          </Link>
        </div>

        <div className="text-center mb-6">
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Quên mật khẩu</h1>
          <p className="text-xs text-[#8A8578] mt-1.5 leading-relaxed">
            Nhập địa chỉ email liên kết với tài khoản ptrangsuc của bạn. Chúng tôi sẽ gửi đường dẫn đặt lại mật khẩu trong vòng 30 phút.
          </p>
        </div>

        {errorMessage && (
          <div className="mb-5 p-3.5 bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] text-xs font-medium rounded-none">
            {errorMessage}
          </div>
        )}

        {submitted ? (
          <div className="p-5 bg-[#FAF8F5] border border-[#E5E0D5] text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-[#4A5240] mx-auto" />
            <h3 className="font-serif font-semibold text-sm text-[#2A2820]">Đã ghi nhận yêu cầu</h3>
            <p className="text-xs text-[#8A8578] leading-relaxed">
              Nếu email <b>{email}</b> khớp với tài khoản trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi đến hộp thư của bạn.
            </p>
            <div className="pt-2">
              <Link
                href="/account/login"
                className="inline-block bg-[#3F1713] text-[#F1E6D0] py-2 px-5 text-xs font-medium rounded-none hover:bg-[#5B2420] transition-colors"
              >
                Về trang đăng nhập
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#2A2820] mb-1.5 uppercase tracking-wider">
                Địa chỉ Email đã đăng ký <span className="text-red-700">*</span>
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vidu@email.com"
                  className="w-full bg-[#FAF8F5] border border-[#E5E0D5] px-3.5 py-2.5 text-sm text-[#2A2820] placeholder-[#B5B0A4] focus:outline-none focus:border-[#B8965A] rounded-none transition-colors"
                />
                <Mail className="w-4 h-4 text-[#8A8578] absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#3F1713] hover:bg-[#5B2420] text-[#F1E6D0] font-medium py-3 px-4 text-sm tracking-wide transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 rounded-none shadow-sm"
            >
              {loading ? 'Đang gửi yêu cầu...' : 'Gửi liên kết đặt lại mật khẩu'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
