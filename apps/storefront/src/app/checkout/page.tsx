'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AuthModal } from '@/components/AuthModal';
import { formatPrice } from '@/lib/products';
import { createApiOrder, getPaymentConfig, validateApiCoupon } from '@/lib/api';
import {
  ShieldCheck, Truck, CreditCard, ChevronRight, Check,
  QrCode, AlertCircle, ShoppingBag, ArrowLeft, Lock,
} from 'lucide-react';

const VIETNAM_CITIES = [
  'Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ',
  'Huế', 'Nha Trang', 'Quảng Ninh', 'Bình Dương', 'Đồng Nai',
  'Vũng Tàu', 'Bắc Ninh', 'Lâm Đồng (Đà Lạt)', 'Khác',
];

function readJsonStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>([]);

  // Form states
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('Hà Nội');
  const [district, setDistrict] = useState('');
  const [ward, setWard] = useState('');
  const [note, setNote] = useState('');

  // Shipping & Payment
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'BANK_TRANSFER' | 'VNPAY' | 'MOMO'>('COD');

  // Coupon
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any | null>(null);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [paymentConfig, setPaymentConfig] = useState<Awaited<ReturnType<typeof getPaymentConfig>> | null>(null);

  useEffect(() => {
    const savedUser = readJsonStorage<any>('pts_user');
    if (savedUser) {
      setCurrentUser(savedUser);
      setFullName(savedUser.fullName || '');
      setEmail(savedUser.email || '');
      setPhone(savedUser.phone || '');
    }
    const savedCart = readJsonStorage<any[]>('pts_cart');
    if (savedCart) {
      setCartItems(savedCart);
    }
    void getPaymentConfig().then(setPaymentConfig).catch((error) => {
      console.error('Không thể tải cấu hình chuyển khoản:', error);
    });
  }, []);

  const subtotal = cartItems.reduce((sum, item) => sum + (item.unitPrice || item.basePrice || 0) * item.quantity, 0);
  const baseShippingFee = subtotal >= 1000000 ? 0 : shippingMethod === 'express' ? 50000 : 30000;
  const isFreeshipCoupon = appliedCoupon?.discountType === 'SHIPPING' || appliedCoupon?.code?.startsWith('FREESHIP');
  const shippingDiscount = isFreeshipCoupon ? Math.min(baseShippingFee, appliedCoupon?.discountValue || 30000) : 0;
  const shippingFee = Math.max(0, baseShippingFee - shippingDiscount);
  const discountAmount = isFreeshipCoupon ? shippingDiscount : (appliedCoupon ? appliedCoupon.discountAmount : 0);
  const totalAmount = Math.max(0, subtotal - (isFreeshipCoupon ? 0 : discountAmount) + shippingFee);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCouponError('');
    try {
      const res = await validateApiCoupon(couponCode, subtotal);
      setAppliedCoupon(res);
    } catch (err: any) {
      setCouponError(err.message || 'Mã giảm giá không hợp lệ');
      setAppliedCoupon(null);
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !streetAddress.trim()) {
      setOrderError('Vui lòng điền đầy đủ họ tên, số điện thoại và địa chỉ giao hàng');
      return;
    }
    if (cartItems.length === 0) {
      setOrderError('Giỏ hàng đang trống');
      return;
    }

    setIsSubmitting(true);
    setOrderError('');

    try {
      const orderPayload = {
        items: cartItems.map((item) => ({
          productId: item.id || item.productId,
          variantId: item.variantId,
          productName: item.name || item.productName,
          sku: item.sku || `SKU-${item.id}`,
          unitPrice: item.unitPrice || item.basePrice || 0,
          quantity: item.quantity,
          wristSizeMm: item.wristSizeMm,
          beadSizeMm: item.beadSizeMm,
          customDesignSnapshot: item.customSnapshot,
        })),
        shippingAddress: {
          fullName,
          phone,
          email,
          streetAddress,
          ward: ward || 'Phường/Xã',
          district: district || 'Quận/Huyện',
          city,
        },
        // Thông tin tài khoản đăng nhập (để hiển thị trong "đơn hàng của tôi")
        customerEmail: currentUser?.email || email || '',
        customerPhone: currentUser?.phone || phone || '',
        paymentMethod,
        shippingMethod,
        couponCode: appliedCoupon?.code,
        note,
      };

      const result = await createApiOrder(orderPayload);
      const orderNumber = result.orderNumber;

      // Lưu số đơn vào danh sách đơn hàng của tôi
      try {
        const { saveOrderToMyOrders } = await import('@/lib/api');
        saveOrderToMyOrders(orderNumber);
      } catch { /* ignore */ }

      // Clear cart
      localStorage.removeItem('pts_cart');
      setCartItems([]);

      // Redirect: Nếu chuyển khoản VietQR, chuyển tới trang thanh toán QR động; nếu COD thì chuyển tới trang đơn hàng
      if (paymentMethod === 'BANK_TRANSFER') {
        router.push(`/thanh-toan/qr/${orderNumber}`);
      } else {
        router.push(`/don-hang/${orderNumber}`);
      }
    } catch (err: any) {
      setOrderError(err.message || 'Có lỗi xảy ra khi tạo đơn hàng. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F0E8] text-[#292820]">
      <Header
        cartCount={cartItems.reduce((s, i) => s + i.quantity, 0)}
        onOpenCart={() => {}}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={() => setCurrentUser(null)}
      />

      <div className="bg-[#34372D] text-[#FBFAF6] py-8 px-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <nav className="text-xs text-[#B69A68] mb-2 flex items-center gap-2">
              <Link href="/" className="hover:underline">Trang chủ</Link>
              <span>/</span>
              <span>Thanh toán đơn hàng</span>
            </nav>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold">Thanh Toán An Toàn · PTrangSuc</h1>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-[#DED9CC]">
            <Lock className="w-4 h-4 text-[#B69A68]" />
            <span>Mã hóa bảo mật SSL 256-bit</span>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-10">
        {cartItems.length === 0 ? (
          <div className="text-center py-20 bg-[#FBFAF6] border border-[#DED9CC] p-8">
            <ShoppingBag className="w-12 h-12 mx-auto mb-4 text-[#777568] opacity-50" />
            <h2 className="font-serif text-2xl font-bold mb-2">Giỏ hàng của bạn đang trống</h2>
            <p className="text-sm text-[#777568] mb-6">Hãy chọn những món trang sức đá tự nhiên phù hợp với bản mệnh của bạn.</p>
            <Link
              href="/"
              className="inline-block px-8 py-3 bg-[#56624A] text-[#FBFAF6] text-sm font-semibold hover:bg-[#444E3B] transition-colors"
            >
              Khám phá bộ sưu tập
            </Link>
          </div>
        ) : (
          <form onSubmit={handleCheckoutSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Checkout Information Form */}
            <div className="lg:col-span-7 space-y-8">

              {/* 1. Customer Information */}
              <div className="bg-[#FBFAF6] border border-[#DED9CC] p-6">
                <div className="flex items-center justify-between pb-4 border-b border-[#DED9CC] mb-6">
                  <h2 className="font-serif text-lg font-bold flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#56624A] text-[#FBFAF6] text-xs flex items-center justify-center font-sans">1</span>
                    Thông Tin Khách Hàng
                  </h2>
                  {!currentUser && (
                    <button
                      type="button"
                      onClick={() => setIsAuthOpen(true)}
                      className="text-xs text-[#B69A68] hover:underline"
                    >
                      Đã có tài khoản? Đăng nhập
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#777568] uppercase mb-1">
                      Họ và tên *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nguyễn Văn A"
                      className="w-full bg-[#F3F0E8] border border-[#DED9CC] text-[#292820] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#56624A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#777568] uppercase mb-1">
                      Số điện thoại *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0912 345 678"
                      className="w-full bg-[#F3F0E8] border border-[#DED9CC] text-[#292820] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#56624A]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#777568] uppercase mb-1">
                      Email (nhận mã tra cứu đơn)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@example.com"
                      className="w-full bg-[#F3F0E8] border border-[#DED9CC] text-[#292820] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#56624A]"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Shipping Address */}
              <div className="bg-[#FBFAF6] border border-[#DED9CC] p-6">
                <h2 className="font-serif text-lg font-bold flex items-center gap-2 pb-4 border-b border-[#DED9CC] mb-6">
                  <span className="w-6 h-6 rounded-full bg-[#56624A] text-[#FBFAF6] text-xs flex items-center justify-center font-sans">2</span>
                  Địa Chỉ Giao Hàng
                </h2>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#777568] uppercase mb-1">Tỉnh / Thành phố *</label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full bg-[#F3F0E8] border border-[#DED9CC] text-[#292820] px-3 py-2.5 text-sm focus:outline-none focus:border-[#56624A]"
                      >
                        {VIETNAM_CITIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#777568] uppercase mb-1">Quận / Huyện</label>
                      <input
                        type="text"
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        placeholder="Quận Hoàn Kiếm"
                        className="w-full bg-[#F3F0E8] border border-[#DED9CC] text-[#292820] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#56624A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#777568] uppercase mb-1">Phường / Xã</label>
                      <input
                        type="text"
                        value={ward}
                        onChange={(e) => setWard(e.target.value)}
                        placeholder="Phường Hàng Trống"
                        className="w-full bg-[#F3F0E8] border border-[#DED9CC] text-[#292820] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#56624A]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#777568] uppercase mb-1">Địa chỉ chi tiết (Số nhà, tên đường) *</label>
                    <input
                      type="text"
                      required
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                      placeholder="Số 12A, ngõ 34 phố Nhà Thờ"
                      className="w-full bg-[#F3F0E8] border border-[#DED9CC] text-[#292820] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#56624A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#777568] uppercase mb-1">Ghi chú cho nghệ nhân / Đơn vị vận chuyển</label>
                    <textarea
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Ví dụ: Đo lại size cổ tay 15.5cm, khắc chữ vào hộp quà..."
                      className="w-full bg-[#F3F0E8] border border-[#DED9CC] text-[#292820] px-3.5 py-2 text-sm focus:outline-none focus:border-[#56624A]"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Shipping & Payment Methods */}
              <div className="bg-[#FBFAF6] border border-[#DED9CC] p-6">
                <h2 className="font-serif text-lg font-bold flex items-center gap-2 pb-4 border-b border-[#DED9CC] mb-6">
                  <span className="w-6 h-6 rounded-full bg-[#56624A] text-[#FBFAF6] text-xs flex items-center justify-center font-sans">3</span>
                  Phương Thức Giao Hàng & Thanh Toán
                </h2>

                {/* Shipping choice */}
                <div className="mb-6">
                  <p className="text-xs font-semibold text-[#777568] uppercase mb-3">Hình thức vận chuyển</p>
                  <div className="space-y-2">
                    <label className={`flex items-center justify-between p-3.5 border cursor-pointer transition-colors ${
                      shippingMethod === 'standard' ? 'border-[#56624A] bg-[#56624A]/5' : 'border-[#DED9CC] bg-[#F3F0E8]'
                    }`}>
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="shipping"
                          checked={shippingMethod === 'standard'}
                          onChange={() => setShippingMethod('standard')}
                          className="accent-[#56624A]"
                        />
                        <div>
                          <p className="text-sm font-semibold">Giao hàng tiêu chuẩn (Toàn quốc)</p>
                          <p className="text-xs text-[#777568]">2–4 ngày làm việc · Miễn phí đổi size trong 7 ngày</p>
                        </div>
                      </div>
                      <span className="font-semibold text-sm">
                        {subtotal >= 1000000 ? <span className="text-green-700 font-bold">Miễn phí</span> : formatPrice(30_000)}
                      </span>
                    </label>

                    <label className={`flex items-center justify-between p-3.5 border cursor-pointer transition-colors ${
                      shippingMethod === 'express' ? 'border-[#56624A] bg-[#56624A]/5' : 'border-[#DED9CC] bg-[#F3F0E8]'
                    }`}>
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="shipping"
                          checked={shippingMethod === 'express'}
                          onChange={() => setShippingMethod('express')}
                          className="accent-[#56624A]"
                        />
                        <div>
                          <p className="text-sm font-semibold">Hỏa tốc nội thành (24h)</p>
                          <p className="text-xs text-[#777568]">Áp dụng tại Hà Nội & TP. Hồ Chí Minh</p>
                        </div>
                      </div>
                      <span className="whitespace-nowrap font-semibold text-sm">{formatPrice(50_000)}</span>
                    </label>
                  </div>
                </div>

                {/* Payment choice */}
                <div>
                  <p className="text-xs font-semibold text-[#777568] uppercase mb-3">Hình thức thanh toán</p>
                  <div className="space-y-3">
                    {/* COD */}
                    <label className={`block p-4 border cursor-pointer transition-colors ${
                      paymentMethod === 'COD' ? 'border-[#56624A] bg-[#56624A]/5' : 'border-[#DED9CC] bg-[#F3F0E8]'
                    }`}>
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="payment"
                          checked={paymentMethod === 'COD'}
                          onChange={() => setPaymentMethod('COD')}
                          className="accent-[#56624A]"
                        />
                        <div>
                          <p className="text-sm font-bold text-[#292820]">Thanh toán khi nhận hàng (COD)</p>
                          <p className="text-xs text-[#777568]">Kiểm tra sản phẩm trước khi thanh toán cho nhân viên giao hàng</p>
                        </div>
                      </div>
                    </label>

                    {/* Bank Transfer / VietQR */}
                    <label className={`block p-4 border cursor-pointer transition-colors ${
                      paymentMethod === 'BANK_TRANSFER' ? 'border-[#56624A] bg-[#56624A]/5' : 'border-[#DED9CC] bg-[#F3F0E8]'
                    }`}>
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="payment"
                          checked={paymentMethod === 'BANK_TRANSFER'}
                          onChange={() => setPaymentMethod('BANK_TRANSFER')}
                          disabled={!paymentConfig}
                          className="accent-[#56624A]"
                        />
                        <div>
                          <p className="text-sm font-bold text-[#292820] flex items-center gap-2">
                            <span>Chuyển khoản Ngân hàng (Quét mã VietQR)</span>
                            <span className="text-[10px] bg-[#B69A68] text-[#FBFAF6] px-2 py-0.5 font-sans font-bold">Khuyên dùng</span>
                          </p>
                          <p className="text-xs text-[#777568]">Quét mã VietQR tiện lợi qua ứng dụng Mobile Banking bất kỳ</p>
                        </div>
                      </div>

                      {paymentMethod === 'BANK_TRANSFER' && paymentConfig && (
                        <div className="mt-4 pt-4 border-t border-[#DED9CC] bg-[#FAF8F5] p-3.5 border border-[#B8965A]/30">
                          <div className="flex items-start gap-3">
                            <div className="p-2 bg-[#4A5240] text-white">
                              <QrCode className="w-5 h-5" />
                            </div>
                            <div className="text-xs space-y-1">
                              <p className="font-bold text-[#2A2820]">Tài khoản thanh toán chính thức PTrangSuc:</p>
                              <p className="text-[#6E6B5E]">Ngân hàng: <strong className="text-[#2A2820]">{paymentConfig.bankName}</strong> · STK: <strong className="text-[#4A5240] font-mono">{paymentConfig.accountNumber}</strong></p>
                              <p className="text-[#6E6B5E]">Chủ tài khoản: <strong className="text-[#2A2820]">{paymentConfig.accountHolder}</strong></p>
                              <p className="text-[11px] text-[#B8965A] font-medium pt-1">
                                ✦ Sau khi bấm <strong>"Đặt Hàng"</strong>, hệ thống sẽ tạo ngay mã QR VietQR động chứa số tiền chính xác và mã đơn hàng riêng để quét thanh toán tức thì.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      {paymentMethod === 'BANK_TRANSFER' && !paymentConfig && (
                        <p className="mt-3 text-xs text-red-700" role="status">
                          Chưa tải được thông tin ngân hàng. Vui lòng tải lại trang hoặc chọn phương thức thanh toán khác.
                        </p>
                      )}
                    </label>

                    <label className="block p-4 border border-[#DED9CC] bg-[#F3F0E8] opacity-70 cursor-not-allowed">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="payment"
                          disabled
                          className="accent-[#56624A]"
                        />
                        <div>
                          <p className="text-sm font-bold text-[#292820]">Thanh toán qua cổng VNPAY</p>
                          <p className="text-xs text-[#777568]">Tạm thời chưa khả dụng. Vui lòng chọn COD hoặc chuyển khoản QR.</p>
                        </div>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Order Summary */}
            <div className="lg:col-span-5">
              <div className="bg-[#FBFAF6] border border-[#DED9CC] p-6 sticky top-28 space-y-6">
                <h3 className="font-serif text-xl font-bold pb-4 border-b border-[#DED9CC]">
                  Tóm Tắt Đơn Hàng ({cartItems.length} món)
                </h3>

                {/* Items list */}
                <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
                  {cartItems.map((item, idx) => (
                    <div key={idx} className="flex gap-3 text-sm pb-3 border-b border-[#DED9CC]/60 last:border-b-0">
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-14 h-14 object-cover border border-[#DED9CC] flex-none"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-[#292820] truncate">{item.name || item.productName}</p>
                        <p className="text-xs text-[#777568]">
                          Số lượng: {item.quantity}
                          {item.wristSizeMm && ` · Cỡ tay ${item.wristSizeMm / 10}cm`}
                          {item.beadSizeMm && ` · Hạt ${item.beadSizeMm}mm`}
                        </p>
                        <p className="text-xs font-bold text-[#56624A] mt-1">
                          <span className="whitespace-nowrap">{formatPrice((item.unitPrice || item.basePrice || 0) * item.quantity)}</span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Coupon input */}
                <div className="pt-2 border-t border-[#DED9CC]">
                  <p className="text-xs font-semibold text-[#777568] uppercase mb-2">Mã ưu đãi / Phiếu quà tặng</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="Nhập FREESHIP, PTS10..."
                      className="flex-1 bg-[#F3F0E8] border border-[#DED9CC] px-3 py-2 text-xs focus:outline-none focus:border-[#56624A]"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      disabled={couponLoading}
                      className="px-4 py-2 bg-[#56624A] text-[#FBFAF6] text-xs font-semibold hover:bg-[#444E3B] transition-colors disabled:opacity-50"
                    >
                      {couponLoading ? 'Kiểm tra...' : 'Áp dụng'}
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                    <span className="text-[11px] text-[#777568]">Mã ưu đãi có sẵn:</span>
                    <button
                      type="button"
                      onClick={() => setCouponCode('FREESHIP')}
                      className="text-[11px] bg-[#EAE6DF] hover:bg-[#56624A] hover:text-[#FBFAF6] px-2 py-0.5 rounded transition-colors text-[#56624A] font-mono font-medium border border-[#D5D0C5]"
                      title="Miễn phí vận chuyển cho đơn từ 0đ"
                    >
                      FREESHIP (Đơn từ 0đ)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCouponCode('PTS10')}
                      className="text-[11px] bg-[#EAE6DF] hover:bg-[#56624A] hover:text-[#FBFAF6] px-2 py-0.5 rounded transition-colors text-[#56624A] font-mono font-medium border border-[#D5D0C5]"
                      title="Giảm 10% đơn hàng"
                    >
                      PTS10 (-10%)
                    </button>
                  </div>
                  {appliedCoupon && (
                    <p className="text-xs text-green-700 mt-2 flex items-center gap-1 font-semibold bg-emerald-50 p-2 border border-emerald-200">
                      <Check className="w-3.5 h-3.5" /> {appliedCoupon.description} (-{formatPrice(discountAmount)})
                    </p>
                  )}
                  {couponError && (
                    <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {couponError}
                    </p>
                  )}
                </div>

                {/* Pricing calculations */}
                <div className="border-t border-[#DED9CC] pt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-[#777568]">
                    <span>Tạm tính</span>
                    <span className="whitespace-nowrap font-medium text-[#292820]">{formatPrice(subtotal)}</span>
                  </div>
                  {appliedCoupon && (
                    <div className="flex justify-between text-green-700 font-medium">
                      <span>Giảm giá ({appliedCoupon.code})</span>
                      <span className="whitespace-nowrap">-{formatPrice(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#777568]">
                    <span>Phí vận chuyển</span>
                    <span className="font-medium text-[#292820]">
                      {shippingFee === 0 ? <span className="text-green-700 font-semibold">Miễn phí</span> : <span className="whitespace-nowrap">{formatPrice(shippingFee)}</span>}
                    </span>
                  </div>
                  <div className="border-t border-[#DED9CC] pt-3 flex justify-between items-baseline">
                    <span className="font-serif text-base font-bold text-[#292820]">Tổng thanh toán</span>
                    <span className="font-serif text-2xl font-bold text-[#56624A]">
                      <span className="whitespace-nowrap">{formatPrice(totalAmount)}</span>
                    </span>
                  </div>
                </div>

                {orderError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-none" />
                    <span>{orderError}</span>
                  </div>
                )}

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 bg-[#56624A] text-[#FBFAF6] font-semibold text-sm hover:bg-[#444E3B] transition-colors border border-[#56624A] shadow-md disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {isSubmitting ? 'Đang tạo đơn hàng...' : <>Đặt Hàng Ngay · <span className="whitespace-nowrap">{formatPrice(totalAmount)}</span></>}
                </button>

                <div className="text-[11px] text-[#777568] space-y-1 text-center font-light">
                  <p>✓ Đổi size miễn phí trong 7 ngày</p>
                  <p>✓ Tặng kèm hộp gỗ lót nhung và giấy chứng nhận đá</p>
                  <p>✓ Bảo hành làm mới và xâu lại dây miễn phí trọn đời</p>
                </div>
              </div>
            </div>
          </form>
        )}
      </main>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={(u) => {
          setCurrentUser(u);
          setFullName(u.fullName || '');
          setEmail(u.email || '');
          setPhone(u.phone || '');
        }}
      />

      <Footer />
    </div>
  );
}
