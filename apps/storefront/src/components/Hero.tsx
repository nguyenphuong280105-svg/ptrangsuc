'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { formatVND } from '@ptrangsuc/shared-types';

interface HeroProps {
  onExplore: () => void;
  onOpenCustomizer: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onExplore, onOpenCustomizer }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Sparks particle canvas animation
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let ps: any[] = [];
    let animationFrameId: number;

    const size = () => {
      const parent = cv.parentElement;
      if (!parent) return;
      const r = parent.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      cv.width = w * dpr;
      cv.height = h * dpr;
      cv.style.width = w + 'px';
      cv.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const mk = (init: boolean) => ({
      x: Math.random() * w,
      y: init ? Math.random() * h : h + 10,
      r: Math.random() * 1.7 + 0.5,
      vy: -(Math.random() * 0.28 + 0.08),
      vx: (Math.random() - 0.5) * 0.14,
      ph: Math.random() * 6.28,
      sp: Math.random() * 0.025 + 0.008,
      star: Math.random() < 0.18,
    });

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < ps.length; i++) {
        let p = ps[i];
        p.x += p.vx;
        p.y += p.vy;
        p.ph += p.sp;
        if (p.y < -10) {
          ps[i] = mk(false);
          continue;
        }
        ctx.fillStyle = `rgba(235, 203, 139, ${(0.2 + 0.6 * Math.abs(Math.sin(p.ph))).toFixed(2)})`;
        if (p.star) {
          const s = p.r * 3.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - s);
          ctx.lineTo(p.x + s * 0.28, p.y);
          ctx.lineTo(p.x, p.y + s);
          ctx.lineTo(p.x - s * 0.28, p.y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, 6.283);
          ctx.fill();
        }
      }
      animationFrameId = requestAnimationFrame(draw);
    };

    size();
    const n = Math.round(Math.min(60, Math.max(24, w / 22)));
    for (let i = 0; i < n; i++) ps.push(mk(true));
    draw();

    const handleResize = () => {
      size();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="relative overflow-hidden text-[#F1E6D0] bg-[#3F1714]">
      {/* Background patterned overlay and radial gradient */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'><g fill='none' stroke='rgb(217,182,114)' stroke-opacity='.12'><path d='M0 0h56v56H0z'/><path d='M14 14h28v28H14z'/><path d='M14 14V0M42 14V0M14 42v14M42 42v14M14 14H0M14 42H0M42 14h14M42 42h14'/></g></svg>")`,
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(120% 90% at 78% 40%, #5A231F 0%, #3F1714 70%)',
        }}
      />

      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-10" />

      <div className="relative z-20 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-12 items-center">
        {/* Copy text */}
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-2 border border-[#D9B672]/40 px-2 sm:px-3.5 py-0.5 sm:py-1.5 mb-2.5 sm:mb-6 text-[10px] sm:text-[14px] text-[#EBCB8B] tracking-[0.08em] uppercase">
            <span>PTRANSUC · TINH HOA KIM HOÀN THỦ CÔNG</span>
          </div>

          <h1 className="font-serif text-[clamp(1.35rem,4vw+0.4rem,4rem)] text-[#F1E6D0] font-bold leading-[1.15] tracking-tight">
            Ánh trăng rằm, đeo theo mỗi ngày
          </h1>

          <p className="mt-2 sm:mt-6 text-[12.5px] sm:text-[18px] md:text-[20px] text-[#D8C6A6] font-light leading-[1.5] sm:leading-[1.6]">
            Nhẫn, dây chuyền, vòng tay và bông tai chế tác từ vàng 18K, bạc 925 và ngọc tự nhiên.
            Chọn món vừa tay, phối theo bản mệnh hoặc tự thiết kế tác phẩm mang dấu ấn riêng.
          </p>

          {/* Action buttons (square corners, no rounded pills) */}
          <div className="mt-3.5 sm:mt-8 flex flex-wrap items-center gap-2 sm:gap-4">
            <button
              onClick={onExplore}
              className="px-3.5 sm:px-8 py-1.5 sm:py-3.5 bg-[#D9B672] text-[#3A1512] text-[12px] sm:text-[17px] font-semibold tracking-wide hover:bg-[#EBCB8B] transition-colors border border-[#D9B672] cursor-pointer"
            >
              Mua sắm ngay
            </button>
            <Link
              href="/thiet-ke-3d"
              className="px-3.5 sm:px-8 py-1.5 sm:py-3.5 bg-transparent text-[#F1E6D0] text-[12px] sm:text-[17px] font-light tracking-wide hover:border-[#EBCB8B] hover:text-[#EBCB8B] transition-colors border border-[#D9B672]/60 cursor-pointer inline-block"
            >
              Tự phối vòng 3D
            </Link>
            <Link
              href="/trac-nghiem-phong-thuy"
              className="px-1.5 py-1.5 sm:py-3.5 bg-transparent text-[#D8C6A6] text-[12px] sm:text-[17px] font-light hover:text-[#EBCB8B] transition-colors cursor-pointer underline underline-offset-4 inline-block"
            >
              Trắc nghiệm phong thủy →
            </Link>
          </div>

          {/* Proof facts */}
          <div className="mt-8 sm:mt-12 flex flex-wrap border border-[#D9B672]/30 max-w-lg">
            <div className="flex-1 min-w-[100px] sm:min-w-[140px] p-2.5 sm:p-4 border-r border-[#D9B672]/30 last:border-r-0">
              <span className="font-serif text-lg sm:text-2xl font-bold text-[#EBCB8B] block leading-tight">
                Vàng 18K
              </span>
              <span className="text-[12px] sm:text-[15px] text-[#D8C6A6] mt-1 block">
                Dấu kiểm định trên từng món
              </span>
            </div>
            <div className="flex-1 min-w-[100px] sm:min-w-[140px] p-2.5 sm:p-4 border-r border-[#D9B672]/30 last:border-r-0">
              <span className="font-serif text-lg sm:text-2xl font-bold text-[#EBCB8B] block leading-tight">
                Bạc 925
              </span>
              <span className="text-[12px] sm:text-[15px] text-[#D8C6A6] mt-1 block">
                Xi bảo vệ, giữ sáng bền lâu
              </span>
            </div>
            <div className="flex-1 min-w-[100px] sm:min-w-[140px] p-2.5 sm:p-4">
              <span className="font-serif text-lg sm:text-2xl font-bold text-[#EBCB8B] block leading-tight">
                Ngọc thật
              </span>
              <span className="text-[12px] sm:text-[15px] text-[#D8C6A6] mt-1 block">
                Kèm giấy chứng nhận đá quý
              </span>
            </div>
          </div>
        </div>

        {/* Art Visual: Moon & Swaying Jade Pendant - hidden on small mobile, visible from sm */}
        <div className="relative w-full max-w-xs sm:max-w-lg mx-auto lg:ml-auto hidden sm:block">
          <svg viewBox="0 0 600 600" role="img" aria-label="Dây chuyền mặt ngọc bích đung đưa trước vầng trăng rằm" className="w-full h-auto overflow-visible">
            <defs>
              <radialGradient id="glow" cx=".5" cy=".5" r=".5">
                <stop offset="0" stopColor="#F0CD82" stopOpacity=".42" />
                <stop offset="1" stopColor="#F0CD82" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="moonG" cx=".38" cy=".32" r=".85">
                <stop offset="0" stopColor="#F6E9C6" />
                <stop offset=".6" stopColor="#E6C98A" />
                <stop offset="1" stopColor="#CFA85F" />
              </radialGradient>
              <radialGradient id="beadG" cx=".35" cy=".3" r=".8">
                <stop offset="0" stopColor="#FBEBC0" />
                <stop offset=".6" stopColor="#D9B672" />
                <stop offset="1" stopColor="#A67C2E" />
              </radialGradient>
              <linearGradient id="jade" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#A5D0B2" />
                <stop offset=".55" stopColor="#4F8F6E" />
                <stop offset="1" stopColor="#2C6350" />
              </linearGradient>
            </defs>

            {/* Glowing moon */}
            <circle className="moon-glow" cx="300" cy="330" r="285" fill="url(#glow)" />
            <g className="ring-b">
              <circle cx="300" cy="330" r="252" fill="none" stroke="#D9B672" strokeOpacity=".28" strokeDasharray="1 9" strokeLinecap="round" strokeWidth="2" />
            </g>
            <g className="ring-a">
              <circle cx="300" cy="330" r="226" fill="none" stroke="#D9B672" strokeOpacity=".5" strokeDasharray="46 14 4 14" />
            </g>
            <circle className="moon" cx="300" cy="330" r="190" fill="url(#moonG)" />
            <g className="moon" opacity=".5">
              <circle cx="236" cy="288" r="26" fill="#C9A15A" fillOpacity=".28" />
              <circle cx="352" cy="404" r="34" fill="#C9A15A" fillOpacity=".22" />
              <circle cx="372" cy="270" r="14" fill="#C9A15A" fillOpacity=".25" />
            </g>

            {/* Swaying Necklace Chain and Pendant */}
            <path id="chainPath" className="chain" pathLength="1" d="M30 0 Q300 380 570 0" fill="none" stroke="#7A5A1E" strokeWidth="2.2" />
            
            <g className="drop">
              <g className="swing">
                <line x1="300" y1="190" x2="300" y2="222" stroke="#B98B35" strokeWidth="3" />
                <circle cx="300" cy="190" r="6" fill="url(#beadG)" stroke="#3A1512" strokeWidth="1.2" />
                <circle cx="300" cy="258" r="38" fill="none" stroke="#C9A04F" strokeWidth="6" />
                <path fillRule="evenodd" fill="url(#jade)" d="M262 258a38 38 0 1 0 76 0a38 38 0 1 0-76 0ZM287 245h26v26h-26Z" />
                <rect x="287" y="245" width="26" height="26" fill="none" stroke="#C9A04F" strokeWidth="2.4" />
                <circle cx="300" cy="258" r="38" fill="none" stroke="#3A1512" strokeOpacity=".35" strokeWidth="1" />
                <path d="M300 296v12" stroke="#B98B35" strokeWidth="2.4" />
                <circle cx="300" cy="312" r="7" fill="url(#beadG)" stroke="#3A1512" strokeWidth="1" />
                {/* Red Silk Tassel */}
                <path d="M300 319v38M294 318l-8 34M306 318l8 34" stroke="#B3302F" strokeWidth="3.2" strokeLinecap="round" fill="none" />
                {/* Glint Star */}
                <path className="glint" d="M279 236l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#FFF6D8" />
              </g>
            </g>
          </svg>

          {/* Caption Box */}
          <div className="flex justify-between items-center gap-4 mt-3 p-3.5 border border-[#D9B672]/30 bg-[#3A1512]/75 text-xs text-[#D8C6A6]">
            <div>
              <strong className="block font-medium text-[#F1E6D0] text-sm">
                Dây chuyền Nguyệt Quang
              </strong>
              <span>Vàng 18K, mặt ngọc bích chạm khắc tròn lỗ vuông</span>
            </div>
            <span className="font-semibold text-[#EBCB8B] text-sm whitespace-nowrap">
              {formatVND(12_800_000)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
