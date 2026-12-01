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
import { Filter, RotateCcw, Sparkles, Award, ShieldCheck, ArrowLeft } from 'lucide-react';

interface NguyetQuangCollectionClientProps {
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

export function NguyetQuangCollectionClient({ initialProducts }: NguyetQuangCollectionClientProps) {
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

  // Load user session and cart from localStorage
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
      // Category filter
      if (selectedCategory !== 'all') {
        const cat = (p.category || '').toLowerCase();
        if (selectedCategory === 'nhan' && cat !== 'nhan') return false;
        if (selectedCategory === 'daychuyen' && cat !== 'daychuyen' && !cat.includes('day-chuyen')) return false;
        if (selectedCategory === 'vongtay' && cat !== 'vongtay' && !cat.includes('vong-tay')) return false;
        if (selectedCategory === 'bongtai' && cat !== 'bongtai' && !cat.includes('bong-tai')) return false;
        if (selectedCategory === 'lactay' && cat !== 'lactay' && !cat.includes('lac-tay')) return false;
      }

      // Material filter
      if (selectedMaterial !== 'all') {
        const mat = (p.material || '').toLowerCase();
        if (selectedMaterial === 'vang18k' && !mat.includes('18k')) return false;
        if (selectedMaterial === 'vang14k' && !mat.includes('14k') && !mat.includes('10k')) return false;
        if (selectedMaterial === 'bac925' && !mat.includes('bạc') && !mat.includes('925')) return false;
        if (selectedMaterial === 'ngocbich' && !mat.includes('ngọc') && !mat.includes('phỉ thúy')) return false;
        if (
          selectedMaterial === 'daquy' &&
          !mat.includes('ruby') &&
          !mat.includes('sapphire') &&
          !mat.includes('thạch anh') &&
          !mat.includes('hổ phách')
        ) {
          return false;
        }
      }

      // Price range filter
      if (selectedPriceRange !== 'all') {
        const price = Number(p.basePrice || 0);
        if (selectedPriceRange === 'under2m' && price >= 2000000) return false;
        if (selectedPriceRange === '2m-5m' && (price < 2000000 || price > 5000000)) return false;
        if (selectedPriceRange === '5m-10m' && (price < 5000000 || price > 10000000)) return false;
        if (selectedPriceRange === 'above10m' && price <= 10000000) return false;
      }

      return true;
    }).sort((a, b) => {
      if (selectedSort === 'price-asc') return a.basePrice - b.basePrice;
      if (selectedSort === 'price-desc') return b.basePrice - a.basePrice;
      if (selectedSort === 'newest') return (b.id || '').localeCompare(a.id || '');
      // Default: featured
      return Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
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

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F0E8] text-[#292820]">
      {/* Header */}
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
            <span className="text-[#FBFAF6] font-semibold">Nguyệt Quang</span>
          </nav>

          {/* Hero Grid: Stacks on mobile with Illustration First */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Moon Artwork Column (First on mobile, 5 cols on desktop) */}
            <div className="lg:col-span-5 order-1 flex justify-center">
              <div className="relative w-full max-w-[280px] sm:max-w-[340px] p-6 rounded-full bg-[#3F1714]/40 border border-[#D9B672]/30 shadow-2xl backdrop-blur-sm">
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
                  <circle
                    cx="200"
                    cy="200"
                    r="165"
                    fill="none"
                    stroke="#D9B672"
                    strokeOpacity=".55"
                    strokeDasharray="3 8"
                    strokeWidth="2"
                  />
                  <circle cx="200" cy="212" r="35" fill="none" stroke="#C9A04F" strokeWidth="5" />
                  <path fillRule="evenodd" fill="url(#heroJadeGrad)" d="M168 212a32 32 0 1 0 64 0a32 32 0 1 0-64 0ZM189 201h22v22h-22Z" />
                  <rect x="189" y="201" width="22" height="22" fill="none" stroke="#C9A04F" strokeWidth="2" />
                  <path
                    d="M200 248v12M200 260v36M194 262l-8 32M206 262l8 32"
                    stroke="#B3302F"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
              </div>
            </div>

            {/* Intro Text Column (Second on mobile, 7 cols on desktop) */}
            <div className="lg:col-span-7 order-2 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D9B672]/20 border border-[#D9B672]/40 text-[#EBCB8B] text-xs uppercase tracking-widest font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-[#EBCB8B]" />
                <span>Chủ Đề Tiêu Biểu · Tuyệt Tác Kim Hoàn</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-bold text-[#FBF4E2] leading-tight">
                Bộ sưu tập Nguyệt Quang
              </h1>

              <p className="text-[16px] sm:text-[18px] text-[#E0D5C1] font-light leading-relaxed max-w-2xl">
                Lấy cảm hứng từ vầng trăng rằm thanh tịnh và bích ngọc tròn lỗ vuông. Dáng gọn, từng chi tiết
                vàng 18K được bo tròn mượt mà, sẵn sàng đồng hành từ công sở thường nhật đến tiệc tối trang trọng.
              </p>

              {/* Value Badges */}
              <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-[#D9B672]/20 text-xs sm:text-sm">
                <div className="flex items-center gap-2 text-[#DED9CC]">
                  <Award className="w-4 h-4 text-[#D9B672] shrink-0" />
                  <span>Vàng 18K & Ngọc phỉ thúy</span>
                </div>
                <div className="flex items-center gap-2 text-[#DED9CC]">
                  <ShieldCheck className="w-4 h-4 text-[#D9B672] shrink-0" />
                  <span>Bảo hành 12 tháng toàn diện</span>
                </div>
                <div className="flex items-center gap-2 text-[#DED9CC]">
                  <Sparkles className="w-4 h-4 text-[#D9B672] shrink-0" />
                  <span>Chế tác thủ công giới hạn</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area: Story + Filters + Products */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Story Section: "Câu chuyện bộ sưu tập" */}
        <section className="bg-[#FAF6EE] border border-[#D9B672]/40 p-6 sm:p-10 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pb-6 border-b border-[#D9B672]/25">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] text-[#8A6420] font-semibold block mb-1">
                Di Sản & Cảm Hứng Nghệ Thuật
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3F1713]">
                Câu chuyện bộ sưu tập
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
            <p>
              Khởi nguồn từ vẻ đẹp vĩnh cửu của ánh trăng rằm cổ điển, bộ sưu tập Nguyệt Quang tái hiện sự hòa quyện giữa
              sắc vàng 18K ấm áp và độ bóng mượt của ngọc bích thiên nhiên. Mỗi chế tác là một nốt trầm lắng đọng giữa nhịp
              sống đương đại, lưu giữ trọn vẹn nét quý phái và cốt cách thanh tao của người phụ nữ Á Đông.
            </p>
            <p>
              Từng viên ngọc bích phỉ thúy và ruby giọt lệ được các nghệ nhân kim hoàn Hà Đông tỉ mỉ tuyển chọn qua 12 tiêu
              chí nghiêm ngặt về độ trong, sắc diện và vân ngọc. Đường viền và vành trong của trang sức được mài vát thủ công
              đạt chuẩn công thái học, đem lại cảm giác êm ái, vừa vặn tuyệt đối khi đeo suốt ngày dài.
            </p>
            <p>
              Dù là chiếc nhẫn ruby điểm xuyết nơi bàn tay ký kết hợp đồng, hay chuỗi dây chuyền ngọc bích tỏa sáng trong buổi
              dạ tiệc thượng lưu, Nguyệt Quang không đơn thuần là trang sức — đó là tuyên ngôn thầm lặng về khí chất, sự tự tin
              và nguồn năng lượng bình an tròn đầy.
            </p>
          </div>
        </section>

        {/* Filters and Sorting Control Bar */}
        <section className="bg-[#EFE4CE] border border-[rgba(63,23,19,0.22)] p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3 border-b border-[rgba(63,23,19,0.15)] pb-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#8A6420]" />
              <span className="font-semibold text-sm sm:text-base text-[#3F1713]">
                Bộ lọc tìm kiếm trang sức
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs sm:text-sm text-[#7B5B46]">
                Hiển thị <b className="text-[#3F1713]">{filteredProducts.length}</b> / {initialProducts.length} sản phẩm
              </span>
              {isFiltered && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs text-[#8E2A24] hover:underline font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Đặt lại bộ lọc</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter Dropdowns Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm">
            {/* 1. Loại trang sức */}
            <div className="space-y-1">
              <label htmlFor="filter-category" className="block text-[#7B5B46] font-medium">
                Loại trang sức:
              </label>
              <select
                id="filter-category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-[#FAF6EE] border border-[rgba(63,23,19,0.25)] text-[#3F1713] px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-[#8A6420]"
              >
                <option value="all">Tất cả loại trang sức</option>
                <option value="nhan">Nhẫn (Rings)</option>
                <option value="daychuyen">Dây chuyền & Vòng cổ</option>
                <option value="vongtay">Vòng tay & Bangle</option>
                <option value="bongtai">Bông tai đính ngọc</option>
                <option value="lactay">Lắc tay charm</option>
              </select>
            </div>

            {/* 2. Chất liệu */}
            <div className="space-y-1">
              <label htmlFor="filter-material" className="block text-[#7B5B46] font-medium">
                Chất liệu chế tác:
              </label>
              <select
                id="filter-material"
                value={selectedMaterial}
                onChange={(e) => setSelectedMaterial(e.target.value)}
                className="w-full bg-[#FAF6EE] border border-[rgba(63,23,19,0.25)] text-[#3F1713] px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-[#8A6420]"
              >
                <option value="all">Tất cả chất liệu</option>
                <option value="vang18k">Vàng 18K Hoàng Gia</option>
                <option value="vang14k">Vàng 14K / 10K</option>
                <option value="bac925">Bạc 925 Xi Bạch Kim</option>
                <option value="ngocbich">Ngọc Bích & Phỉ Thúy Tự Nhiên</option>
                <option value="daquy">Đá quý (Ruby, Sapphire, Thạch anh)</option>
              </select>
            </div>

            {/* 3. Khoảng giá */}
            <div className="space-y-1">
              <label htmlFor="filter-price" className="block text-[#7B5B46] font-medium">
                Khoảng giá:
              </label>
              <select
                id="filter-price"
                value={selectedPriceRange}
                onChange={(e) => setSelectedPriceRange(e.target.value)}
                className="w-full bg-[#FAF6EE] border border-[rgba(63,23,19,0.25)] text-[#3F1713] px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-[#8A6420]"
              >
                <option value="all">Tất cả khoảng giá</option>
                <option value="under2m">Dưới 2.000.000 ₫</option>
                <option value="2m-5m">Từ 2.000.000 ₫ - 5.000.000 ₫</option>
                <option value="5m-10m">Từ 5.000.000 ₫ - 10.000.000 ₫</option>
                <option value="above10m">Trên 10.000.000 ₫</option>
              </select>
            </div>

            {/* 4. Sắp xếp */}
            <div className="space-y-1">
              <label htmlFor="filter-sort" className="block text-[#7B5B46] font-medium">
                Sắp xếp theo:
              </label>
              <select
                id="filter-sort"
                value={selectedSort}
                onChange={(e) => setSelectedSort(e.target.value)}
                className="w-full bg-[#FAF6EE] border border-[rgba(63,23,19,0.25)] text-[#3F1713] px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-[#8A6420]"
              >
                <option value="featured">Phù hợp nhất (Nổi bật)</option>
                <option value="price-asc">Giá thấp đến cao</option>
                <option value="price-desc">Giá cao đến thấp</option>
                <option value="newest">Mới nhất</option>
              </select>
            </div>
          </div>
        </section>

        {/* Product Grid Area */}
        <section>
          {filteredProducts.length === 0 ? (
            <div className="text-center py-20 px-4 bg-[#FAF6EE] border border-[rgba(63,23,19,0.22)] space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#EADBBE] flex items-center justify-center text-[#8A6420]">
                <Filter className="w-8 h-8 opacity-60" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#3F1713]">
                Không tìm thấy sản phẩm phù hợp
              </h3>
              <p className="text-sm sm:text-base text-[#7B5B46] max-w-md mx-auto leading-relaxed">
                Rất tiếc, hiện không có sản phẩm nào trong Bộ sưu tập Nguyệt Quang khớp với bộ lọc bạn đã chọn.
                Vui lòng thử điều chỉnh lại mức giá hoặc chất liệu.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#5B2420] text-[#F4E9D2] hover:bg-[#3F1713] text-sm font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Đặt lại tất cả bộ lọc</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-6">
              {filteredProducts.map((prod) => (
                <ProductCard
                  key={prod.id}
                  product={prod}
                  onAddToCart={handleAddToCart}
                  onSelectProduct={(p) => setSelectedProductForModal(p)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Cart Drawer */}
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

      {/* Product Detail Modal */}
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

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      {/* Footer */}
      <Footer />
    </div>
  );
}
