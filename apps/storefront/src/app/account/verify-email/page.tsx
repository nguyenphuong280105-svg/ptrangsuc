'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, AlertCircle, RefreshCw, ArrowRight } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-[80vh] bg-[#F5F0E8] flex items-center justify-center text-sm text-[#2A2820]">Đang tải...</div>}>
      <VerifyEmailPageContent />
    </Suspense>
  );
}

function VerifyEmailPageContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Thiếu mã xác thực email (token). Vui lòng kiểm tra lại liên kết trong thư.');
      return;
    }

    fetch(`${API_BASE_URL}/auth/verify-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, data: d })))
      .then(({ ok, data }) => {
        if (ok) {
          setStatus('success');
          setMessage(data.message || 'Xác thực email thành công! Tài khoản của bạn đã được kích hoạt.');
        } else {
          setStatus('error');
          setMessage(data.message || 'Mã xác thực không hợp lệ hoặc đã hết hạn.');
        }
      })
      .catch((err) => {
        setStatus('error');
        setMessage('Lỗi kết nối máy chủ khi xác thực.');
      });
  }, [token]);

  return (
    <div className="min-h-[80vh] bg-[#F5F0E8] py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E5E0D5] p-8 sm:p-10 text-center shadow-sm rounded-none">
        {status === 'loading' && (
          <div className="space-y-4">
            <RefreshCw className="w-10 h-10 text-[#B8965A] animate-spin mx-auto" />
            <h1 className="text-xl font-serif font-bold text-[#2A2820]">Đang xác thực email...</h1>
            <p className="text-xs text-[#8A8578]">Vui lòng chờ trong giây lát trong khi hệ thống xác nhận tài khoản.</p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-4">
            <div className="w-14 h-14 bg-[#ECFDF3] border border-[#A6F4C5] rounded-none flex items-center justify-center mx-auto text-[#027A48]">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-serif font-bold text-[#027A48]">Xác thực thành công!</h1>
            <p className="text-xs text-[#8A8578] leading-relaxed">{message}</p>
            <div className="pt-4">
              <Link
                href="/account/login"
                className="inline-flex items-center justify-center gap-2 w-full bg-[#3F1713] hover:bg-[#5B2420] text-[#F1E6D0] py-3 px-4 text-sm font-medium rounded-none transition-colors"
              >
                <span>Đăng nhập ngay</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4">
            <div className="w-14 h-14 bg-[#FEF3F2] border border-[#FECDCA] rounded-none flex items-center justify-center mx-auto text-[#B42318]">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-serif font-bold text-[#B42318]">Xác thực không thành công</h1>
            <p className="text-xs text-[#8A8578] leading-relaxed">{message}</p>
            <div className="pt-4">
              <Link
                href="/account/login"
                className="inline-block bg-[#FAF8F5] border border-[#E5E0D5] hover:border-[#B8965A] text-[#2A2820] py-2.5 px-6 text-sm font-medium rounded-none transition-colors"
              >
                Về trang Đăng nhập
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
