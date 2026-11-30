'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Phone, MessageSquare, X, Sparkles, ExternalLink } from 'lucide-react';

const HOTLINE = '0865586210';
const HOTLINE_DISPLAY = '0865 586 210';
const ZALO_URL = `https://zalo.me/${HOTLINE}`;

export function FloatingContactWidget() {
  const [openQuickConsult, setOpenQuickConsult] = useState(false);

  return (
    <div className="fixed bottom-5 right-4 sm:right-6 z-50 flex flex-col items-end gap-3">
      {/* Hộp Tư Vấn Nhanh khi bấm nút thứ 3 */}
      {openQuickConsult && (
        <div className="w-72 sm:w-80 bg-[#FAF8F3] border border-[#D9B672] shadow-2xl p-4 text-[#292820] animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[#DED9CC]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#8A6420]" />
              <h3 className="font-serif text-sm font-bold text-[#3A1512]">Tư Vấn Nhanh PTrangSuc</h3>
            </div>
            <button
              type="button"
              onClick={() => setOpenQuickConsult(false)}
              aria-label="Đóng tư vấn nhanh"
              className="p-1 text-[#777568] hover:text-[#3A1512] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[#5A5240] leading-relaxed mb-3">
            Cần chọn vòng theo mệnh, đo size cổ tay hoặc kiểm tra đơn hàng? Liên hệ nghệ nhân tư vấn ngay:
          </p>

          <div className="space-y-2">
            <a
              href={ZALO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[#0068FF] hover:bg-[#0054CC] text-white text-xs font-semibold rounded-sm transition-colors"
            >
              <span>💬 Chat Zalo ngay ({HOTLINE_DISPLAY})</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <a
              href={`tel:${HOTLINE}`}
              className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[#D93829] hover:bg-[#B82A1D] text-white text-xs font-semibold rounded-sm transition-colors"
            >
              <span>📞 Gọi điện ngay ({HOTLINE_DISPLAY})</span>
              <Phone className="w-3.5 h-3.5" />
            </a>

            <Link
              href="/tu-van-ngu-hanh"
              onClick={() => setOpenQuickConsult(false)}
              className="w-full flex items-center justify-center px-3.5 py-2 border border-[#B69A68] text-[#5B2420] hover:bg-[#F5EBD7] text-xs font-semibold rounded-sm transition-colors"
            >
              ✦ Xem gợi ý đá theo Ngũ Hành
            </Link>
          </div>
        </div>
      )}

      {/* 1. Gọi điện ngay */}
      <a
        href={`tel:${HOTLINE}`}
        aria-label={`Gọi điện ngay ${HOTLINE_DISPLAY}`}
        title={`Gọi điện ngay: ${HOTLINE_DISPLAY}`}
        className="group relative flex items-center justify-center w-12 h-12 rounded-full bg-[#E53935] hover:bg-[#C62828] text-white shadow-lg transition-transform hover:scale-105"
      >
        <span className="absolute inset-0 rounded-full bg-[#E53935] opacity-35 animate-ping" />
        <Phone className="w-5 h-5 relative z-10 fill-current" />
        <span className="pointer-events-none hidden sm:block absolute right-14 whitespace-nowrap bg-[#2E100D] text-[#F1E6D0] text-xs px-2.5 py-1 border border-[#D9B672]/40 opacity-0 group-hover:opacity-100 transition-opacity shadow">
          Gọi ngay: {HOTLINE_DISPLAY}
        </span>
      </a>

      {/* 2. Chat Zalo */}
      <a
        href={ZALO_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat Zalo tư vấn"
        title="Chat Zalo ngay"
        className="group relative flex items-center justify-center w-12 h-12 rounded-full bg-[#1E7CF2] hover:bg-[#0D65D9] text-white shadow-lg transition-transform hover:scale-105"
      >
        <span className="font-sans text-[11px] font-extrabold tracking-tight border-2 border-white rounded-lg px-1 py-0.5 leading-none">
          Zalo
        </span>
        <span className="pointer-events-none hidden sm:block absolute right-14 whitespace-nowrap bg-[#2E100D] text-[#F1E6D0] text-xs px-2.5 py-1 border border-[#D9B672]/40 opacity-0 group-hover:opacity-100 transition-opacity shadow">
          Chat Zalo ngay
        </span>
      </a>

      {/* 3. Tư vấn nhanh */}
      <button
        type="button"
        onClick={() => setOpenQuickConsult((prev) => !prev)}
        aria-label="Tư vấn nhanh"
        title="Tư vấn nhanh"
        className="group relative flex items-center justify-center w-12 h-12 rounded-full bg-[#26C6DA] hover:bg-[#00ACC1] text-white shadow-lg transition-transform hover:scale-105 cursor-pointer"
      >
        <MessageSquare className="w-5 h-5 fill-current" />
        <span className="pointer-events-none hidden sm:block absolute right-14 whitespace-nowrap bg-[#2E100D] text-[#F1E6D0] text-xs px-2.5 py-1 border border-[#D9B672]/40 opacity-0 group-hover:opacity-100 transition-opacity shadow">
          Tư vấn nhanh
        </span>
      </button>
    </div>
  );
}
