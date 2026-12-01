'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Compass,
  LayoutDashboard, Package, Gem, Mail, Download, Copy, RefreshCw, ShoppingCart, Archive, FileText,
  Menu as MenuIcon, Image as ImageIcon, BookOpen, Tag, Palette, Search,
  Users, Settings, History, Plus, Pencil, Trash2, Eye, Check, X,
  Save, RotateCcw, AlertTriangle, ExternalLink, Printer, Shield, Clock, CreditCard,
  ArrowUpRight, Sparkles, Filter, ChevronRight, HelpCircle, Upload, Star, ArrowLeft, ArrowRight, Bell
} from 'lucide-react';
import { OrderStatus, FengShuiElement, formatVND } from '@ptrangsuc/shared-types';
import { productLabels as labels } from './product-labels';

const API_BASE_URL = '/api';

function adminFetch(url: string, options: RequestInit = {}) {
  const csrfToken = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('pts_admin_csrf='))
    ?.slice('pts_admin_csrf='.length);
  return fetch(url, {
    ...options,
    credentials: 'same-origin',
    headers: {
      ...options.headers,
      ...(csrfToken ? { 'X-CSRF-Token': decodeURIComponent(csrfToken) } : {}),
    },
  });
}

export function AdminControlPanel({
  adminRole,
  adminName,
  initialMustChangePassword = false,
}: {
  adminRole: 'super_admin' | 'admin' | 'staff';
  adminName: string;
  initialMustChangePassword?: boolean;
}) {
  const [activeModule, setActiveModule] = useState<
    | 'dashboard'
    | 'products'
    | 'gemstones'
    | 'orders'
    | 'customers'
    | 'inventory'
    | 'page_builder'
    | 'menus'
    | 'media'
    | 'blog'
    | 'promotions'
    | 'vouchers'
    | 'consultations'
    | 'personality_quiz'
    | 'appearance'
    | 'seo'
    | 'users'
    | 'settings'
    | 'audit_log'
  >(adminRole === 'staff' ? 'products' : 'dashboard');

  const [notification, setNotification] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [liveOrders, setLiveOrders] = useState<AdminOrder[]>([]);
  const [seenOrderNumbers, setSeenOrderNumbers] = useState<string[]>([]);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [newOrderBanner, setNewOrderBanner] = useState<AdminOrder | null>(null);
  const [ordersRefreshSignal, setOrdersRefreshSignal] = useState(0);
  const knownOrderNumbersRef = useRef<Set<string> | null>(null);
  const notifiedPaymentRef = useRef<Set<string>>(new Set());
  const notifDropdownRef = useRef<HTMLDivElement | null>(null);
  const [mustChangePassword, setMustChangePassword] = useState(initialMustChangePassword);
  const [showPasswordDialog, setShowPasswordDialog] = useState(initialMustChangePassword);
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const playOrderChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const notes = [880, 1174.66];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.001, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.3);
      });
    } catch {
      // Ignore audio restrictions before user gesture
    }
  }, []);

  const persistSeenOrders = useCallback((orderNumbers: string[]) => {
    const trimmed = orderNumbers.slice(-200);
    setSeenOrderNumbers(trimmed);
    try {
      localStorage.setItem('pts_admin_seen_orders', JSON.stringify(trimmed));
    } catch {
      // ignore
    }
  }, []);

  const markOrderAsRead = useCallback((orderNumber: string) => {
    setSeenOrderNumbers((prev) => {
      if (prev.includes(orderNumber)) return prev;
      const next = [...prev, orderNumber].slice(-200);
      try {
        localStorage.setItem('pts_admin_seen_orders', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const markAllOrdersAsRead = useCallback(() => {
    const allNums = liveOrders.map((o) => o.orderNumber).filter(Boolean);
    persistSeenOrders(Array.from(new Set([...seenOrderNumbers, ...allNums])));
  }, [liveOrders, persistSeenOrders, seenOrderNumbers]);

  const pollAdminOrders = useCallback(async () => {
    try {
      const res = await adminFetch(`${API_BASE_URL}/admin/orders`);
      if (!res.ok) return;
      const result = await res.json();
      const fetched: AdminOrder[] = Array.isArray(result?.data) ? result.data : [];
      setLiveOrders(fetched);

      if (knownOrderNumbersRef.current === null) {
        let savedSeen: string[] = [];
        let hasSavedKey = false;
        try {
          const raw = localStorage.getItem('pts_admin_seen_orders');
          if (raw) {
            savedSeen = JSON.parse(raw);
            hasSavedKey = true;
          }
        } catch {}

        if (!hasSavedKey) {
          // Lần đầu mở trang: giữ các đơn đang chờ xác nhận là chưa đọc, đánh dấu các đơn cũ đã xử lý là đã đọc
          const initialSeen = fetched
            .filter((o) => String(o.status || '').toLowerCase() !== 'pending')
            .map((o) => o.orderNumber);
          persistSeenOrders(initialSeen);
        } else {
          setSeenOrderNumbers(savedSeen);
        }

        knownOrderNumbersRef.current = new Set(fetched.map((o) => o.orderNumber));
        for (const o of fetched) {
          if (o.customerNotifiedPayment) notifiedPaymentRef.current.add(o.orderNumber);
        }
        return;
      }

      // Kiểm tra có đơn hàng mới vừa được đặt hay không
      const newlyArrived = fetched.filter((o) => !knownOrderNumbersRef.current?.has(o.orderNumber));
      const newlyPaidNotified = fetched.filter(
        (o) => o.customerNotifiedPayment && !notifiedPaymentRef.current.has(o.orderNumber)
      );

      for (const o of fetched) {
        knownOrderNumbersRef.current.add(o.orderNumber);
        if (o.customerNotifiedPayment) notifiedPaymentRef.current.add(o.orderNumber);
      }

      if (newlyArrived.length > 0) {
        const latest = newlyArrived[0];
        setNewOrderBanner(latest);
        setOrdersRefreshSignal((n) => n + 1);
        playOrderChime();
      } else if (newlyPaidNotified.length > 0) {
        const paidOrder = newlyPaidNotified[0];
        setOrdersRefreshSignal((n) => n + 1);
        showToast(`💳 Khách báo đã chuyển khoản đơn #${paidOrder.orderNumber}`);
        playOrderChime();
      }
    } catch {
      // Bỏ qua lỗi mạng tạm thời khi polling ngầm
    }
  }, [persistSeenOrders, playOrderChime]);

  useEffect(() => {
    void pollAdminOrders();
    const interval = setInterval(() => {
      void pollAdminOrders();
    }, 8000);
    return () => clearInterval(interval);
  }, [pollAdminOrders]);

  useEffect(() => {
    if (!notifDropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(e.target as Node)) {
        setNotifDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [notifDropdownOpen]);

  const unreadOrders = liveOrders.filter((o) => !seenOrderNumbers.includes(o.orderNumber));
  const pendingOrdersCount = liveOrders.filter((o) => String(o.status || '').toLowerCase() === 'pending').length;

  const accessibleModules = !adminRole || adminRole === 'super_admin'
    ? null
    : adminRole === 'admin'
      ? new Set(['dashboard', 'products', 'gemstones', 'orders', 'customers', 'inventory', 'page_builder', 'menus', 'media', 'blog', 'promotions', 'vouchers', 'consultations', 'personality_quiz', 'appearance', 'seo', 'audit_log'])
      : new Set(['products', 'orders', 'customers']);

  const handleLogout = async () => {
    const response = await adminFetch('/api/admin/logout', { method: 'POST' });
    if (!response.ok) {
      showToast('Không thể đăng xuất. Vui lòng thử lại.');
      return;
    }
    window.location.assign('/admin/login');
  };

  const handlePasswordChange = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError('');

    if (nextPassword.length < 12) {
      setPasswordError('Mật khẩu mới phải có ít nhất 12 ký tự.');
      return;
    }

    if (confirmPassword && nextPassword !== confirmPassword) {
      setPasswordError('Mật khẩu xác nhận không trùng khớp.');
      return;
    }

    if (currentPassword === nextPassword) {
      setPasswordError('Mật khẩu mới không được trùng với mật khẩu hiện tại.');
      return;
    }

    setIsChangingPassword(true);
    try {
      const response = await adminFetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ currentPassword, newPassword: nextPassword }),
      });
      const result = await response.json();
      if (!response.ok) {
        setPasswordError(result?.error?.message || result?.message || 'Không thể đổi mật khẩu.');
        return;
      }
      setCurrentPassword('');
      setNextPassword('');
      setConfirmPassword('');
      setMustChangePassword(false);
      setShowPasswordDialog(false);
      showToast('Đã đổi mật khẩu thành công! Bạn có thể tiếp tục sử dụng hệ thống.');
    } catch {
      setPasswordError('Không thể kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F0E8] text-[#2A2820] flex flex-col font-sans overflow-x-clip">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-5 right-3 sm:right-5 z-50 max-w-[calc(100vw-1.5rem)] bg-[#3F1713] text-[#F1E6D0] border border-[#D9B672] px-4 py-2.5 shadow-xl text-xs font-medium flex items-center gap-2 animate-fade-in">
          <Check className="w-4 h-4 shrink-0 text-[#EBCB8B]" />
          <span>{notification}</span>
        </div>
      )}

      {/* New Order Alert Banner */}
      {newOrderBanner && (
        <div className="fixed bottom-4 right-3 sm:top-20 sm:bottom-auto sm:right-5 z-50 w-[calc(100vw-1.5rem)] sm:w-96 bg-[#FFFDF8] text-[#2A2820] border-2 border-[#D9B672] p-3.5 shadow-2xl space-y-2 animate-fade-in">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-[#3F1713] text-[#EBCB8B]">
                <Bell className="w-4 h-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#3F1713] uppercase tracking-wider">Có đơn hàng mới!</p>
                <p className="text-[11px] font-mono font-semibold text-[#8A6420]">#{newOrderBanner.orderNumber}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNewOrderBanner(null)}
              className="text-[#8A8578] hover:text-[#2A2820] p-1 cursor-pointer"
              aria-label="Đóng thông báo đơn mới"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="text-xs text-[#5B473B] bg-[#FAF8F3] border border-[#E5E0D5] px-2.5 py-2 space-y-0.5">
            <p className="truncate"><strong className="text-[#2A2820]">{newOrderBanner.customerName}</strong> · {newOrderBanner.phone}</p>
            <p className="truncate text-[11px]">{newOrderBanner.productName}</p>
            <p className="font-bold text-[#3F1713] pt-0.5">
              {formatVND(newOrderBanner.totalAmount)} · {newOrderBanner.paymentMethod === 'BANK_TRANSFER' ? 'Chuyển khoản QR' : 'COD'}
            </p>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                markOrderAsRead(newOrderBanner.orderNumber);
                setNewOrderBanner(null);
              }}
              className="px-2.5 py-1.5 text-[11px] text-[#7B5B46] hover:text-[#2A2820] cursor-pointer"
            >
              Đã xem
            </button>
            <button
              type="button"
              onClick={() => {
                markOrderAsRead(newOrderBanner.orderNumber);
                setNewOrderBanner(null);
                setActiveModule('orders');
              }}
              className="px-3 py-1.5 bg-[#3F1713] text-[#F1E6D0] text-[11px] font-semibold hover:bg-[#5B2420] transition-colors cursor-pointer"
            >
              Xem đơn ngay →
            </button>
          </div>
        </div>
      )}

      {/* Top Admin Header */}
      <header className="h-14 sm:h-16 bg-[#3F1713] text-[#F1E6D0] border-b border-[#D9B672]/30 px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0 sticky top-0 z-40">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen((prev) => !prev)}
            className="lg:hidden flex items-center justify-center w-9 h-9 text-[#EBCB8B] hover:bg-[#5B2420] border border-[#D9B672]/30 shrink-0 cursor-pointer"
            aria-label={mobileSidebarOpen ? 'Đóng menu quản trị' : 'Mở menu quản trị'}
          >
            {mobileSidebarOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <span className="font-serif text-lg sm:text-2xl font-bold tracking-wider text-[#EBCB8B] whitespace-nowrap">ptrangsuc</span>
            <span className="hidden md:inline-block text-[10px] bg-[#B8965A] text-[#2A2820] px-2 py-0.5 font-bold uppercase tracking-widest whitespace-nowrap">
              Bảng điều khiển quản trị
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          {/* Notification Bell Dropdown */}
          <div className="relative" ref={notifDropdownRef}>
            <button
              type="button"
              onClick={() => setNotifDropdownOpen((prev) => !prev)}
              className="relative flex items-center justify-center w-9 h-9 bg-[#5B2420] hover:bg-[#8A6420] text-[#EBCB8B] border border-[#D9B672]/40 transition-colors cursor-pointer"
              aria-label="Thông báo đơn hàng"
              title="Thông báo đơn hàng"
            >
              <Bell className="w-4 h-4" />
              {unreadOrders.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-[#D92D20] text-white text-[10px] font-bold flex items-center justify-center border border-[#3F1713]">
                  {unreadOrders.length > 99 ? '99+' : unreadOrders.length}
                </span>
              )}
            </button>

            {notifDropdownOpen && (
              <div className="fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 bg-[#FFFDF8] text-[#2A2820] border border-[#D9B672] shadow-2xl z-50 flex flex-col max-h-[75vh]">
                <div className="px-3.5 py-2.5 bg-[#3F1713] text-[#F1E6D0] flex items-center justify-between border-b border-[#D9B672]/40">
                  <div className="flex items-center gap-2">
                    <Bell className="w-3.5 h-3.5 text-[#EBCB8B]" />
                    <span className="text-xs font-bold">Thông báo đơn hàng</span>
                    {unreadOrders.length > 0 && (
                      <span className="px-1.5 py-0.5 bg-[#D9B672] text-[#3F1713] text-[10px] font-bold">
                        {unreadOrders.length} mới
                      </span>
                    )}
                  </div>
                  {unreadOrders.length > 0 && (
                    <button
                      type="button"
                      onClick={markAllOrdersAsRead}
                      className="text-[11px] text-[#EBCB8B] hover:underline cursor-pointer"
                    >
                      Đánh dấu đã đọc
                    </button>
                  )}
                </div>

                <div className="overflow-y-auto divide-y divide-[#E5E0D5] flex-1">
                  {liveOrders.length === 0 ? (
                    <div className="py-8 px-4 text-center text-xs text-[#8A8578]">
                      Chưa có đơn hàng nào.
                    </div>
                  ) : (
                    liveOrders.slice(0, 12).map((order) => {
                      const isUnread = !seenOrderNumbers.includes(order.orderNumber);
                      const timeStr = order.createdAt
                        ? new Date(order.createdAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })
                        : '';
                      return (
                        <button
                          key={order.orderNumber}
                          type="button"
                          onClick={() => {
                            markOrderAsRead(order.orderNumber);
                            setNotifDropdownOpen(false);
                            setActiveModule('orders');
                          }}
                          className={`w-full text-left px-3.5 py-2.5 hover:bg-[#FAF3E0] transition-colors cursor-pointer flex items-start gap-2.5 ${
                            isUnread ? 'bg-[#FAF6EA]' : 'bg-white'
                          }`}
                        >
                          <span
                            className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                              isUnread ? 'bg-[#D92D20]' : 'bg-[#DED9CC]'
                            }`}
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#3F1713] font-mono truncate">
                                #{order.orderNumber}
                              </span>
                              <span className="text-[10px] text-[#8A8578] shrink-0">{timeStr}</span>
                            </div>
                            <p className="text-xs text-[#2A2820] truncate">
                              <strong>{order.customerName}</strong> · {order.phone}
                            </p>
                            <p className="text-[11px] text-[#7B5B46] truncate">{order.productName}</p>
                            <div className="flex items-center justify-between pt-0.5 text-[11px]">
                              <span className="font-bold text-[#3F1713]">{formatVND(order.totalAmount)}</span>
                              <span className="text-[10px] px-1.5 py-0.5 bg-[#F3EFE6] text-[#5B473B] border border-[#DED9CC]">
                                {order.customerNotifiedPayment
                                  ? 'Khách báo đã CK'
                                  : orderStatusLabels[String(order.status || '').toUpperCase()] || order.status}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="p-2.5 bg-[#FAF8F3] border-t border-[#E5E0D5] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => void pollAdminOrders()}
                    className="text-[11px] text-[#5B473B] hover:text-[#2A2820] flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Cập nhật
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      markAllOrdersAsRead();
                      setNotifDropdownOpen(false);
                      setActiveModule('orders');
                    }}
                    className="text-[11px] font-semibold text-[#3F1713] hover:underline cursor-pointer"
                  >
                    Mở quản lý đơn hàng →
                  </button>
                </div>
              </div>
            )}
          </div>

          <a
            href={process.env.NEXT_PUBLIC_STOREFRONT_URL || 'http://localhost:3088'}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-xs font-medium bg-[#5B2420] hover:bg-[#8A6420] text-[#EBCB8B] px-2.5 sm:px-3.5 py-1.5 border border-[#D9B672]/40 transition-colors whitespace-nowrap"
            title="Mở cửa hàng trong thẻ mới"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#EBCB8B]" />
            <span className="hidden sm:inline">Xem cửa hàng</span>
            <span className="sm:hidden">Cửa hàng</span>
            <ExternalLink className="w-3 h-3 ml-0.5 opacity-80" />
          </a>

          <div className="hidden md:flex items-center gap-2 pl-3 border-l border-[#D9B672]/20 text-xs text-[#D8C6A6]">
            <Shield className="w-4 h-4 text-[#D9B672]" />
            <span className="font-medium text-[#F1E6D0]">{adminName}</span>
            {mustChangePassword && (
              <span className="text-[10px] bg-amber-500 text-black font-bold px-1.5 py-0.5 uppercase tracking-wider">
                Cần đổi mật khẩu
              </span>
            )}
          </div>
          <button type="button" onClick={() => setShowPasswordDialog(true)} className="hidden sm:inline-block text-xs text-[#EBCB8B] hover:underline whitespace-nowrap cursor-pointer">
            Đổi mật khẩu
          </button>
          <button type="button" onClick={() => void handleLogout()} className="text-xs text-[#EBCB8B] hover:underline whitespace-nowrap cursor-pointer">
            Đăng xuất
          </button>
        </div>
      </header>

      {/* Main Workspace: Sidebar + Module Content */}
      <div className="flex flex-1 relative min-w-0">
        {/* Mobile backdrop */}
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 top-14 bg-black/40 z-30 lg:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* WordPress / Joomla Style Left Sidebar (Drawer on mobile, fixed column on desktop) */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 top-14 sm:top-16 lg:top-0 z-40 w-72 lg:w-64 bg-[#FFFFFF] border-r border-[#E5E0D5] flex flex-col shrink-0 overflow-y-auto transition-transform duration-200 ${
            mobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="p-3 border-b border-[#E5E0D5] flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#8A8578]">
            <span>Quản trị hệ thống</span>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden text-[#8A8578] hover:text-[#2A2820] p-1 cursor-pointer"
              aria-label="Đóng thanh bên"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <nav className="flex-1 p-2 space-y-0.5 text-xs font-medium">
            {[
              { id: 'dashboard', label: 'Bàn làm việc (Dashboard)', icon: LayoutDashboard },
              { id: 'products', label: 'Sản phẩm & Biến thể', icon: Package },
              { id: 'gemstones', label: 'Đá quý & Ngũ hành', icon: Gem },
              { id: 'orders', label: 'Đơn hàng & Thanh toán', icon: ShoppingCart },
              { id: 'customers', label: 'Khách hàng', icon: Users },
              { id: 'inventory', label: 'Tồn kho & Nguyên liệu', icon: Archive },
              { id: 'page_builder', label: 'Trình dựng trang (CMS)', icon: FileText },
              { id: 'menus', label: 'Menu điều hướng', icon: MenuIcon },
              { id: 'media', label: 'Thư viện hình ảnh', icon: ImageIcon },
              { id: 'blog', label: 'Bài viết & Kiến thức', icon: BookOpen },
              { id: 'promotions', label: 'Banners & Khuyến mãi', icon: Tag },
              { id: 'vouchers', label: 'Đăng ký nhận tin & mã ưu đãi', icon: Mail },
              { id: 'consultations', label: 'Tư vấn bản mệnh', icon: Compass },
              { id: 'personality_quiz', label: 'Trắc nghiệm phong thủy', icon: Sparkles },
              { id: 'appearance', label: 'Giao diện & Thương hiệu', icon: Palette },
              { id: 'seo', label: 'Tối ưu hóa SEO', icon: Search },
              { id: 'users', label: 'Nhân viên & Phân quyền', icon: Shield },
              { id: 'settings', label: 'Cài đặt hệ thống', icon: Settings },
              { id: 'audit_log', label: 'Nhật ký thay đổi', icon: History },
            ].filter((item) => !accessibleModules || accessibleModules.has(item.id)).map((item) => {
              const Icon = item.icon;
              const isActive = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveModule(item.id as any);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 transition-colors cursor-pointer text-left rounded-none ${
                    isActive
                      ? 'bg-[#4A5240] text-[#FFFFFF] font-semibold'
                      : 'text-[#2A2820] hover:bg-[#F5F0E8] hover:text-[#4A5240]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#EBCB8B]' : 'text-[#8A8578]'}`} />
                  <span className="truncate flex-1">{item.label}</span>
                  {item.id === 'orders' && (unreadOrders.length > 0 || pendingOrdersCount > 0) && (
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                        unreadOrders.length > 0
                          ? 'bg-[#D92D20] text-white'
                          : isActive
                            ? 'bg-[#EBCB8B] text-[#3F1713]'
                            : 'bg-[#F3E6C4] text-[#3F1713]'
                      }`}
                    >
                      {unreadOrders.length > 0 ? `${unreadOrders.length} mới` : pendingOrdersCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
          {/* Mobile-only account & password actions in sidebar footer */}
          <div className="sm:hidden p-3 border-t border-[#E5E0D5] bg-[#FAF8F3] space-y-2 text-xs">
            <div className="flex items-center gap-2 text-[#5B473B]">
              <Shield className="w-4 h-4 text-[#8A6420]" />
              <span className="font-semibold truncate">{adminName}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileSidebarOpen(false);
                setShowPasswordDialog(true);
              }}
              className="w-full py-2 px-3 border border-[#D9B672] text-[#3F1713] font-medium text-left bg-white cursor-pointer"
            >
              Đổi mật khẩu
            </button>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 min-w-0 overflow-y-auto p-3 sm:p-6 lg:p-8">
          {activeModule === 'dashboard' && <DashboardModule onNavigate={setActiveModule} liveOrders={liveOrders} />}
          {activeModule === 'products' && <ProductsModule onToast={showToast} canManageInventory={adminRole !== 'staff'} />}
          {activeModule === 'gemstones' && <GemstonesModule onToast={showToast} />}
          {activeModule === 'orders' && (
            <OrdersModule
              onToast={showToast}
              adminName={adminName}
              refreshSignal={ordersRefreshSignal}
              onOrdersSynced={() => void pollAdminOrders()}
            />
          )}
          {activeModule === 'customers' && <CustomersModule onToast={showToast} />}
          {activeModule === 'inventory' && <InventoryModule onToast={showToast} />}
          {activeModule === 'page_builder' && <PageBuilderModule onToast={showToast} />}
          {activeModule === 'menus' && <MenusModule onToast={showToast} />}
          {activeModule === 'media' && <MediaModule onToast={showToast} />}
          {activeModule === 'blog' && <BlogModule onToast={showToast} />}
          {activeModule === 'promotions' && <PromotionsModule onToast={showToast} />}
          {activeModule === 'vouchers' && <NewsletterVouchersModule onToast={showToast} />}
          {activeModule === 'consultations' && <ConsultationsAnalyticsModule onToast={showToast} />}
          {activeModule === 'personality_quiz' && <PersonalityQuizAnalyticsModule onToast={showToast} />}
          {activeModule === 'appearance' && <AppearanceModule onToast={showToast} />}
          {activeModule === 'seo' && <SeoModule onToast={showToast} />}
          {activeModule === 'users' && <UsersModule onToast={showToast} />}
          {activeModule === 'settings' && <SettingsModule onToast={showToast} adminRole={adminRole} />}
          {activeModule === 'audit_log' && <AuditLogModule onToast={showToast} />}
        </main>
      </div>
      {showPasswordDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handlePasswordChange}
            className="w-full max-w-lg border border-[#D9B672] bg-[#FFFDF8] p-7 shadow-2xl space-y-5"
          >
            <div className="flex items-center gap-3 border-b border-[#D9B672]/30 pb-4">
              <div className="flex h-10 w-10 items-center justify-center border border-[#D9B672] bg-[#3F1713] text-[#EBCB8B]">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-serif text-xl font-bold text-[#3F1713]">
                  {mustChangePassword ? 'Yêu cầu đổi mật khẩu lần đầu' : 'Đổi mật khẩu quản trị'}
                </h2>
                <p className="text-xs text-[#7B5B46]">
                  {mustChangePassword ? 'Bảo mật tài khoản quản trị viên' : 'Cập nhật mật khẩu định kỳ'}
                </p>
              </div>
            </div>

            {mustChangePassword && (
              <div className="border border-amber-300 bg-amber-50 p-4 text-[#8A6420]">
                <div className="flex items-center gap-2 font-bold text-sm text-[#8A6420]">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>Vui lòng đổi mật khẩu trước khi tiếp tục</span>
                </div>
                <p className="mt-1.5 text-xs text-[#6B4E1B] leading-relaxed">
                  Tài khoản quản trị của bạn vừa được khởi tạo từ cấu hình môi trường phát triển (.env). Để đảm bảo an toàn, bạn bắt buộc phải đổi sang mật khẩu riêng (tối thiểu 12 ký tự) trước khi truy cập vào hệ thống quản lý.
                </p>
              </div>
            )}

            {passwordError && (
              <div className="border border-red-300 bg-red-50 p-3 text-xs text-red-800 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{passwordError}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#3F1713]">
                  Mật khẩu hiện tại
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="Nhập mật khẩu hiện tại..."
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  className="mt-1 w-full border border-[#D9D0C0] bg-white px-3 py-2 text-sm outline-none focus:border-[#8A6420]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#3F1713]">
                  Mật khẩu mới (tối thiểu 12 ký tự)
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                  placeholder="Nhập mật khẩu mới mạnh..."
                  value={nextPassword}
                  onChange={(event) => setNextPassword(event.target.value)}
                  className="mt-1 w-full border border-[#D9D0C0] bg-white px-3 py-2 text-sm outline-none focus:border-[#8A6420]"
                />
                <p className="mt-1 text-[11px] text-[#8A8578]">
                  Không sử dụng mật khẩu ngắn hoặc mật khẩu thông dụng như admin123, 123456, password...
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#3F1713]">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                  placeholder="Nhập lại mật khẩu mới..."
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="mt-1 w-full border border-[#D9D0C0] bg-white px-3 py-2 text-sm outline-none focus:border-[#8A6420]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-[#D9B672]/30">
              {!mustChangePassword && (
                <button
                  type="button"
                  onClick={() => setShowPasswordDialog(false)}
                  className="border border-[#D9D0C0] px-4 py-2 text-xs font-medium text-[#7B5B46] hover:bg-[#FAF8F5]"
                >
                  Hủy
                </button>
              )}
              <button
                type="submit"
                disabled={isChangingPassword}
                className="border border-[#D9B672] bg-[#3F1713] px-5 py-2.5 text-xs font-semibold text-[#F1E6D0] hover:bg-[#5B2420] transition-colors disabled:opacity-60 flex items-center gap-2"
              >
                {isChangingPassword ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#EBCB8B]" />
                    <span>Đang cập nhật...</span>
                  </>
                ) : (
                  <span>Lưu mật khẩu mới</span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ─── MODULE 1: DASHBOARD ──────────────────────────────────────────────────────
function DashboardModule({ onNavigate, liveOrders = [] }: { onNavigate: (mod: any) => void; liveOrders?: AdminOrder[] }) {
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    setCurrentTime(new Date().toLocaleTimeString('vi-VN'));
  }, []);

  const totalRevenue = liveOrders
    .filter((o) => String(o.status || '').toLowerCase() !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const pendingOrders = liveOrders.filter((o) => String(o.status || '').toLowerCase() === 'pending');
  const recentOrders = liveOrders.slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#2A2820]">Tổng quan tình hình kinh doanh</h1>
          <p className="text-xs text-[#8A8578] mt-1">Số liệu thống kê doanh thu, đơn hàng và lượng tồn kho hôm nay.</p>
        </div>
        <div className="text-xs text-[#8A8578] bg-[#FFFFFF] border border-[#E5E0D5] px-3 py-1.5">
          Cập nhật tức thời: {currentTime || 'Đang cập nhật...'}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Tổng giá trị đơn hàng', value: formatVND(totalRevenue), change: `${liveOrders.length} đơn trên hệ thống`, color: '#4A5240' },
          { label: 'Đơn hàng mới chờ duyệt', value: `${pendingOrders.length} đơn`, change: pendingOrders.length > 0 ? 'Cần xác nhận xử lý' : 'Đã xử lý hết', color: '#B8965A' },
          { label: 'Sản phẩm đang bán', value: '38 sản phẩm', change: '6 danh mục hoạt động', color: '#3F1713' },
          { label: 'Cảnh báo sắp hết hàng', value: '3 loại đá', change: 'Thạch anh tóc vàng & Mã não', color: '#B42318' },
        ].map((kpi, i) => (
          <div key={i} className="bg-[#FFFFFF] border border-[#E5E0D5] p-5 shadow-sm">
            <p className="text-xs text-[#8A8578] font-medium uppercase tracking-wider">{kpi.label}</p>
            <p className="mt-2 whitespace-nowrap font-serif text-2xl font-bold" style={{ color: kpi.color }}>{kpi.value}</p>
            <p className="text-[11px] text-[#8A8578] mt-1.5">{kpi.change}</p>
          </div>
        ))}
      </div>

      {/* Recent Orders & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#FFFFFF] border border-[#E5E0D5] p-4 sm:p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-serif font-bold text-base text-[#2A2820]">Đơn hàng mới nhất</h2>
            <button
              onClick={() => onNavigate('orders')}
              className="text-xs text-[#B8965A] hover:underline font-medium cursor-pointer"
            >
              Xem tất cả →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F5] text-[#8A8578] border-b border-[#E5E0D5]">
                <tr>
                  <th className="py-2.5 px-3">Mã đơn</th>
                  <th className="py-2.5 px-3">Khách hàng</th>
                  <th className="py-2.5 px-3">Tổng tiền</th>
                  <th className="py-2.5 px-3">Trạng thái</th>
                  <th className="py-2.5 px-3">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D5]">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[#8A8578]">
                      Chưa có đơn hàng nào trên hệ thống.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => {
                    const st = String(order.status || 'pending').toUpperCase();
                    const badgeClass =
                      st === 'PENDING'
                        ? 'bg-amber-100 text-amber-800'
                        : st === 'PROCESSING'
                          ? 'bg-blue-100 text-blue-800'
                          : st === 'SHIPPING'
                            ? 'bg-purple-100 text-purple-800'
                            : st === 'CANCELLED'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-emerald-100 text-emerald-800';
                    return (
                      <tr key={order.orderNumber} className="hover:bg-[#FAF8F5]">
                        <td className="py-3 px-3 font-mono font-medium">#{order.orderNumber}</td>
                        <td className="py-3 px-3">{order.customerName}</td>
                        <td className="py-3 px-3 font-medium whitespace-nowrap">{formatVND(order.totalAmount)}</td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}>
                            {orderStatusLabels[st] || order.status}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <button onClick={() => onNavigate('orders')} className="text-[#B8965A] hover:underline cursor-pointer">Chi tiết</button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Launchpad */}
        <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-6 shadow-sm space-y-4">
          <h2 className="font-serif font-bold text-base text-[#2A2820]">Lối tắt thao tác nhanh</h2>
          <div className="space-y-2">
            {[
              { label: '+ Thêm sản phẩm trang sức mới', mod: 'products' },
              { label: '🧱 Chỉnh sửa khối giao diện trang chủ', mod: 'page_builder' },
              { label: '🖼️ Tải ảnh sản phẩm lên thư viện', mod: 'media' },
              { label: '🏷️ Tạo mã giảm giá / khuyến mãi', mod: 'promotions' },
              { label: '🎨 Thay đổi logo hoặc màu sắc thương hiệu', mod: 'appearance' },
            ].map((action, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onNavigate(action.mod)}
                className="w-full text-left p-3 bg-[#FAF8F5] hover:bg-[#F5F0E8] border border-[#E5E0D5] text-xs font-medium transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>{action.label}</span>
                <ChevronRight className="w-3.5 h-3.5 text-[#8A8578]" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── MODULE 2: PRODUCTS & VARIANTS ────────────────────────────────────────────
function ProductsModule({ onToast, canManageInventory }: { onToast: (m: string) => void; canManageInventory: boolean }) {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('vong-tay');
  const [newProdMaterial, setNewProdMaterial] = useState<string>(labels.form.defaultMaterial);
  const [newProdElement, setNewProdElement] = useState<string>(labels.form.defaultElement);
  const [newProdPrice, setNewProdPrice] = useState('750000');
  const [newProdDescription, setNewProdDescription] = useState('');
  const [newProdFeatured, setNewProdFeatured] = useState(false);
  const [newProdHandmade, setNewProdHandmade] = useState(true);
  const [newProdMadeToOrder, setNewProdMadeToOrder] = useState(false);
  const [newProdLeadTime, setNewProdLeadTime] = useState(2);
  const [newProdImages, setNewProdImages] = useState<string[]>([]);
  const [newProdNeedsPhoto, setNewProdNeedsPhoto] = useState<boolean>(false);
  const [photoFilter, setPhotoFilter] = useState<'all' | 'needs_photo' | 'has_photo'>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [lowStockThreshold, setLowStockThreshold] = useState(3);
  const [stockTarget, setStockTarget] = useState<{ productId: string; variantId?: string | null; label: string; stockQuantity: number } | null>(null);
  const [adjustedStock, setAdjustedStock] = useState('');
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [isAdjustingStock, setIsAdjustingStock] = useState(false);
  const [movementTarget, setMovementTarget] = useState<{ productId: string; variantId?: string | null; label: string } | null>(null);
  const [movementHistory, setMovementHistory] = useState<any[]>([]);
  const [movementLoading, setMovementLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState<boolean>(false);
  const [imageError, setImageError] = useState<string>('');

  const resetForm = () => {
    setEditingProductId(null);
    setNewProdName('');
    setNewProdCategory('vong-tay');
    setNewProdMaterial(labels.form.defaultMaterial);
    setNewProdElement(labels.form.defaultElement);
    setNewProdPrice('750000');
    setNewProdDescription('');
    setNewProdFeatured(false);
    setNewProdHandmade(true);
    setNewProdMadeToOrder(false);
    setNewProdLeadTime(2);
    setNewProdImages([]);
    setNewProdNeedsPhoto(false);
    setImageError('');
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await adminFetch(`${API_BASE_URL}/admin/products`);
      const json = await res.json();
      const items = Array.isArray(json?.data) ? json.data : [];
      setProducts(items);
    } catch (error) {
      setProducts([]);
      onToast(labels.messages.fetchFailed);
    } finally {
      setLoading(false);
    }
  };

  const openStockAdjustment = (product: any, variant?: any) => {
    const stockQuantity = Number(variant?.stockQuantity ?? product.stockQuantity ?? 0);
    setStockTarget({
      productId: product.id,
      variantId: variant?.id || null,
      label: variant ? `${product.name} · ${variant.sku || variant.id}` : product.name,
      stockQuantity,
    });
    setAdjustedStock(String(stockQuantity));
    setAdjustmentReason('');
  };

  const saveStockAdjustment = async () => {
    if (!stockTarget) return;
    if (!adjustmentReason.trim()) {
      onToast('Vui lòng nhập lý do điều chỉnh tồn kho.');
      return;
    }
    const stockQuantity = Number(adjustedStock);
    if (!Number.isSafeInteger(stockQuantity) || stockQuantity < 0) {
      onToast('Số lượng tồn kho phải là số nguyên không âm.');
      return;
    }

    setIsAdjustingStock(true);
    try {
      const response = await adminFetch(`${API_BASE_URL}/admin/products/${stockTarget.productId}/stock-adjustments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          variantId: stockTarget.variantId,
          stockQuantity,
          reason: adjustmentReason.trim(),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.message || 'Không thể điều chỉnh tồn kho.');
      onToast('Đã lưu điều chỉnh tồn kho và nhật ký kho.');
      setStockTarget(null);
      await fetchProducts();
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Không thể điều chỉnh tồn kho.');
    } finally {
      setIsAdjustingStock(false);
    }
  };

  const openMovementHistory = async (product: any, variant?: any) => {
    const target = {
      productId: product.id,
      variantId: variant?.id || null,
      label: variant ? `${product.name} · ${variant.sku || variant.id}` : product.name,
    };
    setMovementTarget(target);
    setMovementHistory([]);
    setMovementLoading(true);
    try {
      const params = target.variantId ? `?variantId=${encodeURIComponent(target.variantId)}` : '';
      const response = await adminFetch(`${API_BASE_URL}/admin/products/${target.productId}/inventory-movements${params}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result?.message || 'Không thể tải lịch sử kho.');
      setMovementHistory(Array.isArray(result?.data) ? result.data : []);
    } catch (error) {
      setMovementTarget(null);
      onToast(error instanceof Error ? error.message : 'Không thể tải lịch sử kho.');
    } finally {
      setMovementLoading(false);
    }
  };

  useEffect(() => {
    void fetchProducts();
  }, []);

  const openCreateModal = () => {
    resetForm();
    setShowAddModal(true);
  };

  const openEditModal = (product: any) => {
    setEditingProductId(product.id);
    setNewProdName(product.name || '');
    setNewProdCategory(String(product.category || 'vong-tay'));
    setNewProdMaterial(product.material || labels.form.defaultMaterial);
    setNewProdElement(String(product.element || labels.form.defaultElement));
    setNewProdPrice(String(product.basePrice || product.price || 0));
    setNewProdDescription(product.description || '');
    setNewProdFeatured(Boolean(product.isFeatured));
    setNewProdHandmade(Boolean(product.isHandmade ?? true));
    setNewProdMadeToOrder(Boolean(product.madeToOrder ?? false));
    setNewProdLeadTime(Number(product.leadTime || 2));
    setNewProdImages(Array.isArray(product.images) && product.images.length > 0 ? product.images : []);
    setNewProdNeedsPhoto(Boolean(product.needsPhoto ?? product.needs_photo ?? false));
    setImageError('');
    setShowAddModal(true);
  };

  const handleImageUpload = async (file: File) => {
    const validFormats = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validFormats.includes(file.type)) {
      setImageError('Định dạng tệp không được hỗ trợ. Vui lòng chọn ảnh định dạng JPG, PNG hoặc WebP.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setImageError('Kích thước ảnh vượt quá 5 MB. Vui lòng chọn ảnh có dung lượng nhỏ hơn.');
      return;
    }

    setImageError('');
    setUploadingImage(true);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64Data = reader.result as string;
          const currentSlug = editingProductId
            ? (products.find((p) => p.id === editingProductId)?.slug || newProdName.trim().toLowerCase().replace(/\s+/g, '-'))
            : (newProdName.trim().toLowerCase().replace(/\s+/g, '-') || `prod-${Date.now()}`);

          const res = await adminFetch(`${API_BASE_URL}/admin/upload`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify({
              slug: currentSlug,
              imageBase64: base64Data,
              filename: file.name,
            }),
          });

          const json = await res.json();
          if (!res.ok || !json.success) {
            throw new Error(json?.message || 'Không thể tải ảnh lên máy chủ.');
          }

          const uploadedImages = json.data?.images || [json.data?.url];
          setNewProdImages((prev) => Array.from(new Set([...uploadedImages, ...prev])));
          setNewProdNeedsPhoto(false);
          onToast('Tải ảnh lên và tối ưu hóa WebP 1200x1200px thành công!');
        } catch (err: any) {
          setImageError(err.message || 'Lỗi khi tải ảnh lên.');
        } finally {
          setUploadingImage(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setImageError(err.message || 'Lỗi khi xử lý tệp.');
      setUploadingImage(false);
    }
  };

  const setMainImage = (index: number) => {
    if (index === 0) return;
    setNewProdImages((prev) => {
      const copy = [...prev];
      const [selected] = copy.splice(index, 1);
      return [selected, ...copy];
    });
    onToast('Đã đặt làm ảnh chính!');
  };

  const removeImage = (index: number) => {
    setNewProdImages((prev) => prev.filter((_, i) => i !== index));
  };

  const moveImage = (index: number, direction: 'left' | 'right') => {
    setNewProdImages((prev) => {
      const targetIndex = direction === 'left' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return copy;
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return;

    setIsSubmitting(true);

    const payload = {
      name: newProdName.trim(),
      category: newProdCategory,
      material: newProdMaterial,
      element: newProdElement,
      basePrice: Number(newProdPrice) || 0,
      description: newProdDescription.trim(),
      isFeatured: newProdFeatured,
      images: newProdImages,
      needsPhoto: newProdNeedsPhoto,
      isHandmade: newProdHandmade,
      madeToOrder: newProdMadeToOrder,
      leadTime: newProdLeadTime,
    };

    try {
      const url = editingProductId
        ? `${API_BASE_URL}/admin/products/${editingProductId}`
        : `${API_BASE_URL}/admin/products`;
      const method = editingProductId ? 'PATCH' : 'POST';

      const response = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(payload),
      });

      const json = await response.json();
      if (!response.ok) {
        throw new Error(json?.message || labels.messages.saveFailed);
      }

      const savedProduct = json?.data || payload;
      setProducts((prev) => {
        if (editingProductId) {
          return prev.map((item) => (item.id === savedProduct.id ? { ...item, ...savedProduct } : item));
        }

        return [savedProduct, ...prev.filter((item) => item.id !== savedProduct.id)];
      });

      onToast(editingProductId ? labels.messages.saveSucceeded : labels.messages.createSucceeded);
      setShowAddModal(false);
      resetForm();
    } catch (error) {
      onToast(error instanceof Error ? error.message : labels.messages.saveUnexpectedError);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (productId: string) => {
    if (!window.confirm(labels.messages.confirmDelete)) return;

    try {
      const response = await adminFetch(`${API_BASE_URL}/admin/products/${productId}`, {
        method: 'DELETE',
      });
      const json = await response.json();
      if (!response.ok) {
        throw new Error(json?.message || labels.messages.deleteFailed);
      }

      setProducts((prev) => prev.filter((item) => item.id !== productId));
      onToast(labels.messages.deleteSucceeded);
    } catch (error) {
      onToast(error instanceof Error ? error.message : labels.messages.deleteUnexpectedError);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (photoFilter === 'needs_photo' && !Boolean(p.needsPhoto || p.needs_photo)) return false;
    if (photoFilter === 'has_photo' && Boolean(p.needsPhoto || p.needs_photo)) return false;
    const availableQuantity = Number(p.availableQuantity || 0);
    if (stockFilter === 'out') return availableQuantity === 0;
    if (stockFilter === 'low') return availableQuantity > 0 && availableQuantity <= lowStockThreshold;
    return true;
  });

  const needsPhotoCount = products.filter((p) => p.needsPhoto || p.needs_photo).length;
  const hasPhotoCount = products.filter((p) => !p.needsPhoto && !p.needs_photo).length;
  const editingProduct = products.find((product) => product.id === editingProductId);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">{labels.pageTitle}</h1>
          <p className="text-xs text-[#8A8578] mt-1">{labels.pageDescription}</p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="bg-[#4A5240] hover:bg-[#3F1713] text-[#FFFFFF] px-4 py-2 text-xs font-medium flex items-center gap-1.5 cursor-pointer rounded-none shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{labels.addProduct}</span>
        </button>
      </div>

      {/* FILTER BAR BY PHOTO STATUS */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFFFFF] border border-[#E5E0D5] p-3 shadow-sm text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#2A2820]">Bộ lọc hình ảnh:</span>
          <button
            type="button"
            onClick={() => setPhotoFilter('all')}
            className={`px-3 py-1.5 font-medium transition-colors ${photoFilter === 'all' ? 'bg-[#4A5240] text-white' : 'bg-[#FAF8F5] text-[#2A2820] hover:bg-[#EAE6DE]'}`}
          >
            Tất cả ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setPhotoFilter('needs_photo')}
            className={`px-3 py-1.5 font-medium transition-colors flex items-center gap-1.5 ${photoFilter === 'needs_photo' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'}`}
          >
            <span>🎨 Cần chụp ảnh (Ảnh minh họa)</span>
            <span className="px-1.5 py-0.2 bg-amber-200/70 rounded text-[10px] font-bold">
              {needsPhotoCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setPhotoFilter('has_photo')}
            className={`px-3 py-1.5 font-medium transition-colors flex items-center gap-1.5 ${photoFilter === 'has_photo' ? 'bg-emerald-700 text-white' : 'bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100'}`}
          >
            <span>✓ Đã có ảnh thật</span>
            <span className="px-1.5 py-0.2 bg-emerald-200/70 rounded text-[10px] font-bold">
              {hasPhotoCount}
            </span>
          </button>
        </div>
        <div className="text-[#8A8578] text-[11px]">
          Hiển thị {filteredProducts.length} / {products.length} sản phẩm
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 bg-[#FFFFFF] border border-[#E5E0D5] p-3 text-xs">
        <span className="font-semibold text-[#2A2820]">Lọc tồn kho:</span>
        <button type="button" onClick={() => setStockFilter('all')} className={`px-3 py-1.5 border ${stockFilter === 'all' ? 'bg-[#4A5240] text-white' : 'bg-[#FAF8F5]'}`}>Tất cả</button>
        <button type="button" onClick={() => setStockFilter('low')} className={`px-3 py-1.5 border ${stockFilter === 'low' ? 'bg-amber-700 text-white' : 'bg-amber-50 text-amber-900'}`}>Sắp hết hàng</button>
        <button type="button" onClick={() => setStockFilter('out')} className={`px-3 py-1.5 border ${stockFilter === 'out' ? 'bg-red-700 text-white' : 'bg-red-50 text-red-800'}`}>Hết hàng</button>
        <label className="ml-auto flex items-center gap-2">
          <span>Ngưỡng sắp hết:</span>
          <input
            type="number"
            min={1}
            max={1000}
            value={lowStockThreshold}
            onChange={(event) => setLowStockThreshold(Math.max(1, Number(event.target.value) || 3))}
            className="w-20 border border-[#E5E0D5] bg-[#FAF8F5] p-1.5"
            aria-label="Ngưỡng sắp hết hàng"
          />
        </label>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="py-8 text-center text-xs text-[#8A8578]">{labels.loading}</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#8A8578] border-b border-[#E5E0D5]">
              <tr>
                <th className="py-2.5 px-3 w-14 text-center">Ảnh</th>
                <th className="py-2.5 px-3">{labels.table.sku}</th>
                <th className="py-2.5 px-3">{labels.table.name}</th>
                <th className="py-2.5 px-3">{labels.table.category}</th>
                <th className="py-2.5 px-3">{labels.table.price}</th>
                <th className="py-2.5 px-3">Tồn kho</th>
                <th className="py-2.5 px-3">Đang giữ chỗ</th>
                <th className="py-2.5 px-3">Còn bán được</th>
                <th className="py-2.5 px-3">Tình trạng ảnh</th>
                <th className="py-2.5 px-3">{labels.table.attributes}</th>
                <th className="py-2.5 px-3">{labels.table.status}</th>
                <th className="py-2.5 px-3 text-right">{labels.table.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D5]">
              {filteredProducts.map((p) => {
                const isNeedsPhoto = Boolean(p.needsPhoto || p.needs_photo);
                const thumbSrc = p.thumbnail || (Array.isArray(p.images) && p.images[0]) || '/images/products/placeholder-jewelry.svg';
                const hasVariants = Array.isArray(p.variants) && p.variants.length > 0;
                const variantLabel = (variant: any) => `${variant.wristSizeMm ? `${variant.wristSizeMm / 10} cm` : 'Biến thể'}${variant.beadSizeMm ? ` · ${variant.beadSizeMm} mm` : ''}`;
                return (
                  <tr key={p.id} className="hover:bg-[#FAF8F5]">
                    <td className="py-2 px-3 text-center">
                      <div className="w-10 h-10 border border-[#E5E0D5] bg-[#FAF8F5] relative group overflow-hidden flex items-center justify-center">
                        <img
                          src={thumbSrc}
                          alt={p.name}
                          className="w-full h-full object-cover transition-transform group-hover:scale-125"
                          onError={(e) => { (e.target as HTMLImageElement).src = '/images/products/placeholder-jewelry.svg'; }}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono font-medium text-[#4A5240]">{p.slug || p.id}</td>
                    <td className="py-3 px-3 font-medium text-[#2A2820]">{p.name}</td>
                    <td className="py-3 px-3">{p.categoryName || p.category || labels.categoryFallback}</td>
                    <td className="py-3 px-3 whitespace-nowrap font-semibold text-[#B8965A]">{formatVND(Number(p.basePrice || 0))}</td>
                    <td className="py-3 px-3 min-w-24">
                      {hasVariants ? p.variants.map((variant: any) => (
                        <div key={variant.id} className="border-b border-[#EEE8DC] py-1 last:border-0">
                          <span className="text-[10px] text-[#8A8578]">{variantLabel(variant)}: </span>{variant.stockQuantity}
                        </div>
                      )) : Number(p.stockQuantity || 0)}
                    </td>
                    <td className="py-3 px-3 min-w-24">
                      {hasVariants ? p.variants.map((variant: any) => (
                        <div key={variant.id} className="border-b border-[#EEE8DC] py-1 last:border-0">
                          <span className="text-[10px] text-[#8A8578]">{variantLabel(variant)}: </span>{variant.reservedQuantity}
                        </div>
                      )) : Number(p.reservedQuantity || 0)}
                    </td>
                    <td className="py-3 px-3 min-w-36">
                      {hasVariants ? p.variants.map((variant: any) => (
                        <div key={variant.id} className="border-b border-[#EEE8DC] py-1 last:border-0">
                          <div><span className="text-[10px] text-[#8A8578]">{variantLabel(variant)}: </span>{variant.availableQuantity}</div>
                          {canManageInventory && (
                            <div className="mt-1 flex gap-2">
                              <button type="button" onClick={() => openStockAdjustment(p, variant)} className="text-[#4A5240] underline">Điều chỉnh</button>
                              <button type="button" onClick={() => void openMovementHistory(p, variant)} className="text-[#4A5240] underline">Lịch sử</button>
                            </div>
                          )}
                        </div>
                      )) : (
                        <>
                          <div>{Number(p.availableQuantity || 0)}</div>
                          {canManageInventory && (
                            <div className="mt-1 flex gap-2">
                              <button type="button" onClick={() => openStockAdjustment(p)} className="text-[#4A5240] underline">Điều chỉnh</button>
                              <button type="button" onClick={() => void openMovementHistory(p)} className="text-[#4A5240] underline">Lịch sử</button>
                            </div>
                          )}
                        </>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {isNeedsPhoto ? (
                        <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-900 border border-amber-300 text-[10px] px-2 py-0.5 font-semibold">
                          <span>🎨 Ảnh minh họa</span>
                          <span className="text-[9px] text-amber-700">(Cần chụp)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-300 text-[10px] px-2 py-0.5 font-medium">
                          <span>✓ Ảnh thật</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1.5">
                        {p.material && <span className="bg-[#F4F0FF] text-[#3D2B92] text-[10px] px-1.5 py-0.5">{p.material}</span>}
                        {p.element && <span className="bg-[#EFF8FF] text-[#175CD3] text-[10px] px-1.5 py-0.5">{labels.form.elements[p.element as keyof typeof labels.form.elements] || p.element}</span>}
                        {p.isFeatured && <span className="bg-[#FFF7DB] text-[#8B5E00] text-[10px] px-1.5 py-0.5">{labels.featured}</span>}
                        {p.collection && <span className="bg-[#FAF3E0] text-[#8A6420] text-[10px] px-1.5 py-0.5 font-medium">BST: {p.collection}</span>}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 font-medium">{labels.sellingStatus}</span>
                    </td>
                    <td className="py-3 px-3 text-right space-x-2">
                      <button onClick={() => openEditModal(p)} className="text-[#4A5240] hover:underline">{labels.actions.edit}</button>
                      <button onClick={() => void handleDelete(p.id)} className="text-red-700 hover:underline">{labels.actions.delete}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-6 max-w-3xl w-full my-8 space-y-4 rounded-none shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-[#E5E0D5] pb-3">
              <h3 className="font-serif font-bold text-base text-[#2A2820]">
                {editingProductId ? labels.form.editTitle : labels.form.createTitle}
              </h3>
              <button onClick={() => { setShowAddModal(false); resetForm(); }} className="text-[#8A8578] hover:text-[#2A2820]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">{labels.form.name}</label>
                <input
                  type="text"
                  required
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  placeholder={labels.form.exampleName}
                  className="w-full border border-[#E5E0D5] p-2 bg-[#FAF8F5] focus:outline-none focus:border-[#B8965A]"
                />
              </div>

              {editingProduct && (
                <section className="border border-[#E5E0D5] bg-[#FAF8F5] p-3">
                  <h4 className="font-semibold text-[#2A2820]">Tồn kho &amp; Nguyên liệu</h4>
                  {Array.isArray(editingProduct.variants) && editingProduct.variants.length ? (
                    <div className="mt-2 space-y-2">
                      {editingProduct.variants.map((variant: any) => (
                        <div key={variant.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] pb-2 last:border-0">
                          <span>{variant.wristSizeMm ? `${variant.wristSizeMm / 10} cm` : 'Biến thể'}{variant.beadSizeMm ? ` · ${variant.beadSizeMm} mm` : ''}: tồn {variant.stockQuantity}, giữ {variant.reservedQuantity}, bán được {variant.availableQuantity}</span>
                          {canManageInventory && (
                            <span className="flex gap-3">
                              <button type="button" onClick={() => openStockAdjustment(editingProduct, variant)} className="text-[#4A5240] underline">Điều chỉnh tồn kho</button>
                              <button type="button" onClick={() => void openMovementHistory(editingProduct, variant)} className="text-[#4A5240] underline">Lịch sử kho</button>
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                      <p className="mt-1 text-[#5B473B]">
                        Tồn {Number(editingProduct.stockQuantity || 0)} · Đang giữ {Number(editingProduct.reservedQuantity || 0)} · Còn bán được {Number(editingProduct.availableQuantity || 0)}
                      </p>
                      {canManageInventory && (
                        <div className="mt-2 flex gap-3">
                          <button type="button" onClick={() => openStockAdjustment(editingProduct)} className="text-[#4A5240] underline">Điều chỉnh tồn kho</button>
                          <button type="button" onClick={() => void openMovementHistory(editingProduct)} className="text-[#4A5240] underline">Xem lịch sử kho</button>
                        </div>
                      )}
                    </>
                  )}
                  <p className="mt-1 text-[11px] text-[#8A8578]">Mọi thay đổi số lượng cần ghi rõ lý do và được lưu vào nhật ký kho.</p>
                </section>
              )}

              {/* ── BỘ QUẢN LÝ HÌNH ẢNH SẢN PHẨM (IMAGE MANAGER) ── */}
              <div className="border border-[#E5E0D5] bg-[#FCFAF7] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold text-xs text-[#2A2820] flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-[#B8965A]" />
                      <span>Bộ Quản Lý Hình Ảnh (Bộ 3-4 ảnh: Chính, Chi tiết, Phối cảnh)</span>
                    </h4>
                    <p className="text-[11px] text-[#8A8578] mt-0.5">
                      Kéo thả ảnh hoặc tải lên tệp mới. Ảnh đầu tiên tự động được chọn làm ảnh hiển thị chính.
                    </p>
                  </div>
                  <label className="flex items-center gap-1.5 cursor-pointer bg-amber-50 border border-amber-300 px-2 py-1 rounded text-[11px] text-amber-900 font-medium">
                    <input
                      type="checkbox"
                      checked={newProdNeedsPhoto}
                      onChange={(e) => setNewProdNeedsPhoto(e.target.checked)}
                      className="accent-amber-600"
                    />
                    <span>🎨 Đánh dấu là Ảnh minh họa (Cần chụp ảnh thật)</span>
                  </label>
                </div>

                {imageError && (
                  <div className="p-2 bg-red-50 border border-red-200 text-red-700 text-[11px] rounded flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{imageError}</span>
                  </div>
                )}

                {/* Danh sách ảnh hiện tại */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {newProdImages.map((imgUrl, index) => {
                    const isMain = index === 0;
                    return (
                      <div key={imgUrl + index} className={`relative border p-1 bg-white flex flex-col group ${isMain ? 'border-[#B8965A] shadow-sm' : 'border-[#E5E0D5]'}`}>
                        <div className="relative aspect-square w-full bg-[#FAF8F5] overflow-hidden flex items-center justify-center">
                          <img
                            src={imgUrl}
                            alt={`Ảnh sản phẩm ${index + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => { (e.target as HTMLImageElement).src = '/images/products/placeholder-jewelry.svg'; }}
                          />
                          {isMain && (
                            <span className="absolute top-1 left-1 bg-[#B8965A] text-white text-[9px] font-bold px-1.5 py-0.5 flex items-center gap-0.5 shadow">
                              <Star className="w-2.5 h-2.5 fill-current" /> Ảnh chính
                            </span>
                          )}
                          <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[9px] px-1 rounded">
                            #{index + 1}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1 pt-1.5 text-[10px]">
                          <div className="flex items-center gap-0.5">
                            {index > 0 && (
                              <button
                                type="button"
                                onClick={() => moveImage(index, 'left')}
                                title="Di chuyển sang trái"
                                className="p-1 hover:bg-[#FAF8F5] text-[#4A5240]"
                              >
                                <ArrowLeft className="w-3 h-3" />
                              </button>
                            )}
                            {index < newProdImages.length - 1 && (
                              <button
                                type="button"
                                onClick={() => moveImage(index, 'right')}
                                title="Di chuyển sang phải"
                                className="p-1 hover:bg-[#FAF8F5] text-[#4A5240]"
                              >
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            {!isMain && (
                              <button
                                type="button"
                                onClick={() => setMainImage(index)}
                                className="text-[#B8965A] hover:underline text-[10px]"
                              >
                                Đặt làm chính
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeImage(index)}
                              className="text-red-600 hover:text-red-800 p-0.5"
                              title="Xóa ảnh này"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Khu vực Upload Kéo thả / Chọn tệp */}
                <div className="border-2 border-dashed border-[#D9D3C7] bg-[#FFFFFF] hover:border-[#B8965A] transition-colors p-4 text-center cursor-pointer relative">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingImage}
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        void handleImageUpload(e.target.files[0]);
                      }
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                  />
                  <div className="flex flex-col items-center justify-center gap-1 text-[#8A8578]">
                    <Upload className="w-5 h-5 text-[#B8965A]" />
                    <span className="font-medium text-xs text-[#2A2820]">
                      {uploadingImage ? 'Đang xử lý & tối ưu hóa ảnh...' : 'Nhấp hoặc kéo thả ảnh vào đây để tải lên'}
                    </span>
                    <span className="text-[10px] text-[#A39E93]">
                      Chấp nhận JPG, PNG, WebP (Tối đa 5 MB). Ảnh sẽ tự động tối ưu hóa thành 1200x1200px chuẩn thương hiệu.
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">{labels.form.category}</label>
                  <select
                    value={newProdCategory}
                    onChange={(e) => setNewProdCategory(e.target.value)}
                    className="w-full border border-[#E5E0D5] p-2 bg-[#FAF8F5]"
                  >
                    {labels.form.categories.map((category) => (
                      <option key={category.value} value={category.value}>{category.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{labels.form.price}</label>
                  <input
                    type="number"
                    required
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    className="w-full border border-[#E5E0D5] p-2 bg-[#FAF8F5]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">{labels.form.material}</label>
                  <input
                    type="text"
                    value={newProdMaterial}
                    onChange={(e) => setNewProdMaterial(e.target.value)}
                    className="w-full border border-[#E5E0D5] p-2 bg-[#FAF8F5]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{labels.form.element}</label>
                  <select
                    value={newProdElement}
                    onChange={(e) => setNewProdElement(e.target.value)}
                    className="w-full border border-[#E5E0D5] p-2 bg-[#FAF8F5]"
                  >
                    {Object.entries(labels.form.elements).map(([value, name]) => (
                      <option key={value} value={value}>{name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">{labels.form.description}</label>
                <textarea
                  value={newProdDescription}
                  onChange={(e) => setNewProdDescription(e.target.value)}
                  rows={3}
                  className="w-full border border-[#E5E0D5] p-2 bg-[#FAF8F5] resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center gap-2 text-[#2A2820] font-medium">
                  <input
                    type="checkbox"
                    checked={newProdHandmade}
                    onChange={(e) => setNewProdHandmade(e.target.checked)}
                    className="h-4 w-4 accent-[#4A5240]"
                  />
                  {labels.form.handmade}
                </label>
                <label className="flex items-center gap-2 text-[#2A2820] font-medium">
                  <input
                    type="checkbox"
                    checked={newProdMadeToOrder}
                    onChange={(e) => setNewProdMadeToOrder(e.target.checked)}
                    className="h-4 w-4 accent-[#4A5240]"
                  />
                  {labels.form.madeToOrder}
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">{labels.form.leadTime}</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={newProdLeadTime}
                    onChange={(e) => setNewProdLeadTime(Number(e.target.value) || 1)}
                    className="w-full border border-[#E5E0D5] p-2 bg-[#FAF8F5]"
                  />
                </div>
                <label className="flex items-center gap-2 text-[#2A2820] font-medium pt-6">
                  <input
                    type="checkbox"
                    checked={newProdFeatured}
                    onChange={(e) => setNewProdFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[#4A5240]"
                  />
                  {labels.featured}
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E0D5]">
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); resetForm(); }}
                  className="px-4 py-2 bg-[#FAF8F5] border border-[#E5E0D5]"
                >
                  {labels.form.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-[#4A5240] text-white font-medium hover:bg-[#3F1713] disabled:opacity-60"
                >
                  {isSubmitting ? labels.form.submitting : editingProductId ? labels.form.update : labels.form.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {stockTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="stock-adjustment-title">
          <div className="w-full max-w-lg space-y-4 border border-[#E5E0D5] bg-white p-5 shadow-2xl">
            <h3 id="stock-adjustment-title" className="font-serif text-lg font-bold text-[#2A2820]">Điều chỉnh tồn kho</h3>
            <p className="text-sm text-[#5B473B]">{stockTarget.label}</p>
            <p className="text-xs text-[#8A8578]">Số lượng hiện tại: {stockTarget.stockQuantity}. Số lượng mới không được thấp hơn số đang giữ chỗ.</p>
            <label className="block text-sm font-medium">
              Số lượng tồn mới
              <input
                type="number"
                min={0}
                step={1}
                value={adjustedStock}
                onChange={(event) => setAdjustedStock(event.target.value)}
                className="mt-1 w-full border border-[#E5E0D5] bg-[#FAF8F5] p-2"
              />
            </label>
            <label className="block text-sm font-medium">
              Lý do điều chỉnh <span className="text-red-700">*</span>
              <textarea
                required
                value={adjustmentReason}
                onChange={(event) => setAdjustmentReason(event.target.value)}
                rows={3}
                className="mt-1 w-full border border-[#E5E0D5] bg-[#FAF8F5] p-2"
                placeholder="Ví dụ: Kiểm kê thực tế ngày hôm nay"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStockTarget(null)} className="border border-[#E5E0D5] px-4 py-2">Hủy</button>
              <button type="button" disabled={isAdjustingStock || !adjustmentReason.trim()} onClick={() => void saveStockAdjustment()} className="bg-[#4A5240] px-4 py-2 text-white disabled:opacity-50">
                {isAdjustingStock ? 'Đang lưu…' : 'Lưu điều chỉnh'}
              </button>
            </div>
          </div>
        </div>
      )}
      {movementTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="movement-history-title">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-auto border border-[#E5E0D5] bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h3 id="movement-history-title" className="font-serif text-lg font-bold text-[#2A2820]">Lịch sử biến động tồn kho</h3>
                <p className="text-sm text-[#5B473B]">{movementTarget.label}</p>
              </div>
              <button type="button" onClick={() => setMovementTarget(null)} aria-label="Đóng lịch sử kho" className="p-2 text-[#5B473B]"><X className="h-5 w-5" /></button>
            </div>
            {movementLoading ? (
              <p className="py-8 text-center text-sm text-[#8A8578]">Đang tải lịch sử kho…</p>
            ) : movementHistory.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead><tr className="border-b border-[#E5E0D5]"><th className="p-2">Thời gian</th><th className="p-2">Loại</th><th className="p-2">Thay đổi</th><th className="p-2">Tồn sau</th><th className="p-2">Lý do</th><th className="p-2">Người thực hiện</th></tr></thead>
                  <tbody>
                    {movementHistory.map((movement) => (
                      <tr key={movement.id} className="border-b border-[#EEE8DC]">
                        <td className="p-2 whitespace-nowrap">{new Date(movement.created_at).toLocaleString('vi-VN')}</td>
                        <td className="p-2">{({ RESTOCK: 'Nhập kho', RESERVE: 'Giữ chỗ', RELEASE: 'Trả giữ chỗ', ORDER_DEDUCT: 'Xuất kho khi thanh toán', CANCEL_RESTORE: 'Hoàn kho', ADJUSTMENT: 'Điều chỉnh' } as Record<string, string>)[movement.type] || movement.type}</td>
                        <td className="p-2">{movement.quantity > 0 ? '+' : ''}{movement.quantity}</td>
                        <td className="p-2">{movement.stock_after}</td>
                        <td className="p-2">{movement.reason}</td>
                        <td className="p-2">{movement.created_by || 'Hệ thống'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="py-8 text-center text-sm text-[#8A8578]">Chưa có biến động tồn kho.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MODULE 3: GEMSTONES & MEANING ────────────────────────────────────────────
function GemstonesModule({ onToast }: { onToast: (m: string) => void }) {
  const gemstones = [
    { name: 'Thạch Anh Dâu Tây Xanh', origin: 'Madagascar', hardness: 7.0, element: 'Mộc', meaning: 'Văn hóa: Biểu trưng cho sự sinh sôi, gắn kết yêu thương và năng lượng ôn hòa của thiên nhiên.' },
    { name: 'Mã Não Vân Ren (Lace Agate)', origin: 'Namibia', hardness: 6.5, element: 'Thủy', meaning: 'Văn hóa: Tượng trưng cho sự tĩnh tại, an định tâm trí và dòng chảy mềm mại của cảm xúc.' },
    { name: 'Thạch Anh Tóc Vàng', origin: 'Brazil', hardness: 7.0, element: 'Kim', meaning: 'Văn hóa: Biểu trưng cho ánh sáng mặt trời, sự tự tin và ý chí kiên định.' },
    { name: 'Ngọc Bích Tự Nhiên', origin: 'Nga / Myanmar', hardness: 6.5, element: 'Mộc', meaning: 'Văn hóa: Biểu tượng của đức hạnh, sự thuần khiết và thanh cao trong văn hóa phương Đông.' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Bách khoa Toàn thư Đá Quý &amp; Ý nghĩa Văn hóa</h1>
        <p className="text-xs text-[#8A8578] mt-1">
          Nội dung mô tả đá tự nhiên tuân thủ nguyên tắc văn hóa nghệ thuật, không tuyên bố chữa bệnh hoặc cam kết vận may.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {gemstones.map((g, i) => (
          <div key={i} className="bg-[#FFFFFF] border border-[#E5E0D5] p-5 shadow-sm space-y-2.5">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-serif font-bold text-base text-[#2A2820]">{g.name}</h3>
                <p className="text-xs text-[#8A8578]">Xuất xứ: {g.origin} · Độ cứng Mohs: {g.hardness}</p>
              </div>
              <span className="text-[10px] bg-[#FAF8F5] border border-[#E5E0D5] px-2 py-0.5 font-bold uppercase text-[#4A5240]">
                Mệnh {g.element}
              </span>
            </div>
            <p className="text-xs text-[#2A2820] leading-relaxed bg-[#FAF8F5] p-3 border border-[#E5E0D5]">
              {g.meaning}
            </p>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => onToast(`Đang chỉnh sửa thông tin đá: ${g.name}`)}
                className="text-xs text-[#B8965A] hover:underline font-medium cursor-pointer"
              >
                Chỉnh sửa thông tin &amp; cỡ hạt →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── MODULE 4: ORDERS & STATUS TRANSITIONS ────────────────────────────────────
interface AdminOrderItem {
  productName: string;
  quantity: number;
  unitPrice: number;
  customDesignSnapshot?: {
    previewImageUrl?: string;
    wristSizeMm?: number;
    beadSizeMm?: number;
    charm?: string;
    cordType?: string;
    stones?: { position: number; stone: string; isCharmPosition: boolean }[];
  } | null;
}

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  shippingAddress: { streetAddress?: string; ward?: string; district?: string; city?: string };
  productName: string;
  totalAmount: number;
  status: string;
  paymentMethod?: string;
  paymentStatus?: string;
  paidAmount?: number;
  paidAt?: string | null;
  paymentExpiresAt?: string | null;
  customerNotifiedPayment?: boolean;
  customerNotifiedAt?: string | null;
  transferCode?: string;
  confirmedBy?: string | null;
  manualConfirmationNote?: string | null;
  bankInfo?: any;
  waybill?: any;
  items: AdminOrderItem[];
  createdAt?: string;
}

const orderStatusLabels: Record<string, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  PROCESSING: 'Đang chế tác',
  SHIPPING: 'Đang giao',
  DELIVERED: 'Đã giao',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

function OrdersModule({
  onToast,
  adminName = 'Quản trị viên',
  refreshSignal = 0,
  onOrdersSynced,
}: {
  onToast: (m: string) => void;
  adminName?: string;
  refreshSignal?: number;
  onOrdersSynced?: () => void;
}) {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Tabs: 'all' | 'pending_bank' | 'discrepancies'
  const [subTab, setSubTab] = useState<'all' | 'pending_bank' | 'discrepancies'>('all');

  // Manual confirmation modal state
  const [confirmModalOrder, setConfirmModalOrder] = useState<AdminOrder | null>(null);
  const [confirmNote, setConfirmNote] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);

  // Discrepancies state
  const [discrepancies, setDiscrepancies] = useState<any[]>([]);
  const [loadingDisc, setLoadingDisc] = useState(false);
  const [resolveItem, setResolveItem] = useState<any | null>(null);
  const [resolveAction, setResolveAction] = useState<'RESOLVED' | 'REFUNDED' | 'DISMISSED'>('RESOLVED');
  const [resolveNote, setResolveNote] = useState('');
  const [resolveOrderNum, setResolveOrderNum] = useState('');
  const [isResolving, setIsResolving] = useState(false);
  const [paymentMode, setPaymentMode] = useState<'sandbox' | 'live'>('live');
  const [simulatingOrder, setSimulatingOrder] = useState<string | null>(null);

  // Waybill modal state
  const [waybillModalOrder, setWaybillModalOrder] = useState<AdminOrder | null>(null);
  const [waybillCarrier, setWaybillCarrier] = useState('Viettel Post');
  const [waybillCode, setWaybillCode] = useState('');
  const [waybillWeight, setWaybillWeight] = useState(280);
  const [waybillShipperName, setWaybillShipperName] = useState('Nguyễn Văn Nam');
  const [waybillShipperPhone, setWaybillShipperPhone] = useState('0982.114.223');
  const [waybillStatusText, setWaybillStatusText] = useState('Đang giao hàng');
  const [isSavingWaybill, setIsSavingWaybill] = useState(false);
  const [printWaybillOrder, setPrintWaybillOrder] = useState<AdminOrder | null>(null);

  const openWaybillModal = (order: AdminOrder) => {
    setWaybillModalOrder(order);
    const existing = order.waybill;
    if (existing) {
      setWaybillCarrier(existing.carrier || 'Viettel Post');
      setWaybillCode(existing.waybillNumber || `VTP${order.orderNumber.slice(-4)}VN`);
      setWaybillWeight(existing.weightGram || 280);
      setWaybillShipperName(existing.shipper?.fullName || 'Nguyễn Văn Nam');
      setWaybillShipperPhone(existing.shipper?.phone || '0982.114.223');
      setWaybillStatusText(existing.statusText || 'Đang giao hàng');
    } else {
      setWaybillCarrier('Viettel Post');
      setWaybillCode(`VTP${order.orderNumber.slice(-4)}VN`);
      setWaybillWeight(280);
      setWaybillShipperName('Nguyễn Văn Nam');
      setWaybillShipperPhone('0982.114.223');
      setWaybillStatusText('Đang giao hàng');
    }
  };

  const handleSaveWaybill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waybillModalOrder) return;
    setIsSavingWaybill(true);
    try {
      const res = await adminFetch(`${API_BASE_URL}/admin/orders/${encodeURIComponent(waybillModalOrder.orderNumber)}/waybill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carrier: waybillCarrier,
          waybillNumber: waybillCode,
          weightGram: waybillWeight,
          status: 'SHIPPING',
          statusText: waybillStatusText,
          shipper: {
            fullName: waybillShipperName,
            phone: waybillShipperPhone,
            hub: `${waybillCarrier} Bưu cục phát`,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Tạo vận đơn thất bại');
      onToast(`✓ Đã tạo/cập nhật vận đơn ${waybillCode} (${waybillCarrier}) cho đơn #${waybillModalOrder.orderNumber}`);
      setWaybillModalOrder(null);
      void fetchOrders();
    } catch (err: any) {
      alert(err.message || 'Lỗi khi tạo vận đơn');
    } finally {
      setIsSavingWaybill(false);
    }
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await adminFetch(`${API_BASE_URL}/admin/orders`);
      if (!response.ok) throw new Error(`Tải đơn hàng thất bại (${response.status}).`);
      const result = await response.json();
      setOrders(Array.isArray(result?.data) ? result.data : []);
    } catch (error) {
      console.error('Không thể tải danh sách đơn hàng:', error);
      setLoadError('Không thể tải danh sách đơn hàng. Vui lòng thử lại.');
      onToast('Không thể tải danh sách đơn hàng. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const fetchDiscrepancies = async () => {
    try {
      setLoadingDisc(true);
      const response = await adminFetch(`${API_BASE_URL}/admin/payments/discrepancies`);
      if (response.ok) {
        const result = await response.json();
        setDiscrepancies(Array.isArray(result?.data) ? result.data : []);
      }
    } catch (err) {
      console.error('Lỗi tải sai lệch thanh toán:', err);
    } finally {
      setLoadingDisc(false);
    }
  };

  useEffect(() => {
    void fetchOrders();
    void fetchDiscrepancies();
    void adminFetch(`${API_BASE_URL}/admin/payment/config`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Không thể tải chế độ thanh toán.');
        const result = await response.json();
        if (result?.data?.paymentMode === 'sandbox') setPaymentMode('sandbox');
      })
      .catch((error) => console.error('Không thể tải chế độ thanh toán:', error));
  }, []);

  useEffect(() => {
    if (refreshSignal > 0) {
      void fetchOrders();
      void fetchDiscrepancies();
    }
  }, [refreshSignal]);

  const simulatePayment = async (orderNumber: string, scenario: 'SUCCESS' | 'UNDERPAID' | 'OVERPAID' | 'WRONG_CONTENT' | 'DUPLICATE' | 'EXPIRED') => {
    setSimulatingOrder(orderNumber);
    try {
      const response = await adminFetch(`${API_BASE_URL}/admin/payments/simulate-webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, scenario }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.message || 'Không thể chạy mô phỏng giao dịch.');
      onToast(result?.data?.message || 'Đã chạy mô phỏng giao dịch.');
      await Promise.all([fetchOrders(), fetchDiscrepancies()]);
    } catch (error) {
      console.error('Không thể mô phỏng giao dịch:', error);
      onToast(error instanceof Error ? error.message : 'Không thể chạy mô phỏng giao dịch.');
    } finally {
      setSimulatingOrder(null);
    }
  };

  const updateStatus = async (orderId: string, next: string) => {
    try {
      const response = await adminFetch(`${API_BASE_URL}/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
      });
      if (!response.ok) throw new Error(`Cập nhật trạng thái thất bại (${response.status}).`);
      setOrders((current) => current.map((order) => order.id === orderId ? { ...order, status: next } : order));
      onToast(`Đã cập nhật trạng thái đơn hàng: ${orderStatusLabels[next] || next}`);
      onOrdersSynced?.();
    } catch (error) {
      console.error('Không thể cập nhật trạng thái đơn hàng:', error);
      onToast('Không thể cập nhật trạng thái đơn hàng. Vui lòng thử lại.');
    }
  };

  const handleManualConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmModalOrder) return;
    if (!confirmNote.trim()) {
      alert('Vui lòng nhập ghi chú đối soát ngân hàng');
      return;
    }
    setIsConfirming(true);
    try {
      const res = await adminFetch(`${API_BASE_URL}/admin/orders/${encodeURIComponent(confirmModalOrder.orderNumber)}/manual-confirm-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: confirmNote }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Xác nhận thất bại');
      onToast(`✓ Đã xác nhận đã nhận tiền thành công cho đơn #${confirmModalOrder.orderNumber}`);
      setConfirmModalOrder(null);
      setConfirmNote('');
      void fetchOrders();
    } catch (err: any) {
      alert(err.message || 'Lỗi khi xác nhận thanh toán');
    } finally {
      setIsConfirming(false);
    }
  };

  const handleResolveDiscrepancy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolveItem) return;
    setIsResolving(true);
    try {
      const res = await adminFetch(`${API_BASE_URL}/admin/payments/discrepancies/${encodeURIComponent(resolveItem.id)}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resolution: resolveAction,
          note: resolveNote,
          orderNumber: resolveOrderNum || resolveItem.order_number,
        }),
      });
      if (!res.ok) throw new Error('Xử lý sai lệch thất bại');
      onToast('✓ Đã cập nhật trạng thái xử lý sai lệch giao dịch');
      setResolveItem(null);
      setResolveNote('');
      void fetchDiscrepancies();
      void fetchOrders();
    } catch (err: any) {
      alert(err.message || 'Lỗi xử lý sai lệch');
    } finally {
      setIsResolving(false);
    }
  };

  const pendingBankOrders = orders.filter(
    (o) => o.paymentMethod === 'BANK_TRANSFER' && o.paymentStatus !== 'paid'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Quản lý Đơn hàng &amp; Thanh toán</h1>
          <p className="text-xs text-[#8A8578] mt-1">Xác nhận thanh toán VietQR, chuyển trạng thái chế tác, giao hàng và đối soát ngân hàng.</p>
        </div>
        <button
          onClick={() => { void fetchOrders(); void fetchDiscrepancies(); onToast('Đã làm mới dữ liệu đơn hàng'); }}
          className="self-start sm:self-auto px-3 py-1.5 border border-[#E5E0D5] bg-white text-xs font-medium hover:bg-[#FAF8F5] transition-colors flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Làm mới dữ liệu</span>
        </button>
      </div>

      {/* SUB-TABS */}
      <div className="flex border-b border-[#E5E0D5] text-xs font-medium gap-2">
        <button
          onClick={() => setSubTab('all')}
          className={`pb-2.5 px-3 border-b-2 transition-colors ${
            subTab === 'all'
              ? 'border-[#B8965A] text-[#2A2820] font-bold'
              : 'border-transparent text-[#8A8578] hover:text-[#2A2820]'
          }`}
        >
          Tất cả đơn hàng ({orders.length})
        </button>
        <button
          onClick={() => setSubTab('pending_bank')}
          className={`pb-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
            subTab === 'pending_bank'
              ? 'border-[#B8965A] text-[#2A2820] font-bold'
              : 'border-transparent text-[#8A8578] hover:text-[#2A2820]'
          }`}
        >
          <span>Đơn chờ thanh toán VietQR ({pendingBankOrders.length})</span>
          {pendingBankOrders.some((o) => o.customerNotifiedPayment) && (
            <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" title="Có khách báo đã chuyển khoản" />
          )}
        </button>
        <button
          onClick={() => setSubTab('discrepancies')}
          className={`pb-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
            subTab === 'discrepancies'
              ? 'border-[#B8965A] text-[#2A2820] font-bold'
              : 'border-transparent text-[#8A8578] hover:text-[#2A2820]'
          }`}
        >
          <span>Cần xử lý sai lệch ({discrepancies.filter((d) => d.status === 'PENDING_REVIEW').length})</span>
          {discrepancies.some((d) => d.status === 'PENDING_REVIEW') && (
            <span className="bg-amber-100 text-amber-800 text-[10px] px-1.5 py-0.2 rounded font-bold">
              {discrepancies.filter((d) => d.status === 'PENDING_REVIEW').length}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: ALL ORDERS */}
      {subTab === 'all' && (
        <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#8A8578] border-b border-[#E5E0D5]">
              <tr>
                <th className="py-2.5 px-3">Mã đơn</th>
                <th className="py-2.5 px-3">Người nhận &amp; SĐT</th>
                <th className="py-2.5 px-3">Phương thức &amp; TT</th>
                <th className="py-2.5 px-3">Tổng thanh toán</th>
                <th className="py-2.5 px-3">Trạng thái hiện tại</th>
                <th className="py-2.5 px-3">Cập nhật tiến trình</th>
                <th className="py-2.5 px-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D5]">
              {loading ? (
                <tr><td colSpan={7} className="py-8 text-center text-[#8A8578]">Đang tải đơn hàng…</td></tr>
              ) : loadError ? (
                <tr><td colSpan={7} className="py-8 text-center text-[#8A8578]">{loadError}</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-[#8A8578]">Chưa có đơn hàng.</td></tr>
              ) : orders.map((order) => (
                <React.Fragment key={order.id}>
                  <tr className="hover:bg-[#FAF8F5]">
                    <td className="py-3 px-3 font-mono font-medium text-[#4A5240]">
                      <div>{order.orderNumber}</div>
                      {order.customerNotifiedPayment && order.paymentStatus !== 'paid' && (
                        <span className="inline-block mt-0.5 text-[10px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 border border-amber-200">
                          🔔 Khách báo đã chuyển
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-[#2A2820]">{order.customerName}</div>
                      <div className="text-[#8A8578] text-[11px]">{order.phone}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-[#2A2820]">
                        {order.paymentMethod === 'BANK_TRANSFER' ? 'Chuyển khoản VietQR' : order.paymentMethod || 'COD'}
                      </div>
                      <div className="text-[11px]">
                        {order.paymentStatus === 'paid' ? (
                          <span className="text-green-700 font-bold">✓ Đã thanh toán</span>
                        ) : order.paymentStatus === 'expired' ? (
                          <span className="text-red-600 font-medium">Hết hạn (15p)</span>
                        ) : order.paymentStatus === 'review_required' ? (
                          <span className="text-amber-700 font-bold">Cần xử lý sai lệch</span>
                        ) : (
                          <span className="text-[#8A8578]">Chờ thanh toán</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-semibold text-[#B8965A]">{formatVND(order.totalAmount)}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#FAF8F5] border border-[#E5E0D5]">
                        {orderStatusLabels[order.status.toUpperCase()] || order.status}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap gap-1">
                          {['PENDING', 'PAID', 'CONFIRMED'].includes(order.status.toUpperCase()) && (
                            <button
                              type="button"
                              onClick={() => void updateStatus(order.id, OrderStatus.PROCESSING)}
                              className="px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold rounded-sm cursor-pointer"
                            >
                              ✓ Chuẩn bị hàng
                            </button>
                          )}
                          {['PENDING', 'PAID', 'CONFIRMED', 'PROCESSING'].includes(order.status.toUpperCase()) && (
                            <button
                              type="button"
                              onClick={() => openWaybillModal(order)}
                              className="px-2 py-1 bg-[#4A5240] hover:bg-[#373E2F] text-white text-[11px] font-semibold rounded-sm cursor-pointer"
                            >
                              🚚 Giao cho ship
                            </button>
                          )}
                          {order.status.toUpperCase() === 'SHIPPING' && (
                            <button
                              type="button"
                              onClick={() => void updateStatus(order.id, OrderStatus.DELIVERED)}
                              className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold rounded-sm cursor-pointer"
                            >
                              ✓ Ship đã giao
                            </button>
                          )}
                        </div>
                        <select value={order.status.toUpperCase()} onChange={(event) => void updateStatus(order.id, event.target.value)} className="border border-[#E5E0D5] p-1 bg-[#FAF8F5] text-[11px]">
                          <option value={OrderStatus.PENDING}>Chờ duyệt (PENDING)</option>
                          <option value={OrderStatus.CONFIRMED}>Đã xác nhận (CONFIRMED)</option>
                          <option value={OrderStatus.PROCESSING}>Đang chuẩn bị hàng (PROCESSING)</option>
                          <option value={OrderStatus.SHIPPING}>Đang giao cho ship (SHIPPING)</option>
                          <option value={OrderStatus.DELIVERED}>Đã giao hàng (DELIVERED)</option>
                          <option value={OrderStatus.COMPLETED}>Hoàn thành (COMPLETED)</option>
                          <option value={OrderStatus.CANCELLED}>Đã hủy (CANCELLED)</option>
                        </select>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {order.paymentMethod === 'BANK_TRANSFER' && order.paymentStatus === 'pending' && (
                        <button
                          type="button"
                          onClick={() => setConfirmModalOrder(order)}
                          className="mr-3 text-xs font-semibold text-green-700 hover:underline"
                        >
                          Xác nhận tiền
                        </button>
                      )}
                      <button type="button" onClick={() => setSelectedOrderId(selectedOrderId === order.id ? null : order.id)} className="text-[#4A5240] hover:underline">
                        {selectedOrderId === order.id ? 'Ẩn chi tiết' : 'Chi tiết'}
                      </button>
                    </td>
                  </tr>
                  {selectedOrderId === order.id && (
                    <tr>
                      <td colSpan={7} className="bg-[#FAF8F5] p-4">
                        <div className="mb-3 text-xs text-[#5E5A4E]">
                          Địa chỉ giao hàng: {[order.shippingAddress?.streetAddress, order.shippingAddress?.ward, order.shippingAddress?.district, order.shippingAddress?.city].filter(Boolean).join(', ') || 'Chưa có thông tin'}
                        </div>

                        {/* Waybill / Shipping Box */}
                        <div className="mb-3 p-3 bg-white border border-[#E5E0D5] flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-xs text-[#2A2820]">
                                🚚 Vận đơn: {order.waybill?.carrier || 'Chưa gán đơn vị vận chuyển'}
                              </span>
                              {order.waybill ? (
                                <span className="font-mono text-xs font-bold text-[#8A6420] bg-[#FAF4E8] px-2 py-0.5 border border-[#EAE0CD]">
                                  {order.waybill.waybillNumber}
                                </span>
                              ) : (
                                <span className="text-[10px] text-[#8A8578] italic">Chưa tạo mã</span>
                              )}
                              {order.waybill?.statusText && (
                                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                                  {order.waybill.statusText}
                                </span>
                              )}
                            </div>
                            {order.waybill && (
                              <p className="text-[11px] text-[#777568] mt-1">
                                Bưu tá: <strong>{order.waybill.shipper?.fullName}</strong> ({order.waybill.shipper?.phone}) ·
                                Trọng lượng: {order.waybill.weightGram}g · Dự kiến giao: {order.waybill.estimatedDelivery}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openWaybillModal(order)}
                              className="px-3 py-1.5 bg-[#4A5240] hover:bg-[#383E31] text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              {order.waybill ? 'Sửa Vận Đơn' : 'Tạo Vận Đơn'}
                            </button>
                            {order.waybill && (
                              <button
                                type="button"
                                onClick={() => setPrintWaybillOrder(order)}
                                className="px-3 py-1.5 border border-[#B8965A] text-[#8A6420] hover:bg-[#FAF8F5] text-xs font-semibold transition-colors cursor-pointer"
                              >
                                In Phiếu Giao Hàng
                              </button>
                            )}
                          </div>
                        </div>
                        {order.manualConfirmationNote && (
                          <div className="mb-3 p-2.5 bg-green-50 border border-green-200 text-xs text-green-800">
                            <strong>Ghi chú đối soát ngân hàng:</strong> {order.manualConfirmationNote} (Xác nhận bởi: {order.confirmedBy || 'Quản trị viên'})
                          </div>
                        )}
                        <div className="space-y-3">
                          {order.items.map((item, index) => {
                            const snapshot = item.customDesignSnapshot;
                            return (
                              <div key={`${order.id}-${index}`} className="flex flex-wrap items-start gap-3 border border-[#E5E0D5] bg-white p-3">
                                {snapshot?.previewImageUrl && <img src={snapshot.previewImageUrl} alt={`Bản xem trước ${item.productName}`} className="h-24 w-24 border border-[#E5E0D5] object-cover" />}
                                <div className="min-w-0 flex-1 text-xs">
                                  <div className="font-semibold text-[#2A2820]">{item.productName} · {item.quantity} sản phẩm</div>
                                  {snapshot ? (
                                    <>
                                      <div className="mt-1 text-[#5E5A4E]">
                                        Cỡ tay: {(snapshot.wristSizeMm ?? 0) / 10} cm · Cỡ hạt: {snapshot.beadSizeMm} mm · Charm: {snapshot.charm} · Dây: {snapshot.cordType === 'elastic' ? 'Thun cao cấp' : 'Dù'}
                                      </div>
                                    </>
                                  ) : <div className="mt-1 text-[#8A8578]">Sản phẩm tiêu chuẩn</div>}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: PENDING VIETQR ORDERS */}
      {subTab === 'pending_bank' && (
        <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm overflow-x-auto space-y-4">
          <div className="flex items-center justify-between text-xs text-[#8A8578]">
            <p>Danh sách các đơn hàng chọn hình thức chuyển khoản VietQR đang chờ nhận tiền.</p>
            <span className="font-semibold text-[#4A5240]">{pendingBankOrders.length} đơn đang chờ</span>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#8A8578] border-b border-[#E5E0D5]">
              <tr>
                <th className="py-2.5 px-3">Mã đơn / Nội dung CK</th>
                <th className="py-2.5 px-3">Khách hàng &amp; SĐT</th>
                <th className="py-2.5 px-3">Số tiền cần nhận</th>
                <th className="py-2.5 px-3">Hạn thanh toán</th>
                <th className="py-2.5 px-3">Thông báo từ khách</th>
                <th className="py-2.5 px-3 text-right">Thao tác duyệt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D5]">
              {pendingBankOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#8A8578]">
                    Hiện không có đơn hàng VietQR nào đang chờ thanh toán.
                  </td>
                </tr>
              ) : (
                pendingBankOrders.map((order) => {
                  const isExpired = order.paymentStatus === 'expired' || order.status === 'cancelled';
                  return (
                    <tr key={order.id} className="hover:bg-[#FAF8F5]">
                      <td className="py-3 px-3">
                        <span className="font-mono font-bold text-[#4A5240] text-sm">{order.orderNumber}</span>
                        <div className="text-[10px] text-[#8A8578]">Chuyển khoản QR</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-[#2A2820]">{order.customerName}</div>
                        <div className="text-[#8A8578] text-[11px]">{order.phone}</div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-[#8A261D] text-sm whitespace-nowrap">
                        {formatVND(order.totalAmount)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {isExpired ? (
                          <span className="text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 text-[11px] font-semibold">
                            Đã quá hạn 15p
                          </span>
                        ) : (
                          <span className="text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-medium flex items-center gap-1 w-fit">
                            <Clock className="w-3 h-3" />
                            <span>Đang đếm ngược 15p</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {order.customerNotifiedPayment ? (
                          <div className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 px-2 py-1 text-[11px] font-bold">
                            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                            <span>🔔 Khách báo đã chuyển khoản</span>
                          </div>
                        ) : (
                          <span className="text-[#8A8578] text-[11px]">Chờ khách quét mã</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="flex flex-col items-end gap-2">
                          {!isExpired && (
                            <button
                              type="button"
                              onClick={() => setConfirmModalOrder(order)}
                              className="px-3 py-1.5 bg-[#4A5240] text-white text-xs font-semibold hover:bg-[#34372D] transition-colors"
                            >
                              Xác nhận đã nhận tiền
                            </button>
                          )}
                          {paymentMode === 'sandbox' && (
                            <select
                              aria-label={`Mô phỏng giao dịch cho đơn ${order.orderNumber}`}
                              value=""
                              disabled={simulatingOrder === order.orderNumber}
                              onChange={(event) => {
                                const scenario = event.target.value as 'SUCCESS' | 'UNDERPAID' | 'OVERPAID' | 'WRONG_CONTENT' | 'DUPLICATE' | 'EXPIRED';
                                if (scenario) void simulatePayment(order.orderNumber, scenario);
                              }}
                              className="max-w-48 border border-[#E5E0D5] p-1.5 bg-[#FAF8F5] text-[11px] disabled:opacity-50"
                            >
                              <option value="">{simulatingOrder === order.orderNumber ? 'Đang mô phỏng…' : 'Mô phỏng (chỉ thử nghiệm)'}</option>
                              <option value="SUCCESS">Nhận đủ tiền</option>
                              <option value="UNDERPAID">Chuyển thiếu tiền</option>
                              <option value="OVERPAID">Chuyển thừa tiền</option>
                              <option value="WRONG_CONTENT">Sai nội dung chuyển khoản</option>
                              <option value="DUPLICATE">Gửi lại giao dịch trùng</option>
                              <option value="EXPIRED">Giao dịch đến sau khi hết hạn</option>
                            </select>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: DISCREPANCIES (CẦN XỬ LÝ) */}
      {subTab === 'discrepancies' && (
        <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm overflow-x-auto space-y-4">
          <div className="flex items-center justify-between text-xs text-[#8A8578]">
            <p>Danh sách các giao dịch SePay có dấu hiệu sai lệch: chuyển thiếu tiền, chuyển thừa tiền, sai nội dung hoặc thanh toán đơn đã hủy.</p>
            <span className="font-semibold text-amber-800">
              {discrepancies.filter((d) => d.status === 'PENDING_REVIEW').length} bản ghi cần xử lý
            </span>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#8A8578] border-b border-[#E5E0D5]">
              <tr>
                <th className="py-2.5 px-3">Thời gian &amp; Mã GD</th>
                <th className="py-2.5 px-3">Mã đơn liên quan</th>
                <th className="py-2.5 px-3">Số tiền nhận được</th>
                <th className="py-2.5 px-3">Nội dung chuyển tiền thực tế</th>
                <th className="py-2.5 px-3">Lý do sai lệch</th>
                <th className="py-2.5 px-3">Trạng thái</th>
                <th className="py-2.5 px-3 text-right">Xử lý</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D5]">
              {loadingDisc ? (
                <tr><td colSpan={7} className="py-8 text-center text-[#8A8578]">Đang tải dữ liệu sai lệch…</td></tr>
              ) : discrepancies.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-[#8A8578]">Không có giao dịch sai lệch nào cần xử lý.</td></tr>
              ) : (
                discrepancies.map((d) => (
                  <tr key={d.id} className="hover:bg-[#FAF8F5]">
                    <td className="py-3 px-3">
                      <div className="text-[#8A8578] text-[11px]">{new Date(d.created_at).toLocaleString('vi-VN')}</div>
                      <div className="font-mono text-[#4A5240] font-medium">{d.transaction_id}</div>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-[#2A2820]">
                      {d.order_number || '— (Chưa rõ)'}
                    </td>
                    <td className="py-3 px-3 font-bold text-[#8A261D] whitespace-nowrap">
                      {formatVND(d.received_amount)}
                    </td>
                    <td className="py-3 px-3 max-w-xs truncate text-[#5A5240]" title={d.transfer_content}>
                      "{d.transfer_content}"
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-red-700 font-semibold">{d.reason}</span>
                    </td>
                    <td className="py-3 px-3">
                      {d.status === 'PENDING_REVIEW' ? (
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold">Chờ xử lý</span>
                      ) : d.status === 'RESOLVED' ? (
                        <span className="px-2 py-0.5 bg-green-100 text-green-800 text-[10px] font-bold">Đã khớp đơn</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-800 text-[10px]">{d.status}</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {d.status === 'PENDING_REVIEW' && (
                        <button
                          type="button"
                          onClick={() => { setResolveItem(d); setResolveOrderNum(d.order_number || ''); }}
                          className="px-2.5 py-1 bg-[#4A5240] text-white text-[11px] font-medium hover:bg-[#34372D]"
                        >
                          Xử lý
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL: MANUAL CONFIRM PAYMENT */}
      {confirmModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleManualConfirm}
            className="w-full max-w-lg border border-[#D9B672] bg-[#FFFDF8] p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#E5E0D5] pb-3">
              <h3 className="font-serif text-lg font-bold text-[#2A2820]">
                Xác Nhận Đã Nhận Tiền Thủ Công
              </h3>
              <button
                type="button"
                onClick={() => setConfirmModalOrder(null)}
                className="text-[#8A8578] hover:text-[#2A2820]"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-[#FAF8F5] border border-[#E5E0D5] space-y-1.5">
              <p>Mã đơn hàng: <strong className="font-mono text-[#4A5240]">{confirmModalOrder.orderNumber}</strong></p>
              <p>Khách hàng: <strong>{confirmModalOrder.customerName}</strong> ({confirmModalOrder.phone})</p>
              <p>Số tiền cần nhận: <strong className="text-red-700 text-sm">{formatVND(confirmModalOrder.totalAmount)}</strong></p>
              <p>Tài khoản thụ hưởng: <strong>{confirmModalOrder.bankInfo?.bankName || 'Ngân hàng'} · {confirmModalOrder.bankInfo?.accountNumber || 'Chưa có số tài khoản'} ({confirmModalOrder.bankInfo?.accountHolder || 'Chưa có chủ tài khoản'})</strong></p>
            </div>

            <div>
              <label className="block font-bold text-[#2A2820] mb-1">
                Ghi chú đối soát ngân hàng * (Bắt buộc)
              </label>
              <textarea
                required
                rows={3}
                value={confirmNote}
                onChange={(e) => setConfirmNote(e.target.value)}
                placeholder="Ví dụ: Đã kiểm tra sao kê ngân hàng, nhận đủ số tiền từ khách hàng lúc 14:30..."
                className="w-full p-2.5 border border-[#E5E0D5] bg-white focus:outline-none focus:border-[#4A5240]"
              />
              <p className="text-[11px] text-[#8A8578] mt-1">
                Ghi chú này sẽ được lưu vào nhật ký kiểm toán hệ thống cùng với tên của bạn (<strong>{adminName}</strong>) và thời điểm xác nhận.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-[#E5E0D5]">
              <button
                type="button"
                onClick={() => setConfirmModalOrder(null)}
                className="px-4 py-2 border border-[#E5E0D5] bg-white text-[#5A5240] hover:bg-[#FAF8F5]"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={isConfirming}
                className="px-5 py-2 bg-[#4A5240] text-white font-semibold hover:bg-[#34372D] disabled:opacity-50"
              >
                {isConfirming ? 'Đang xử lý…' : 'Xác nhận & Cập nhật đơn'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: RESOLVE DISCREPANCY */}
      {resolveItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleResolveDiscrepancy}
            className="w-full max-w-lg border border-[#D9B672] bg-[#FFFDF8] p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#E5E0D5] pb-3">
              <h3 className="font-serif text-lg font-bold text-[#2A2820]">
                Xử Lý Sai Lệch Thanh Toán
              </h3>
              <button type="button" onClick={() => setResolveItem(null)} className="text-[#8A8578] hover:text-[#2A2820]">✕</button>
            </div>

            <div className="p-3 bg-[#FAF8F5] border border-[#E5E0D5] space-y-1">
              <p>Mã giao dịch: <strong className="font-mono text-[#4A5240]">{resolveItem.transaction_id}</strong></p>
              <p>Số tiền thực nhận: <strong className="text-red-700">{formatVND(resolveItem.received_amount)}</strong></p>
              <p>Nội dung nhận được: <em>"{resolveItem.transfer_content}"</em></p>
              <p>Lý do cảnh báo: <span className="text-amber-800 font-bold">{resolveItem.reason}</span></p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-bold text-[#2A2820] mb-1">Phương án xử lý *</label>
                <select
                  value={resolveAction}
                  onChange={(e: any) => setResolveAction(e.target.value)}
                  className="w-full p-2 border border-[#E5E0D5] bg-white text-xs"
                >
                  <option value="RESOLVED">Khớp vào đơn hàng &amp; Duyệt thanh toán</option>
                  <option value="REFUNDED">Xác nhận hoàn tiền lại cho khách hàng</option>
                  <option value="DISMISSED">Đóng yêu cầu (Bỏ qua giao dịch này)</option>
                </select>
              </div>

              {resolveAction === 'RESOLVED' && (
                <div>
                  <label className="block font-bold text-[#2A2820] mb-1">Mã đơn hàng cần khớp *</label>
                  <input
                    type="text"
                    required
                    value={resolveOrderNum}
                    onChange={(e) => setResolveOrderNum(e.target.value)}
                    placeholder="Ví dụ: PTS123456"
                    className="w-full p-2 border border-[#E5E0D5] bg-white font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block font-bold text-[#2A2820] mb-1">Ghi chú giải quyết *</label>
                <textarea
                  required
                  rows={2}
                  value={resolveNote}
                  onChange={(e) => setResolveNote(e.target.value)}
                  placeholder="Ghi rõ lý do xử lý để lưu vết kiểm toán..."
                  className="w-full p-2 border border-[#E5E0D5] bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-[#E5E0D5]">
              <button
                type="button"
                onClick={() => setResolveItem(null)}
                className="px-4 py-2 border border-[#E5E0D5] bg-white"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={isResolving}
                className="px-5 py-2 bg-[#4A5240] text-white font-semibold hover:bg-[#34372D] disabled:opacity-50"
              >
                {isResolving ? 'Đang lưu…' : 'Hoàn tất xử lý'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: TẠO / CẬP NHẬT VẬN ĐƠN */}
      {waybillModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveWaybill}
            className="w-full max-w-lg border border-[#D9B672] bg-[#FFFDF8] p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#E5E0D5] pb-3">
              <h3 className="font-serif text-lg font-bold text-[#2A2820]">
                Tạo / Cập Nhật Vận Đơn Bưu Chính
              </h3>
              <button
                type="button"
                onClick={() => setWaybillModalOrder(null)}
                className="text-[#8A8578] hover:text-[#2A2820]"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-[#FAF8F5] border border-[#E5E0D5] space-y-1">
              <p>Mã đơn hàng: <strong className="font-mono text-[#4A5240]">{waybillModalOrder.orderNumber}</strong></p>
              <p>Người nhận: <strong>{waybillModalOrder.customerName}</strong> ({waybillModalOrder.phone})</p>
              <p>Địa chỉ: {[waybillModalOrder.shippingAddress?.streetAddress, waybillModalOrder.shippingAddress?.city].filter(Boolean).join(', ')}</p>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#2A2820] mb-1">Đơn vị vận chuyển *</label>
                  <select
                    value={waybillCarrier}
                    onChange={(e) => {
                      const c = e.target.value;
                      setWaybillCarrier(c);
                      const prefix = c.includes('Viettel') ? 'VTP' : c.includes('GHTK') ? 'GHTK' : 'EMS';
                      setWaybillCode(`${prefix}${waybillModalOrder.orderNumber.slice(-4)}VN`);
                    }}
                    className="w-full p-2 border border-[#E5E0D5] bg-white text-xs"
                  >
                    <option value="Viettel Post">Viettel Post</option>
                    <option value="Giao Hàng Tiết Kiệm (GHTK)">Giao Hàng Tiết Kiệm (GHTK)</option>
                    <option value="VNPost / EMS">VNPost / EMS</option>
                    <option value="Giao Hàng Nhanh (GHN)">Giao Hàng Nhanh (GHN)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#2A2820] mb-1">Trọng lượng (gram) *</label>
                  <input
                    type="number"
                    min="50"
                    step="10"
                    required
                    value={waybillWeight}
                    onChange={(e) => setWaybillWeight(Number(e.target.value))}
                    className="w-full p-2 border border-[#E5E0D5] bg-white font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block font-bold text-[#2A2820]">Mã vận đơn bưu chính *</label>
                  <button
                    type="button"
                    onClick={() => {
                      const prefix = waybillCarrier.includes('Viettel') ? 'VTP' : waybillCarrier.includes('GHTK') ? 'GHTK' : 'EMS';
                      const rnd = Math.floor(100000 + Math.random() * 900000);
                      setWaybillCode(`${prefix}${rnd}VN`);
                    }}
                    className="text-[10px] text-[#B8965A] hover:underline"
                  >
                    Sinh mã ngẫu nhiên
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={waybillCode}
                  onChange={(e) => setWaybillCode(e.target.value)}
                  placeholder="Ví dụ: VTP99786878VN"
                  className="w-full p-2 border border-[#E5E0D5] bg-white font-mono uppercase font-bold text-[#4A5240]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#2A2820] mb-1">Bưu tá phát hàng</label>
                  <input
                    type="text"
                    value={waybillShipperName}
                    onChange={(e) => setWaybillShipperName(e.target.value)}
                    className="w-full p-2 border border-[#E5E0D5] bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#2A2820] mb-1">SĐT Bưu tá</label>
                  <input
                    type="text"
                    value={waybillShipperPhone}
                    onChange={(e) => setWaybillShipperPhone(e.target.value)}
                    className="w-full p-2 border border-[#E5E0D5] bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#2A2820] mb-1">Trạng thái vận chuyển</label>
                <select
                  value={waybillStatusText}
                  onChange={(e) => setWaybillStatusText(e.target.value)}
                  className="w-full p-2 border border-[#E5E0D5] bg-white text-xs"
                >
                  <option value="Đã tạo vận đơn bưu chính">Đã tạo vận đơn bưu chính</option>
                  <option value="Bưu tá đã lấy hàng tại xưởng">Bưu tá đã lấy hàng tại xưởng</option>
                  <option value="Đang luân chuyển qua bưu cục trung chuyển">Đang luân chuyển qua bưu cục trung chuyển</option>
                  <option value="Đang phát giao cho khách hàng">Đang phát giao cho khách hàng</option>
                  <option value="Giao hàng thành công">Giao hàng thành công</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-[#E5E0D5]">
              <button
                type="button"
                onClick={() => setWaybillModalOrder(null)}
                className="px-4 py-2 border border-[#E5E0D5] bg-white"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={isSavingWaybill}
                className="px-5 py-2 bg-[#4A5240] text-white font-semibold hover:bg-[#34372D] disabled:opacity-50"
              >
                {isSavingWaybill ? 'Đang lưu…' : 'Xác nhận gán vận đơn'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: IN PHIẾU VẬN ĐƠN A5 */}
      {printWaybillOrder && printWaybillOrder.waybill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg border-2 border-[#B69A68] bg-white p-6 shadow-2xl relative text-[#2A2820] font-sans">
            <button
              onClick={() => setPrintWaybillOrder(null)}
              className="absolute top-4 right-4 p-1 text-[#8A8578] hover:text-black cursor-pointer"
            >
              ✕
            </button>

            <div className="text-center pb-3 border-b-2 border-black/80">
              <p className="font-serif text-xl font-bold tracking-wider text-[#3F1713]">PTrangSuc</p>
              <p className="text-[10px] uppercase tracking-widest text-[#777568]">Phiếu Gửi Hàng &amp; Vận Đơn Bưu Chính</p>
              <div className="mt-2 inline-block px-3 py-1 bg-black text-white font-mono text-xs font-bold">
                {printWaybillOrder.waybill.waybillNumber}
              </div>
            </div>

            <div className="py-3 text-xs border-b border-dashed border-[#DED9CC] grid grid-cols-2 gap-3">
              <div>
                <strong className="block text-[#777568] text-[9px] uppercase">1. Người gửi (Sender)</strong>
                <p className="font-bold">PTrangSuc Kim Hoàn</p>
                <p>Hotline: 0865 586 210</p>
                <p className="text-[#777568]">68 Kim Hoàn, Cầu Giấy, Hà Nội</p>
              </div>
              <div>
                <strong className="block text-[#777568] text-[9px] uppercase">2. Người nhận (Recipient)</strong>
                <p className="font-bold">{printWaybillOrder.customerName}</p>
                <p>SĐT: {printWaybillOrder.phone}</p>
                <p className="text-[#777568]">{[printWaybillOrder.shippingAddress?.streetAddress, printWaybillOrder.shippingAddress?.city].filter(Boolean).join(', ')}</p>
              </div>
            </div>

            <div className="py-2.5 text-xs space-y-1 border-b border-dashed border-[#DED9CC]">
              <div className="flex justify-between">
                <span>Đơn vị giao vận:</span>
                <strong>{printWaybillOrder.waybill.carrier}</strong>
              </div>
              <div className="flex justify-between">
                <span>Mặt hàng:</span>
                <span className="text-right truncate max-w-[280px]">{printWaybillOrder.productName}</span>
              </div>
              <div className="flex justify-between">
                <span>Khối lượng &amp; Quy cách:</span>
                <span className="font-mono">{printWaybillOrder.waybill.weightGram}g · Hộp nhung trang sức</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-1 text-[#3F1713]">
                <span>Thu hộ COD:</span>
                <span>{printWaybillOrder.paymentStatus === 'paid' ? '0 ₫ (ĐÃ THANH TOÁN)' : formatVND(printWaybillOrder.totalAmount)}</span>
              </div>
            </div>

            <div className="pt-3 flex justify-between items-center gap-3">
              <span className="text-[9px] text-[#777568]">
                * Hàng trang sức có tem kiểm định niêm phong. Cho phép đồng kiểm.
              </span>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-[#4A5240] text-white text-xs font-semibold hover:bg-[#34372D] transition-colors cursor-pointer"
              >
                In Phiếu
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// ─── MODULE 5: CUSTOMERS ──────────────────────────────────────────────────────
function CustomersModule({ onToast }: { onToast: (m: string) => void }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Danh sách Khách hàng</h1>
        <p className="text-xs text-[#8A8578] mt-1">Thông tin thành viên đã đăng ký, lịch sử chi tiêu và ngày sinh nhật.</p>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#FAF8F5] text-[#8A8578] border-b border-[#E5E0D5]">
            <tr>
              <th className="py-2.5 px-3">Họ tên</th>
              <th className="py-2.5 px-3">Email</th>
              <th className="py-2.5 px-3">Số điện thoại</th>
              <th className="py-2.5 px-3">Năm sinh / Mệnh</th>
              <th className="py-2.5 px-3">Tổng chi tiêu</th>
              <th className="py-2.5 px-3">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0D5]">
            {[
              { name: 'Nguyễn An Nhiên', email: 'khachhang@ptrangsuc.vn', phone: '0988776655', element: '1996 (Thủy)', total: formatVND(3_450_000) },
              { name: 'Trần Minh Quân', email: 'quan.tran@gmail.com', phone: '0912334455', element: '1992 (Kim)', total: formatVND(1_890_000) },
              { name: 'Lê Hoàng Yến', email: 'yen.le@yahoo.com', phone: '0908889911', element: '1998 (Thổ)', total: formatVND(2_400_000) },
            ].map((c, i) => (
              <tr key={i} className="hover:bg-[#FAF8F5]">
                <td className="py-3 px-3 font-medium text-[#2A2820]">{c.name}</td>
                <td className="py-3 px-3 text-[#8A8578]">{c.email}</td>
                <td className="py-3 px-3">{c.phone}</td>
                <td className="py-3 px-3">{c.element}</td>
                <td className="py-3 px-3 whitespace-nowrap font-semibold text-[#B8965A]">{c.total}</td>
                <td className="py-3 px-3">
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5">Hoạt động</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── MODULE 6: INVENTORY & MATERIALS ──────────────────────────────────────────
function InventoryModule({ onToast }: { onToast: (m: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Quản lý Kho &amp; Nguyên Vật Liệu</h1>
          <p className="text-xs text-[#8A8578] mt-1">Theo dõi số lượng hạt đá thô, dây bạc, charm đúc và lịch sử nhập xuất kho.</p>
        </div>
        <button
          onClick={() => onToast('Đã ghi nhận phiếu nhập kho mới')}
          className="bg-[#4A5240] hover:bg-[#3F1713] text-white px-4 py-2 text-xs font-medium cursor-pointer"
        >
          + Nhập kho nguyên liệu
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#FAF8F5] text-[#8A8578] border-b border-[#E5E0D5]">
            <tr>
              <th className="py-2.5 px-3">Tên vật liệu</th>
              <th className="py-2.5 px-3">Đơn vị</th>
              <th className="py-2.5 px-3">Tồn kho hiện thời</th>
              <th className="py-2.5 px-3">Định mức an toàn</th>
              <th className="py-2.5 px-3">Trạng thái cảnh báo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0D5]">
            {[
              { name: 'Hạt Thạch Anh Dâu Tây Xanh 8mm', unit: 'Viên', stock: 420, min: 100, safe: true },
              { name: 'Hạt Mã Não Vân Ren 8mm', unit: 'Viên', stock: 310, min: 80, safe: true },
              { name: 'Hạt Thạch Anh Tóc Vàng 8mm', unit: 'Viên', stock: 45, min: 50, safe: false },
              { name: 'Charm Hoa Sen Bạc 925', unit: 'Chiếc', stock: 68, min: 20, safe: true },
              { name: 'Dây chun lụa co giãn cao cấp', unit: 'Cuộn (100m)', stock: 12, min: 5, safe: true },
            ].map((m, i) => (
              <tr key={i} className="hover:bg-[#FAF8F5]">
                <td className="py-3 px-3 font-medium text-[#2A2820]">{m.name}</td>
                <td className="py-3 px-3">{m.unit}</td>
                <td className="py-3 px-3 font-semibold">{m.stock}</td>
                <td className="py-3 px-3 text-[#8A8578]">{m.min}</td>
                <td className="py-3 px-3">
                  {m.safe ? (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5">Đủ tồn kho</span>
                  ) : (
                    <span className="bg-red-100 text-red-800 text-[10px] px-2 py-0.5 font-bold">Cần nhập thêm</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── MODULE 7: NO-CODE PAGE BUILDER (CMS) ─────────────────────────────────────
function PageBuilderModule({ onToast }: { onToast: (m: string) => void }) {
  const [blocks, setBlocks] = useState([
    { id: 'b1', type: 'hero', title: 'Khối Hero Banner chính', desc: 'Ánh trăng rằm, đeo theo mỗi ngày', active: true },
    { id: 'b2', type: 'categories', title: 'Khối 6 Danh mục trang sức', desc: 'Nhẫn, Dây chuyền, Vòng tay, Bông tai, Charm, Đá quý', active: true },
    { id: 'b_collection', type: 'featured_collection', title: 'Khối Chủ đề tiêu biểu (Bộ sưu tập Nguyệt Quang)', desc: 'Tiêu đề, mô tả, 3 sản phẩm nổi bật và nút liên kết trang bộ sưu tập', active: true },
    { id: 'b3', type: 'bestsellers', title: 'Khối Sản phẩm nổi bật & Bán chạy', desc: 'Hiển thị 8 mẫu trang sức được yêu thích nhất', active: true },
    { id: 'b4', type: 'studio_cta', title: 'Khối Lời gọi Thiết kế Vòng 3D', desc: 'Nút mở studio chế tác 3D theo size tay', active: true },
    { id: 'b5', type: 'testimonials', title: 'Khối Đánh giá của khách hàng', desc: 'Lời chia sẻ chân thật từ khách hàng đã mua', active: true },
    { id: 'b6', type: 'newsletter', title: 'Khối Đăng ký nhận tin', desc: 'Form nhận tin tức bộ sưu tập mới', active: true },
  ]);

  const [activeConfigBlock, setActiveConfigBlock] = useState<string>('b_collection');
  const [savingConfig, setSavingConfig] = useState(false);

  const [featuredConfig, setFeaturedConfig] = useState({
    tagline: 'Chủ Đề Tiêu Biểu',
    title: 'Bộ sưu tập Nguyệt Quang',
    description:
      'Lấy cảm hứng từ vầng trăng rằm thanh tịnh và bích ngọc tròn lỗ vuông. Dáng gọn, từng chi tiết vàng 18K được bo tròn mượt mà, sẵn sàng đồng hành từ công sở thường nhật đến tiệc tối trang trọng.',
    buttonLabel: 'Xem Toàn Bộ Bộ Sưu Tập',
    buttonLink: '/bo-suu-tap/nguyet-quang',
    products: [
      {
        name: 'Dây chuyền Nguyệt Quang',
        subtitle: 'Vàng 18K, mặt ngọc bích',
        price: 12800000,
        slug: 'day-chuyen-nguyet-quang-vang-18k-ngoc-bich',
      },
      {
        name: 'Nhẫn Vàng 18K Đính Ruby',
        subtitle: 'Hồng ngọc ruby thiên nhiên',
        price: 8900000,
        slug: 'nhan-nguyet-quang-vang-18k-ruby',
      },
      {
        name: 'Vòng Ngọc Phỉ Thúy',
        subtitle: 'Ngọc bích nguyên khối',
        price: 6450000,
        slug: 'vong-tay-phi-thuy-ngoc-bich',
      },
    ],
  });

  useEffect(() => {
    fetch('/api/admin/cms/featured-collection')
      .then((res) => res.json())
      .then((data) => {
        if (data?.data && data.data.title) {
          setFeaturedConfig(data.data);
        } else if (data && data.title) {
          setFeaturedConfig(data);
        }
      })
      .catch(() => {});
  }, []);

  const toggleBlock = (id: string) => {
    setBlocks(blocks.map((b) => (b.id === id ? { ...b, active: !b.active } : b)));
    onToast('Đã cập nhật trạng thái hiển thị của khối');
  };

  const handleSaveFeaturedConfig = async () => {
    setSavingConfig(true);
    try {
      const res = await fetch('/api/admin/cms/featured-collection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(featuredConfig),
      });
      if (!res.ok) throw new Error('Không thể lưu cấu hình máy chủ');
      onToast('Đã lưu cấu hình Bộ sưu tập Nguyệt Quang thành công!');
    } catch (err: any) {
      onToast('Lỗi khi lưu cấu hình: ' + err.message);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleProductChange = (index: number, field: string, value: any) => {
    const updated = [...featuredConfig.products];
    updated[index] = { ...updated[index], [field]: value };
    setFeaturedConfig({ ...featuredConfig, products: updated });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Trình dựng trang kéo thả (No-Code Page Builder)</h1>
          <p className="text-xs text-[#8A8578] mt-1">
            Chỉnh sửa thứ tự, bật/tắt và cấu hình nội dung các khối trang chủ mà không cần viết code.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onToast('Đã lưu bản nháp mới')}
            className="px-3.5 py-1.5 bg-[#FFFFFF] border border-[#E5E0D5] text-xs font-medium cursor-pointer hover:bg-[#FAF8F5]"
          >
            Lưu bản nháp
          </button>
          <button
            onClick={handleSaveFeaturedConfig}
            disabled={savingConfig}
            className="px-4 py-1.5 bg-[#4A5240] hover:bg-[#3F1713] text-white text-xs font-medium cursor-pointer transition-colors"
          >
            {savingConfig ? 'Đang lưu...' : 'Xuất bản ngay'}
          </button>
        </div>
      </div>

      {/* Danh sách các khối */}
      <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-[#E5E0D5] pb-3 text-xs font-semibold text-[#8A8578]">
          <span>Danh sách khối (Kéo thả thứ tự hiển thị)</span>
          <span>Trạng thái & Thao tác</span>
        </div>

        {blocks.map((b, index) => (
          <div
            key={b.id}
            className={`p-3.5 border flex items-center justify-between text-xs transition-colors ${
              activeConfigBlock === b.id
                ? 'bg-[#F9F7F2] border-[#B8965A] shadow-sm'
                : 'bg-[#FAF8F5] border-[#E5E0D5] hover:border-[#B8965A]'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="w-5 h-5 bg-[#E5E0D5] text-[#2A2820] flex items-center justify-center font-bold text-[10px]">
                {index + 1}
              </span>
              <div>
                <p className="font-semibold text-[#2A2820] flex items-center gap-2">
                  <span>{b.title}</span>
                  {b.id === 'b_collection' && (
                    <span className="bg-[#D9B672]/30 text-[#8A6420] text-[10px] px-1.5 py-0.2 font-medium">
                      Bộ sưu tập
                    </span>
                  )}
                </p>
                <p className="text-[#8A8578] text-[11px]">{b.desc}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => toggleBlock(b.id)}
                className={`px-3 py-1 text-[11px] font-medium border cursor-pointer ${
                  b.active
                    ? 'bg-[#ECFDF3] text-[#027A48] border-[#A6F4C5]'
                    : 'bg-[#F2F4F7] text-[#667085] border-[#D0D5DD]'
                }`}
              >
                {b.active ? 'Đang bật' : 'Đang ẩn'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveConfigBlock(b.id);
                  onToast(`Đang mở bảng cấu hình khối: ${b.title}`);
                }}
                className={`font-medium cursor-pointer ${
                  activeConfigBlock === b.id ? 'text-[#8A6420] font-bold underline' : 'text-[#4A5240] hover:underline'
                }`}
              >
                Cấu hình
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Bảng cấu hình chi tiết cho Khối Bộ Sưu Tập Tiêu Biểu */}
      {activeConfigBlock === 'b_collection' && (
        <div className="bg-[#FFFFFF] border border-[#B8965A] p-6 shadow-md space-y-6 animate-fadeIn">
          <div className="flex justify-between items-start border-b border-[#E5E0D5] pb-4">
            <div>
              <span className="text-[11px] font-semibold tracking-wider text-[#8A6420] uppercase block">
                Trình chỉnh sửa nội dung khối
              </span>
              <h2 className="text-xl font-serif font-bold text-[#2A2820] mt-0.5">
                Cấu hình: Khối Bộ Sưu Tập Tiêu Biểu (Nguyệt Quang)
              </h2>
              <p className="text-xs text-[#8A8578] mt-1">
                Tùy chỉnh tiêu đề, mô tả, danh sách 3 sản phẩm nổi bật và liên kết trang bộ sưu tập độc bản.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveFeaturedConfig}
              disabled={savingConfig}
              className="px-4 py-2 bg-[#5B2420] hover:bg-[#3F1713] text-[#F4E9D2] text-xs font-semibold tracking-wide transition-colors cursor-pointer"
            >
              {savingConfig ? 'Đang lưu...' : 'Lưu cấu hình khối'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            {/* Tiêu đề khối */}
            <div className="space-y-1">
              <label className="block font-semibold text-[#2A2820]">Tiêu đề khối hiển thị:</label>
              <input
                type="text"
                value={featuredConfig.title}
                onChange={(e) => setFeaturedConfig({ ...featuredConfig, title: e.target.value })}
                className="w-full border border-[#D5CFBF] p-2 focus:outline-none focus:border-[#8A6420] bg-[#FAF8F5]"
              />
            </div>

            {/* Phụ đề (Tagline) */}
            <div className="space-y-1">
              <label className="block font-semibold text-[#2A2820]">Nhãn phân loại (Tagline):</label>
              <input
                type="text"
                value={featuredConfig.tagline}
                onChange={(e) => setFeaturedConfig({ ...featuredConfig, tagline: e.target.value })}
                className="w-full border border-[#D5CFBF] p-2 focus:outline-none focus:border-[#8A6420] bg-[#FAF8F5]"
              />
            </div>

            {/* Đoạn mô tả */}
            <div className="md:col-span-2 space-y-1">
              <label className="block font-semibold text-[#2A2820]">Đoạn văn giới thiệu bộ sưu tập:</label>
              <textarea
                rows={3}
                value={featuredConfig.description}
                onChange={(e) => setFeaturedConfig({ ...featuredConfig, description: e.target.value })}
                className="w-full border border-[#D5CFBF] p-2 focus:outline-none focus:border-[#8A6420] bg-[#FAF8F5]"
              />
            </div>

            {/* Nhãn nút bấm */}
            <div className="space-y-1">
              <label className="block font-semibold text-[#2A2820]">Nhãn nút bấm (Button Label):</label>
              <input
                type="text"
                value={featuredConfig.buttonLabel}
                onChange={(e) => setFeaturedConfig({ ...featuredConfig, buttonLabel: e.target.value })}
                className="w-full border border-[#D5CFBF] p-2 focus:outline-none focus:border-[#8A6420] bg-[#FAF8F5]"
              />
            </div>

            {/* Đường dẫn nút bấm */}
            <div className="space-y-1">
              <label className="block font-semibold text-[#2A2820]">Đường dẫn trang đích (Link Target):</label>
              <input
                type="text"
                value={featuredConfig.buttonLink}
                onChange={(e) => setFeaturedConfig({ ...featuredConfig, buttonLink: e.target.value })}
                className="w-full border border-[#D5CFBF] p-2 focus:outline-none focus:border-[#8A6420] bg-[#FAF8F5]"
              />
            </div>
          </div>

          {/* 3 Sản phẩm nổi bật */}
          <div className="space-y-3 pt-3 border-t border-[#E5E0D5]">
            <h3 className="font-semibold text-sm text-[#2A2820] flex items-center justify-between">
              <span>3 Sản phẩm tiêu biểu hiển thị trên hàng:</span>
              <span className="text-xs text-[#8A8578] font-normal">Click vào hàng để điều hướng sang trang chi tiết</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {featuredConfig.products.map((p, idx) => (
                <div key={idx} className="bg-[#FAF8F5] border border-[#E5E0D5] p-3.5 space-y-2 text-xs">
                  <span className="bg-[#E5E0D5] text-[#2A2820] px-2 py-0.5 font-bold text-[10px] inline-block mb-1">
                    Sản phẩm #{idx + 1}
                  </span>

                  <div className="space-y-1">
                    <label className="text-[11px] text-[#8A8578] block">Tên sản phẩm:</label>
                    <input
                      type="text"
                      value={p.name}
                      onChange={(e) => handleProductChange(idx, 'name', e.target.value)}
                      className="w-full border border-[#D5CFBF] p-1.5 focus:outline-none focus:border-[#8A6420] bg-white font-medium"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-[#8A8578] block">Chất liệu / Mô tả phụ:</label>
                    <input
                      type="text"
                      value={p.subtitle}
                      onChange={(e) => handleProductChange(idx, 'subtitle', e.target.value)}
                      className="w-full border border-[#D5CFBF] p-1.5 focus:outline-none focus:border-[#8A6420] bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-[#8A8578] block">Giá bán niêm yết (₫):</label>
                    <input
                      type="number"
                      value={p.price}
                      onChange={(e) => handleProductChange(idx, 'price', Number(e.target.value))}
                      className="w-full border border-[#D5CFBF] p-1.5 focus:outline-none focus:border-[#8A6420] bg-white font-semibold text-[#8A6420]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-[#8A8578] block">Mã Slug sản phẩm:</label>
                    <input
                      type="text"
                      value={p.slug}
                      onChange={(e) => handleProductChange(idx, 'slug', e.target.value)}
                      className="w-full border border-[#D5CFBF] p-1.5 focus:outline-none focus:border-[#8A6420] bg-white text-[11px]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-[#E5E0D5]">
            <button
              type="button"
              onClick={() => onToast('Đã hủy thay đổi chưa lưu')}
              className="px-4 py-2 border border-[#E5E0D5] text-xs font-medium bg-white hover:bg-[#FAF8F5] cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              onClick={handleSaveFeaturedConfig}
              disabled={savingConfig}
              className="px-5 py-2 bg-[#5B2420] hover:bg-[#3F1713] text-[#F4E9D2] text-xs font-semibold tracking-wide transition-colors cursor-pointer"
            >
              {savingConfig ? 'Đang lưu...' : 'Lưu cấu hình bộ sưu tập'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MODULE 8: MENUS ──────────────────────────────────────────────────────────
function MenusModule({ onToast }: { onToast: (m: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Menu điều hướng</h1>
          <p className="text-xs text-[#8A8578] mt-1">Cấu hình các liên kết trên thanh điều hướng đầu trang và chân trang.</p>
        </div>
        <button
          onClick={() => onToast('Đã lưu cấu trúc menu mới')}
          className="bg-[#4A5240] text-white px-4 py-2 text-xs font-medium cursor-pointer"
        >
          Lưu thay đổi
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-5 shadow-sm space-y-3">
        <h3 className="font-serif font-bold text-sm text-[#2A2820]">Menu Đầu Trang (Header Menu)</h3>
        {[
          { label: 'Nhẫn', url: '/nhan' },
          { label: 'Dây chuyền', url: '/daychuyen' },
          { label: 'Vòng tay', url: '/vongtay' },
          { label: 'Bông tai', url: '/bongtai' },
          { label: 'Bộ sưu tập', url: '/bo-suu-tap' },
          { label: 'Quà tặng', url: '/qua-tang' },
          { label: 'Thiết kế 3D', url: '/thiet-ke-3d' },
        ].map((item, idx) => (
          <div key={idx} className="flex items-center gap-3 p-2.5 bg-[#FAF8F5] border border-[#E5E0D5] text-xs">
            <span className="font-mono text-[#8A8578] w-4">{idx + 1}.</span>
            <input
              type="text"
              defaultValue={item.label}
              className="border border-[#E5E0D5] px-2 py-1 bg-white font-medium"
            />
            <input
              type="text"
              defaultValue={item.url}
              className="flex-1 border border-[#E5E0D5] px-2 py-1 bg-white text-[#8A8578]"
            />
            <button onClick={() => onToast('Đã xóa mục')} className="text-red-700 hover:underline">Xóa</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── MODULE 9: MEDIA LIBRARY ──────────────────────────────────────────────────
function MediaModule({ onToast }: { onToast: (m: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Thư viện Hình ảnh &amp; Media</h1>
          <p className="text-xs text-[#8A8578] mt-1">Tải ảnh sản phẩm, cắt ảnh, thêm thẻ Alt text chuẩn SEO.</p>
        </div>
        <button
          onClick={() => onToast('Đã chọn file tải lên')}
          className="bg-[#4A5240] text-white px-4 py-2 text-xs font-medium cursor-pointer"
        >
          + Tải ảnh mới lên
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {[
          { name: 'vong-thach-anh-dau-tay-1.jpg', size: '240 KB' },
          { name: 'day-chuyen-mat-ngoc-bich-2.jpg', size: '310 KB' },
          { name: 'nhan-ma-nao-van-ren.jpg', size: '190 KB' },
          { name: 'banner-anh-trang-ram.jpg', size: '420 KB' },
        ].map((img, i) => (
          <div key={i} className="bg-[#FFFFFF] border border-[#E5E0D5] p-3 text-xs space-y-2 group">
            <div className="w-full h-32 bg-[#FAF8F5] border border-[#E5E0D5] flex items-center justify-center text-[#8A8578]">
              <ImageIcon className="w-8 h-8 opacity-40 group-hover:scale-110 transition-transform" />
            </div>
            <p className="font-medium text-[#2A2820] truncate">{img.name}</p>
            <p className="text-[#8A8578] text-[10px]">{img.size}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── MODULE 10: BLOG / ARTICLES ───────────────────────────────────────────────
function BlogModule({ onToast }: { onToast: (m: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Bài viết &amp; Kiến thức Trang sức</h1>
          <p className="text-xs text-[#8A8578] mt-1">Hướng dẫn chọn size, bảo quản bạc 925, ý nghĩa văn hóa của đá quý tự nhiên.</p>
        </div>
        <button onClick={() => onToast('Mở trình soạn thảo bài viết mới')} className="bg-[#4A5240] text-white px-4 py-2 text-xs font-medium">
          + Viết bài mới
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm divide-y divide-[#E5E0D5] text-xs">
        {[
          { title: 'Cách làm sạch và giữ độ bóng cho trang sức bạc 925 tại nhà', date: '08/11/2026', author: 'ptrangsuc Editorial' },
          { title: 'Bí quyết chọn size vòng tay vừa vặn và thoải mái nhất', date: '05/11/2026', author: 'Thợ chế tác' },
          { title: 'Ý nghĩa của ngọc bích thiên nhiên trong mỹ học phương Đông', date: '01/11/2026', author: 'Nghiên cứu văn hóa' },
        ].map((post, i) => (
          <div key={i} className="py-3.5 flex justify-between items-center hover:bg-[#FAF8F5] px-2">
            <div>
              <p className="font-semibold text-[#2A2820] text-sm">{post.title}</p>
              <p className="text-[#8A8578] text-[11px] mt-0.5">Tác giả: {post.author} · Đăng ngày: {post.date}</p>
            </div>
            <div className="space-x-3">
              <button onClick={() => onToast('Đang chỉnh sửa bài viết')} className="text-[#B8965A] hover:underline">Sửa bài</button>
              <button onClick={() => onToast('Đã xóa bài viết')} className="text-red-700 hover:underline">Xóa</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── MODULE 11: PROMOTIONS ────────────────────────────────────────────────────
function PromotionsModule({ onToast }: { onToast: (m: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Khuyến mãi &amp; Mã giảm giá</h1>
          <p className="text-xs text-[#8A8578] mt-1">Cấu hình mã voucher, giảm giá phần trăm hoặc miễn phí vận chuyển.</p>
        </div>
        <button onClick={() => onToast('Tạo mã giảm giá mới')} className="bg-[#4A5240] text-white px-4 py-2 text-xs font-medium">
          + Tạo mã voucher
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm text-xs">
        <table className="w-full text-left">
          <thead className="bg-[#FAF8F5] text-[#8A8578] border-b border-[#E5E0D5]">
            <tr>
              <th className="p-2.5">Mã code</th>
              <th className="p-2.5">Loại giảm</th>
              <th className="p-2.5">Mức giảm</th>
              <th className="p-2.5">Đơn tối thiểu</th>
              <th className="p-2.5">Đã dùng</th>
              <th className="p-2.5">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0D5]">
            {[
              { code: 'FREESHIP', type: 'Vận chuyển', val: formatVND(30_000), min: formatVND(0), used: '88 / 1.000', active: true },
              { code: 'FREESHIP0', type: 'Vận chuyển', val: formatVND(30_000), min: formatVND(0), used: '0 / 1.000', active: true },
              { code: 'PTS10', type: 'Phần trăm', val: '10%', min: formatVND(0), used: '42 / 100', active: true },
              { code: 'SINHNHAT', type: 'Cố định', val: formatVND(100_000), min: formatVND(800_000), used: '15 / 50', active: true },
            ].map((c, i) => (
              <tr key={i} className="hover:bg-[#FAF8F5]">
                <td className="p-2.5 font-mono font-bold text-[#4A5240]">{c.code}</td>
                <td className="p-2.5">{c.type}</td>
                <td className="p-2.5 whitespace-nowrap font-semibold text-[#B8965A]">{c.val}</td>
                <td className="p-2.5 whitespace-nowrap">{c.min}</td>
                <td className="p-2.5">{c.used}</td>
                <td className="p-2.5">
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5">Hoạt động</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── MODULE 12: APPEARANCE (THEME CUSTOMIZER) ─────────────────────────────────
function AppearanceModule({ onToast }: { onToast: (m: string) => void }) {
  const [primary, setPrimary] = useState('#4A5240');
  const [accent, setAccent] = useState('#B8965A');

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Tùy biến Giao diện &amp; Màu sắc</h1>
          <p className="text-xs text-[#8A8578] mt-1">Xem trước trực quan bảng màu và phông chữ thương hiệu trước khi lưu.</p>
        </div>
        <button onClick={() => onToast('Đã lưu cấu hình màu sắc giao diện!')} className="bg-[#4A5240] text-white px-4 py-2 text-xs font-medium cursor-pointer">
          Lưu giao diện
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-5 shadow-sm space-y-4 text-xs">
          <h3 className="font-serif font-bold text-sm text-[#2A2820]">Bảng màu sắc thương hiệu</h3>
          <div>
            <label className="block font-semibold mb-1">Màu chủ đạo (Primary)</label>
            <div className="flex gap-2 items-center">
              <input type="color" value={primary} onChange={(e) => setPrimary(e.target.value)} className="w-9 h-9 border border-[#E5E0D5] cursor-pointer" />
              <input type="text" value={primary} onChange={(e) => setPrimary(e.target.value)} className="border border-[#E5E0D5] p-2 bg-[#FAF8F5] font-mono" />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Màu nhấn (Accent Gold)</label>
            <div className="flex gap-2 items-center">
              <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="w-9 h-9 border border-[#E5E0D5] cursor-pointer" />
              <input type="text" value={accent} onChange={(e) => setAccent(e.target.value)} className="border border-[#E5E0D5] p-2 bg-[#FAF8F5] font-mono" />
            </div>
          </div>
        </div>

        {/* Live Preview Card */}
        <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-5 shadow-sm space-y-3 text-xs">
          <h3 className="font-serif font-bold text-sm text-[#2A2820]">Xem trước trực quan (Live Preview)</h3>
          <div className="p-5 border border-[#E5E0D5] bg-[#FAF8F5] space-y-3">
            <h4 className="font-serif text-lg font-bold" style={{ color: primary }}>Ánh trăng rằm, đeo theo mỗi ngày</h4>
            <p className="text-xs text-[#8A8578]">Nhẫn, dây chuyền và vòng tay thủ công chế tác từ vàng, bạc 925 và đá tự nhiên.</p>
            <button className="px-4 py-2 text-white text-xs font-medium" style={{ backgroundColor: primary }}>
              Nút chính (Primary)
            </button>
            <span className="ml-3 font-semibold text-sm" style={{ color: accent }}>
              Giá mẫu: {formatVND(1_250_000)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── MODULE 13: SEO OPTIMIZATION ──────────────────────────────────────────────
function SeoModule({ onToast }: { onToast: (m: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Tối ưu hóa SEO &amp; Chuyển hướng URL</h1>
          <p className="text-xs text-[#8A8578] mt-1">Cấu hình thẻ meta, Open Graph chia sẻ Facebook/Zalo và sitemap tự động.</p>
        </div>
        <button onClick={() => onToast('Đã lưu cấu hình SEO')} className="bg-[#4A5240] text-white px-4 py-2 text-xs font-medium">
          Lưu cấu hình SEO
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-5 shadow-sm space-y-4 text-xs">
        <div>
          <label className="block font-semibold mb-1">Tiêu đề trang chủ (SEO Title)</label>
          <input
            type="text"
            defaultValue="ptrangsuc – Trang Sức Đá Tự Nhiên Handmade & Chế Tác Thủ Công"
            className="w-full border border-[#E5E0D5] p-2 bg-[#FAF8F5]"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Mô tả ngắn (Meta Description)</label>
          <textarea
            rows={3}
            defaultValue="Khám phá các mẫu vòng tay, dây chuyền, nhẫn bạc 925 đính đá quý tự nhiên chế tác thủ công tinh tế. Giao hàng toàn quốc, bảo hành 12 tháng."
            className="w-full border border-[#E5E0D5] p-2 bg-[#FAF8F5]"
          />
        </div>
      </div>
    </div>
  );
}

// ─── MODULE 14: USERS & ROLES ─────────────────────────────────────────────────
function UsersModule({ onToast }: { onToast: (m: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Nhân viên &amp; Phân quyền (RBAC)</h1>
          <p className="text-xs text-[#8A8578] mt-1">Mời nhân viên mới, gán vai trò SUPER_ADMIN, ADMIN hoặc STAFF.</p>
        </div>
        <button onClick={() => onToast('Mở form gửi lời mời nhân viên')} className="bg-[#4A5240] text-white px-4 py-2 text-xs font-medium">
          + Mời nhân viên qua email
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm text-xs">
        <table className="w-full text-left">
          <thead className="bg-[#FAF8F5] text-[#8A8578] border-b border-[#E5E0D5]">
            <tr>
              <th className="p-2.5">Họ tên</th>
              <th className="p-2.5">Email</th>
              <th className="p-2.5">Vai trò (Role)</th>
              <th className="p-2.5">Trạng thái 2FA</th>
              <th className="p-2.5">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0D5]">
            {[
              { name: 'Quản trị viên cấp cao', email: 'Không hiển thị', role: 'Quản trị viên cấp cao', totp: 'Đã bật' },
              { name: 'Trưởng bộ phận kho', email: 'Không hiển thị', role: 'Nhân viên', totp: 'Chưa bật' },
              { name: 'Chuyên viên chăm sóc khách hàng', email: 'Không hiển thị', role: 'Nhân viên', totp: 'Chưa bật' },
            ].map((u, i) => (
              <tr key={i} className="hover:bg-[#FAF8F5]">
                <td className="p-2.5 font-medium">{u.name}</td>
                <td className="p-2.5 text-[#8A8578]">{u.email}</td>
                <td className="p-2.5 font-semibold text-[#4A5240]">{u.role}</td>
                <td className="p-2.5">{u.totp}</td>
                <td className="p-2.5">
                  <button onClick={() => onToast('Cập nhật quyền')} className="text-[#B8965A] hover:underline">Sửa quyền</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── MODULE 15: SETTINGS ──────────────────────────────────────────────────────
function SettingsModule({ onToast, adminRole = 'super_admin' }: { onToast: (m: string) => void; adminRole?: string }) {
  const isSuperAdmin = adminRole === 'super_admin';
  const [bankConfig, setBankConfig] = useState({
    bankName: '',
    bankCode: '',
    bin: '',
    accountNumber: '',
    accountHolder: '',
    paymentMode: 'sandbox',
    confirmationMode: 'automatic',
    qrExpiresMinutes: 15,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await adminFetch(`${API_BASE_URL}/admin/payment/config`);
        if (res.ok) {
          const json = await res.json();
          if (active && json.data) {
            setBankConfig((prev) => ({ ...prev, ...json.data }));
          }
        }
      } catch (err) {
        console.error('Lỗi tải cấu hình thanh toán:', err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const handleSavePaymentConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) {
      alert('Chỉ Quản trị viên cấp cao (super_admin) mới có quyền chỉnh sửa cấu hình thanh toán.');
      return;
    }
    setSaving(true);
    try {
      const res = await adminFetch(`${API_BASE_URL}/admin/payment/config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bankConfig),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Lưu thất bại');
      onToast('✓ Đã lưu cấu hình tài khoản ngân hàng & cổng thanh toán VietQR thành công.');
    } catch (err: any) {
      alert(err.message || 'Lỗi khi lưu cấu hình');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Cài đặt Hệ thống &amp; Cổng thanh toán</h1>
          <p className="text-xs text-[#8A8578] mt-1">
            Cấu hình tài khoản nhận tiền VietQR và chế độ đối soát. Khóa xác thực SePay chỉ được lưu trong biến môi trường của máy chủ.
          </p>
        </div>
      </div>

      {/* VIETQR & SEPAY BANK ACCOUNT CONFIGURATION */}
      <form onSubmit={handleSavePaymentConfig} className="bg-[#FFFFFF] border border-[#E5E0D5] p-6 shadow-sm space-y-6 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E5E0D5] gap-2">
          <div>
            <h3 className="font-serif font-bold text-base text-[#2A2820] flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#4A5240]" />
              <span>Tài khoản ngân hàng nhận thanh toán (VietQR)</span>
            </h3>
            <p className="text-[#8A8578] mt-0.5">
              Thông tin tài khoản nhận tiền chuyển khoản của khách hàng, được mã hóa vào mã VietQR động của từng đơn.
            </p>
          </div>
          {!isSuperAdmin ? (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 px-3 py-1 text-[11px] font-semibold flex items-center gap-1.5 w-fit">
              <Shield className="w-3.5 h-3.5" />
              <span>Chỉ super_admin được chỉnh sửa (Chế độ xem)</span>
            </div>
          ) : (
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#4A5240] text-white font-semibold hover:bg-[#34372D] transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Đang lưu…' : 'Lưu cấu hình thanh toán'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-[#2A2820] mb-1">Tên ngân hàng thụ hưởng *</label>
            <input
              type="text"
              required
              disabled={!isSuperAdmin}
              value={bankConfig.bankName}
              onChange={(e) => setBankConfig({ ...bankConfig, bankName: e.target.value })}
              className="w-full p-2.5 border border-[#E5E0D5] bg-[#FAF8F5] disabled:opacity-60 text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#2A2820] mb-1">Mã BIN ngân hàng *</label>
            <input
              type="text"
              required
              disabled={!isSuperAdmin}
              value={bankConfig.bin}
              onChange={(e) => setBankConfig({ ...bankConfig, bin: e.target.value })}
              className="w-full p-2.5 border border-[#E5E0D5] bg-[#FAF8F5] disabled:opacity-60 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#2A2820] mb-1">Số tài khoản thụ hưởng *</label>
            <input
              type="text"
              required
              disabled={!isSuperAdmin}
              value={bankConfig.accountNumber}
              onChange={(e) => setBankConfig({ ...bankConfig, accountNumber: e.target.value })}
              className="w-full p-2.5 border border-[#E5E0D5] bg-[#FAF8F5] disabled:opacity-60 text-xs font-mono font-bold text-[#4A5240]"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#2A2820] mb-1">Tên chủ tài khoản (Viết hoa không dấu) *</label>
            <input
              type="text"
              required
              disabled={!isSuperAdmin}
              value={bankConfig.accountHolder}
              onChange={(e) => setBankConfig({ ...bankConfig, accountHolder: e.target.value.toUpperCase() })}
              className="w-full p-2.5 border border-[#E5E0D5] bg-[#FAF8F5] disabled:opacity-60 text-xs uppercase font-bold"
            />
          </div>
        </div>

        {/* PAYMENT MODE & TIMEOUT */}
        <div className="pt-4 border-t border-[#E5E0D5] grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-[#2A2820] mb-1">Chế độ thanh toán (Payment Mode) *</label>
            <select
              disabled={!isSuperAdmin}
              value={bankConfig.paymentMode}
              onChange={(e) => setBankConfig({ ...bankConfig, paymentMode: e.target.value })}
              className="w-full p-2.5 border border-[#E5E0D5] bg-[#FAF8F5] disabled:opacity-60 text-xs font-medium"
            >
              <option value="sandbox">Thử nghiệm (Sandbox) — Có banner cảnh báo &amp; nút giả lập</option>
              <option value="live">Hoạt động thật (Live) — Ẩn banner thử nghiệm, nhận tiền thật</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#2A2820] mb-1">Thời gian hiệu lực mã QR (Phút) *</label>
            <input
              type="number"
              min={5}
              max={120}
              required
              disabled={!isSuperAdmin}
              value={bankConfig.qrExpiresMinutes}
              onChange={(e) => setBankConfig({ ...bankConfig, qrExpiresMinutes: Number(e.target.value) })}
              className="w-full p-2.5 border border-[#E5E0D5] bg-[#FAF8F5] disabled:opacity-60 text-xs"
            />
            <span className="text-[10px] text-[#8A8578]">Đơn sẽ tự động hủy và hoàn kho nếu không thanh toán trong thời gian này.</span>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E5E0D5]">
          <label className="block font-semibold text-[#2A2820] mb-1">Cách xác nhận giao dịch *</label>
          <select
            disabled={!isSuperAdmin}
            value={bankConfig.confirmationMode}
            onChange={(e) => setBankConfig({ ...bankConfig, confirmationMode: e.target.value })}
            className="w-full sm:max-w-md p-2.5 border border-[#E5E0D5] bg-[#FAF8F5] disabled:opacity-60 text-xs"
          >
            <option value="automatic">Tự động đối soát qua SePay</option>
            <option value="manual">Quản trị viên xác nhận thủ công</option>
          </select>
        </div>

        <div className="pt-4 border-t border-[#E5E0D5] space-y-4">
          <h4 className="font-bold text-xs uppercase tracking-wider text-[#B8965A]">
            ✦ Kết nối bảo mật SePay
          </h4>
          <div className="bg-[#FAF8F5] border border-[#E5E0D5] p-3.5 space-y-2">
            <p className="font-bold text-[#2A2820]">Khóa API chỉ được lưu trong biến môi trường trên máy chủ, không lưu trong cơ sở dữ liệu hoặc trình duyệt.</p>
            <ol className="list-decimal pl-4 space-y-1 text-[#5E5A4E]">
              <li>Trong tệp môi trường của máy chủ, điền <code className="bg-white px-1.5 py-0.5 border font-mono">SEPAY_API_KEY</code> và đặt <code className="bg-white px-1.5 py-0.5 border font-mono">PAYMENT_MODE=sandbox</code> để thử nghiệm.</li>
              <li>Đăng nhập <a href="https://my.sepay.vn" target="_blank" rel="noreferrer" className="text-[#4A5240] font-semibold underline">my.sepay.vn</a>, mở mục tích hợp Webhook và thêm địa chỉ <code className="bg-white px-2 py-0.5 border border-[#E5E0D5] font-mono text-[11px] text-[#4A5240]">{(process.env.NEXT_PUBLIC_STOREFRONT_URL || 'https://ten-mien-cua-ban.vn').replace(/\/+$/, '')}/api/payments/webhook</code>.</li>
              <li>Chọn phương thức <strong>POST</strong>, xác thực <strong>API Key</strong> và sự kiện giao dịch tiền vào; nhập cùng khóa API đã đặt ở máy chủ.</li>
              <li>Chỉ chuyển <code className="bg-white px-1.5 py-0.5 border font-mono">PAYMENT_MODE=live</code> sau khi kiểm thử webhook thành công và thay khóa thử nghiệm bằng khóa thật.</li>
            </ol>
          </div>
        </div>
      </form>
    </div>
  );
}

// ─── MODULE 16: AUDIT LOG ─────────────────────────────────────────────────────
function AuditLogModule({ onToast }: { onToast: (m: string) => void }) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await adminFetch(`${API_BASE_URL}/admin/audit-logs`);
      if (res.ok) {
        const json = await res.json();
        setLogs(Array.isArray(json?.data) ? json.data : []);
      }
    } catch (err) {
      console.error('Lỗi tải audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchLogs();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Nhật ký Thay đổi &amp; Kiểm toán Hệ thống</h1>
          <p className="text-xs text-[#8A8578] mt-1">Ghi nhận chi tiết mọi hành động thanh toán tự động, xác nhận tiền thủ công và cập nhật cấu hình.</p>
        </div>
        <button
          onClick={() => { void fetchLogs(); onToast('Đã làm mới nhật ký'); }}
          className="px-3 py-1.5 border border-[#E5E0D5] bg-white text-xs font-medium hover:bg-[#FAF8F5] transition-colors flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Làm mới nhật ký</span>
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm text-xs overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-[#FAF8F5] text-[#8A8578] border-b border-[#E5E0D5]">
            <tr>
              <th className="p-2.5">Thời gian</th>
              <th className="p-2.5">Người thực hiện</th>
              <th className="p-2.5">Hành động</th>
              <th className="p-2.5">Đối tượng</th>
              <th className="p-2.5">Chi tiết ghi nhận</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0D5]">
            {loading ? (
              <tr><td colSpan={5} className="p-6 text-center text-[#8A8578]">Đang tải nhật ký kiểm toán…</td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-[#8A8578]">Chưa có ghi nhận nhật ký nào.</td></tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#FAF8F5]">
                  <td className="p-2.5 text-[#8A8578] whitespace-nowrap">{new Date(log.created_at).toLocaleString('vi-VN')}</td>
                  <td className="p-2.5 font-medium whitespace-nowrap">{log.admin_full_name || log.admin_username}</td>
                  <td className="p-2.5 font-mono text-[11px] text-[#4A5240] font-bold whitespace-nowrap">{log.action}</td>
                  <td className="p-2.5 whitespace-nowrap">{log.target_type} #{log.target_id || ''}</td>
                  <td className="p-2.5 text-[#5A5240]">{log.details}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}


// ─── MODULE: NEWSLETTER SUBSCRIBERS & VOUCHERS ───────────────────────────────
function NewsletterVouchersModule({ onToast }: { onToast: (m: string) => void }) {
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'USED' | 'EXPIRED'>('ALL');

  const fetchVouchers = async () => {
    try {
      setLoading(true);
      const res = await adminFetch(`${API_BASE_URL}/admin/vouchers`);
      const json = await res.json();
      if (json?.data && Array.isArray(json.data)) {
        setVouchers(json.data);
      } else {
        setVouchers([]);
      }
    } catch (err) {
      console.error('Error fetching vouchers:', err);
      onToast('Không thể tải danh sách mã ưu đãi');
      setVouchers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchVouchers();
  }, []);

  // Filter vouchers
  const now = new Date();
  const filtered = vouchers.filter((v) => {
    const isExpired = new Date(v.expires_at) < now && v.status !== 'USED';
    const computedStatus = v.status === 'USED' ? 'USED' : isExpired ? 'EXPIRED' : 'ACTIVE';

    if (statusFilter !== 'ALL' && computedStatus !== statusFilter) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchEmail = (v.email || '').toLowerCase().includes(q);
      const matchCode = (v.code || '').toLowerCase().includes(q);
      const matchOrder = (v.order_id || '').toLowerCase().includes(q);
      return matchEmail || matchCode || matchOrder;
    }

    return true;
  });

  // Calculate statistics
  const totalCount = vouchers.length;
  const usedCount = vouchers.filter((v) => v.status === 'USED').length;
  const expiredCount = vouchers.filter((v) => new Date(v.expires_at) < now && v.status !== 'USED').length;
  const activeCount = totalCount - usedCount - expiredCount;

  // CSV Export with UTF-8 BOM
  const handleExportCSV = () => {
    if (!vouchers.length) {
      onToast('Chưa có dữ liệu voucher để xuất CSV');
      return;
    }

    const headers = [
      'Email khách hàng',
      'Mã voucher',
      'Loại giảm giá',
      'Mức giảm',
      'Đơn tối thiểu',
      'Trạng thái',
      'Ngày phát hành',
      'Hạn sử dụng',
      'Ngày sử dụng',
      'Mã đơn hàng'
    ];

    const rows = filtered.map((v) => {
      const isExpired = new Date(v.expires_at) < now && v.status !== 'USED';
      const statusLabel = v.status === 'USED' ? 'Đã dùng' : isExpired ? 'Hết hạn' : 'Chưa dùng';
      return [
        `"${v.email || ''}"`,
        `"${v.code || ''}"`,
        `"${v.discount_type === 'PERCENT' ? 'Phần trăm' : 'Cố định'}"`,
        `"${v.discount_value}%"`,
        `"${Number(v.min_order_value || 500000).toLocaleString('vi-VN')} ₫"`,
        `"${statusLabel}"`,
        `"${new Date(v.issued_at).toLocaleString('vi-VN')}"`,
        `"${new Date(v.expires_at).toLocaleDateString('vi-VN')}"`,
        `"${v.used_at ? new Date(v.used_at).toLocaleString('vi-VN') : ''}"`,
        `"${v.order_id || ''}"`
      ].join(',');
    });

    // UTF-8 BOM \\uFEFF ensures Vietnamese text displays without mojibake in Microsoft Excel
    const csvContent = '\\uFEFF' + [headers.join(','), ...rows].join('\\r\\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ptrangsuc_danh_sach_voucher_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onToast('Đã xuất file CSV danh sách ưu đãi thành công!');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    onToast(`Đã sao chép mã ${text}`);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820] flex items-center gap-2">
            <Mail className="w-6 h-6 text-[#B8965A]" />
            Đăng ký nhận tin &amp; Mã ưu đãi thành viên
          </h1>
          <p className="text-xs text-[#8A8578] mt-1">
            Quản lý khách hàng đăng ký từ form footer, theo dõi mã voucher ngẫu nhiên và tỷ lệ sử dụng.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchVouchers}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#FFFFFF] border border-[#E5E0D5] text-xs font-medium text-[#2A2820] hover:bg-[#FAF8F5] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#8A8578]" />
            <span>Làm mới</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#4A5240] text-white text-xs font-medium hover:bg-[#3d4335] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất file CSV</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm">
          <div className="text-xs font-semibold text-[#8A8578] uppercase tracking-wider">Tổng Đăng Ký</div>
          <div className="text-2xl font-serif font-bold text-[#2A2820] mt-1">{totalCount}</div>
          <div className="text-[11px] text-[#B8965A] mt-1">Khách hàng nhận voucher</div>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm">
          <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Chưa Dùng (Khả dụng)</div>
          <div className="text-2xl font-serif font-bold text-emerald-800 mt-1">{Math.max(0, activeCount)}</div>
          <div className="text-[11px] text-emerald-600 mt-1">Đang còn hạn dùng 30 ngày</div>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm">
          <div className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Đã Sử Dụng</div>
          <div className="text-2xl font-serif font-bold text-blue-800 mt-1">{usedCount}</div>
          <div className="text-[11px] text-blue-600 mt-1">Đã hoàn tất thanh toán</div>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm">
          <div className="text-xs font-semibold text-rose-700 uppercase tracking-wider">Đã Hết Hạn</div>
          <div className="text-2xl font-serif font-bold text-rose-800 mt-1">{expiredCount}</div>
          <div className="text-[11px] text-rose-600 mt-1">Quá thời hạn 30 ngày</div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#FFFFFF] border border-[#E5E0D5] p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between text-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#8A8578] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Tìm theo email, mã voucher, đơn hàng..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-[#E5E0D5] outline-none focus:border-[#B8965A] bg-[#FAF8F5]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-[#8A8578] whitespace-nowrap">Trạng thái:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="p-2 border border-[#E5E0D5] outline-none bg-[#FAF8F5] font-medium"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Chưa dùng (ACTIVE)</option>
            <option value="USED">Đã dùng (USED)</option>
            <option value="EXPIRED">Đã hết hạn (EXPIRED)</option>
          </select>
        </div>
      </div>

      {/* Table of Subscribers and Vouchers */}
      <div className="bg-[#FFFFFF] border border-[#E5E0D5] shadow-sm overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[#FAF8F5] text-[#8A8578] border-b border-[#E5E0D5] uppercase text-[11px] font-semibold">
              <tr>
                <th className="p-3">Email Khách Hàng</th>
                <th className="p-3">Mã Voucher</th>
                <th className="p-3">Mức Giảm</th>
                <th className="p-3">Đơn Tối Thiểu</th>
                <th className="p-3">Trạng Thái</th>
                <th className="p-3">Ngày Phát Hành</th>
                <th className="p-3">Hạn Dùng</th>
                <th className="p-3">Mã Đơn / Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D5]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-[#8A8578]">
                    Đang tải danh sách đăng ký và mã ưu đãi...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-[#8A8578]">
                    {searchQuery ? 'Không tìm thấy kết quả phù hợp với từ khóa.' : 'Chưa có email nào đăng ký nhận ưu đãi.'}
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  const isExpired = new Date(item.expires_at) < now && item.status !== 'USED';
                  const isUsed = item.status === 'USED';

                  return (
                    <tr key={item.id || idx} className="hover:bg-[#FAF8F5] transition-colors">
                      <td className="p-3 font-medium text-[#2A2820]">
                        <span className="block text-sm">{item.email}</span>
                        <span className="text-[10px] text-[#8A8578]">ID: {item.id}</span>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-sm text-[#4A5240] bg-[#FAF8F5] px-2 py-1 border border-[#E5E0D5]">
                            {item.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(item.code)}
                            title="Sao chép mã"
                            className="p-1 text-[#8A8578] hover:text-[#B8965A] cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="p-3 font-bold text-[#B8965A] whitespace-nowrap text-sm">
                        -{item.discount_value}%
                      </td>
                      <td className="p-3 whitespace-nowrap text-[#555]">
                        {Number(item.min_order_value || 500000).toLocaleString('vi-VN')} ₫
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {isUsed ? (
                          <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-[11px] font-semibold px-2 py-0.5">
                            ✓ Đã dùng
                          </span>
                        ) : isExpired ? (
                          <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-800 text-[11px] font-semibold px-2 py-0.5">
                            ✕ Hết hạn
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[11px] font-semibold px-2 py-0.5">
                            ● Chưa dùng
                          </span>
                        )}
                      </td>
                      <td className="p-3 whitespace-nowrap text-[#666]">
                        {new Date(item.issued_at).toLocaleString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                      <td className="p-3 whitespace-nowrap text-[#666]">
                        {new Date(item.expires_at).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {item.order_id ? (
                          <span className="font-mono text-[11px] text-blue-700 bg-blue-50 px-1.5 py-0.5 border border-blue-200">
                            {item.order_id}
                          </span>
                        ) : (
                          <span className="text-[#A99777] italic">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


// ─── MODULE: THỐNG KÊ TƯ VẤN BẢN MỆNH ──────────────────────────────────────
function ConsultationsAnalyticsModule({ onToast }: { onToast: (m: string) => void }) {
  const [data, setData] = useState<{
    totalSessions: number;
    completedSessions: number;
    completionRate: number;
    vouchersCopied: number;
    cardsDownloaded: number;
    elements: { element: string; count: number }[];
    wishes: { wish: string; count: number }[];
    recent: any[];
  }>({
    totalSessions: 0,
    completedSessions: 0,
    completionRate: 0,
    vouchersCopied: 0,
    cardsDownloaded: 0,
    elements: [],
    wishes: [],
    recent: [],
  });

  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await adminFetch('/api/admin/analytics/consultations');
      if (res.ok) {
        const json = await res.json();
        if (json?.data) {
          setData(json.data);
        }
      }
    } catch {
      onToast('Không thể tải báo cáo tư vấn bản mệnh');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const elementNames: Record<string, string> = {
    METAL: 'Mệnh Kim (Thạch Anh, Bạch Ngọc)',
    WOOD: 'Mệnh Mộc (Ngọc Bích, Cẩm Thạch)',
    WATER: 'Mệnh Thủy (Hắc Diệu Thạch, Lam Ngọc)',
    FIRE: 'Mệnh Hỏa (Ruby Đỏ, Thạch Anh Hồng)',
    EARTH: 'Mệnh Thổ (Hoàng Kim, Mắt Hổ Nâu)',
  };

  const wishLabels: Record<string, string> = {
    career: 'Sự nghiệp & thăng tiến',
    wealth: 'Tài lộc & may mắn',
    love: 'Tình duyên & hạnh phúc',
    peace: 'Bình an & sức khỏe',
    patron: 'Quý nhân phù trợ',
    confidence: 'Tự tin tỏa sáng',
  };

  const handleExportCSV = () => {
    if (!data.recent || data.recent.length === 0) {
      onToast('Chưa có dữ liệu lượt tư vấn để xuất CSV');
      return;
    }

    const headers = [
      'Thời gian',
      'Bản mệnh',
      'Ý niệm mong muốn',
      'Đã hoàn tất',
      'Đã tải thẻ',
      'Đã lưu voucher',
    ];

    const rows = data.recent.map((r) => [
      `"${new Date(r.created_at).toLocaleString('vi-VN')}"`,
      `"${r.element || ''}"`,
      `"${wishLabels[r.wish] || r.wish || ''}"`,
      `"${r.is_completed ? 'Hoàn tất' : 'Dở dang'}"`,
      `"${r.card_downloaded ? 'Có' : 'Không'}"`,
      `"${r.voucher_copied ? 'Có' : 'Không'}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Bao-cao-tu-van-ban-menh-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onToast('Đã xuất báo cáo CSV thành công');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Báo cáo Tư vấn bản mệnh</h1>
          <p className="text-xs text-[#8A8578] mt-1">
            Theo dõi lượt tra cứu, phân bố bản mệnh và điều khách hàng đang hướng đến.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchAnalytics}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E5E0D5] hover:bg-[#FAF8F5] text-xs font-medium text-[#2A2820] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#8A8578]" />
            <span>Làm mới</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#4A5240] hover:bg-[#3D4435] text-xs font-semibold text-white transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#EBCB8B]" />
            <span>Xuất CSV (UTF-8 BOM)</span>
          </button>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E0D5] p-5 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A8578]">
            Tổng lượt tra cứu
          </div>
          <div className="text-3xl font-serif font-bold text-[#2A2820]">
            {data.totalSessions}
          </div>
          <div className="text-[11px] text-[#4A5240]">Lượt tư vấn trên toàn hệ thống</div>
        </div>

        <div className="bg-white border border-[#E5E0D5] p-5 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A8578]">
            Tỷ lệ hoàn tất 3 bước
          </div>
          <div className="text-3xl font-serif font-bold text-emerald-700">
            {data.completionRate}%
          </div>
          <div className="text-[11px] text-[#8A8578]">{data.completedSessions} lượt xem thẻ kết quả</div>
        </div>

        <div className="bg-white border border-[#E5E0D5] p-5 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A8578]">
            Lưu mã ưu đãi FENGSHUI10
          </div>
          <div className="text-3xl font-serif font-bold text-[#B8965A]">
            {data.vouchersCopied}
          </div>
          <div className="text-[11px] text-[#8A8578]">Khách hàng sao chép mã giảm giá</div>
        </div>

        <div className="bg-white border border-[#E5E0D5] p-5 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A8578]">
            Tải thẻ bản mệnh (PNG)
          </div>
          <div className="text-3xl font-serif font-bold text-blue-700">
            {data.cardsDownloaded}
          </div>
          <div className="text-[11px] text-[#8A8578]">Lượt tải hình ảnh thẻ chia sẻ</div>
        </div>
      </div>

      {/* 2 Columns: Ngũ Hành Breakdown & Wishes Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Phân bổ Ngũ Hành */}
        <div className="bg-white border border-[#E5E0D5] p-6 space-y-4">
          <h2 className="font-serif font-bold text-base text-[#2A2820]">
            Phân bổ Bản Mệnh khách hàng
          </h2>
          <div className="space-y-3">
            {data.elements.length === 0 ? (
              <p className="text-xs text-[#8A8578] italic">Chưa có đủ dữ liệu phân bổ ngũ hành.</p>
            ) : (
              data.elements.map((el) => {
                const pct = data.totalSessions > 0 ? Math.round((el.count / data.totalSessions) * 100) : 0;
                return (
                  <div key={el.element} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#2A2820]">
                        {elementNames[el.element] || el.element}
                      </span>
                      <span className="text-[#8A8578] font-mono">
                        {el.count} lượt ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-[#FAF8F5] h-2.5 overflow-hidden border border-[#E5E0D5]">
                      <div
                        className="bg-[#4A5240] h-full"
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Phân bổ Nguyện Vọng */}
        <div className="bg-white border border-[#E5E0D5] p-6 space-y-4">
          <h2 className="font-serif font-bold text-base text-[#2A2820]">
            Phân bổ Ý niệm & Nguyện vọng
          </h2>
          <div className="space-y-3">
            {data.wishes.length === 0 ? (
              <p className="text-xs text-[#8A8578] italic">Chưa có đủ dữ liệu nguyện vọng.</p>
            ) : (
              data.wishes.map((w) => {
                const pct = data.totalSessions > 0 ? Math.round((w.count / data.totalSessions) * 100) : 0;
                return (
                  <div key={w.wish} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#2A2820]">
                        {wishLabels[w.wish] || w.wish}
                      </span>
                      <span className="text-[#8A8578] font-mono">
                        {w.count} lượt ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-[#FAF8F5] h-2.5 overflow-hidden border border-[#E5E0D5]">
                      <div
                        className="bg-[#B8965A] h-full"
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Table: Recent Consultations */}
      <div className="bg-white border border-[#E5E0D5] overflow-hidden">
        <div className="p-4 border-b border-[#E5E0D5] flex items-center justify-between">
          <h2 className="font-serif font-bold text-base text-[#2A2820]">
            30 lượt tra cứu bản mệnh gần nhất
          </h2>
          <span className="text-xs text-[#8A8578]">
            Hiển thị tối đa 30 bản ghi gần nhất
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#8A8578] border-b border-[#E5E0D5]">
              <tr>
                <th className="py-2.5 px-3">Thời gian</th>
                <th className="py-2.5 px-3">Bản mệnh</th>
                <th className="py-2.5 px-3">Ý niệm</th>
                <th className="py-2.5 px-3">Trạng thái</th>
                <th className="py-2.5 px-3">Tải thẻ</th>
                <th className="py-2.5 px-3">Lưu mã</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D5]">
              {data.recent.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#8A8578] italic">
                    Chưa có lượt tra cứu bản mệnh nào được ghi nhận.
                  </td>
                </tr>
              ) : (
                data.recent.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAF8F5]">
                    <td className="py-3 px-3 whitespace-nowrap text-[#666]">
                      {new Date(row.created_at).toLocaleString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-3">
                      <span className="bg-[#FAF3E0] text-[#8A6420] text-[10px] px-1.5 py-0.5 font-medium border border-[#D9B672]/40">
                        {row.element || '—'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#554238]">
                      {wishLabels[row.wish] || row.wish || '—'}
                    </td>
                    <td className="py-3 px-3">
                      {row.is_completed ? (
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] px-1.5 py-0.5 font-medium">
                          ✓ Hoàn tất
                        </span>
                      ) : (
                        <span className="bg-amber-100 text-amber-800 text-[10px] px-1.5 py-0.5 font-medium">
                          Bước {row.completed_step || 1}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {row.card_downloaded ? (
                        <span className="text-blue-700 font-bold">✓</span>
                      ) : (
                        <span className="text-[#C5B8A5]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {row.voucher_copied ? (
                        <span className="text-emerald-700 font-bold">✓</span>
                      ) : (
                        <span className="text-[#C5B8A5]">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function PersonalityQuizAnalyticsModule({ onToast }: { onToast: (m: string) => void }) {
  const [data, setData] = useState<{
    totalSessions: number;
    completedSessions: number;
    completionByQuestion: { question: number; count: number }[];
    personas: { persona: string; count: number }[];
    recommendedProducts: { productId: string; count: number }[];
  }>({
    totalSessions: 0,
    completedSessions: 0,
    completionByQuestion: [],
    personas: [],
    recommendedProducts: [],
  });
  const [productNames, setProductNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const [analyticsResponse, productsResponse] = await Promise.all([
        adminFetch('/api/admin/analytics/personality-quiz'),
        adminFetch('/api/v1/admin/products'),
      ]);
      if (!analyticsResponse.ok) throw new Error('Không thể tải thống kê trắc nghiệm phong thủy.');
      const analytics = await analyticsResponse.json();
      if (analytics?.data) setData(analytics.data);
      if (productsResponse.ok) {
        const products = await productsResponse.json();
        const names: Record<string, string> = {};
        for (const product of products?.data || []) {
          if (product?.id && product?.name) names[product.id] = product.name;
        }
        setProductNames(names);
      }
    } catch (error) {
      console.error('Không thể tải báo cáo trắc nghiệm phong thủy:', error);
      onToast('Không thể tải báo cáo trắc nghiệm phong thủy.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchAnalytics();
  }, []);

  const personaNames: Record<string, string> = {
    WATER: 'Dòng Nước Tĩnh Lặng',
    WOOD: 'Cây Xanh Bền Bỉ',
    FIRE: 'Ngọn Lửa Rực Rỡ',
    EARTH: 'Sắc Vàng Điềm Đạm',
    METAL: 'Ánh Kim Thanh Lịch',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">Báo cáo Trắc nghiệm phong thủy</h1>
          <p className="mt-1 text-xs text-[#8A8578]">Dữ liệu tổng hợp ẩn danh về lượt làm bài, mức độ hoàn tất, kiểu tính cách và sản phẩm gợi ý.</p>
        </div>
        <button
          type="button"
          onClick={() => void fetchAnalytics()}
          className="inline-flex items-center gap-1.5 border border-[#E5E0D5] bg-white px-3 py-2 text-xs font-medium text-[#2A2820] hover:bg-[#FAF8F5]"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#8A8578]" /> Làm mới
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1 border border-[#E5E0D5] bg-white p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8A8578]">Tổng lượt làm bài</p>
          <p className="font-serif text-3xl font-bold text-[#2A2820]">{loading ? '…' : data.totalSessions}</p>
        </div>
        <div className="space-y-1 border border-[#E5E0D5] bg-white p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8A8578]">Lượt hoàn tất</p>
          <p className="font-serif text-3xl font-bold text-emerald-700">{loading ? '…' : data.completedSessions}</p>
        </div>
      </div>

      <section className="border border-[#E5E0D5] bg-white p-5">
        <h2 className="font-serif text-lg font-bold text-[#2A2820]">Mức hoàn tất theo câu hỏi</h2>
        {loading ? (
          <p className="mt-4 text-sm text-[#8A8578]">Đang tải dữ liệu…</p>
        ) : data.completionByQuestion.length ? (
          <ol className="mt-4 grid gap-2 sm:grid-cols-3">
            {data.completionByQuestion.map((item) => (
              <li key={item.question} className="flex items-center justify-between border border-[#EEE8DC] bg-[#FAF8F5] px-3 py-2 text-sm">
                <span>Câu {item.question}</span><strong>{item.count} lượt</strong>
              </li>
            ))}
          </ol>
        ) : <p className="mt-3 text-sm text-[#8A8578]">Chưa có lượt trắc nghiệm nào.</p>}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="border border-[#E5E0D5] bg-white p-5">
          <h2 className="font-serif text-lg font-bold text-[#2A2820]">Phân bố kiểu tính cách</h2>
          <ul className="mt-4 space-y-3">
            {data.personas.length ? data.personas.map(({ persona, count }) => (
              <li key={persona} className="flex justify-between gap-3 border-b border-[#EEE8DC] pb-2 text-sm">
                <span>{personaNames[persona] || persona}</span><strong>{count} lượt</strong>
              </li>
            )) : <li className="text-sm text-[#8A8578]">{loading ? 'Đang tải dữ liệu…' : 'Chưa có kết quả hoàn tất.'}</li>}
          </ul>
        </section>
        <section className="border border-[#E5E0D5] bg-white p-5">
          <h2 className="font-serif text-lg font-bold text-[#2A2820]">Sản phẩm được gợi ý nhiều nhất</h2>
          <ol className="mt-4 space-y-3">
            {data.recommendedProducts.length ? data.recommendedProducts.map(({ productId, count }) => (
              <li key={productId} className="flex justify-between gap-3 border-b border-[#EEE8DC] pb-2 text-sm">
                <span>{productNames[productId] || productId}</span><strong>{count} lượt</strong>
              </li>
            )) : <li className="text-sm text-[#8A8578]">{loading ? 'Đang tải dữ liệu…' : 'Chưa có sản phẩm được gợi ý.'}</li>}
          </ol>
        </section>
      </div>
    </div>
  );
}
