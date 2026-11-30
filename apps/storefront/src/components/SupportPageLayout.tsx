'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronRight, PhoneCall, ShieldCheck, RefreshCw,
  Truck, Sparkles, Ruler
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { AuthModal } from '@/components/AuthModal';
import { SUPPORT_PAGES } from '@/lib/support';

function renderIcon(iconName: string) {
  switch (iconName) {
    case 'ruler': return <Ruler className="w-4 h-4" />;
    case 'shield': return <ShieldCheck className="w-4 h-4" />;
    case 'refresh': return <RefreshCw className="w-4 h-4" />;
    case 'truck': return <Truck className="w-4 h-4" />;
    case 'sparkles': return <Sparkles className="w-4 h-4" />;
    default: return <Sparkles className="w-4 h-4" />;
  }
}

interface SupportPageLayoutProps {
  currentSlug: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function SupportPageLayout({
  currentSlug,
  title,
  subtitle,
  children,
}: SupportPageLayoutProps) {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>([]);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('pts_user');
      if (savedUser) setCurrentUser(JSON.parse(savedUser));
      const savedCart = localStorage.getItem('pts_cart');
      if (savedCart) setCartItems(JSON.parse(savedCart));
    } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentSlug]);

  const handleLogout = () => {
    setCurrentUser(null);
    try { localStorage.removeItem('pts_user'); } catch {}
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setCartItems((prev) => {
      const updated = prev
        .map((i) => i.id === id ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i)
        .filter((i) => i.quantity > 0);
      try { localStorage.setItem('pts_cart', JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  const handleRemoveItem = (id: string) => {
    setCartItems((prev) => {
      const updated = prev.filter((i) => i.id !== id);
      try { localStorage.setItem('pts_cart', JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  const handleClearCart = () => {
    setCartItems([]);
    try { localStorage.removeItem('pts_cart'); } catch {}
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F0E8] text-[#292820]">
      {/* Header */}
      <Header
        cartCount={cartItems.reduce((s, i) => s + i.quantity, 0)}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {/* Breadcrumb Bar */}
        <div className="border-b border-[rgba(63,23,19,0.12)] bg-[#EFE9DA]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center gap-2 text-[15px] sm:text-[16px] text-[#7B5B46]">
            <Link href="/" className="hover:text-[#3F1713] transition-colors">Trang chủ</Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-50" />
            <Link href="/ho-tro/huong-dan-do-size" className="hover:text-[#3F1713] transition-colors">Hỗ trợ khách hàng</Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-50" />
            <span className="text-[#3F1713] font-medium truncate">{title}</span>
          </div>
        </div>

        {/* Page Container */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            
            {/* ── Left Sidebar (Desktop) / Dropdown (Mobile) ── */}
            <aside className="lg:col-span-4 w-full">
              {/* Mobile Dropdown */}
              <div className="block lg:hidden mb-6 bg-[#F7EFDF] border border-[rgba(63,23,19,0.22)] p-4">
                <label htmlFor="mobile-support-nav" className="text-[15px] font-semibold text-[#3F1713] block mb-2 uppercase tracking-[0.08em]">
                  Chủ đề hỗ trợ:
                </label>
                <div className="relative">
                  <select
                    id="mobile-support-nav"
                    value={currentSlug}
                    onChange={(e) => router.push(`/ho-tro/${e.target.value}`)}
                    className="w-full bg-white border border-[rgba(63,23,19,0.25)] text-[16px] text-[#3F1713] py-2.5 px-3 focus:outline-none focus:ring-1 focus:ring-[#8A6420]"
                  >
                    {SUPPORT_PAGES.map((item) => (
                      <option key={item.slug} value={item.slug}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Desktop Sticky Sidebar */}
              <div className="hidden lg:block sticky top-24 bg-[#F7EFDF] border border-[rgba(63,23,19,0.22)] divide-y divide-[rgba(63,23,19,0.15)]">
                <div className="p-5 bg-[#EADBBE] border-b border-[rgba(63,23,19,0.15)]">
                  <span className="text-[14px] tracking-[0.08em] text-[#8A6420] uppercase font-semibold block">
                    Trung tâm trợ giúp
                  </span>
                  <h3 className="font-serif text-[22px] sm:text-[24px] font-bold text-[#3F1713] mt-0.5">
                    Hỗ trợ khách hàng
                  </h3>
                </div>

                <nav className="p-2 space-y-1">
                  {SUPPORT_PAGES.map((item) => {
                    const isActive = item.slug === currentSlug;
                    return (
                      <Link
                        key={item.slug}
                        href={item.href}
                        className={[
                          'flex items-center gap-3 px-4 py-3.5 text-[16px] transition-colors group cursor-pointer block',
                          isActive
                            ? 'bg-[#5B2420] text-[#F4E9D2] font-medium border-l-4 border-[#D9B672]'
                            : 'text-[#3F1713] hover:bg-[#EFE4CE] hover:text-[#5B2420]',
                        ].join(' ')}
                      >
                        <span className={isActive ? 'text-[#D9B672]' : 'text-[#8A6420] group-hover:text-[#5B2420]'}>
                          {renderIcon(item.iconName)}
                        </span>
                        <span className="flex-1">{item.title}</span>
                        <ChevronRight className={`w-3.5 h-3.5 transition-transform ${isActive ? 'translate-x-0.5 opacity-90' : 'opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5'}`} />
                      </Link>
                    );
                  })}
                </nav>

                <div className="p-5 bg-[#FAF4E8] text-[15px] text-[#7B5B46] space-y-2">
                  <div className="flex items-center gap-2 font-medium text-[#3F1713]">
                    <PhoneCall className="w-4 h-4 text-[#8A6420]" />
                    <span>Hotline hỗ trợ 24/7:</span>
                  </div>
                  <a
                    href="tel:0865586210"
                    className="font-serif text-2xl font-bold text-[#5B2420] block hover:text-[#8A6420] transition-colors"
                  >
                    0865 586 210
                  </a>
                  <p className="text-[11px] leading-relaxed text-[#7B5B46]">
                    Hỗ trợ kiểm tra đơn hàng, tư vấn phong thủy và hướng dẫn bảo hành miễn phí.
                  </p>
                </div>
              </div>
            </aside>

            {/* ── Main Content Area ── */}
            <article className="lg:col-span-8 bg-[#FBFAF6] border border-[rgba(63,23,19,0.22)] p-6 sm:p-10 lg:p-12 shadow-sm">
              <header className="border-b border-[rgba(63,23,19,0.15)] pb-6 mb-8">
                <span className="text-[14px] uppercase tracking-[0.08em] text-[#8A6420] font-semibold block mb-1">
                  Chính sách &amp; Dịch vụ khách hàng
                </span>
                <h1 className="font-serif text-[clamp(1.875rem,2.5vw+1rem,2.5rem)] font-semibold text-[#3F1713] leading-tight">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-[16px] sm:text-[17px] text-[#7B5B46] mt-2 font-light leading-[1.6]">
                    {subtitle}
                  </p>
                )}
              </header>

              {/* Dynamic Child Content */}
              <div className="space-y-6 text-[17px] sm:text-[18px] text-[#3A3830] leading-[1.65]">
                {children}
              </div>

              {/* Contact Box at Bottom */}
              <div className="mt-12 p-6 border border-[#D9B672]/40 bg-[#F5EBD7] flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#5B2420] text-[#D9B672] flex items-center justify-center shrink-0">
                    <PhoneCall className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-serif text-[20px] sm:text-[22px] font-semibold text-[#3F1713]">Cần hỗ trợ thêm?</h4>
                    <p className="text-[15px] text-[#7B5B46]">Tư vấn viên kim hoàn của PTrangSuc sẵn sàng giải đáp mọi thắc mắc của bạn.</p>
                  </div>
                </div>
                <a
                  href="tel:0865586210"
                  className="px-5 py-2.5 bg-[#5B2420] text-[#F4E9D2] text-[16px] font-semibold hover:bg-[#431913] transition-colors whitespace-nowrap"
                >
                  Gọi hotline 0865 586 210 (Hỗ trợ 24/7)
                </a>
              </div>
            </article>

          </div>
        </div>
      </main>

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={(user) => {
          setCurrentUser(user);
          try { localStorage.setItem('pts_user', JSON.stringify(user)); } catch {}
        }}
      />

      {/* Footer */}
      <Footer />
    </div>
  );
}
