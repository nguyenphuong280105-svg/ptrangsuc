'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { AuthModal } from '@/components/AuthModal';
import { BraceletBuilder3D } from '@/components/BraceletBuilder3D';

function readJsonStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export default function ThietKe3DPage() {
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>([]);

  React.useEffect(() => {
    const savedUser = readJsonStorage<any>('pts_user');
    if (savedUser) setCurrentUser(savedUser);
    const savedCart = readJsonStorage<any[]>('pts_cart');
    if (savedCart) setCartItems(savedCart);
  }, []);

  const updateCart = (update: (items: any[]) => any[]) => {
    setCartItems((current) => {
      const next = update(current);
      try {
        localStorage.setItem('pts_cart', JSON.stringify(next));
      } catch (error) {
        console.error('Không thể lưu giỏ hàng vào thiết bị:', error);
      }
      return next;
    });
  };

  const handleAuthSuccess = (user: any) => {
    setCurrentUser(user);
    try { localStorage.setItem('pts_user', JSON.stringify(user)); } catch {}
  };

  const handleLogout = () => {
    setCurrentUser(null);
    try { localStorage.removeItem('pts_user'); } catch {}
  };

  const handleAddCustomBracelet = (customItem: any) => {
    updateCart((prev) => [...prev, { ...customItem, id: `custom-${Date.now()}` }]);
    setIsCartOpen(true);
  };

  const cartCount = cartItems.reduce((s: number, i: any) => s + i.quantity, 0);

  return (
    <div className="flex flex-col min-h-screen bg-[#F4EFE8] text-[#2B1A18]">
      <Header
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-[1020px] mx-auto w-full px-4 sm:px-6 py-4 sm:py-6">
        <nav className="text-xs text-[#7B6B63] mb-6 flex items-center gap-2 font-medium">
          <Link href="/" className="hover:text-[#C8A04A] transition-colors">Trang chủ</Link>
          <span>/</span>
          <span className="text-[#3A1214] font-semibold">Tự thiết kế vòng tay 3D</span>
        </nav>

        <BraceletBuilder3D onAddToCart={handleAddCustomBracelet} />

        {/* Info Cards */}
        <div className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            {
              title: 'Đá quý tự nhiên',
              desc: 'Tuyển chọn từ ngọc bích, thạch anh tím, mã não đỏ đến mắt hổ tự nhiên, khai quang mài giác tinh xảo.',
              icon: '💎',
            },
            {
              title: 'Mô phỏng 3D 360°',
              desc: 'Tự do xoay lật góc nhìn, phối đá chủ - đá phụ và chọn charm phong thủy tương sinh theo ngũ hành bản mệnh.',
              icon: '🎨',
            },
            {
              title: 'Chế tác theo kích cỡ tay',
              desc: 'Mỗi chiếc vòng được xâu tỉ mỉ đúng số hạt theo chu vi cổ tay bạn, bảo hành dây thun và độ sáng trọn đời.',
              icon: '🛠️',
            },
          ].map((card) => (
            <div key={card.title} className="bg-[#FFFCF8] border border-[#E5D9CA] rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="text-3xl mb-3">{card.icon}</div>
              <h3 className="font-serif font-bold text-[#3A1214] text-lg mb-2">{card.title}</h3>
              <p className="text-sm text-[#7B6B63] leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </main>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={(id: string, delta: number) =>
          updateCart((prev) => prev.map((item) => item.id === id ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item).filter((item) => item.quantity > 0))
        }
        onRemoveItem={(id: string) => updateCart((prev) => prev.filter((item) => item.id !== id))}
        onClearCart={() => updateCart(() => [])}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <Footer />
    </div>
  );
}
