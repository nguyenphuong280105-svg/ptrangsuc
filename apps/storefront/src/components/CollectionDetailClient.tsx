'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductCard } from '@/components/ProductCard';
import { CartDrawer } from '@/components/CartDrawer';
import { ProductDetailModal } from '@/components/ProductDetailModal';
import { AuthModal } from '@/components/AuthModal';
import { Product } from '@/lib/products';
import { formatVND } from '@ptrangsuc/shared-types';
import { Filter, RotateCcw, Sparkles, Award, ShieldCheck, ArrowLeft, Heart, Gem, Gift } from 'lucide-react';

export interface CollectionConfig {
  slug: string;
  name: string;
  tagline: string;
  badge: string;
  description: string;
  accent: string;
  storySubtitle: string;
  storyTitle: string;
  storyParagraphs: string[];
  badges: { icon: string; text: string }[];
  heroArtType: 'moon' | 'gold' | 'jade' | 'gift';
}

interface CollectionDetailClientProps {
  collection: CollectionConfig;
  initialProducts: Product[];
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

export function CollectionDetailClient({ collection, initialProducts }: CollectionDetailClientProps) {
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [selectedProductForModal, setSelectedProductForModal] = useState<any | null>(null);

  // Filters state
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedMaterial, setSelectedMaterial] = useState<string>('all');
  const [selectedPriceRange, setSelectedPriceRange] = useState<string>('all');
  const [selectedSort, setSelectedSort] = useState<string>('featured');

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

  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    return initialProducts.filter((p) => {
      if (selectedCategory !== 'all') {
        const cat = (p.category || '').toLowerCase();
        if (selectedCategory === 'nhan' && cat !== 'nhan') return false;
        if (selectedCategory === 'daychuyen' && cat !== 'daychuyen' && !cat.includes('day-chuyen')) return false;
        if (selectedCategory === 'vongtay' && cat !== 'vongtay' && !cat.includes('vong-tay')) return false;
        if (selectedCategory === 'bongtai' && cat !== 'bongtai' && !cat.includes('bong-tai')) return false;
        if (selectedCategory === 'lactay' && cat !== 'lactay' && !cat.includes('lac-tay')) return false;
      }

      if (selectedMaterial !== 'all') {
        const mat = (p.material || '').toLowerCase();
        if (selectedMaterial === 'vang18k' && !mat.includes('18k')) return false;
        if (selectedMaterial === 'vang14k' && !mat.includes('14k') && !mat.includes('10k')) return false;
        if (selectedMaterial === 'vang24k' && !mat.includes('24k')) return false;
        if (selectedMaterial === 'bac925' && !mat.includes('bạc') && !mat.includes('bac')) return false;
        if (selectedMaterial === 'ngoc' && !mat.includes('ngọc') && !mat.includes('ngoc') && !mat.includes('phỉ thúy')) return false;
      }

      if (selectedPriceRange !== 'all') {
        const price = Number(p.basePrice) || 0;
        if (selectedPriceRange === 'under2m' && price >= 2000000) return false;
        if (selectedPriceRange === '2m-5m' && (price < 2000000 || price > 5000000)) return false;
        if (selectedPriceRange === '5m-10m' && (price < 5000000 || price > 1000000)) return false;
        if (selectedPriceRange === 'over10m' && price < 10000000) return false;
      }

      return true;
    }).sort((a, b) => {
      if (selectedSort === 'price-asc') return a.basePrice - b.basePrice;
      if (selectedSort === 'price-desc') return b.basePrice - a.basePrice;
      if (selectedSort === 'name-asc') return a.name.localeCompare(b.name, 'vi');
      return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
    });
  }, [initialProducts, selectedCategory, selectedMaterial, selectedPriceRange, selectedSort]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedMaterial('all');
    setSelectedPriceRange('all');
    setSelectedSort('featured');
  };

  const isFiltered =
    selectedCategory !== 'all' ||
    selectedMaterial !== 'all' ||
    selectedPriceRange !== 'all' ||
    selectedSort !== 'featured';

  const renderHeroSvg = () => {
    if (collection.heroArtType === 'gold') {
      return (
        <svg viewBox="0 0 400 400" className="w-full h-auto" aria-hidden="true">
          <defs>
            <radialGradient id="heroGoldGlow" cx=".5" cy=".5" r=".7">
              <stop offset="0%" stopColor="#FFF2B2" />
              <stop offset="45%" stopColor="#D4AF37" />
              <stop offset="100%" stopColor="#8C6D15" />
            </radialGradient>
            <radialGradient id="goldCorona" cx=".5" cy=".5" r=".5">
              <stop offset="0%" stopColor="#F9E29B" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#6E4D00" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="200" cy="200" r="170" fill="url(#goldCorona)" />
          <circle cx="200" cy="200" r="140" fill="url(#heroGoldGlow)" stroke="#F5D061" strokeWidth="4" />
          <circle cx="200" cy="200" r="158" fill="none" stroke="#D9B672" strokeOpacity=".55" strokeDasharray="4 6" strokeWidth="2" />
          {/* Ornate Royal Crown / Seal Motifs */}
          <path d="M140 240 L160 170 L200 210 L240 170 L260 240 Z" fill="#603813" stroke="#FFF" strokeWidth="2" />
          <circle cx="200" cy="180" r="10" fill="#FFF" />
          <circle cx="160" cy="170" r="7" fill="#FFF" />
          <circle cx="240" cy="170" r="7" fill="#FFF" />
          <circle cx="200" cy="200" r="60" fill="none" stroke="#603813" strokeWidth="3" strokeDasharray="6 4" />
        </svg>
      );
    }
    if (collection.heroArtType === 'jade') {
      return (
        <svg viewBox="0 0 400 400" className="w-full h-auto" aria-hidden="true">
          <defs>
            <radialGradient id="heroJadeGlow" cx=".4" cy=".35" r=".8">
              <stop offset="0%" stopColor="#8FE3BA" />
              <stop offset="50%" stopColor="#2E7D5B" />
              <stop offset="100%" stopColor="#103F2C" />
            </radialGradient>
          </defs>
          <circle cx="200" cy="200" r="165" fill="#1B4D3E" fillOpacity="0.3" />
          <circle cx="200" cy="200" r="145" fill="url(#heroJadeGlow)" stroke="#8FE3BA" strokeWidth="4" />
          <circle cx="200" cy="200" r="158" fill="none" stroke="#8FE3BA" strokeOpacity=".55" strokeDasharray="3 8" strokeWidth="2" />
          <circle cx="200" cy="200" r="45" fill="#103F2C" stroke="#A8D5B6" strokeWidth="3" />
          <rect x="186" y="186" width="28" height="28" fill="#F3F0E8" rx="2" />
          <path d="M200 245v60M192 270l-12 35M208 270l12 35" stroke="#B3302F" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    }
    if (collection.heroArtType === 'gift') {
      return (
        <svg viewBox="0 0 400 400" className="w-full h-auto" aria-hidden="true">
          <defs>
            <radialGradient id="heroGiftGlow" cx=".45" cy=".4" r=".75">
              <stop offset="0%" stopColor="#FF9B9B" />
              <stop offset="50%" stopColor="#B32B2B" />
              <stop offset="100%" stopColor="#520D0D" />
            </radialGradient>
          </defs>
          <circle cx="200" cy="200" r="165" fill="#661010" fillOpacity="0.3" />
          <circle cx="200" cy="200" r="145" fill="url(#heroGiftGlow)" stroke="#F5B2B2" strokeWidth="4" />
          <circle cx="200" cy="200" r="158" fill="none" stroke="#D9B672" strokeOpacity=".55" strokeDasharray="3 8" strokeWidth="2" />
          {/* Gift ribbon bow */}
          <rect x="150" y="160" width="100" height="90" rx="6" fill="#FBF4E2" stroke="#D9B672" strokeWidth="3" />
          <rect x="190" y="160" width="20" height="90" fill="#B32B2B" />
          <rect x="150" y="195" width="100" height="20" fill="#B32B2B" />
          <circle cx="200" cy="155" r="14" fill="#D9B672" />
        </svg>
      );
    }
    // Default Moon
    return (
      <svg viewBox="0 0 400 400" className="w-full h-auto" aria-hidden="true">
        <defs>
          <radialGradient id="heroMoonGrad" cx=".38" cy=".32" r=".85">
            <stop offset="0%" stopColor="#FFF9E6" />
            <stop offset="60%" stopColor="#E9D097" />
            <stop offset="100%" stopColor="#CFA85F" />
          </radialGradient>
          <linearGradient id="heroJadeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A8D5B6" />
            <stop offset="55%" stopColor="#4F8F6E" />
            <stop offset="100%" stopColor="#285C49" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="200" r="145" fill="url(#heroMoonGrad)" />
        <circle cx="200" cy="200" r="165" fill="none" stroke="#D9B672" strokeOpacity=".55" strokeDasharray="3 8" strokeWidth="2" />
        <circle cx="200" cy="212" r="35" fill="none" stroke="#C9A04F" strokeWidth="5" />
        <path fillRule="evenodd" fill="url(#heroJadeGrad)" d="M168 212a32 32 0 1 0 64 0a32 32 0 1 0-64 0ZM189 201h22v22h-22Z" />
        <rect x="189" y="201" width="22" height="22" fill="none" stroke="#C9A04F" strokeWidth="2" />
        <path d="M200 248v12M200 260v36M194 262l-8 32M206 262l8 32" stroke="#B3302F" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      </svg>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F0E8] text-[#292820]">
      <Header
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      {/* Hero Banner Section */}
      <section className="bg-gradient-to-b from-[#3A1512] via-[#2F110E] to-[#1F0B09] text-[#FBFAF6] py-12 sm:py-16 px-4 border-b border-[#D9B672]/30">
        <div className="max-w-7xl mx-auto">
          {/* Breadcrumb Navigation */}
          <nav className="text-[15px] sm:text-[16px] text-[#B69A68] mb-8 flex items-center gap-2 flex-wrap">
            <Link href="/" className="hover:underline hover:text-[#D9B672] transition-colors">
              Trang chủ
            </Link>
            <span className="text-[#8A6420]">›</span>
            <Link href="/bo-suu-tap" className="hover:underline hover:text-[#D9B672] transition-colors">
              Bộ sưu tập
            </Link>
            <span className="text-[#8A6420]">›</span>
            <span className="text-[#FBFAF6] font-semibold">{collection.name}</span>
          </nav>

          {/* Hero Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Illustration Column */}
            <div className="lg:col-span-5 order-1 flex justify-center">
              <div className="relative w-full max-w-[280px] sm:max-w-[340px] p-6 rounded-full bg-[#3F1714]/40 border border-[#D9B672]/30 shadow-2xl backdrop-blur-sm">
                {renderHeroSvg()}
              </div>
            </div>

            {/* Intro Text Column */}
            <div className="lg:col-span-7 order-2 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D9B672]/20 border border-[#D9B672]/40 text-[#EBCB8B] text-xs uppercase tracking-widest font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-[#EBCB8B]" />
                <span>{collection.tagline}</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-bold text-[#FBF4E2] leading-tight">
                {collection.name}
              </h1>

              <p className="text-[16px] sm:text-[18px] text-[#E0D5C1] font-light leading-relaxed max-w-2xl">
                {collection.description}
              </p>

              {/* Value Badges */}
              <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-[#D9B672]/20 text-xs sm:text-sm">
                <div className="flex items-center gap-2 text-[#DED9CC]">
                  <Award className="w-4 h-4 text-[#D9B672] shrink-0" />
                  <span>{collection.badges[0]?.text || 'Chế tác thủ công'}</span>
                </div>
                <div className="flex items-center gap-2 text-[#DED9CC]">
                  <ShieldCheck className="w-4 h-4 text-[#D9B672] shrink-0" />
                  <span>{collection.badges[1]?.text || 'Bảo hành 12 tháng'}</span>
                </div>
                <div className="flex items-center gap-2 text-[#DED9CC]">
                  <Sparkles className="w-4 h-4 text-[#D9B672] shrink-0" />
                  <span>{collection.badges[2]?.text || 'Giới hạn số lượng'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area: Story + Filters + Products */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Story Section */}
        <section className="bg-[#FAF6EE] border border-[#D9B672]/40 p-6 sm:p-10 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pb-6 border-b border-[#D9B672]/25">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] text-[#8A6420] font-semibold block mb-1">
                {collection.storySubtitle || 'Di Sản & Cảm Hứng Nghệ Thuật'}
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3F1713]">
                {collection.storyTitle || 'Câu chuyện bộ sưu tập'}
              </h2>
            </div>
            <Link
              href="/bo-suu-tap"
              className="inline-flex items-center gap-2 text-[#8A6420] hover:text-[#5B2420] text-sm sm:text-base font-semibold hover:underline group self-start"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              <span>← Xem tất cả bộ sưu tập</span>
            </Link>
          </div>

          <div className="mt-6 space-y-4 text-[15px] sm:text-[17px] text-[#554238] font-light leading-relaxed">
            {collection.storyParagraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </section>

        {/* Filters and Sorting Bar */}
        <section className="bg-[#EFE4CE] border border-[rgba(63,23,19,0.22)] p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3 border-b border-[rgba(63,23,19,0.15)] pb-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#8A6420]" />
              <span className="font-semibold text-sm sm:text-base text-[#3F1713]">
                Bộ lọc tìm kiếm trang sức
              </span>
            </div>
            <span className="text-xs sm:text-sm text-[#70584B]">
              Hiển thị <strong className="text-[#3F1713] font-bold">{filteredProducts.length}</strong> / {initialProducts.length} tác phẩm
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div>
              <label htmlFor="filter-cat" className="block text-xs font-semibold text-[#5B473B] mb-1">
                Loại sản phẩm
              </label>
              <select
                id="filter-cat"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-[#FAF6EE] border border-[#CBB892] px-3 py-2 text-sm text-[#292820] focus:outline-none focus:border-[#8A6420]"
              >
                <option value="all">Tất cả danh mục</option>
                <option value="nhan">Nhẫn</option>
                <option value="daychuyen">Dây chuyền</option>
                <option value="vongtay">Vòng tay</option>
                <option value="bongtai">Bông tai</option>
                <option value="lactay">Lắc tay</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-mat" className="block text-xs font-semibold text-[#5B473B] mb-1">
                Chất liệu chính
              </label>
              <select
                id="filter-mat"
                value={selectedMaterial}
                onChange={(e) => setSelectedMaterial(e.target.value)}
                className="w-full bg-[#FAF6EE] border border-[#CBB892] px-3 py-2 text-sm text-[#292820] focus:outline-none focus:border-[#8A6420]"
              >
                <option value="all">Tất cả chất liệu</option>
                <option value="vang18k">Vàng 18K</option>
                <option value="vang14k">Vàng 14K</option>
                <option value="vang24k">Vàng 24K</option>
                <option value="bac925">Bạc 925</option>
                <option value="ngoc">Ngọc tự nhiên / Phỉ thúy</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-price" className="block text-xs font-semibold text-[#5B473B] mb-1">
                Mức ngân sách
              </label>
              <select
                id="filter-price"
                value={selectedPriceRange}
                onChange={(e) => setSelectedPriceRange(e.target.value)}
                className="w-full bg-[#FAF6EE] border border-[#CBB892] px-3 py-2 text-sm text-[#292820] focus:outline-none focus:border-[#8A6420]"
              >
                <option value="all">Mọi mức giá</option>
                <option value="under2m">Dưới 2.000.000 đ</option>
                <option value="2m-5m">2.000.000 đ – 5.000.000 đ</option>
                <option value="5m-10m">5.000.000 đ – 10.000.000 đ</option>
                <option value="over10m">Trên 10.000.000 đ</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-sort" className="block text-xs font-semibold text-[#5B473B] mb-1">
                Sắp xếp theo
              </label>
              <select
                id="filter-sort"
                value={selectedSort}
                onChange={(e) => setSelectedSort(e.target.value)}
                className="w-full bg-[#FAF6EE] border border-[#CBB892] px-3 py-2 text-sm text-[#292820] focus:outline-none focus:border-[#8A6420]"
              >
                <option value="featured">Nổi bật nhất</option>
                <option value="price-asc">Giá: Thấp đến cao</option>
                <option value="price-desc">Giá: Cao đến thấp</option>
                <option value="name-asc">Tên: A đến Z</option>
              </select>
            </div>
          </div>

          {isFiltered && (
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs text-[#8A6420] hover:text-[#5B2420] underline font-medium"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Đặt lại tất cả bộ lọc</span>
              </button>
            </div>
          )}
        </section>

        {/* Product Grid */}
        <section aria-label={`Danh sách sản phẩm ${collection.name}`}>
          {filteredProducts.length === 0 ? (
            <div className="bg-[#FAF6EE] border border-[#D9B672]/30 p-12 text-center space-y-4">
              <p className="font-serif text-xl text-[#3F1713]">
                Không tìm thấy sản phẩm phù hợp với bộ lọc hiện tại.
              </p>
              <p className="text-sm text-[#70584B]">
                Vui lòng thử nới lỏng các tiêu chí lọc để xem thêm các thiết kế khác trong bộ sưu tập.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-block px-5 py-2.5 bg-[#4A1512] text-[#F9E8B2] hover:bg-[#5B2420] text-sm font-semibold transition-colors"
              >
                Xem toàn bộ sản phẩm
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-6">
              {filteredProducts.map((product) => (
                <div key={product.id} className="h-full flex flex-col">
                  <ProductCard
                    product={product as any}
                    onAddToCart={(item) => {
                      handleAddToCart(item);
                      setIsCartOpen(true);
                    }}
                    onSelectProduct={(p) => setSelectedProductForModal(p)}
                  />
                </div>
              ))}
            </div>
          )}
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

      {/* Product Detail Modal */}
      {selectedProductForModal && (
        <ProductDetailModal
          product={selectedProductForModal}
          isOpen={!!selectedProductForModal}
          onClose={() => setSelectedProductForModal(null)}
          onOpenSizeGuide={() => {}}
          onAddToCart={(item) => {
            handleAddToCart(item);
            setIsCartOpen(true);
          }}
        />
      )}

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
