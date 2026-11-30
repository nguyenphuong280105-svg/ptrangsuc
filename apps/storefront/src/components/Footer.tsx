'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { Phone, Check, AlertCircle, Loader2 } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4088/api/v1';

export const Footer: React.FC = () => {
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'warning' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [toast, setToast] = useState<{ show: boolean; type: 'success' | 'warning' | 'error'; message: string } | null>(null);
  const toastTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const showToast = (type: 'success' | 'warning' | 'error', message: string) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ show: true, type, message });
    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
    }, 6000); // Tự động đóng sau 6 giây
  };

  const validateEmail = (val: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    // 1. Kiểm tra honeypot chống bot
    if (honeypot) {
      setStatus('success');
      setStatusMessage('Đăng ký thành công! Mã ưu đãi đã được gửi đến email của bạn. Vui lòng kiểm tra cả hộp thư Spam/Quảng cáo.');
      setEmail('');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    // 2. Kiểm tra định dạng email
    if (!cleanEmail || !validateEmail(cleanEmail)) {
      setStatus('error');
      setStatusMessage('Vui lòng nhập email hợp lệ');
      showToast('error', 'Vui lòng nhập email hợp lệ');
      return;
    }

    setIsSubmitting(true);
    setStatus('idle');
    setStatusMessage('');

    try {
      // Ưu tiên gọi Next.js API route nội bộ /api/newsletter/subscribe, fallback API_BASE_URL
      let res: Response;
      try {
        res = await fetch('/api/newsletter/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, hp_check: honeypot }),
        });
      } catch (proxyErr) {
        res = await fetch(`${API_BASE_URL}/newsletter/subscribe`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, hp_check: honeypot }),
        });
      }

      const data = await res.json().catch(() => null);

      if (res.ok && data?.success) {
        const msg = data?.message || 'Đăng ký thành công! Mã ưu đãi đã được gửi đến email của bạn. Vui lòng kiểm tra cả hộp thư Spam/Quảng cáo.';
        setStatus('success');
        setStatusMessage(msg);
        showToast('success', msg);
        setEmail('');
      } else if (data?.alreadySubscribed) {
        const msg = data?.message || 'Email này đã nhận mã ưu đãi trước đó.';
        setStatus('warning');
        setStatusMessage(msg);
        showToast('warning', msg);
      } else if (res.status === 400) {
        const msg = data?.message || 'Vui lòng nhập email hợp lệ';
        setStatus('error');
        setStatusMessage(msg);
        showToast('error', msg);
      } else {
        const msg = data?.message || 'Gửi không thành công, vui lòng thử lại sau.';
        setStatus('error');
        setStatusMessage(msg);
        showToast('error', msg);
      }
    } catch (err) {
      const msg = 'Gửi không thành công, vui lòng thử lại sau.';
      setStatus('error');
      setStatusMessage(msg);
      showToast('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#3A1512] text-[#D8C6A6] border-t border-[#D9B672]/30 mt-16 font-sans">
      {/* 4 Guarantees Service Bar */}
      <div className="border-b border-[#D9B672]/20 bg-[#2E100D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="border-l border-[#D9B672]/30 pl-4 first:border-l-0">
            <b className="font-serif text-xl font-semibold text-[#F1E6D0] block">Giao hàng toàn quốc</b>
            <span className="text-[15px] text-[#D8C6A6] mt-1 block">Hộp gỗ lót nhung cao cấp, kèm túi và thiệp</span>
          </div>
          <div className="border-l border-[#D9B672]/30 pl-4">
            <b className="font-serif text-xl font-semibold text-[#F1E6D0] block">Đổi size trong 7 ngày</b>
            <span className="text-[15px] text-[#D8C6A6] mt-1 block">Miễn phí đổi kích thước hạt lần đầu</span>
          </div>
          <div className="border-l border-[#D9B672]/30 pl-4">
            <b className="font-serif text-xl font-semibold text-[#F1E6D0] block">Vàng, Bạc &amp; Ngọc Thật 100%</b>
            <span className="text-[15px] text-[#D8C6A6] mt-1 block">Khoáng vật tự nhiên kèm giấy kiểm định</span>
          </div>
          <div className="border-l border-[#D9B672]/30 pl-4">
            <b className="font-serif text-xl font-semibold text-[#F1E6D0] block">Bảo hành trọn đời</b>
            <span className="text-[15px] text-[#D8C6A6] mt-1 block">Vệ sinh, đánh bóng và làm mới miễn phí</span>
          </div>
        </div>
      </div>

      {/* Main 4-column Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12 text-sm">
        
        {/* Column 1 – Brand */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-3 mb-4 group cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9B672]"
            aria-label="PTrangSuc Trang chủ"
          >
            <svg className="w-9 h-9 transition-transform group-hover:scale-105" viewBox="0 0 42 42" aria-hidden="true">
              <rect x="1.5" y="1.5" width="39" height="39" fill="none" stroke="#D9B672" strokeWidth="1.4" />
              <rect x="5" y="5" width="32" height="32" fill="none" stroke="#D9B672" strokeOpacity=".4" strokeWidth=".8" />
              <path d="M15 12v19" stroke="#EBCB8B" strokeWidth="2.2" strokeLinecap="square" fill="none" />
              <circle cx="23.5" cy="19" r="7.5" fill="none" stroke="#EBCB8B" strokeWidth="2.2" />
              <path d="M23.5 8.2l3 3.4-3 3.4-3-3.4z" fill="#EBCB8B" />
            </svg>
            <div>
              <span className="font-serif text-2xl font-bold tracking-wide text-[#F1E6D0] block leading-none group-hover:text-[#EBCB8B] transition-colors">
                PTrangSuc
              </span>
              <span className="text-[14px] tracking-[0.08em] text-[#D9B672] uppercase block mt-1">
                Vàng, bạc và ngọc
              </span>
            </div>
          </Link>
          <p className="text-[15px] sm:text-[16px] leading-relaxed text-[#D8C6A6] mt-2 font-light">
            Thương hiệu trang sức thủ công tinh hoa định vị phong cách Japanese Zen và Minimalist Luxury.
            Từng món trang sức vàng 18K, bạc 925 và ngọc tự nhiên được tuyển chọn khắt khe và chế tác tinh xảo.
          </p>
        </div>

        {/* Column 2 – Mua sắm */}
        <div>
          <h4 className="font-serif text-[20px] sm:text-[22px] font-semibold text-[#F1E6D0] mb-4">Mua sắm</h4>
          <ul className="space-y-3.5 text-[16px]">
            <li>
              <Link
                href="/nhan"
                className="hover:text-[#EBCB8B] hover:underline underline-offset-4 decoration-[#D9B672]/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9B672] focus-visible:text-[#EBCB8B] block py-0.5"
              >
                Nhẫn vàng, bạc &amp; ngọc
              </Link>
            </li>
            <li>
              <Link
                href="/day-chuyen"
                className="hover:text-[#EBCB8B] hover:underline underline-offset-4 decoration-[#D9B672]/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9B672] focus-visible:text-[#EBCB8B] block py-0.5"
              >
                Dây chuyền &amp; Vòng cổ
              </Link>
            </li>
            <li>
              <Link
                href="/vong-tay"
                className="hover:text-[#EBCB8B] hover:underline underline-offset-4 decoration-[#D9B672]/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9B672] focus-visible:text-[#EBCB8B] block py-0.5"
              >
                Vòng ngọc &amp; Lắc tay
              </Link>
            </li>
            <li>
              <Link
                href="/bong-tai"
                className="hover:text-[#EBCB8B] hover:underline underline-offset-4 decoration-[#D9B672]/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9B672] focus-visible:text-[#EBCB8B] block py-0.5"
              >
                Bông tai đính ngọc trai
              </Link>
            </li>
            <li>
              <Link
                href="/bo-suu-tap/nguyet-quang"
                className="hover:text-[#EBCB8B] hover:underline underline-offset-4 decoration-[#D9B672]/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9B672] focus-visible:text-[#EBCB8B] block py-0.5"
              >
                Bộ sưu tập Nguyệt Quang
              </Link>
            </li>
            <li>
              <Link
                href="/qua-tang"
                className="hover:text-[#EBCB8B] hover:underline underline-offset-4 decoration-[#D9B672]/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9B672] focus-visible:text-[#EBCB8B] block py-0.5"
              >
                Quà tặng theo ngân sách
              </Link>
            </li>
            <li>
              <Link href="/tu-van-ngu-hanh" className="block py-0.5 hover:text-[#EBCB8B] hover:underline underline-offset-4">
                Tư vấn bản mệnh
              </Link>
            </li>
            <li>
              <Link href="/trac-nghiem-phong-thuy" className="block py-0.5 hover:text-[#EBCB8B] hover:underline underline-offset-4">
                Trắc nghiệm phong thủy
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 3 – Hỗ trợ khách hàng */}
        <div>
          <h4 className="font-serif text-[20px] sm:text-[22px] font-semibold text-[#F1E6D0] mb-4">Hỗ trợ khách hàng</h4>
          <ul className="space-y-3.5 text-[16px]">
            <li>
              <Link
                href="/ho-tro/huong-dan-do-size"
                className="hover:text-[#EBCB8B] hover:underline underline-offset-4 decoration-[#D9B672]/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9B672] focus-visible:text-[#EBCB8B] block py-0.5"
              >
                Hướng dẫn đo cỡ nhẫn &amp; cổ tay
              </Link>
            </li>
            <li>
              <Link
                href="/ho-tro/chinh-sach-bao-hanh"
                className="hover:text-[#EBCB8B] hover:underline underline-offset-4 decoration-[#D9B672]/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9B672] focus-visible:text-[#EBCB8B] block py-0.5"
              >
                Chính sách bảo hành 12 tháng
              </Link>
            </li>
            <li>
              <Link
                href="/ho-tro/doi-tra"
                className="hover:text-[#EBCB8B] hover:underline underline-offset-4 decoration-[#D9B672]/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9B672] focus-visible:text-[#EBCB8B] block py-0.5"
              >
                Đổi trả miễn phí trong 7 ngày
              </Link>
            </li>
            <li>
              <Link
                href="/ho-tro/van-chuyen"
                className="hover:text-[#EBCB8B] hover:underline underline-offset-4 decoration-[#D9B672]/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9B672] focus-visible:text-[#EBCB8B] block py-0.5"
              >
                Chính sách vận chuyển toàn quốc
              </Link>
            </li>
            <li>
              <Link
                href="/ho-tro/bao-quan"
                className="hover:text-[#EBCB8B] hover:underline underline-offset-4 decoration-[#D9B672]/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9B672] focus-visible:text-[#EBCB8B] block py-0.5"
              >
                Cách bảo quản vàng &amp; ngọc quý
              </Link>
            </li>
            <li>
              <a
                href="tel:0865586210"
                className="hover:text-[#EBCB8B] hover:underline underline-offset-4 decoration-[#D9B672]/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9B672] focus-visible:text-[#EBCB8B] inline-flex items-center gap-1.5 py-0.5 font-medium text-[#EBCB8B]"
              >
                <Phone className="w-3.5 h-3.5 text-[#D9B672]" />
                <span>Hotline: 0865 586 210 (Hỗ trợ 24/7)</span>
              </a>
            </li>
          </ul>
        </div>

        {/* Column 4 – Nhận ưu đãi sớm */}
        <div>
          <h4 className="font-serif text-[20px] sm:text-[22px] font-semibold text-[#F1E6D0] mb-2">Nhận ưu đãi sớm</h4>
          <p className="text-[15px] sm:text-[16px] text-[#D8C6A6] mb-4 font-light leading-relaxed">
            Đăng ký để nhận tin về các thiết kế mới và mã ưu đãi dành riêng cho thành viên.
          </p>
          <form
            action="#"
            method="POST"
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit(e);
            }}
            noValidate
            className="space-y-2"
          >
            {/* Honeypot chống bot ẩn */}
            <input
              type="text"
              name="website_check"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              className="hidden"
              style={{ display: 'none', position: 'absolute', opacity: 0, pointerEvents: 'none' }}
              aria-hidden="true"
            />

            <div className="flex">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status === 'error') {
                    setStatus('idle');
                    setStatusMessage('');
                  }
                }}
                disabled={isSubmitting}
                placeholder="Email của bạn..."
                className="flex-1 min-w-0 h-11 px-3.5 bg-white/5 border border-[#D9B672]/30 text-[16px] text-[#F1E6D0] placeholder-[#A99777] outline-none focus:border-[#D9B672] disabled:opacity-50 transition-colors"
                aria-label="Nhập địa chỉ email nhận ưu đãi"
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 bg-[#D9B672] text-[#3A1512] font-semibold text-[16px] hover:bg-[#EBCB8B] transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center min-w-[125px] h-11 cursor-pointer"
              >
                {isSubmitting ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Đang gửi...</span>
                  </span>
                ) : (
                  'Đăng ký'
                )}
              </button>
            </div>

            {/* Thông báo inline dưới form */}
            {status === 'error' && (
              <p className="text-[14px] text-[#FCA5A5] flex items-center gap-1.5 pt-1 animate-fadeIn">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#F87171]" />
                <span>{statusMessage}</span>
              </p>
            )}

            {status === 'warning' && (
              <p className="text-[14px] text-[#FDE68A] flex items-center gap-1.5 pt-1 animate-fadeIn">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#F59E0B]" />
                <span>{statusMessage}</span>
              </p>
            )}

            {status === 'success' && (
              <p className="text-[14px] text-[#EBCB8B] flex items-center gap-1.5 pt-1 animate-fadeIn">
                <Check className="w-4 h-4 shrink-0 text-[#D9B672]" />
                <span>{statusMessage}</span>
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Legal & Copyright */}
      <div className="border-t border-[#D9B672]/30 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-3 text-[15px] text-[#D8C6A6]">
          <span>© 2026 PTrangSuc – Thương hiệu Vàng, Bạc và Ngọc Thủ Công Việt Nam.</span>
          <span>Phương thức thanh toán: COD, Chuyển khoản, VNPay, MoMo, Visa/Mastercard</span>
        </div>
      </div>
    
      {/* Toast thông báo nổi đạt chuẩn trợ năng ARIA */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 max-w-md w-[calc(100vw-3rem)] p-4 shadow-2xl border transition-all duration-300 animate-fadeIn font-serif text-[16px] leading-relaxed flex items-start justify-between gap-3 bg-[#FAF8F3] text-[#3A1512] border-[#D9B672]"
          style={{
            boxShadow: '0 12px 30px rgba(0,0,0,0.4)',
          }}
        >
          <div className="flex items-start gap-3">
            {toast.type === 'success' && (
              <div className="w-6 h-6 rounded-full bg-[#D9B672] text-[#3A1512] flex items-center justify-center shrink-0 mt-0.5 font-bold">
                ✓
              </div>
            )}
            {toast.type === 'warning' && (
              <div className="w-6 h-6 rounded-full bg-[#F59E0B] text-white flex items-center justify-center shrink-0 mt-0.5 font-bold">
                !
              </div>
            )}
            {toast.type === 'error' && (
              <div className="w-6 h-6 rounded-full bg-[#EF4444] text-white flex items-center justify-center shrink-0 mt-0.5 font-bold">
                ✕
              </div>
            )}
            <div>
              <p className="font-medium text-[#2E100D]">{toast.message}</p>
              {toast.type === 'success' && (
                <p className="text-[13px] text-[#8C6D3B] mt-1 font-sans">
                  Mã ưu đãi có hạn dùng 30 ngày cho đơn hàng từ 500.000 ₫.
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-[#8C6D3B] hover:text-[#3A1512] text-xl font-bold p-1 leading-none cursor-pointer"
            aria-label="Đóng thông báo"
          >
            ×
          </button>
        </div>
      )}
    </footer>
  );
};
