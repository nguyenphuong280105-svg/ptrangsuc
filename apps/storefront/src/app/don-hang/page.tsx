'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AuthModal } from '@/components/AuthModal';
import { CartDrawer } from '@/components/CartDrawer';
import { Package, Clock, CheckCircle2, Truck, XCircle, Search, ArrowRight } from 'lucide-react';
import { formatVND } from '@ptrangsuc/shared-types';
import { lookupApiOrder } from '@/lib/api';

const MOCK_ORDERS = [
  {
    id: 'PTS-2411-001',
    date: '08/11/2026',
    status: 'processing',
    total: 8900000,
    items: [{ name: 'Nhẫn Nguyệt Quang Vàng 18K Đính Ruby', qty: 1, price: 8900000 }],
  },
  {
    id: 'PTS-2411-002',
    date: '01/11/2026',
    status: 'delivered',
    total: 7200000,
    items: [{ name: 'Nhẫn Ngọc Bích Mặt Vuông Vàng 14K', qty: 1, price: 7200000 }],
  },
];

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
    const savedUser = readJsonStorage<any>('pts_user');
    if (savedUser) setCurrentUser(savedUser);
  }, []);

  const handleAuthSuccess = (user: any) => {
    setCurrentUser(user);
    try { localStorage.setItem('pts_user', JSON.stringify(user)); } catch {}
  };

  const handleLogout = () => {
    setCurrentUser(null);
    try { localStorage.removeItem('pts_user'); } catch {}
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

        {!currentUser ? (
          <div className="text-center py-20">
            <Package className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-serif mb-2">Vui lòng đăng nhập để xem đơn hàng</p>
            <button
              onClick={() => setIsAuthOpen(true)}
              className="mt-4 px-8 py-3 bg-[#3A1512] text-[#F1E6D0] text-sm font-semibold hover:bg-[#5B2420] transition-colors cursor-pointer"
            >
              Đăng nhập ngay
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {MOCK_ORDERS.map((order) => {
              const status = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
              return (
                <div key={order.id} className="bg-white border border-[#D9B672]/30 p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="font-semibold text-[#3A1512]">#{order.id}</p>
                      <p className="text-xs text-[#7B5B46] mt-0.5">Đặt ngày {order.date}</p>
                    </div>
                    <span className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 border ${status.color}`}>
                      {status.icon}
                      {status.label}
                    </span>
                  </div>
                  <div className="border-t border-[#D9B672]/20 pt-4">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex justify-between text-sm py-1">
                        <span>{item.name} × {item.qty}</span>
                        <span className="whitespace-nowrap font-semibold">{formatVND(item.price)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-[#D9B672]/20 mt-3 pt-3 flex justify-between items-center">
                    <span className="text-sm text-[#7B5B46]">Tổng cộng</span>
                    <span className="whitespace-nowrap font-bold text-[#3A1512]">{formatVND(order.total)}</span>
                  </div>
                </div>
              );
            })}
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
