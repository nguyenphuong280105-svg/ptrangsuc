'use client';

import React, { useState } from 'react';
import { X, User, Lock, Mail, Phone, Calendar, Sparkles, CheckCircle2, LogIn } from 'lucide-react';
import { FengShuiElement } from '@ptrangsuc/shared-types';
import { loginWithPassword, quickLogin, registerWithPassword } from '@/lib/auth';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: any) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthYear, setBirthYear] = useState<number>(1995);
  const [detectedElement, setDetectedElement] = useState<string>('HỎA');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const calculateElement = (year: number): string => {
    const canScores: Record<number, number> = { 4: 1, 5: 1, 6: 2, 7: 2, 8: 3, 9: 3, 0: 4, 1: 4, 2: 5, 3: 5 };
    const chiScores: Record<number, number> = { 4: 0, 5: 0, 6: 1, 7: 1, 8: 2, 9: 2, 10: 0, 11: 0, 0: 1, 1: 1, 2: 2, 3: 2 };
    const can = canScores[year % 10] || 1;
    const chi = chiScores[year % 12] || 0;
    let sum = can + chi;
    if (sum > 5) sum -= 5;
    const map: Record<number, string> = {
      1: 'KIM (Thạch Anh Tóc Vàng, Bạc 925)',
      2: 'THỦY (Hắc Diệu Thạch, Mã Não Vân)',
      3: 'HỎA (Hồng Ngọc Ruby, Thạch Anh Hồng)',
      4: 'THỔ (Gỗ Đàn Hương, Mắt Hổ)',
      5: 'MỘC (Ngọc Bích Phỉ Thúy, Cẩm Thạch)',
    };
    return map[sum] || 'KIM';
  };

  const handleYearChange = (yr: number) => {
    setBirthYear(yr);
    setDetectedElement(calculateElement(yr));
  };

  const handleQuickLogin = async (role: 'customer') => {
    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const result = await quickLogin(role);
      setSuccessMsg('Đăng nhập thành công với tài khoản khách hàng!');
      setTimeout(() => {
        onSuccess(result.user);
        onClose();
      }, 600);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Đăng nhập nhanh thất bại';
      setErrorMsg(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Vui lòng nhập đầy đủ email và mật khẩu');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const result = await loginWithPassword(email, password);
      setSuccessMsg('Đăng nhập thành công!');
      setTimeout(() => {
        onSuccess(result.user);
        onClose();
      }, 600);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Đăng nhập thất bại';
      setErrorMsg(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password) {
      setErrorMsg('Vui lòng điền các trường bắt buộc');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const result = await registerWithPassword({
        fullName,
        email,
        password,
        phone,
        birthYear,
      });
      setSuccessMsg(result.message || 'Đăng ký tài khoản thành công!');
      setTimeout(() => {
        onSuccess(result.user);
        onClose();
      }, 700);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Đăng ký thất bại';
      setErrorMsg(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
      <div className="bg-[#EFE4CE] text-[#3F1713] border border-[rgba(63,23,19,0.3)] max-w-md w-full shadow-2xl relative overflow-hidden">
        
        {/* Header */}
        <div className="p-6 bg-[#3A1512] text-[#F1E6D0] border-b border-[#D9B672]/30 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 border border-[#D9B672] flex items-center justify-center font-serif text-[#D9B672] font-bold text-base">
              P
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold">PTrangSuc</h3>
              <p className="text-[11px] text-[#D9B672] tracking-wider uppercase">Tài khoản thành viên</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:text-[#EBCB8B] transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[rgba(63,23,19,0.22)] bg-[#F7EFDF]">
          <button
            type="button"
            onClick={() => { setTab('login'); setErrorMsg(''); setSuccessMsg(''); }}
            className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
              tab === 'login'
                ? 'bg-[#EFE4CE] text-[#5B2420] border-b-2 border-[#5B2420]'
                : 'text-[#7B5B46] hover:text-[#3F1713]'
            }`}
          >
            Đăng Nhập
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); setErrorMsg(''); setSuccessMsg(''); }}
            className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
              tab === 'register'
                ? 'bg-[#EFE4CE] text-[#5B2420] border-b-2 border-[#5B2420]'
                : 'text-[#7B5B46] hover:text-[#3F1713]'
            }`}
          >
            Đăng Ký Mới
          </button>
        </div>

        {/* Body Form */}
        <div className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-2.5 bg-red-100 border border-red-300 text-red-800 text-xs">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-2.5 bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4" />
              <span>{successMsg}</span>
            </div>
          )}

          {tab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#7B5B46] mb-1">
                  Email hoặc Số điện thoại
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="customer@ptrangsuc.vn"
                    className="w-full h-10 px-3 pl-9 bg-white border border-[rgba(63,23,19,0.22)] text-xs text-[#3F1713] outline-none focus:border-[#8A6420]"
                    required
                  />
                  <Mail className="w-4 h-4 text-[#7B5B46] absolute left-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#7B5B46] mb-1">
                  Mật khẩu
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 px-3 pl-9 bg-white border border-[rgba(63,23,19,0.22)] text-xs text-[#3F1713] outline-none focus:border-[#8A6420]"
                    required
                  />
                  <Lock className="w-4 h-4 text-[#7B5B46] absolute left-3 top-3 pointer-events-none" />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[#5B2420] hover:bg-[#431913] text-[#F4E9D2] font-semibold text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Đăng Nhập
              </button>

              {/* Quick Fill Demo Accounts */}
              <div className="pt-3 border-t border-[rgba(63,23,19,0.15)] text-center">
                <span className="text-[11px] text-[#7B5B46] block mb-2">Đăng nhập nhanh tài khoản mẫu:</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('customer')}
                    className="w-full py-1.5 px-2 bg-[#F7EFDF] border border-[rgba(63,23,19,0.22)] hover:border-[#8A6420] text-xs font-medium text-[#3F1713] transition-colors"
                  >
                    Khách Mua Hàng
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#7B5B46] mb-1">
                  Họ và tên *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn An Nhiên"
                    className="w-full h-9 px-3 pl-9 bg-white border border-[rgba(63,23,19,0.22)] text-xs text-[#3F1713] outline-none focus:border-[#8A6420]"
                    required
                  />
                  <User className="w-4 h-4 text-[#7B5B46] absolute left-3 top-2.5 pointer-events-none" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-[#7B5B46] mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full h-9 px-3 bg-white border border-[rgba(63,23,19,0.22)] text-xs text-[#3F1713] outline-none focus:border-[#8A6420]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#7B5B46] mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0901234567"
                    className="w-full h-9 px-3 bg-white border border-[rgba(63,23,19,0.22)] text-xs text-[#3F1713] outline-none focus:border-[#8A6420]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#7B5B46] mb-1">
                  Năm sinh (Tự động tính bản mệnh ngũ hành)
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    min="1940"
                    max="2026"
                    value={birthYear}
                    onChange={(e) => handleYearChange(parseInt(e.target.value) || 1995)}
                    className="w-24 h-9 px-3 bg-white border border-[rgba(63,23,19,0.22)] text-xs text-[#3F1713] outline-none focus:border-[#8A6420]"
                  />
                  <div className="flex-1 px-3 py-1.5 bg-[#FAF3E0] border border-[#D9B672]/40 text-[11px] text-[#8A6420] font-medium flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Bản mệnh: {detectedElement}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#7B5B46] mb-1">
                  Mật khẩu *
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full h-9 px-3 bg-white border border-[rgba(63,23,19,0.22)] text-xs text-[#3F1713] outline-none focus:border-[#8A6420]"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[#5B2420] hover:bg-[#431913] text-[#F4E9D2] font-semibold text-xs uppercase tracking-wider transition-colors cursor-pointer mt-2"
              >
                Tạo Tài Khoản
              </button>
            </form>
          )}
        </div>

      </div>
    </div>
  );
};
