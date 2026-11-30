'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Check, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-[90vh] bg-[#F5F0E8] flex items-center justify-center text-sm text-[#2A2820]">Đang tải...</div>}>
      <RegisterPageContent />
    </Suspense>
  );
}

function RegisterPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(true);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Password strength calculation
  const getPasswordStrength = (pwd: string) => {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[a-zA-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
    if (/[^a-zA-Z0-9]/.test(pwd) && pwd.length >= 10) score++;
    return score;
  };

  const pwdScore = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!fullName.trim()) {
      setErrorMessage('Vui lòng nhập họ và tên của bạn.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Địa chỉ email không đúng định dạng.');
      return;
    }
    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
      setErrorMessage('Mật khẩu phải có tối thiểu 8 ký tự, gồm cả chữ cái và số.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Xác nhận mật khẩu không khớp.');
      return;
    }
    if (!termsAccepted) {
      setErrorMessage('Bạn cần đồng ý với Điều khoản dịch vụ và Chính sách bảo mật.');
      return;
    }

    setLoading(true);
    try {
      const payload: any = {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        confirmPassword,
        termsAccepted,
        marketingOptIn,
      };
      if (phone.trim()) payload.phone = phone.trim();
      if (birthYear && !isNaN(Number(birthYear))) payload.birthYear = Number(birthYear);

      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.message || 'Đăng ký không thành công. Vui lòng kiểm tra lại thông tin.');
      }

      setSuccessMessage(data.message || 'Đăng ký thành công! Đang chuyển hướng...');
      if (data.user) {
        localStorage.setItem('pts_user', JSON.stringify(data.user));
      }

      setTimeout(() => {
        router.push(redirectUrl);
      }, 1500);
    } catch (err: any) {
      setErrorMessage(err.message || 'Lỗi kết nối máy chủ.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[90vh] bg-[#F5F0E8] py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="w-full max-w-lg bg-[#FFFFFF] border border-[#E5E0D5] p-8 sm:p-10 shadow-sm rounded-none">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-block mb-3">
            <span className="font-serif text-3xl font-bold tracking-wide text-[#3F1713]">ptrangsuc</span>
          </Link>
          <h1 className="text-xl font-serif font-semibold text-[#2A2820]">Tạo tài khoản thành viên</h1>
          <p className="text-xs text-[#8A8578] mt-1">
            Đăng ký để lưu mẫu trang sức yêu thích và nhận quyền lợi thành viên thân thiết.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-[#E5E0D5] mb-6">
          <Link
            href={`/account/login${redirectUrl !== '/' ? `?redirect=${encodeURIComponent(redirectUrl)}` : ''}`}
            className="flex-1 pb-3 text-sm font-medium text-center text-[#8A8578] hover:text-[#2A2820] border-b-2 border-transparent transition-colors rounded-none"
          >
            Đăng nhập
          </Link>
          <button
            type="button"
            className="flex-1 pb-3 text-sm font-medium border-b-2 border-[#B8965A] text-[#3F1713] rounded-none cursor-pointer"
          >
            Tạo tài khoản mới
          </button>
        </div>

        {/* Alert Messages */}
        {errorMessage && (
          <div className="mb-5 p-3.5 bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] text-xs font-medium rounded-none flex items-start gap-2">
            <span className="shrink-0 font-bold">⚠️</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-5 p-3.5 bg-[#ECFDF3] border border-[#A6F4C5] text-[#027A48] text-xs font-medium rounded-none flex items-start gap-2">
            <Check className="w-4 h-4 shrink-0 text-[#027A48]" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Register Form */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label className="block text-xs font-semibold text-[#2A2820] mb-1.5 uppercase tracking-wider">
              Họ và tên <span className="text-red-700">*</span>
            </label>
            <input
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full bg-[#FAF8F5] border border-[#E5E0D5] px-3.5 py-2.5 text-sm text-[#2A2820] placeholder-[#B5B0A4] focus:outline-none focus:border-[#B8965A] rounded-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2A2820] mb-1.5 uppercase tracking-wider">
              Địa chỉ Email <span className="text-red-700">*</span>
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vidu@email.com"
              className="w-full bg-[#FAF8F5] border border-[#E5E0D5] px-3.5 py-2.5 text-sm text-[#2A2820] placeholder-[#B5B0A4] focus:outline-none focus:border-[#B8965A] rounded-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2A2820] mb-1.5 uppercase tracking-wider">
                Số điện thoại <span className="text-[#8A8578] font-normal lowercase">(không bắt buộc)</span>
              </label>
              <input
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0901234567"
                className="w-full bg-[#FAF8F5] border border-[#E5E0D5] px-3.5 py-2.5 text-sm text-[#2A2820] placeholder-[#B5B0A4] focus:outline-none focus:border-[#B8965A] rounded-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2A2820] mb-1.5 uppercase tracking-wider">
                Năm sinh <span className="text-[#8A8578] font-normal lowercase">(gợi ý mệnh)</span>
              </label>
              <input
                type="number"
                min="1940"
                max="2025"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                placeholder="1996"
                className="w-full bg-[#FAF8F5] border border-[#E5E0D5] px-3.5 py-2.5 text-sm text-[#2A2820] placeholder-[#B5B0A4] focus:outline-none focus:border-[#B8965A] rounded-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2A2820] mb-1.5 uppercase tracking-wider">
              Mật khẩu <span className="text-red-700">*</span>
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

            {/* Password strength bar */}
            {password.length > 0 && (
              <div className="mt-2">
                <div className="flex gap-1.5 h-1">
                  <div
                    className={`flex-1 ${
                      pwdScore >= 1 ? (pwdScore === 1 ? 'bg-red-500' : pwdScore === 2 ? 'bg-amber-500' : 'bg-emerald-600') : 'bg-[#E5E0D5]'
                    }`}
                  />
                  <div
                    className={`flex-1 ${
                      pwdScore >= 2 ? (pwdScore === 2 ? 'bg-amber-500' : 'bg-emerald-600') : 'bg-[#E5E0D5]'
                    }`}
                  />
                  <div
                    className={`flex-1 ${
                      pwdScore >= 3 ? 'bg-emerald-600' : 'bg-[#E5E0D5]'
                    }`}
                  />
                </div>
                <p className="text-[11px] text-[#8A8578] mt-1">
                  {pwdScore === 1 && 'Mật khẩu yếu: cần thêm chữ số hoặc ký tự đặc biệt'}
                  {pwdScore === 2 && 'Mật khẩu trung bình'}
                  {pwdScore >= 3 && 'Mật khẩu mạnh và an toàn'}
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2A2820] mb-1.5 uppercase tracking-wider">
              Xác nhận mật khẩu <span className="text-red-700">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu vừa đặt"
                className="w-full bg-[#FAF8F5] border border-[#E5E0D5] px-3.5 py-2.5 text-sm text-[#2A2820] placeholder-[#B5B0A4] focus:outline-none focus:border-[#B8965A] rounded-none transition-colors pr-10"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-3 text-[#8A8578] hover:text-[#2A2820] cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#2A2820] leading-relaxed">
              <input
                type="checkbox"
                required
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[#B8965A] rounded-none cursor-pointer"
              />
              <span>
                Tôi đồng ý với <Link href="/chinh-sach" className="text-[#B8965A] underline">Điều khoản dịch vụ</Link> và <Link href="/chinh-sach" className="text-[#B8965A] underline">Chính sách bảo mật</Link> của ptrangsuc.
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#2A2820] leading-relaxed">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[#B8965A] rounded-none cursor-pointer"
              />
              <span>Nhận thông tin ra mắt bộ sưu tập đá quý mới và ưu đãi thành viên định kỳ.</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#3F1713] hover:bg-[#5B2420] text-[#F1E6D0] font-medium py-3 px-4 text-sm tracking-wide transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed rounded-none shadow-sm mt-4"
          >
            {loading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản thành viên'}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {/* Security badge */}
        <div className="mt-8 pt-4 border-t border-[#E5E0D5] flex items-center justify-center gap-2 text-[11px] text-[#8A8578]">
          <ShieldCheck className="w-4 h-4 text-[#4A5240]" />
          <span>Mọi thông tin cá nhân đều được bảo mật và mã hóa an toàn</span>
        </div>
      </div>
    </div>
  );
}
