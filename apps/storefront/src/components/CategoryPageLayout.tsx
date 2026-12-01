'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { AuthModal } from '@/components/AuthModal';
import { ProductDetailModal } from '@/components/ProductDetailModal';
import { Product, formatPrice } from '@/lib/products';
import { ShoppingBag, Star, Heart } from 'lucide-react';

interface CategoryPageLayoutProps {
  title: string;
  subtitle: string;
  description: string;
  products: Product[];
  accentColor?: string;
  icon?: React.ReactNode;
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

export function CategoryPageLayout({
  title,
  subtitle,
  description,
  products,
  accentColor = '#D9B672',
  icon,
}: CategoryPageLayoutProps) {
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [wishlist, setWishlist] = useState<string[]>([]);

  React.useEffect(() => {
    const savedUser = readJsonStorage<any>('pts_user');
    if (savedUser) setCurrentUser(savedUser);
    const savedCart = readJsonStorage<any[]>('pts_cart');
    if (savedCart) setCartItems(savedCart);
  }, []);

  const handleAuthSuccess = (user: any) => {
    setCurrentUser(user);
    try { localStorage.setItem('pts_user', JSON.stringify(user)); } catch {}
  };

  const handleLogout = () => {
    setCurrentUser(null);
    try { localStorage.removeItem('pts_user'); } catch {}
  };

  const handleAddToCart = (product: Product) => {
    const maxStock = Number((product as any).availableQuantity);
    setCartItems((prev) => {
      const existing = prev.find((i) => i.id === product.id || i.productId === product.id);
      if (existing) {
        const nextQty = Number(existing.quantity || 0) + 1;
        if (Number.isFinite(maxStock) && maxStock >= 0 && nextQty > maxStock) {
          alert(`Số lượng vượt quá tồn kho hiện có! Sản phẩm "${product.name}" chỉ còn ${maxStock} sản phẩm.`);
          return prev;
        }
      }
      const updated = existing
        ? prev.map((i) =>
            (i.id === product.id || i.productId === product.id)
              ? { ...i, quantity: Number(i.quantity || 0) + 1, availableQuantity: Number.isFinite(maxStock) ? maxStock : i.availableQuantity }
              : i
          )
        : [
            ...prev,
            {
              ...product,
              productId: product.id,
              productName: product.name,
              unitPrice: product.basePrice,
              quantity: 1,
              availableQuantity: Number.isFinite(maxStock) ? maxStock : undefined,
              imageUrl: product.images[0],
            },
          ];
      try { localStorage.setItem('pts_cart', JSON.stringify(updated)); } catch {}
      return updated;
    });
    setIsCartOpen(true);
  };

  const toggleWishlist = (id: string) => {
    setWishlist((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  const handleClearCart = () => {
    setCartItems([]);
    try { localStorage.removeItem('pts_cart'); } catch {}
  };

  const cartCount = cartItems.reduce((s, i) => s + i.quantity, 0);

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
      <section className="bg-[#34372D] text-[#FBFAF6] py-12 px-4">
        <div className="max-w-7xl mx-auto">
          {/* Breadcrumb */}
          <nav className="text-[15px] text-[#B69A68] mb-6 flex items-center gap-2">
            <Link href="/" className="hover:underline">Trang chủ</Link>
            <span>/</span>
            <span className="text-[#FBFAF6] font-medium">{title}</span>
          </nav>

          <div className="flex items-start gap-6">
            {icon && (
              <div className="text-[#B69A68] opacity-90 hidden sm:block mt-1">
                {icon}
              </div>
            )}
            <div>
              <p className="text-[14px] uppercase tracking-[0.1em] text-[#B69A68] mb-2 font-semibold">{subtitle}</p>
              <h1 className="font-serif text-[clamp(1.875rem,2.5vw+1rem,2.5rem)] font-bold text-[#FBFAF6] mb-3">{title}</h1>
              <p className="text-[16px] sm:text-[17px] text-[#DED9CC] max-w-xl font-light leading-[1.6]">{description}</p>
            </div>
          </div>

          {/* Divider */}
          <div className="mt-8 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#B69A68]/30" />
            <div className="w-1.5 h-1.5 bg-[#B69A68] rotate-45" />
            <div className="h-px w-16 bg-[#B69A68]/30" />
          </div>
        </div>
      </section>

      {/* Products Grid */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-10">
        {products.length === 0 ? (
          <div className="text-center py-24 text-[#7B5B46]">
            <ShoppingBag className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-serif">Chưa có sản phẩm trong danh mục này</p>
            <p className="text-sm mt-2">Vui lòng quay lại sau hoặc khám phá danh mục khác</p>
            <Link href="/" className="inline-block mt-6 px-8 py-3 bg-[#3A1512] text-[#F1E6D0] text-sm font-semibold hover:bg-[#5B2420] transition-colors">
              Về trang chủ
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-[#7B5B46]">
                Hiển thị <span className="font-semibold text-[#3F1713]">{products.length}</span> sản phẩm
              </p>
              <select className="text-sm border border-[#D9B672]/40 bg-transparent px-3 py-1.5 text-[#3F1713] focus:outline-none focus:border-[#D9B672]">
                <option>Sắp xếp: Nổi bật</option>
                <option>Giá tăng dần</option>
                <option>Giá giảm dần</option>
                <option>Mới nhất</option>
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-5">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="group relative flex h-full flex-col border border-[#D9B672]/20 bg-white transition-all duration-300 hover:border-[#D9B672]/60 hover:shadow-lg cursor-pointer"
                >
                  {/* Wishlist */}
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleWishlist(product.id); }}
                    className="absolute top-1.5 right-1.5 sm:top-3 sm:right-3 z-10 p-1 sm:p-1.5 bg-white/80 hover:bg-white transition-colors"
                  >
                    <Heart
                      className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${wishlist.includes(product.id) ? 'fill-red-500 text-red-500' : 'text-[#7B5B46]'}`}
                    />
                  </button>

                  {/* Featured Badge */}
                  {product.isFeatured && (
                    <div className="absolute top-1.5 left-1.5 sm:top-3 sm:left-3 z-10 bg-[#D9B672] text-[#3A1512] text-[9px] sm:text-[13px] font-bold px-1.5 sm:px-2.5 py-0.5 tracking-wider uppercase">
                      Nổi bật
                    </div>
                  )}

                  {/* Image */}
                  <Link
                    href={`/san-pham/${product.slug}`}
                    className="block aspect-[4/3] sm:aspect-square overflow-hidden bg-[#F3F0E8]"
                  >
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.jpg'; }}
                    />
                  </Link>

                  {/* Info */}
                  <div className="flex flex-1 flex-col p-1.5 sm:p-3">
                    <p className="text-[9.5px] sm:text-[14px] text-[#B69A68] font-semibold uppercase tracking-[0.06em] sm:tracking-[0.08em] mb-0.5 sm:mb-1 truncate">{product.material.split(',')[0]}</p>
                    <Link
                      href={`/san-pham/${product.slug}`}
                      className="mb-1 sm:mb-2 block min-h-[2.4em] line-clamp-2 font-serif text-[12px] sm:text-[20px] font-bold leading-snug text-[#292820] transition-colors hover:text-[#56624A]"
                    >
                      {product.name}
                    </Link>

                    {/* Rating placeholder */}
                    <div className="flex items-center gap-0.5 sm:gap-1 mb-1.5 sm:mb-3">
                      {[1,2,3,4,5].map((s) => (
                        <Star key={s} className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-[#D9B672] text-[#D9B672]" />
                      ))}
                      <span className="text-[10px] sm:text-[14px] text-[#7B5B46] ml-0.5 sm:ml-1">(12)</span>
                    </div>

                    <div className="mt-auto">
                      <span className="hidden sm:block mb-1 text-[9px] uppercase tracking-wider text-[#7B5B46]">Giá niêm yết</span>
                      <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                        <span className="shrink-0 whitespace-nowrap font-bold text-[#3A1512] text-[12.5px] sm:text-[19px]">{formatPrice(product.basePrice)}</span>
                        <button
                          onClick={() => handleAddToCart(product)}
                          className="flex h-7 w-7 sm:h-11 sm:w-11 shrink-0 items-center justify-center bg-[#3A1512] text-[#F1E6D0] hover:bg-[#5B2420] transition-colors cursor-pointer"
                          title="Thêm vào giỏ"
                          aria-label="Thêm vào giỏ"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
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
        onClearCart={handleClearCart}
      />

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          isOpen={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={() => { handleAddToCart(selectedProduct); setSelectedProduct(null); }}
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
