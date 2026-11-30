'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Phone, MessageSquare, X } from 'lucide-react';

const HOTLINE = '0865586210';
const HOTLINE_DISPLAY = '0865 586 210';
const ZALO_URL = `https://zalo.me/${HOTLINE}`;

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  linkHref?: string;
  linkLabel?: string;
}

function buildAdvisorReply(input: string): Omit<ChatMessage, 'id' | 'sender'> {
  const q = input.toLowerCase();
  if (q.includes('tặng') || q.includes('quà')) {
    return {
      text: 'Dạ bên em có nhiều mẫu hộp quà sang trọng kèm thiệp và giấy kiểm định đá quý. Anh/chị xem gợi ý quà tặng hoặc nhắn Zalo để em tư vấn mẫu hợp người nhận nhé!',
      linkHref: '/qua-tang',
      linkLabel: 'Xem Bộ Sưu Tập Quà Tặng →',
    };
  }
  if (q.includes('nhẫn')) {
    return {
      text: 'Dạ PTrangSuc có các mẫu Nhẫn Vàng 14K/18K, Nhẫn Bạc 925 đính Ruby, Sapphire và Ngọc Bích tự nhiên. Anh/chị xem mẫu nhẫn tại đây ạ:',
      linkHref: '/nhan',
      linkLabel: 'Xem các mẫu Nhẫn →',
    };
  }
  if (q.includes('vòng') || q.includes('lắc')) {
    return {
      text: 'Dạ vòng tay bên em có đủ cỡ hạt 6mm–12mm và cỡ cổ tay 14–20cm, hoặc anh/chị có thể tự phối vòng 3D theo mệnh luôn ạ!',
      linkHref: '/thiet-ke-3d',
      linkLabel: 'Thử Tự Thiết Kế Vòng 3D →',
    };
  }
  if (q.includes('dây chuyền') || q.includes('vòng cổ')) {
    return {
      text: 'Dạ mời anh/chị xem các mẫu Dây chuyền Ngọc Bích, Thạch Anh và Vàng 18K chế tác thủ công bên em ạ:',
      linkHref: '/daychuyen',
      linkLabel: 'Xem Dây Chuyền →',
    };
  }
  if (q.includes('bông tai') || q.includes('khuyên')) {
    return {
      text: 'Dạ bên em có Bông tai Ngọc Trai Biển, Sapphire và Bạc 925 rất thanh lịch ạ:',
      linkHref: '/bongtai',
      linkLabel: 'Xem Bông Tai →',
    };
  }
  if (q.includes('mệnh') || q.includes('phong thủy') || q.includes('kim') || q.includes('mộc') || q.includes('thủy') || q.includes('hỏa') || q.includes('thổ')) {
    return {
      text: 'Dạ anh/chị có thể xem ngay bảng gợi ý đá quý hợp Ngũ Hành theo năm sinh tại đây hoặc nhắn Zalo cho chuyên viên bên em ạ:',
      linkHref: '/tu-van-ngu-hanh',
      linkLabel: 'Tư Vấn Theo Ngũ Hành →',
    };
  }
  if (q.includes('đơn') || q.includes('vận đơn') || q.includes('ship') || q.includes('giao')) {
    return {
      text: 'Dạ anh/chị nhập mã đơn hàng hoặc mã vận đơn tại trang Tra cứu để xem tiến trình giao hàng chi tiết nhé!',
      linkHref: '/don-hang',
      linkLabel: 'Tra Mã Vận Đơn →',
    };
  }
  return {
    text: `Dạ em đã ghi nhận nhu cầu của anh/chị! Để được tư vấn chi tiết & gửi ảnh thật sản phẩm ngay, anh/chị bấm Chat Zalo hoặc gọi ${HOTLINE_DISPLAY} giúp em nhé.`,
    linkHref: ZALO_URL,
    linkLabel: 'Chat Zalo với nhân viên ngay →',
  };
}

export function FloatingContactWidget() {
  const [openQuickConsult, setOpenQuickConsult] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Dạ em nghe đây. Anh/chị đang tìm trang sức cho mình, để tặng, hay để bày ở cửa hàng ạ?',
    },
  ]);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (openQuickConsult && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, openQuickConsult]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputValue.trim();
    if (!text) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'user', text };
    const reply = buildAdvisorReply(text);
    const botMsg: ChatMessage = { id: `b-${Date.now() + 1}`, sender: 'bot', ...reply };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInputValue('');
  };

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-6 z-50 flex flex-col items-end gap-2 sm:gap-3">
      {/* Hộp chat Tư vấn trang sức đồng bộ tông màu PTrangSuc */}
      {openQuickConsult && (
        <div className="w-[calc(100vw-1.5rem)] max-w-[360px] rounded-lg overflow-hidden shadow-2xl border border-[#D9B672] bg-[#FAF8F3] flex flex-col">
          {/* Header nâu đỏ rượu vang + viền vàng đồng */}
          <div className="bg-[#3A1512] border-b border-[#D9B672] px-4 py-3 flex items-center justify-between gap-2 text-[#F1E6D0]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-serif text-sm font-bold tracking-wide text-[#EBCB8B] whitespace-nowrap">Tư vấn trang sức</span>
              <a
                href={`tel:${HOTLINE}`}
                className="inline-flex items-center gap-1 bg-[#FAF4E8] text-[#3A1512] border border-[#D9B672] text-xs font-bold px-2.5 py-1 rounded-full shadow-sm hover:bg-[#D9B672] transition-colors whitespace-nowrap"
              >
                <Phone className="w-3 h-3 text-[#5B2420] fill-current" />
                <span>{HOTLINE}</span>
              </a>
            </div>
            <button
              type="button"
              onClick={() => setOpenQuickConsult(false)}
              aria-label="Đóng tư vấn"
              className="w-7 h-7 rounded-full bg-[#5B2420] hover:bg-[#732F2A] border border-[#D9B672]/50 flex items-center justify-center transition-colors cursor-pointer flex-none"
            >
              <X className="w-4 h-4 text-[#F1E6D0]" />
            </button>
          </div>

          {/* Nội dung tin nhắn */}
          <div ref={listRef} className="p-3.5 space-y-3 h-72 overflow-y-auto bg-[#FAF8F3]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-[13px] leading-relaxed shadow-sm ${
                    msg.sender === 'user'
                      ? 'bg-[#5B2420] text-[#F4E9D2] border border-[#D9B672]/40'
                      : 'bg-white text-[#292820] border border-[#DED9CC]'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.linkHref && msg.linkLabel && (
                    msg.linkHref.startsWith('http') ? (
                      <a
                        href={msg.linkHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block mt-1.5 text-xs font-bold text-[#0068FF] hover:underline"
                      >
                        {msg.linkLabel}
                      </a>
                    ) : (
                      <Link
                        href={msg.linkHref}
                        onClick={() => setOpenQuickConsult(false)}
                        className="inline-block mt-1.5 text-xs font-bold text-[#8A6420] hover:underline"
                      >
                        {msg.linkLabel}
                      </Link>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Ô nhập & nút Gửi */}
          <form onSubmit={handleSend} className="p-2.5 bg-[#F3F0E8] border-t border-[#DED9CC] flex items-center gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Anh/chị cần tìm trang sức gì?"
              className="flex-1 px-3.5 py-2 text-xs sm:text-[13px] bg-white text-[#292820] border border-[#DED9CC] rounded-md focus:outline-none focus:border-[#B69A68]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#5B2420] hover:bg-[#3A1512] text-[#F1E6D0] border border-[#D9B672]/60 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              Gửi
            </button>
          </form>
        </div>
      )}

      <div className="flex flex-row sm:flex-col items-center gap-2 sm:gap-3">
      {/* 1. Gọi điện ngay */}
      <a
        href={`tel:${HOTLINE}`}
        aria-label={`Gọi điện ngay ${HOTLINE_DISPLAY}`}
        title={`Gọi điện ngay: ${HOTLINE_DISPLAY}`}
        className="group relative flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#E53935] hover:bg-[#C62828] text-white shadow-lg transition-transform hover:scale-105"
      >
        <span className="absolute inset-0 rounded-full bg-[#E53935] opacity-35 animate-ping" />
        <Phone className="w-4 h-4 sm:w-5 sm:h-5 relative z-10 fill-current" />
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
        className="group relative flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#1E7CF2] hover:bg-[#0D65D9] text-white shadow-lg transition-transform hover:scale-105"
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
        className="group relative flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#3A1512] hover:bg-[#5B2420] text-[#EBCB8B] border border-[#D9B672] shadow-lg transition-transform hover:scale-105 cursor-pointer"
      >
        <MessageSquare className="w-5 h-5 fill-current" />
        <span className="pointer-events-none hidden sm:block absolute right-14 whitespace-nowrap bg-[#2E100D] text-[#F1E6D0] text-xs px-2.5 py-1 border border-[#D9B672]/40 opacity-0 group-hover:opacity-100 transition-opacity shadow">
          Tư vấn nhanh
        </span>
      </button>
      </div>
    </div>
  );
}
