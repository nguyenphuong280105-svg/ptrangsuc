'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductCard } from '@/components/ProductCard';
import { CartDrawer } from '@/components/CartDrawer';
import { ProductDetailModal } from '@/components/ProductDetailModal';
import { AuthModal } from '@/components/AuthModal';
import { Product } from '@/lib/products';
import { Sparkles, ArrowRight, Gem } from 'lucide-react';

interface CollectionsListingClientProps {
  featuredProducts: Product[];
}

function readJsonStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function CollectionsListingClient({ featuredProducts }: CollectionsListingClientProps) {
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [selectedProductForModal, setSelectedProductForModal] = useState<any | null>(null);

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
  };

  const cartCount = cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);

  const collections = [
    {
      id: 'nguyet-quang',
      title: 'Bộ sưu tập Nguyệt Quang',
      tagline: 'Chủ Đề Tiêu Biểu',
      description:
        'Lấy cảm hứng từ vầng trăng rằm thanh tịnh và bích ngọc tròn lỗ vuông. Dáng gọn, từng chi tiết vàng 18K được bo tròn mượt mà, sẵn sàng đồng hành từ công sở thường nhật đến tiệc tối trang trọng.',
      link: '/bo-suu-tap/nguyet-quang',
      badge: 'Nổi bật nhất · 10 tác phẩm',
      highlight: true,
      artType: 'moon',
    },
    {
      id: 'hoang-kim',
      title: 'Bộ sưu tập Hoàng Kim',
      tagline: 'Vàng 18K & 24K Quý Tộc',
      description:
        'Vẻ đẹp quyền quý, rực rỡ của vàng nguyên chất và vàng 18K được chạm khắc hoa cúc, phụng hoàng tinh tế bởi bàn tay nghệ nhân lâu năm.',
      link: '/bo-suu-tap/hoang-kim',
      badge: '10 tác phẩm · Vàng 18K & 24K',
      highlight: false,
      artType: 'gold',
    },
    {
      id: 'bich-ngoc',
      title: 'Bộ sưu tập Bích Ngọc Phỉ Thúy',
      tagline: 'Ngọc Bích Tự Nhiên',
      description:
        'Tinh tuyển từ ngọc phỉ thúy nguyên khối mài bóng thủ công, xanh thẫm thuần khiết đem đến sinh khí dồi dào và tâm an tĩnh lặng.',
      link: '/bo-suu-tap/bich-ngoc',
      badge: '10 tác phẩm · Ngọc Bích Tự Nhiên',
      highlight: false,
      artType: 'jade',
    },
    {
      id: 'hy-lac',
      title: 'Bộ sưu tập Hỷ Lạc & Quà Tặng',
      tagline: 'Bộ Quà & Trang Sức Đôi',
      description:
        'Những set quà tặng trang sức sang trọng đi kèm hộp nhung và thiệp viết tay, lựa chọn hoàn hảo cho ngày kỷ niệm và dịp sum vầy.',
      link: '/bo-suu-tap/hy-lac',
      badge: '10 tác phẩm · Kèm Hộp Quà',
      highlight: false,
      artType: 'gift',
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F0E8] text-[#292820]">
      <Header
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      {/* Page Hero Banner */}
      <section className="bg-[#34372D] text-[#FBFAF6] py-12 px-4 border-b border-[#D9B672]/30">
        <div className="max-w-7xl mx-auto">
          <nav className="text-[15px] sm:text-[16px] text-[#B69A68] mb-6 flex items-center gap-2">
            <Link href="/" className="hover:underline hover:text-[#D9B672] transition-colors">
              Trang chủ
            </Link>
            <span>›</span>
            <span className="text-[#FBFAF6] font-semibold">Bộ sưu tập</span>
          </nav>

          <div className="max-w-3xl space-y-3">
            <p className="text-xs uppercase tracking-[0.2em] text-[#B69A68] font-semibold">
              PTrangSuc · Tinh Hoa Kim Hoàn Thủ Công
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#FBFAF6]">
              Các Bộ Sưu Tập Trang Sức
            </h1>
            <p className="text-[16px] sm:text-[18px] text-[#DED9CC] font-light leading-relaxed">
              Mỗi bộ sưu tập tại PTrangSuc là một câu chuyện nghệ thuật riêng biệt, kết tinh từ vàng 18K,
              ngọc phỉ thúy và đá quý thiên nhiên, mang lại phong thái đỉnh cao cho người sở hữu.
            </p>
          </div>
        </div>
      </section>

      {/* Collections Grid */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        <section className="space-y-8">
          <div className="border-b border-[rgba(63,23,19,0.2)] pb-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3F1713]">
              Danh Sách Bộ Sưu Tập Nổi Bật
            </h2>
            <p className="text-sm text-[#7B5B46] mt-1">
              Khám phá các thiết kế theo chủ đề mùa trăng, phong thủy và phong cách sống
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {collections.map((col) => (
              <div
                key={col.id}
                className={`relative flex flex-col justify-between border transition-all duration-300 ${
                  col.highlight
                    ? 'bg-[#EFE4CE] border-[#8A6420] shadow-md ring-1 ring-[#8A6420]/30'
                    : 'bg-[#FAF6EE] border-[rgba(63,23,19,0.2)] hover:border-[#8A6420]'
                }`}
              >
                {col.highlight && (
                  <div className="absolute top-0 right-0 bg-[#5B2420] text-[#D9B672] text-xs font-bold px-3 py-1 uppercase tracking-wider">
                    Chủ đề tiêu biểu
                  </div>
                )}

                <div className="p-6 sm:p-8 space-y-4">
                  <div className="flex items-center gap-2 text-xs text-[#8A6420] font-semibold tracking-wider uppercase">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{col.tagline}</span>
                  </div>

                  <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#3F1713]">
                    {col.title}
                  </h3>

                  <p className="text-sm sm:text-base text-[#554238] font-light leading-relaxed">
                    {col.description}
                  </p>

                  <div className="inline-block px-2.5 py-1 bg-[#D9B672]/20 text-[#8A6420] text-xs font-medium border border-[#D9B672]/40">
                    {col.badge}
                  </div>
                </div>

                <div className="p-6 sm:p-8 pt-0 border-t border-[rgba(63,23,19,0.1)] mt-auto">
                  <Link
                    href={col.link}
                    className={`group inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold tracking-wide transition-all ${
                      col.highlight
                        ? 'bg-[#5B2420] hover:bg-[#3F1713] text-[#F4E9D2] hover:text-[#D9B672]'
                        : 'bg-transparent text-[#3F1713] hover:bg-[#5B2420] hover:text-[#F4E9D2] border border-[#5B2420]'
                    }`}
                  >
                    <span>Khám phá bộ sưu tập</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Featured Products Across Collections */}
        <section className="space-y-6">
          <div className="border-b border-[rgba(63,23,19,0.2)] pb-4 flex justify-between items-center">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3F1713]">
                Tác Phẩm Tiêu Biểu
              </h2>
              <p className="text-sm text-[#7B5B46] mt-1">
                Các mẫu trang sức được khách hàng yêu thích và săn đón nhiều nhất
              </p>
            </div>
            <Link
              href="/bo-suu-tap/nguyet-quang"
              className="text-sm font-semibold text-[#8A6420] hover:underline"
            >
              Xem Nguyệt Quang →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-6">
            {featuredProducts.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                onAddToCart={handleAddToCart}
                onSelectProduct={(p) => setSelectedProductForModal(p)}
              />
            ))}
          </div>
        </section>
      </main>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={(id, delta) => {
          setCartItems((prev) => {
            const updated = prev
              .map((i) => {
                if (i.id === id || i.productId === id) {
                  const nextQty = Number(i.quantity || 1) + delta;
                  return nextQty > 0 ? { ...i, quantity: nextQty } : null;
                }
                return i;
              })
              .filter(Boolean);
            try { localStorage.setItem('pts_cart', JSON.stringify(updated)); } catch {}
            return updated;
          });
        }}
        onRemoveItem={(id) => {
          setCartItems((prev) => {
            const updated = prev.filter((i) => i.id !== id && i.productId !== id);
            try { localStorage.setItem('pts_cart', JSON.stringify(updated)); } catch {}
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

      {selectedProductForModal && (
        <ProductDetailModal
          product={selectedProductForModal}
          isOpen={!!selectedProductForModal}
          onClose={() => setSelectedProductForModal(null)}
          onAddToCart={() => {
            handleAddToCart({
              productId: selectedProductForModal.id,
              productName: selectedProductForModal.name,
              unitPrice: selectedProductForModal.basePrice,
              quantity: 1,
              wristSizeMm: 160,
              beadSizeMm: 8,
              imageUrl: selectedProductForModal.images?.[0],
            });
            setSelectedProductForModal(null);
          }}
          onOpenSizeGuide={() => {}}
        />
      )}

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <Footer />
    </div>
  );
}
