'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { AuthModal } from '@/components/AuthModal';
import { Product, formatPrice, getCatalogProducts } from '@/lib/products';
import { getApiReviews, submitApiReview } from '@/lib/api';
import {
  Star, ShieldCheck, Truck, RotateCcw, Heart, Share2,
  Check, Sparkles, AlertCircle, ShoppingBag, Send,
} from 'lucide-react';

function readJsonStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = (params?.slug as string) || '';

  const [product, setProduct] = useState<Product | null>(null);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [wristSize, setWristSize] = useState(16); // 16cm
  const [beadSize, setBeadSize] = useState(8);   // 8mm
  const [quantity, setQuantity] = useState(1);
  const [stockWarning, setStockWarning] = useState('');
  const [isWishlist, setIsWishlist] = useState(false);
  const [activeTab, setActiveTab] = useState<'desc' | 'fengshui' | 'care' | 'reviews'>('desc');

  // Reviews state
  const [reviewsData, setReviewsData] = useState<{ reviews: any[]; averageRating: number; totalReviews: number }>({
    reviews: [],
    averageRating: 5.0,
    totalReviews: 0,
  });
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState('');

  // Cart & Auth state
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>([]);

  useEffect(() => {
    let active = true;

    const loadProduct = async () => {
      const savedUser = readJsonStorage<any>('pts_user');
      if (savedUser) setCurrentUser(savedUser);
      const savedCart = readJsonStorage<any[]>('pts_cart');
      if (savedCart) setCartItems(savedCart);

      const catalog = await getCatalogProducts();
      const found = catalog.find((p) => p.slug === slug) || null;
      if (!active) return;
      setProduct(found);
      setCatalogProducts(catalog);

      if (found) {
        getApiReviews(found.id)
          .then((data) => active && setReviewsData(data))
          .catch(() => {});
      }
    };

    loadProduct();
    return () => { active = false; };
  }, [slug]);

  if (!product) return null;

  const selectedVariant = product.variants?.find((variant: any) =>
    Number(variant.wristSizeMm) === wristSize * 10 && Number(variant.beadSizeMm) === beadSize
  ) || (product.variants?.length === 1 ? product.variants[0] : null);
  const availableQuantity = Number(selectedVariant?.availableQuantity ?? product.availableQuantity ?? 0);
  const isOutOfStock = (Boolean(product.variants?.length) && !selectedVariant) ||
    availableQuantity <= 0;
  const isLowStock = availableQuantity > 0 && availableQuantity <= 3;

  const handleAddToCart = (buyNow = false) => {
    if (isOutOfStock) {
      setStockWarning('Sản phẩm này hiện đã hết hàng.');
      return;
    }
    const itemKey = `${product.id}-${selectedVariant?.id || `${wristSize}-${beadSize}`}`;
    const existingItem = cartItems.find((i) => i.itemKey === itemKey);
    const currentInCart = Number(existingItem?.quantity || 0);
    if (currentInCart + quantity > availableQuantity) {
      setStockWarning(
        currentInCart > 0
          ? `Trong giỏ đã có ${currentInCart} sản phẩm. Kho chỉ còn tối đa ${availableQuantity} sản phẩm.`
          : `Số lượng vượt quá tồn kho! Kho chỉ còn ${availableQuantity} sản phẩm.`
      );
      return;
    }
    setStockWarning('');
    setCartItems((prev) => {
      const existing = prev.find((i) => i.itemKey === itemKey);
      const updated = existing
        ? prev.map((i) => i.itemKey === itemKey ? { ...i, quantity: i.quantity + quantity, availableQuantity } : i)
        : [
            ...prev,
            {
              itemKey,
              id: product.id,
              productId: product.id,
              variantId: selectedVariant?.id,
              variantSku: selectedVariant?.sku,
              name: product.name,
              productName: product.name,
              unitPrice: product.basePrice,
              quantity,
              availableQuantity,
              wristSizeMm: wristSize * 10,
              beadSizeMm: beadSize,
              imageUrl: product.images[0],
            },
          ];
      try { localStorage.setItem('pts_cart', JSON.stringify(updated)); } catch {}
      return updated;
    });

    if (buyNow) {
      router.push('/checkout');
    } else {
      setIsCartOpen(true);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setReviewSubmitting(true);
    try {
      await submitApiReview({
        productId: product.id,
        authorName: reviewName || currentUser?.fullName || 'Khách hàng ZENORA',
        rating: reviewRating,
        comment: reviewComment,
        userId: currentUser?.id,
      });
      setReviewSuccess('Cảm ơn bạn! Đánh giá đã được ghi nhận.');
      setReviewComment('');
      // Reload reviews
      const updated = await getApiReviews(product.id);
      setReviewsData(updated);
    } catch {}
    setReviewSubmitting(false);
  };

  const relatedProducts = catalogProducts.filter((p) => p.id !== product.id && (p.category === product.category || p.element === product.element)).slice(0, 4);

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F0E8] text-[#292820]">
      <Header
        cartCount={cartItems.reduce((s, i) => s + i.quantity, 0)}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={() => setCurrentUser(null)}
      />

      {/* Breadcrumb */}
      <div className="bg-[#FBFAF6] border-b border-[#DED9CC] py-3 px-4">
        <div className="max-w-7xl mx-auto text-xs text-[#777568] flex items-center gap-2">
          <Link href="/" className="hover:text-[#56624A]">Trang chủ</Link>
          <span>/</span>
          <Link href={`/${product.category}`} className="capitalize hover:text-[#56624A]">{product.category}</Link>
          <span>/</span>
          <span className="text-[#292820] font-medium truncate">{product.name}</span>
        </div>
      </div>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">

          {/* Left Column: Images */}
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-square bg-[#FBFAF6] border border-[#DED9CC] overflow-hidden relative">
              <img
                src={product.images[selectedImageIndex] || product.images[0]}
                alt={product.name}
                className="w-full h-full object-cover transition-all duration-300"
              />
              <div className="absolute top-4 left-4 bg-[#56624A] text-[#FBFAF6] text-[10px] font-bold px-3 py-1 uppercase tracking-wider">
                Mệnh {product.element}
              </div>
            </div>

            {product.images.length > 1 && (
              <div className="flex gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`w-20 h-20 border overflow-hidden transition-all ${
                      selectedImageIndex === idx ? 'border-[#56624A] ring-2 ring-[#56624A]/20' : 'border-[#DED9CC] opacity-70'
                    }`}
                  >
                    <img src={img} alt="Thumbnail" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Guarantees */}
            <div className="grid grid-cols-3 gap-3 pt-6 border-t border-[#DED9CC] text-center text-xs">
              <div className="p-3 bg-[#FBFAF6] border border-[#DED9CC]">
                <ShieldCheck className="w-5 h-5 mx-auto mb-1 text-[#56624A]" />
                <p className="font-bold">Đá thật 100%</p>
                <p className="text-[10px] text-[#777568]">Kèm giấy kiểm định</p>
              </div>
              <div className="p-3 bg-[#FBFAF6] border border-[#DED9CC]">
                <Truck className="w-5 h-5 mx-auto mb-1 text-[#56624A]" />
                <p className="font-bold">Giao hàng toàn quốc</p>
                <p className="text-[10px] text-[#777568]">Được kiểm tra khi nhận</p>
              </div>
              <div className="p-3 bg-[#FBFAF6] border border-[#DED9CC]">
                <RotateCcw className="w-5 h-5 mx-auto mb-1 text-[#56624A]" />
                <p className="font-bold">Đổi size 7 ngày</p>
                <p className="text-[10px] text-[#777568]">Miễn phí đổi cỡ hạt</p>
              </div>
            </div>
          </div>

          {/* Right Column: Product Configurator & Purchasing */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold text-[#B69A68] uppercase tracking-wider mb-2">
                ZENORA · Chế tác thủ công
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#292820] leading-snug">
                {product.name}
              </h1>

              {/* Rating header */}
              <div className="flex items-center gap-2 mt-3 text-xs text-[#777568]">
                <div className="flex text-[#B69A68]">
                  {[1,2,3,4,5].map((s) => (
                    <Star key={s} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <span>({reviewsData.totalReviews || 12} đánh giá của khách hàng)</span>
              </div>

              {/* Price */}
              <div className="mt-4 pb-6 border-b border-[#DED9CC] flex items-baseline gap-3">
                <span className="whitespace-nowrap font-serif text-3xl font-bold text-[#56624A]">
                  {formatPrice(product.basePrice)}
                </span>
                <span className="text-xs text-green-700 bg-green-50 px-2 py-0.5 font-semibold border border-green-200">
                  Còn hàng trong kho
                </span>
              </div>
            </div>

            {/* Customizer Selectors */}
            <div className="space-y-4">
              {/* Wrist size */}
              <div>
                <div className="flex justify-between items-center text-xs mb-2">
                  <label className="font-semibold text-[#292820]">Chọn kích thước cổ tay:</label>
                  <span className="text-[#56624A] font-bold">{wristSize} cm</span>
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {[14, 15, 16, 17, 18, 19].map((size) => (
                    <button
                      key={size}
                      onClick={() => setWristSize(size)}
                      className={`py-2 text-xs font-semibold border transition-all ${
                        wristSize === size
                          ? 'bg-[#56624A] text-[#FBFAF6] border-[#56624A]'
                          : 'bg-[#FBFAF6] text-[#292820] border-[#DED9CC] hover:border-[#56624A]'
                      }`}
                    >
                      {size}cm
                    </button>
                  ))}
                </div>
              </div>

              {/* Bead size */}
              <div>
                <div className="flex justify-between items-center text-xs mb-2">
                  <label className="font-semibold text-[#292820]">Chọn kích thước hạt đá:</label>
                  <span className="text-[#56624A] font-bold">{beadSize} mm</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[6, 8, 10, 12].map((b) => (
                    <button
                      key={b}
                      onClick={() => setBeadSize(b)}
                      className={`py-2 text-xs font-semibold border transition-all ${
                        beadSize === b
                          ? 'bg-[#56624A] text-[#FBFAF6] border-[#56624A]'
                          : 'bg-[#FBFAF6] text-[#292820] border-[#DED9CC] hover:border-[#56624A]'
                      }`}
                    >
                      {b}mm
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity */}
              {isOutOfStock && <p className="text-base font-semibold text-red-800" role="status">Hết hàng</p>}
              {isLowStock && <p className="text-base font-semibold text-amber-800" role="status">Chỉ còn {availableQuantity} sản phẩm</p>}
              <div className="flex items-center gap-4 pt-2">
                <span className="text-xs font-semibold text-[#292820]">Số lượng:</span>
                <div className="flex items-center border border-[#DED9CC] bg-[#FBFAF6]">
                  <button
                    onClick={() => {
                      setStockWarning('');
                      setQuantity(Math.max(1, quantity - 1));
                    }}
                    className="px-3 py-1.5 text-sm hover:bg-[#F3F0E8] cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-4 py-1.5 text-xs font-bold">{quantity}</span>
                  <button
                    disabled={isOutOfStock}
                    onClick={() => {
                      if (quantity >= availableQuantity) {
                        setStockWarning(`Số lượng vượt quá tồn kho! Sản phẩm này chỉ còn ${availableQuantity} sản phẩm.`);
                        return;
                      }
                      setStockWarning('');
                      setQuantity(quantity + 1);
                    }}
                    className="px-3 py-1.5 text-sm hover:bg-[#F3F0E8] cursor-pointer disabled:opacity-50"
                  >
                    +
                  </button>
                </div>
              </div>
              {stockWarning && (
                <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-3 py-2" role="alert">
                  {stockWarning}
                </p>
              )}
            </div>

            {/* Action buttons */}
            <div className="space-y-3 pt-4">
              <div className="flex gap-3">
                <button
                  onClick={() => handleAddToCart(false)}
                  disabled={isOutOfStock}
                  className={`flex-1 py-3.5 text-sm font-semibold transition-colors flex items-center justify-center gap-2 shadow-sm ${isOutOfStock ? 'cursor-not-allowed bg-gray-200 text-gray-600' : 'cursor-pointer bg-[#56624A] text-[#FBFAF6] hover:bg-[#444E3B]'}`}
                >
                  <ShoppingBag className="w-4 h-4" /> {isOutOfStock ? 'Hết hàng' : 'Thêm Vào Giỏ Hàng'}
                </button>
                <button
                  onClick={() => setIsWishlist(!isWishlist)}
                  className={`p-3.5 border transition-colors ${
                    isWishlist ? 'border-red-500 bg-red-50 text-red-500' : 'border-[#DED9CC] bg-[#FBFAF6] text-[#777568]'
                  }`}
                  title="Yêu thích"
                >
                  <Heart className={`w-5 h-5 ${isWishlist ? 'fill-current' : ''}`} />
                </button>
              </div>

              <button
                onClick={() => handleAddToCart(true)}
                disabled={isOutOfStock}
                className={`w-full py-3.5 text-sm font-semibold transition-colors border ${isOutOfStock ? 'cursor-not-allowed border-gray-300 bg-gray-200 text-gray-600' : 'cursor-pointer border-[#B69A68] bg-[#B69A68] text-[#FBFAF6] hover:bg-[#9E8252]'}`}
              >
                {isOutOfStock ? 'Hết hàng' : 'Mua Ngay · Giao Nhanh Toàn Quốc'}
              </button>
            </div>

            {/* Responsible Feng Shui disclaimer (BR10) */}
            <div className="p-3 bg-[#FBFAF6] border border-[#B69A68]/40 text-[11px] text-[#777568] leading-relaxed">
              <span className="font-semibold text-[#B69A68] block mb-0.5">✦ Triết lý phong thủy ZENORA:</span>
              Đá tự nhiên là khoáng vật mang năng lượng cân bằng tâm trí và tính thẩm mỹ cao. Mọi gợi ý đều mang tính tham khảo văn hóa truyền thống, không thay thế cho phương pháp y khoa hay cam kết vận mệnh.
            </div>
          </div>
        </div>

        {/* Product Details Tabs (Description, Feng Shui, Care, Reviews) */}
        <div className="mt-16 bg-[#FBFAF6] border border-[#DED9CC]">
          <div className="flex border-b border-[#DED9CC] overflow-x-auto">
            {[
              { id: 'desc', label: 'Mô Tả & Thông Số' },
              { id: 'fengshui', label: 'Đặc Tính & Ý Nghĩa Ngũ Hành' },
              { id: 'care', label: 'Hướng Dẫn Bảo Quản & Tẩy Uế' },
              { id: 'reviews', label: `Đánh Giá (${reviewsData.totalReviews || reviewsData.reviews.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-6 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-[#56624A] text-[#56624A] bg-[#F3F0E8]/40'
                    : 'border-transparent text-[#777568] hover:text-[#292820]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6 sm:p-8">
            {activeTab === 'desc' && (
              <div className="space-y-4 text-sm leading-relaxed text-[#292820]">
                <p>{product.description}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#DED9CC]">
                  <div>
                    <h4 className="font-bold text-xs uppercase text-[#777568] mb-2">Chất liệu chế tác</h4>
                    <p>{product.material}</p>
                  </div>
                  <div>
                    <h4 className="font-bold text-xs uppercase text-[#777568] mb-2">Độ cứng khoáng vật</h4>
                    <p>6.5 – 7.5 Mohs (chống trầy xước sinh hoạt cao)</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'fengshui' && (
              <div className="space-y-4 text-sm leading-relaxed">
                <p className="font-semibold text-[#56624A]">Mệnh phù hợp: Mệnh {product.element}</p>
                <p>
                  Theo thuyết Ngũ Hành tương sinh tương khắc phương Đông, khoáng vật mang sắc thái của mệnh {product.element} giúp củng cố trường năng lượng an hòa, tăng sự tĩnh tâm và sáng tạo trong công việc thường nhật.
                </p>
              </div>
            )}

            {activeTab === 'care' && (
              <div className="space-y-3 text-sm text-[#292820]">
                <p>1. <strong>Tránh tiếp xúc hóa chất mạnh:</strong> Hạn chế đeo khi tắm biển, rửa bát hoặc xịt nước hoa trực tiếp lên chuỗi đá.</p>
                <p>2. <strong>Thanh tẩy năng lượng:</strong> Đặt vòng dưới ánh trăng rằm hoặc xông trầm hương 15 phút mỗi tháng một lần.</p>
                <p>3. <strong>Bảo hành trọn đời:</strong> Mang đến ZENORA bất kỳ lúc nào để được vệ sinh và thay dây lụa co giãn hoàn toàn miễn phí.</p>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="space-y-8">
                {/* Submit new review */}
                <form onSubmit={handleReviewSubmit} className="bg-[#F3F0E8] p-5 border border-[#DED9CC] space-y-4">
                  <h4 className="font-serif font-bold text-base text-[#292820]">Viết đánh giá của bạn</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      placeholder="Họ tên của bạn"
                      className="bg-[#FBFAF6] border border-[#DED9CC] px-3 py-2 text-xs focus:outline-none focus:border-[#56624A]"
                    />
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#777568]">Đánh giá sao:</span>
                      {[1,2,3,4,5].map((s) => (
                        <button
                          type="button"
                          key={s}
                          onClick={() => setReviewRating(s)}
                          className={`text-base ${s <= reviewRating ? 'text-[#B69A68]' : 'text-gray-300'}`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Chia sẻ cảm nhận của bạn về chất lượng đá và tay nghề chế tác..."
                    className="w-full bg-[#FBFAF6] border border-[#DED9CC] p-3 text-xs focus:outline-none focus:border-[#56624A]"
                  />
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="px-6 py-2 bg-[#56624A] text-[#FBFAF6] text-xs font-semibold hover:bg-[#444E3B] transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {reviewSubmitting ? 'Đang gửi...' : 'Gửi Đánh Giá'}
                  </button>
                  {reviewSuccess && (
                    <p className="text-xs text-green-700 font-semibold">{reviewSuccess}</p>
                  )}
                </form>

                {/* Reviews list */}
                <div className="space-y-4">
                  {reviewsData.reviews.map((rev: any, idx: number) => (
                    <div key={idx} className="pb-4 border-b border-[#DED9CC] last:border-b-0 space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-sm text-[#292820]">{rev.authorName}</span>
                        <div className="flex text-[#B69A68] text-xs">
                          {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                            <span key={i}>★</span>
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-[#777568]">{rev.comment}</p>
                      <p className="text-[10px] text-[#777568]/60 mt-1">Đã mua tại ZENORA Boutique</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="mt-16">
            <h3 className="font-serif text-2xl font-bold text-[#292820] mb-6">
              Sản Phẩm Tương Thích Ngũ Hành
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {relatedProducts.map((p) => (
                <Link
                  key={p.id}
                  href={`/san-pham/${p.slug}`}
                  className="bg-[#FBFAF6] border border-[#DED9CC] p-3 hover:border-[#56624A] transition-all group block"
                >
                  <div className="aspect-square bg-[#F3F0E8] overflow-hidden mb-2">
                    <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  </div>
                  <p className="text-[10px] text-[#B69A68] font-bold uppercase">Mệnh {p.element}</p>
                  <h4 className="font-serif text-sm font-bold text-[#292820] truncate mt-0.5">{p.name}</h4>
                  <p className="mt-1 whitespace-nowrap text-xs font-bold text-[#56624A]">{formatPrice(p.basePrice)}</p>
                </Link>
              ))}
            </div>
          </div>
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
                if (i.id === id || i.itemKey === id) {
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
            const updated = prev.filter((i) => i.id !== id && i.itemKey !== id);
            try { localStorage.setItem('pts_cart', JSON.stringify(updated)); } catch {}
            return updated;
          });
        }}
        onClearCart={() => {
          setCartItems([]);
          try { localStorage.removeItem('pts_cart'); } catch {}
        }}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={(u) => setCurrentUser(u)}
      />

      <Footer />
    </div>
  );
}
