'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AuthModal } from '@/components/AuthModal';
import { CartDrawer } from '@/components/CartDrawer';
import { Package, Clock, CheckCircle2, Truck, XCircle, Search, ArrowRight, RefreshCw } from 'lucide-react';
import { formatVND } from '@ptrangsuc/shared-types';
import { lookupApiOrder, getApiUserOrders } from '@/lib/api';

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  pending: { label: 'Chờ xác nhận', color: 'text-yellow-700 bg-yellow-50 border-yellow-200', icon: <Clock className="w-4 h-4" /> },
  processing: { label: 'Đang chế tác', color: 'text-blue-700 bg-blue-50 border-blue-200', icon: <Package className="w-4 h-4" /> },
  shipping: { label: 'Đang giao', color: 'text-orange-700 bg-orange-50 border-orange-200', icon: <Truck className="w-4 h-4" /> },
  delivered: { label: 'Đã nhận hàng', color: 'text-green-700 bg-green-50 border-green-200', icon: <CheckCircle2 className="w-4 h-4" /> },
  cancelled: { label: 'Đã huỷ', color: 'text-red-700 bg-red-50 border-red-200', icon: <XCircle className="w-4 h-4" /> },
};

function readJsonStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export default function DonHangPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems] = useState<any[]>([]);
  const [lookupCode, setLookupCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const loadMyOrders = React.useCallback(async () => {
    setOrdersLoading(true);
    try {
      const orders = await getApiUserOrders();
      setMyOrders(orders);
    } catch {
      setMyOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lookupCode.trim();
    if (!trimmed) {
      setLookupError('Vui lòng nhập mã đơn hàng hoặc mã vận đơn.');
      return;
    }
    setLookupLoading(true);
    setLookupError('');
    try {
      const order = await lookupApiOrder(trimmed);
      router.push(`/don-hang/${encodeURIComponent(order.orderNumber)}`);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Không tìm thấy đơn hàng hoặc vận đơn.');
    } finally {
      setLookupLoading(false);
    }
  };

  React.useEffect(() => {
    const syncAuthAndOrders = () => {
      const savedUser = readJsonStorage<any>('pts_user');
      setCurrentUser(savedUser);
      if (savedUser) {
        loadMyOrders();
      } else {
        setMyOrders([]);
      }
    };
    syncAuthAndOrders();
    window.addEventListener('pts_auth_change', syncAuthAndOrders);
    window.addEventListener('storage', syncAuthAndOrders);
    return () => {
      window.removeEventListener('pts_auth_change', syncAuthAndOrders);
      window.removeEventListener('storage', syncAuthAndOrders);
    };
  }, [loadMyOrders]);

  const handleAuthSuccess = (user: any) => {
    setCurrentUser(user);
    try { localStorage.setItem('pts_user', JSON.stringify(user)); } catch {}
    window.dispatchEvent(new Event('pts_auth_change'));
    loadMyOrders();
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setMyOrders([]);
    try { localStorage.removeItem('pts_user'); } catch {}
    window.dispatchEvent(new Event('pts_auth_change'));
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F0E8] text-[#292820]">
      <Header
        cartCount={cartItems.reduce((s: number, i: any) => s + i.quantity, 0)}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      <section className="bg-[#34372D] text-[#FBFAF6] py-10 px-4">
        <div className="max-w-4xl mx-auto">
          <nav className="text-xs text-[#B69A68] mb-5 flex items-center gap-2">
            <Link href="/" className="hover:underline">Trang chủ</Link>
            <span>/</span>
            <span className="text-[#FBFAF6]">Đơn hàng của tôi</span>
          </nav>
          <h1 className="font-serif text-3xl font-bold">Đơn Hàng Của Tôi</h1>
        </div>
      </section>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-10 space-y-8">
        {/* Khung tra cứu mã đơn hàng / mã vận đơn */}
        <div className="bg-[#FBFAF6] border border-[#D9B672]/50 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 mb-2">
            <Truck className="w-5 h-5 text-[#56624A]" />
            <h2 className="font-serif text-xl font-bold text-[#292820]">Tra Cứu Mã Vận Đơn &amp; Trạng Thái Giao Hàng</h2>
          </div>
          <p className="text-xs text-[#777568] mb-4">
            Nhập <strong>Mã đơn hàng</strong> (VD: <code className="font-mono text-[#8A6420]">PTS398117</code>) hoặc <strong>Mã vận đơn</strong> (VD: <code className="font-mono text-[#8A6420]">VTP8117VN</code>) để xem tiến trình chuẩn bị hàng, vận chuyển và thời gian giao.
          </p>
          <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#777568] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="Nhập mã đơn hàng hoặc mã vận đơn..."
                className="w-full pl-10 pr-4 py-3 bg-white border border-[#DED9CC] text-sm focus:outline-none focus:border-[#56624A]"
              />
            </div>
            <button
              type="submit"
              disabled={lookupLoading}
              className="px-6 py-3 bg-[#3A1512] text-[#F1E6D0] text-sm font-semibold hover:bg-[#5B2420] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>{lookupLoading ? 'Đang tìm...' : 'Tra cứu ngay'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
          {lookupError && (
            <p className="mt-3 text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">{lookupError}</p>
          )}
        </div>

        {/* Phần đơn hàng đã đặt */}
        {!currentUser ? (
          <div className="text-center py-16 bg-[#FBFAF6] border border-[#D9B672]/30">
            <Package className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-serif mb-2">Vui lòng đăng nhập để xem đơn hàng của bạn</p>
            <p className="text-xs text-[#777568] mb-5">Hoặc sử dụng khung tra cứu mã đơn hàng / mã vận đơn ở trên.</p>
            <button
              onClick={() => setIsAuthOpen(true)}
              className="px-8 py-3 bg-[#3A1512] text-[#F1E6D0] text-sm font-semibold hover:bg-[#5B2420] transition-colors cursor-pointer"
            >
              Đăng nhập ngay
            </button>
          </div>
        ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-[#292820]">Đơn Hàng Đã Đặt</h2>
            <button
              onClick={loadMyOrders}
              disabled={ordersLoading}
              className="flex items-center gap-1.5 text-xs text-[#56624A] hover:text-[#3A1512] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
          </div>

          {ordersLoading ? (
            <div className="text-center py-16">
              <RefreshCw className="w-8 h-8 mx-auto mb-3 opacity-40 animate-spin" />
              <p className="text-sm text-[#777568]">Đang tải đơn hàng...</p>
            </div>
          ) : myOrders.length === 0 ? (
            <div className="text-center py-16 bg-[#FBFAF6] border border-[#D9B672]/30">
              <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-serif text-base mb-1">Bạn chưa có đơn hàng nào</p>
              <p className="text-xs text-[#777568] mb-5">Hãy khám phá bộ sưu tập trang sức của chúng tôi</p>
              <Link
                href="/nhan"
                className="inline-block px-6 py-2.5 bg-[#3A1512] text-[#F1E6D0] text-sm font-semibold hover:bg-[#5B2420] transition-colors"
              >
                Mua sắm ngay
              </Link>
            </div>
          ) : (
            myOrders.map((order) => {
              const statusKey = order.status || 'pending';
              const status = STATUS_CONFIG[statusKey] || STATUS_CONFIG.pending;
              const orderDate = order.createdAt
                ? new Date(order.createdAt).toLocaleDateString('vi-VN')
                : '—';
              const items: any[] = order.items || [];
              const total = order.totalAmount ?? order.total ?? 0;
              const orderNum = order.orderNumber || order.id || '—';
              return (
                <div key={orderNum} className="bg-white border border-[#D9B672]/30 p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
                    <div>
                      <p className="font-semibold text-[#3A1512]">#{orderNum}</p>
                      <p className="text-xs text-[#7B5B46] mt-0.5">Đặt ngày {orderDate}</p>
                    </div>
                    <span className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 border ${status.color}`}>
                      {status.icon}
                      {status.label}
                    </span>
                  </div>
                  {items.length > 0 && (
                    <div className="border-t border-[#D9B672]/20 pt-4 space-y-1">
                      {items.map((item: any, i: number) => (
                        <div key={i} className="flex justify-between text-sm py-0.5">
                          <span className="flex-1 pr-3 line-clamp-2">
                            {item.productName || item.name} × {item.quantity ?? item.qty ?? 1}
                          </span>
                          <span className="whitespace-nowrap font-semibold">
                            {formatVND((item.unitPrice ?? item.price ?? 0) * (item.quantity ?? item.qty ?? 1))}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="border-t border-[#D9B672]/20 mt-3 pt-3 flex justify-between items-center">
                    <span className="text-sm text-[#7B5B46]">Tổng cộng</span>
                    <span className="whitespace-nowrap font-bold text-[#3A1512] text-base">{formatVND(total)}</span>
                  </div>
                  <div className="mt-3 text-right">
                    <Link
                      href={`/don-hang/${encodeURIComponent(orderNum)}`}
                      className="inline-flex items-center gap-1 text-xs text-[#56624A] hover:text-[#3A1512] font-semibold underline underline-offset-2 transition-colors"
                    >
                      Xem chi tiết <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
        )}
      </main>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={() => {}}
        onRemoveItem={() => {}}
        onClearCart={() => {}}
      />

      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} onSuccess={handleAuthSuccess} />

      <Footer />
    </div>
  );
}
