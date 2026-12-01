'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X, Trash2, ShieldCheck, CheckCircle2, AlertTriangle } from 'lucide-react';
import { formatVND } from '@ptrangsuc/shared-types';
import { createApiOrder, saveOrderToMyOrders } from '@/lib/api';

interface CartItem {
  id: string;
  productId?: string;
  variantId?: string;
  variantSku?: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  availableQuantity?: number;
  stockQuantity?: number;
  wristSizeMm?: number;
  beadSizeMm?: number;
  imageUrl?: string;
  customSnapshot?: any;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) => {
  const router = useRouter();
  const [couponCode, setCouponCode] = useState<string>('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    discountType: string;
    discountValue: number;
    description: string;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState<boolean>(false);
  const [isCheckingOut, setIsCheckingOut] = useState<boolean>(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState<boolean>(false);
  const [orderCompleted, setOrderCompleted] = useState<any | null>(null);
  const [orderError, setOrderError] = useState('');
  const [stockWarning, setStockWarning] = useState<string | null>(null);

  // Checkout form - để trống mặc định để khách hàng tự nhập thông tin cá nhân
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'BANK_TRANSFER'>('COD');
  const [note, setNote] = useState<string>('');

  useEffect(() => {
    try {
      const savedUser = typeof window !== 'undefined' ? window.localStorage.getItem('pts_user') : null;
      if (savedUser) {
        const u = JSON.parse(savedUser);
        if (u?.fullName) setName(u.fullName);
        if (u?.phone) setPhone(u.phone);
        if (u?.address) setAddress(u.address);
      }
    } catch {
      // ignore
    }
  }, []);

  const safeUnitPrice = (item: CartItem) => {
    const raw = Number((item as any).unitPrice ?? (item as any).basePrice ?? (item as any).price ?? 0);
    return Number.isFinite(raw) && raw >= 0 ? raw : 0;
  };
  const safeQty = (item: CartItem) => {
    const raw = Number(item.quantity);
    return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;
  };

  const subtotal = items.reduce((sum, item) => sum + safeUnitPrice(item) * safeQty(item), 0);
  const baseShippingFee = subtotal >= 1000000 || subtotal === 0 ? 0 : 30000;
  const isFreeshipCoupon = appliedCoupon?.discountType === 'SHIPPING' || appliedCoupon?.code?.startsWith('FREESHIP');
  const shippingDiscount = isFreeshipCoupon ? Math.min(baseShippingFee, 30000) : 0;
  const shippingFee = Math.max(0, baseShippingFee - shippingDiscount);
  const discount = isFreeshipCoupon ? shippingDiscount : (appliedCoupon ? appliedCoupon.discountAmount : 0);
  const total = Math.max(0, subtotal - (isFreeshipCoupon ? 0 : discount)) + shippingFee;

  const handleApplyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    if (!code) {
      setCouponError('Vui lòng nhập mã ưu đãi');
      setAppliedCoupon(null);
      return;
    }

    setIsValidatingCoupon(true);
    setCouponError(null);

    try {
      let res: Response;
      try {
        res = await fetch('/api/vouchers/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, subtotal }),
        });
      } catch (proxyErr) {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4088/api/v1';
        res = await fetch(`${apiBase}/coupons/validate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, subtotal }),
        });
      }

      const json = await res.json().catch(() => null);

      if (res.ok && json?.data?.valid) {
        setAppliedCoupon(json.data);
        setCouponError(null);
      } else {
        setAppliedCoupon(null);
        setCouponError(json?.message || 'Mã không hợp lệ');
      }
    } catch (err: any) {
      if (code === 'ZENORA10' || code === 'PTS10') {
        setAppliedCoupon({
          code,
          discountAmount: Math.round(subtotal * 0.1),
          discountType: 'PERCENT',
          discountValue: 10,
          description: 'Giảm 10% đơn hàng',
        });
        setCouponError(null);
      } else {
        setCouponError('Mã không hợp lệ');
        setAppliedCoupon(null);
      }
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError('');
    setIsSubmittingOrder(true);
    try {
      let currentUser: any = null;
      try {
        const rawUser = typeof window !== 'undefined' ? window.localStorage.getItem('pts_user') : null;
        if (rawUser) currentUser = JSON.parse(rawUser);
      } catch {}

      const result = await createApiOrder({
        items: items.map((item) => ({
          productId: item.productId || item.id,
          variantId: item.variantId,
          sku: item.variantSku || `SKU-${item.productId || item.id}`,
          productName: item.productName,
          unitPrice: safeUnitPrice(item),
          quantity: safeQty(item),
          wristSizeMm: item.wristSizeMm,
          beadSizeMm: item.beadSizeMm,
          customDesignSnapshot: item.customSnapshot,
        })),
        shippingAddress: {
          fullName: name,
          phone,
          email: currentUser?.email || '',
          streetAddress: address,
          ward: '',
          district: '',
          city: '',
        },
        customerEmail: currentUser?.email || '',
        customerPhone: currentUser?.phone || phone || '',
        paymentMethod,
        couponCode: appliedCoupon?.code,
        note,
      });
      const orderNumber = result.orderNumber;
      const chosenPayment = result.paymentMethod || paymentMethod;
      saveOrderToMyOrders(orderNumber);

      setIsCheckingOut(false);
      setName('');
      setPhone('');
      setAddress('');
      setNote('');
      onClearCart();

      // Nếu chọn chuyển khoản QR VietQR -> Điều hướng trực tiếp sang trang quét mã QR thanh toán
      if (chosenPayment === 'BANK_TRANSFER') {
        onClose();
        router.push(`/thanh-toan/qr/${orderNumber}`);
      } else {
        setOrderCompleted({
          orderNumber,
          total: result.totalAmount,
          name,
          phone,
          address,
          paymentMethod: chosenPayment,
        });
      }
    } catch (error) {
      console.error('Không thể tạo đơn hàng từ giỏ hàng:', error);
      setOrderError(error instanceof Error ? error.message : 'Không thể tạo đơn hàng. Vui lòng thử lại.');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-[#FAF8F3] border-l border-zen-border shadow-2xl flex flex-col justify-between">
          
          {/* Header */}
          <div className="p-6 bg-white border-b border-zen-border flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold text-zen-text">
              Giỏ Hàng Của Bạn ({items.length})
            </h2>
            <button
              onClick={onClose}
              className="p-1.5 text-zen-muted hover:text-zen-text border border-transparent hover:border-zen-border"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {orderCompleted ? (
              <div className="text-center py-10 space-y-4 bg-white p-6 border border-zen-border">
                <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
                <h3 className="font-serif text-2xl font-bold text-zen-text">
                  {orderCompleted.paymentMethod === 'BANK_TRANSFER' ? 'Đơn hàng đã được tạo' : 'Đặt hàng thành công!'}
                </h3>
                <p className="text-xs text-zen-muted">
                  {orderCompleted.paymentMethod === 'BANK_TRANSFER'
                    ? 'Vui lòng hoàn tất thanh toán qua mã QR của đơn hàng.'
                    : 'Cảm ơn bạn đã tin tưởng chọn trang sức PTrangSuc. Mã đơn hàng của bạn là:'}
                </p>
                <div className="p-3 bg-zen-card border border-zen-accent font-mono text-base font-bold text-zen-primary">
                  {orderCompleted.orderNumber}
                </div>
                <div className="text-left text-xs space-y-1.5 pt-2 border-t border-zen-border text-zen-text">
                  <p><strong>Người nhận:</strong> {orderCompleted.name} - {orderCompleted.phone}</p>
                  <p><strong>Địa chỉ:</strong> {orderCompleted.address}</p>
                  <p><strong>Tổng thanh toán:</strong> <span className="whitespace-nowrap">{formatVND(orderCompleted.total)}</span></p>
                  <p><strong>Hình thức:</strong> {orderCompleted.paymentMethod === 'COD' ? 'Thanh toán khi nhận hàng' : 'Chuyển khoản VietQR'}</p>
                </div>
                {orderCompleted.paymentMethod === 'BANK_TRANSFER' && (
                  <Link href={`/thanh-toan/qr/${orderCompleted.orderNumber}`} className="block w-full mt-2 py-3 bg-[#8A261D] text-white text-xs font-semibold">
                    Mở mã QR thanh toán
                  </Link>
                )}
                <button
                  onClick={() => { setOrderCompleted(null); onClose(); }}
                  className="w-full mt-4 py-3 bg-zen-primary text-white text-xs font-semibold uppercase tracking-wider hover:bg-zen-dark"
                >
                  Tiếp Tục Mua Sắm
                </button>
              </div>
            ) : isCheckingOut ? (
              /* Checkout form */
              <form onSubmit={handlePlaceOrder} className="bg-white p-5 border border-zen-border space-y-3 text-xs">
                <h3 className="font-serif text-lg font-bold text-zen-text border-b pb-2">
                  Thông Tin Giao Hàng & Thanh Toán
                </h3>

                <div>
                  <label className="text-zen-muted block mb-1 font-medium">Họ và tên người nhận: <span className="text-red-600">*</span></label>
                  <input
                    required
                    placeholder="Ví dụ: Nguyễn Văn A"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-2.5 border border-zen-border text-xs outline-none bg-white focus:border-[#56624A] focus:ring-1 focus:ring-[#56624A]"
                  />
                </div>

                <div>
                  <label className="text-zen-muted block mb-1 font-medium">Số điện thoại: <span className="text-red-600">*</span></label>
                  <input
                    required
                    placeholder="Ví dụ: 0912 345 678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-2.5 border border-zen-border text-xs outline-none bg-white focus:border-[#56624A] focus:ring-1 focus:ring-[#56624A]"
                  />
                </div>

                <div>
                  <label className="text-zen-muted block mb-1 font-medium">Địa chỉ nhận hàng: <span className="text-red-600">*</span></label>
                  <textarea
                    required
                    rows={2}
                    placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full p-2.5 border border-zen-border text-xs outline-none bg-white focus:border-[#56624A] focus:ring-1 focus:ring-[#56624A]"
                  />
                </div>

                <div>
                  <label className="text-zen-muted block mb-1 font-medium">Phương thức thanh toán:</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === 'COD' || value === 'BANK_TRANSFER') setPaymentMethod(value);
                    }}
                    className="w-full p-2.5 border border-zen-border text-xs outline-none bg-white focus:border-[#56624A] focus:ring-1 focus:ring-[#56624A]"
                  >
                    <option value="COD">Thanh toán tiền mặt khi nhận hàng (COD)</option>
                    <option value="BANK_TRANSFER">Chuyển khoản QR VietQR</option>
                  </select>
                </div>

                <div>
                  <label className="text-zen-muted block mb-1 font-medium">Ghi chú chế tác &amp; hộp quà:</label>
                  <input
                    placeholder="Ví dụ: Ghi chú khắc tên, cỡ tay hoặc yêu cầu gói quà..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full p-2.5 border border-zen-border text-xs outline-none bg-white focus:border-[#56624A] focus:ring-1 focus:ring-[#56624A]"
                  />
                </div>

                <div className="pt-3 border-t border-zen-border flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCheckingOut(false)}
                    className="w-1/3 py-2.5 border border-zen-border text-xs font-semibold"
                  >
                    Quay Lại
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingOrder}
                    className="w-2/3 py-2.5 bg-zen-primary text-white text-xs font-semibold uppercase tracking-wider hover:bg-zen-dark disabled:opacity-60 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {isSubmittingOrder
                      ? 'Đang tạo đơn…'
                      : paymentMethod === 'BANK_TRANSFER'
                      ? 'Thanh toán mã QR'
                      : 'Xác nhận đặt hàng'}
                  </button>
                </div>
                {orderError && <p className="text-red-700 text-xs" role="alert">{orderError}</p>}
              </form>
            ) : items.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <p className="text-sm text-zen-muted">Giỏ hàng của bạn đang trống.</p>
                <button
                  onClick={onClose}
                  className="px-6 py-2 bg-zen-primary text-white text-xs font-semibold uppercase tracking-wider"
                >
                  Khám Phá Sản Phẩm
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="bg-white p-4 border border-zen-border flex gap-3 text-xs">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-16 h-16 object-cover border border-zen-border shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-zen-card border border-zen-accent/40 flex items-center justify-center font-serif text-zen-primary font-bold text-lg shrink-0">
                      3D
                    </div>
                  )}

                  <div className="flex-1 space-y-1">
                    <h4 className="font-serif text-sm font-bold text-zen-text leading-snug">
                      {item.productName}
                    </h4>
                    <span className="text-[11px] text-zen-muted block">
                      Cỡ tay: {item.wristSizeMm ? item.wristSizeMm / 10 : 16} cm · Cỡ hạt: {item.beadSizeMm || 8} mm
                    </span>
                    {item.customSnapshot && (
                      <div className="space-y-0.5 border-l-2 border-zen-accent/50 pl-2 text-[11px] text-zen-muted">
                        <span className="block">Charm: {item.customSnapshot.charm}</span>
                        <span className="block">Dây: {item.customSnapshot.cordType === 'elastic' ? 'Thun cao cấp' : 'Dù'}</span>
                        <details className="pt-1">
                          <summary className="cursor-pointer text-zen-primary">Xem danh sách hạt ({item.customSnapshot.stones?.length ?? 0})</summary>
                          <ol className="mt-1 max-h-28 list-inside list-decimal overflow-y-auto">
                            {item.customSnapshot.stones?.map((stone: { position: number; stone: string; isCharmPosition: boolean }) => (
                              <li key={stone.position}>
                                {stone.isCharmPosition ? 'Vị trí charm' : stone.stone}
                              </li>
                            ))}
                          </ol>
                        </details>
                      </div>
                    )}
                    <span className="block whitespace-nowrap font-serif font-bold text-zen-primary text-sm">
                      {formatVND(safeUnitPrice(item) * safeQty(item))}
                    </span>

                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center border border-zen-border">
                        <button
                          type="button"
                          onClick={() => {
                            setStockWarning(null);
                            onUpdateQuantity(item.id, -1);
                          }}
                          className="px-2 py-0.5 text-xs hover:bg-zen-card cursor-pointer"
                        >
                          -
                        </button>
                        <span className="px-2.5 py-0.5 text-xs font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const maxStock = Number(item.availableQuantity ?? item.stockQuantity);
                            if (Number.isFinite(maxStock) && maxStock >= 0 && safeQty(item) >= maxStock) {
                              setStockWarning(
                                `Số lượng vượt quá tồn kho! "${item.productName}" chỉ còn ${maxStock} sản phẩm.`
                              );
                              return;
                            }
                            setStockWarning(null);
                            onUpdateQuantity(item.id, 1);
                          }}
                          className="px-2 py-0.5 text-xs hover:bg-zen-card cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setStockWarning(null);
                          onRemoveItem(item.id);
                        }}
                        className="text-zen-muted hover:text-red-600 transition-colors cursor-pointer"
                        title="Xóa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
            {stockWarning && !isCheckingOut && !orderCompleted && (
              <div className="p-3 bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2" role="alert">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700 mt-0.5" />
                <span>{stockWarning}</span>
              </div>
            )}
          </div>

          {/* Footer Summary */}
          {!orderCompleted && !isCheckingOut && items.length > 0 && (
            <div className="p-6 bg-white border-t border-zen-border space-y-4">
              
              {/* Coupon input & validation */}
              <div className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Nhập mã ưu đãi..."
                    value={couponCode}
                    onChange={(e) => {
                      setCouponCode(e.target.value);
                      if (couponError) setCouponError(null);
                    }}
                    disabled={isValidatingCoupon}
                    className="flex-1 p-2 border border-zen-border text-xs outline-none font-mono tracking-wider focus:border-zen-gold transition-colors"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={isValidatingCoupon}
                    className="px-4 py-2 bg-zen-dark text-white text-xs font-semibold hover:bg-zen-primary transition-colors disabled:opacity-60 cursor-pointer min-w-[75px]"
                  >
                    {isValidatingCoupon ? 'Đang kiểm tra...' : 'Áp dụng'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 items-center pt-1">
                  <span className="text-[11px] text-zen-muted">Mã ưu đãi:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCouponCode('FREESHIP');
                    }}
                    className="text-[11px] bg-[#EFECE3] hover:bg-zen-dark hover:text-white px-2 py-0.5 rounded transition-colors text-zen-dark font-mono font-medium border border-zen-border"
                    title="Miễn phí vận chuyển cho mọi đơn hàng từ 0đ"
                  >
                    FREESHIP (Đơn từ 0đ)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCouponCode('PTS10');
                    }}
                    className="text-[11px] bg-[#EFECE3] hover:bg-zen-dark hover:text-white px-2 py-0.5 rounded transition-colors text-zen-dark font-mono font-medium border border-zen-border"
                    title="Giảm 10% đơn hàng"
                  >
                    PTS10 (-10%)
                  </button>
                </div>

                {couponError && (
                  <div className="text-[12px] text-rose-600 font-medium flex items-center gap-1 animate-fadeIn">
                    <span>✕ {couponError}</span>
                  </div>
                )}

                {appliedCoupon && (
                  <div className="text-[12px] text-emerald-700 font-medium flex items-center justify-between bg-emerald-50 p-2 border border-emerald-200 animate-fadeIn">
                    <span>✓ Đã áp dụng: <strong>{appliedCoupon.code}</strong> ({appliedCoupon.description})</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponCode('');
                      }}
                      className="text-[11px] text-rose-600 hover:underline font-semibold ml-2 cursor-pointer"
                    >
                      Gỡ
                    </button>
                  </div>
                )}
              </div>

              {/* Price summary */}
              <div className="space-y-1.5 text-xs border-t border-zen-border pt-3">
                <div className="flex justify-between text-zen-muted">
                  <span>Tạm tính:</span>
                  <span className="whitespace-nowrap">{formatVND(subtotal)}</span>
                </div>
                {discount > 0 && appliedCoupon && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Ưu đãi ({appliedCoupon.code}):</span>
                    <span className="whitespace-nowrap font-bold">-{formatVND(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-zen-muted">
                  <span>Phí vận chuyển:</span>
                  <span className="whitespace-nowrap">{shippingFee === 0 ? 'Miễn phí' : formatVND(shippingFee)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-zen-text pt-2 border-t border-zen-border font-serif">
                  <span>Tổng thanh toán:</span>
                  <span className="whitespace-nowrap text-zen-primary text-xl font-bold">{formatVND(total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCheckingOut(true)}
                className="block text-center w-full py-4 bg-zen-primary hover:bg-zen-dark text-white text-xs sm:text-sm font-semibold uppercase tracking-wider transition-all shadow-md cursor-pointer"
              >
                Tiến hành đặt hàng
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-zen-muted">
                <ShieldCheck className="w-3.5 h-3.5 text-zen-accent" />
                <span>Kiểm tra hàng trước khi thanh toán</span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
