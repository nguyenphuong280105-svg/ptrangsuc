'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { AuthModal } from '@/components/AuthModal';
import { ConsultationFlow } from '@/components/consultation/ConsultationFlow';
import { Sparkles, Compass, ShieldCheck, Award, HeartHandshake, CheckCircle2 } from 'lucide-react';

function readJsonStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function TuVanNguHanhClient() {
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>([]);

  useEffect(() => {
    const savedUser = readJsonStorage<any>('pts_user');
    if (savedUser) setCurrentUser(savedUser);
    const savedCart = readJsonStorage<any[]>('pts_cart');
    if (savedCart) setCartItems(savedCart);
  }, []);

  const handleAuthSuccess = (user: any) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('pts_user', JSON.stringify(user));
    } catch {}
  };

  const handleLogout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('pts_user');
    } catch {}
  };

  const handleAddToCart = (item: any) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.productId === item.productId || i.id === item.productId);
      const updated = existing
        ? prev.map((i) =>
            i.productId === item.productId || i.id === item.productId
              ? { ...i, quantity: i.quantity + item.quantity }
              : i
          )
        : [...prev, { ...item, id: item.productId || `cart-${Date.now()}` }];
      try {
        localStorage.setItem('pts_cart', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setIsCartOpen(true);
  };

  const cartCount = cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);

  return (
    <div className="times-new-roman flex min-h-screen flex-col bg-[#F3F0E8] text-[#292820]">
      <Header
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-[#3A1512] via-[#2F110E] to-[#1F0B09] text-[#FBFAF6] py-12 sm:py-16 px-4 border-b border-[#D9B672]/30">
        <div className="max-w-7xl mx-auto">
          {/* Breadcrumb */}
          <nav className="text-[15px] sm:text-[16px] text-[#B69A68] mb-8 flex items-center gap-2 flex-wrap">
            <Link href="/" className="hover:underline hover:text-[#D9B672] transition-colors">
              Trang chủ
            </Link>
            <span className="text-[#8A6420]">›</span>
            <span aria-current="page" className="text-[#FBFAF6] font-semibold">Tư vấn bản mệnh</span>
          </nav>

          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-[#D9B672]/20 border border-[#D9B672]/40 text-[#EBCB8B] text-xs uppercase tracking-widest font-semibold">
              <Compass className="w-3.5 h-3.5 text-[#EBCB8B]" />
              <span>Tư vấn bản mệnh theo năm sinh</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-bold text-[#FBF4E2] leading-tight">
              Tư vấn bản mệnh và chọn đá hợp mệnh
            </h1>

            <p className="text-[16px] sm:text-[18px] text-[#E0D5C1] font-light leading-relaxed">
              Chỉ với năm sinh và điều bạn đang hướng đến, bạn có thể xem can chi, nạp âm, màu sắc và chất liệu trang sức tham khảo phù hợp với bản mệnh.
            </p>

            <div className="pt-4 flex items-center gap-6 sm:gap-10 text-xs sm:text-sm text-[#E0D5C1] flex-wrap border-t border-[#D9B672]/20">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#D9B672]" />
                <span>Tra cứu can chi và nạp âm</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#D9B672]" />
                <span>Gợi ý đá và màu sắc hợp mệnh</span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#D9B672]" />
                <span>Chọn ý niệm cá nhân</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Interactive Tool */}
      <main className="flex-1 w-full">
        <ConsultationFlow
          isStandalonePage={true}
          onAddToCart={handleAddToCart}
          onScrollTo={() => {}}
        />

        {/* Educational Section on Feng Shui Jewelry */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
          <div className="bg-[#FAF6EE] border border-[#D9B672]/40 p-8 sm:p-12 shadow-sm space-y-8">
            <div className="border-b border-[#D9B672]/30 pb-6">
              <span className="text-xs uppercase tracking-[0.2em] text-[#8A6420] font-semibold block mb-1">
                Triết Lý Kim Hoàn Á Đông
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3F1713]">
                Tại sao trang sức hợp bản mệnh lại quan trọng?
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-[15px] sm:text-[16px] text-[#554238] font-light leading-relaxed">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-full bg-[#3A1512] text-[#F3E5AB] flex items-center justify-center font-serif font-bold text-lg">
                  1
                </div>
                <h3 className="font-serif text-lg font-bold text-[#3F1713]">
                  Khí chất nuôi dưỡng tâm hồn
                </h3>
                <p>
                  Người xưa có câu: <em>“Ngọc dưỡng người, người dưỡng ngọc”</em>. Đá quý thiên nhiên hấp thụ tinh hoa đất trời
                  qua hàng triệu năm, mang tần số dao động hòa hợp với từ trường cơ thể, giúp định tâm và xua tan âu lo.
                </p>
              </div>

              <div className="space-y-3">
                <div className="w-10 h-10 rounded-full bg-[#3A1512] text-[#F3E5AB] flex items-center justify-center font-serif font-bold text-lg">
                  2
                </div>
                <h3 className="font-serif text-lg font-bold text-[#3F1713]">
                  Ngũ hành tương sinh tương trợ
                </h3>
                <p>
                  Đeo trang sức thuộc hành tương sinh (như Kim sinh Thủy, Thủy sinh Mộc, Mộc sinh Hỏa, Hỏa sinh Thổ, Thổ sinh Kim)
                  tạo ra dòng chảy sinh khí liên tục, tiếp thêm năng lượng cho công danh, tài lộc và nhân duyên tốt đẹp.
                </p>
              </div>

              <div className="space-y-3">
                <div className="w-10 h-10 rounded-full bg-[#3A1512] text-[#F3E5AB] flex items-center justify-center font-serif font-bold text-lg">
                  3
                </div>
                <h3 className="font-serif text-lg font-bold text-[#3F1713]">
                  Bảo vật lưu truyền giá trị
                </h3>
                <p>
                  Tại PTrangSuc, mỗi món trang sức phong thủy đều được đúc từ chất vàng 18K/24K thật và đá quý tự nhiên có
                  giấy giám định, không chỉ là trang sức đeo hàng ngày mà còn là kỷ vật truyền đời có giá trị bền vững.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
          <div className="border border-[#D9B672]/50 bg-[#FAF3E0] p-5 sm:p-7">
            <p className="text-base text-[#70584B]">
              Phong thủy mang tính tham khảo, hãy chọn món trang sức bạn yêu thích và thoải mái khi đeo.
            </p>
            <Link href="/trac-nghiem-phong-thuy" className="mt-3 inline-flex min-h-11 items-center font-semibold text-[#5B2420] underline underline-offset-4">
              Muốn tìm phong cách hợp bạn? Làm trắc nghiệm phong thủy →
            </Link>
          </div>
        </section>
      </main>

      <Footer />

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={(id, delta) => {
          setCartItems((prev) => {
            const updated = prev
              .map((item) => {
                if (item.productId === id || item.id === id) {
                  const newQty = item.quantity + delta;
                  return newQty > 0 ? { ...item, quantity: newQty } : null;
                }
                return item;
              })
              .filter(Boolean);
            try {
              localStorage.setItem('pts_cart', JSON.stringify(updated));
            } catch {}
            return updated;
          });
        }}
        onRemoveItem={(id) => {
          setCartItems((prev) => {
            const updated = prev.filter((item) => item.productId !== id && item.id !== id);
            try {
              localStorage.setItem('pts_cart', JSON.stringify(updated));
            } catch {}
            return updated;
          });
        }}
        onClearCart={() => {
          setCartItems([]);
          try {
            localStorage.removeItem('pts_cart');
          } catch {}
        }}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
