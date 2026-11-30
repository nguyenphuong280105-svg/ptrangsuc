'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { formatPrice } from '@/lib/products';
import { getApiOrderByNumber, lookupApiOrder } from '@/lib/api';
import {
  CheckCircle2, Clock, Package, Truck, Check,
  AlertCircle, Home, ShoppingBag, PhoneCall, Copy, ArrowRight, QrCode,
  ExternalLink, Printer, MapPin, ShieldCheck, X, Search
} from 'lucide-react';

const TIMELINE_STEPS = [
  { key: 'PLACED', label: 'Đơn hàng đã đặt', desc: 'Hệ thống đã tiếp nhận đơn hàng của bạn' },
  { key: 'PREPARING', label: 'Người bán đang chuẩn bị hàng', desc: 'Kiểm định đá quý, chế tác & đóng gói niêm phong' },
  { key: 'SHIPPING', label: 'Đang vận chuyển', desc: 'Đã bàn giao cho đơn vị vận chuyển giao tới bạn' },
  { key: 'DELIVERED', label: 'Đã giao hàng', desc: 'Giao hàng thành công & hoàn tất đơn' },
];

function getOrderTimelineIndex(order: any): number {
  if (!order) return 0;
  const st = String(order.status || 'pending').toLowerCase();
  if (st === 'completed' || st === 'delivered') return 3;
  if (st === 'shipping' || String(order.waybill?.status || '').toUpperCase() === 'SHIPPING') return 2;
  if (st === 'paid' || st === 'confirmed' || st === 'processing' || order.paymentStatus === 'paid') return 1;
  return order.waybill ? 2 : 0;
}

export default function OrderTrackingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderNumber = (params?.orderNumber as string) || '';
  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedWaybill, setCopiedWaybill] = useState(false);
  const [showWaybillModal, setShowWaybillModal] = useState(false);
  const [lookupInput, setLookupInput] = useState('');
  const [lookupErr, setLookupErr] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);

  const handleQuickLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = lookupInput.trim();
    if (!code) return;
    setLookupBusy(true);
    setLookupErr('');
    try {
      const found = await lookupApiOrder(code);
      router.push(`/don-hang/${encodeURIComponent(found.orderNumber)}`);
    } catch (err) {
      setLookupErr(err instanceof Error ? err.message : 'Không tìm thấy mã đơn hoặc mã vận đơn.');
    } finally {
      setLookupBusy(false);
    }
  };

  useEffect(() => {
    async function loadOrder() {
      if (!orderNumber) return;
      try {
        const data = await getApiOrderByNumber(orderNumber);
        setOrder({
          ...data,
          orderItems: data.orderItems || data.items || [],
          shippingSnapshot: data.shippingSnapshot || data.shippingAddress || {},
        });
      } catch (error) {
        console.error('Không thể tải chi tiết đơn hàng:', error);
        setLoadError(error instanceof Error ? error.message : 'Không thể tải chi tiết đơn hàng.');
      } finally {
        setLoading(false);
      }
    }
    loadOrder();
  }, [orderNumber]);

  const copyOrderNumber = () => {
    navigator.clipboard.writeText(orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyWaybillNumber = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedWaybill(true);
    setTimeout(() => setCopiedWaybill(false), 2000);
  };

  const isCancelled = ['cancelled', 'canceled', 'refunded'].includes(String(order?.status || '').toLowerCase());
  const activeIndex = getOrderTimelineIndex(order);
  const displayWaybillCode = order?.waybill?.waybillNumber || (orderNumber ? `VTP${orderNumber.slice(-4)}VN` : '');
  const waybillLogs = Array.isArray(order?.waybill?.trackingLogs) && order.waybill.trackingLogs.length > 0
    ? order.waybill.trackingLogs
    : [
        ...(activeIndex >= 3
          ? [{
              title: 'Giao hàng thành công',
              timeDisplay: order?.updatedAt ? new Date(order.updatedAt).toLocaleString('vi-VN') : 'Đã hoàn tất',
              description: 'Kiện hàng đã được giao thành công tới người nhận.',
              location: order?.shippingSnapshot?.city || 'Địa chỉ người nhận',
            }]
          : []),
        ...(activeIndex >= 2
          ? [{
              title: 'Đang vận chuyển tới bạn',
              timeDisplay: order?.waybill?.updatedAt ? new Date(order.waybill.updatedAt).toLocaleString('vi-VN') : 'Đang luân chuyển',
              description: `Đơn vị vận chuyển ${order?.waybill?.carrier || 'Viettel Post'} đã lấy hàng và đang giao.`,
              location: order?.waybill?.shipper?.hub || 'Trung tâm khai thác bưu chính',
            }]
          : []),
        ...(activeIndex >= 1
          ? [{
              title: 'Người bán đang chuẩn bị hàng',
              timeDisplay: order?.paidAt ? new Date(order.paidAt).toLocaleString('vi-VN') : 'Đang đóng gói',
              description: 'Nghệ nhân PTrangSuc đang kiểm định đá quý, đóng gói niêm phong và chờ bàn giao đơn vị vận chuyển.',
              location: 'Xưởng kim hoàn PTrangSuc · Hà Nội',
            }]
          : []),
        {
          title: 'Đơn hàng đã được đặt',
          timeDisplay: order?.createdAt ? new Date(order.createdAt).toLocaleString('vi-VN') : 'Vừa xong',
          description: `Đơn hàng #${orderNumber} đã được ghi nhận vào hệ thống.`,
          location: 'Hệ thống PTrangSuc',
        },
      ];

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F0E8] text-[#292820]">
      <Header
        cartCount={0}
        onOpenCart={() => {}}
        currentUser={null}
        onOpenAuth={() => {}}
        onLogout={() => {}}
      />

      <div className="bg-[#34372D] text-[#FBFAF6] py-10 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#56624A] text-[#FBFAF6] flex items-center justify-center mb-4">
            <Check className="w-7 h-7" />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold mb-2">
            {loading ? 'Đang tải đơn hàng…' : loadError ? 'Không thể mở đơn hàng' : 'Đặt hàng thành công!'}
          </h1>
          <p className="text-sm text-[#DED9CC] max-w-lg mx-auto font-light leading-relaxed">
            {loadError
              ? 'Không thể xác minh quyền truy cập đơn hàng này.'
              : 'Cảm ơn bạn đã tin tưởng PTrangSuc. Nghệ nhân sẽ chuẩn bị và chế tác sản phẩm theo đơn hàng của bạn.'}
          </p>

          <div className="mt-5 inline-flex items-center gap-2 bg-[#FBFAF6]/10 px-4 py-2 border border-[#B69A68]/30">
            <span className="text-xs text-[#DED9CC]">Mã đơn hàng:</span>
            <strong className="font-mono text-sm text-[#B69A68]">{orderNumber}</strong>
            <button
              onClick={copyOrderNumber}
              className="text-[#DED9CC] hover:text-white p-1"
              title="Sao chép mã đơn"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            {copied && <span className="text-[10px] text-green-400">Đã chép!</span>}
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-10 space-y-6" aria-live="polite">
        {/* Thanh tra cứu nhanh mã đơn / mã vận đơn */}
        <div className="bg-[#FBFAF6] border border-[#DED9CC] p-4 sm:p-5">
          <form onSubmit={handleQuickLookup} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#777568] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Tra cứu mã đơn (VD: PTS398117) hoặc mã vận đơn (VD: VTP8117VN)..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-[#DED9CC] text-xs sm:text-sm focus:outline-none focus:border-[#56624A]"
              />
            </div>
            <button
              type="submit"
              disabled={lookupBusy}
              className="px-5 py-2 bg-[#3A1512] text-[#F1E6D0] text-xs font-semibold hover:bg-[#5B2420] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {lookupBusy ? 'Đang tra...' : 'Tra mã vận đơn'}
            </button>
          </form>
          {lookupErr && <p className="mt-2 text-xs text-red-700">{lookupErr}</p>}
        </div>

        {loading ? (
          <div className="bg-[#FBFAF6] border border-[#DED9CC] p-8 text-center text-sm text-[#777568]">Đang tải thông tin đơn hàng…</div>
        ) : loadError ? (
          <div className="bg-[#FBFAF6] border border-red-200 p-8 text-center space-y-3">
            <AlertCircle className="w-8 h-8 mx-auto text-red-600" />
            <h2 className="font-serif text-xl font-bold text-red-800">Không thể mở đơn hàng</h2>
            <p className="text-sm text-[#777568]">{loadError}</p>
            <p className="text-xs text-[#777568]">Hãy mở lại đường dẫn trên thiết bị đã đặt hàng hoặc liên hệ cửa hàng để được hỗ trợ.</p>
          </div>
        ) : (
        <>

        {/* Banner Nhắc Thanh Toán VietQR nếu đơn chưa thanh toán */}
        {order?.paymentMethod === 'BANK_TRANSFER' && order?.paymentStatus !== 'paid' && (
          <div className="bg-[#FAF4E8] border-2 border-[#B8965A] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-[#4A5240] text-white">
                <QrCode className="w-6 h-6" />
              </div>
              <div>
                <p className="font-bold text-sm text-[#2A2820]">Đơn hàng đang chờ thanh toán qua VietQR ({order?.bankInfo?.bankName || 'chuyển khoản ngân hàng'})</p>
                <p className="text-xs text-[#777568] mt-0.5">Vui lòng quét mã VietQR để hoàn tất thanh toán, nghệ nhân sẽ lập tức bắt đầu chế tác.</p>
              </div>
            </div>
            <Link
              href={`/thanh-toan/qr/${orderNumber}`}
              className="px-5 py-2.5 bg-[#8A261D] text-white text-xs font-semibold hover:bg-[#681C15] transition-colors whitespace-nowrap flex items-center gap-1.5"
            >
              <span>Quét mã VietQR ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* 1. Visual Progress Timeline (Shopee-style) */}
        <div className="bg-[#FBFAF6] border border-[#DED9CC] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-8">
            <h2 className="font-serif text-xl font-bold text-[#292820] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#56624A]" />
              Tiến Trình Đơn Hàng &amp; Giao Nhận
            </h2>
            {isCancelled && (
              <span className="px-3 py-1 bg-red-100 text-red-800 border border-red-200 text-xs font-bold">
                Đơn hàng đã hủy{order?.cancellationReason ? ` — ${order.cancellationReason}` : ''}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 relative">
            {TIMELINE_STEPS.map((step, idx) => {
              const isDone = !isCancelled && idx <= activeIndex;
              const isCurrent = !isCancelled && idx === activeIndex;

              return (
                <div key={step.key} className="flex sm:flex-col items-start sm:items-center gap-3 sm:gap-2 text-left sm:text-center">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-colors flex-none ${
                      isCurrent
                        ? 'bg-[#B69A68] text-[#FBFAF6] ring-4 ring-[#B69A68]/20'
                        : isDone
                        ? 'bg-[#56624A] text-[#FBFAF6]'
                        : 'bg-[#DED9CC] text-[#777568]'
                    }`}
                  >
                    {isDone && !isCurrent ? <Check className="w-4 h-4" /> : idx + 1}
                  </div>
                  <div>
                    <p className={`text-xs font-bold ${isDone ? 'text-[#292820]' : 'text-[#777568]'}`}>
                      {step.label}
                    </p>
                    <p className="text-[10px] text-[#777568] mt-0.5 line-clamp-2">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 1.5. Thông Tin Vận Đơn Bưu Chính & Hành Trình Giao Hàng (Luôn hiển thị) */}
        {!isCancelled && (
          <div className="bg-[#FBFAF6] border border-[#DED9CC] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DED9CC]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#56624A]/10 text-[#56624A] flex items-center justify-center flex-none">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-serif text-lg sm:text-xl font-bold text-[#292820]">
                      Thông Tin Vận Đơn &amp; Hành Trình Giao Hàng
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-[#56624A] text-white">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {order?.waybill?.statusText || TIMELINE_STEPS[activeIndex]?.label || 'Người bán đang chuẩn bị hàng'}
                    </span>
                  </div>
                  <p className="text-xs text-[#777568] mt-0.5">
                    Đơn vị vận chuyển:{' '}
                    <strong className="text-[#292820]">{order?.waybill?.carrier || 'Viettel Post'}</strong> ·{' '}
                    {order?.waybill?.serviceName || 'Chuyển phát nhanh bảo hiểm trang sức'}
                  </p>
                </div>
              </div>

              {order?.waybill && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowWaybillModal(true)}
                    className="px-3.5 py-2 border border-[#B69A68] text-[#8A6420] hover:bg-[#B69A68]/10 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>In Phiếu Vận Đơn</span>
                  </button>
                  {order.waybill.trackingUrl && (
                    <a
                      href={order.waybill.trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 bg-[#56624A] hover:bg-[#444E3B] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <span>Tra cứu {order.waybill.carrierCode || 'hãng'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Thông số vận đơn */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-[#FAF8F3] border border-[#EBE6DB] text-xs">
              <div>
                <span className="text-[#777568] block mb-1">Mã vận đơn bưu chính:</span>
                <div className="flex items-center gap-1.5">
                  <strong className="font-mono text-sm text-[#8A6420]">
                    {displayWaybillCode}
                  </strong>
                  <button
                    onClick={() => copyWaybillNumber(displayWaybillCode)}
                    className="p-1 hover:text-[#56624A] text-[#777568]"
                    title="Chép mã vận đơn"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  {copiedWaybill && <span className="text-[10px] text-green-600 font-bold">Đã chép!</span>}
                </div>
                <span className="text-[11px] text-[#777568] block mt-1">
                  {order?.waybill ? `Trọng lượng: ${order.waybill.weightGram || 280}g · ${order.waybill.packageDimensions || '15x12x8 cm'}` : 'Mã dự kiến · Đang chờ bàn giao bưu cục'}
                </span>
              </div>

              <div>
                <span className="text-[#777568] block mb-1">Bưu tá phụ trách phát:</span>
                <strong className="text-[#292820] block font-medium">
                  {order?.waybill?.shipper?.fullName || 'Đang điều phối bưu tá'}
                </strong>
                {order?.waybill?.shipper?.phone ? (
                  <a
                    href={`tel:${order.waybill.shipper.phone}`}
                    className="text-xs text-[#56624A] font-semibold hover:underline block mt-0.5"
                  >
                    SĐT: {order.waybill.shipper.phone}
                  </a>
                ) : (
                  <span className="text-[11px] text-[#777568] block mt-0.5">Sẽ cập nhật khi xuất kho giao</span>
                )}
                <span className="text-[11px] text-[#777568] block mt-0.5">
                  {order?.waybill?.shipper?.hub || 'Xưởng chế tác PTrangSuc'}
                </span>
              </div>

              <div>
                <span className="text-[#777568] block mb-1">Thời gian dự kiến nhận:</span>
                <strong className="text-emerald-800 text-sm block font-serif font-bold">
                  {order?.waybill?.estimatedDelivery || '1-3 ngày làm việc'}
                </strong>
                <span className="text-[11px] text-[#777568] block mt-1 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#56624A]" />
                  Kiện hàng niêm phong &amp; bảo hiểm trang sức
                </span>
              </div>
            </div>

            {/* Chi tiết lịch sử hành trình */}
            <div className="space-y-4 pt-2">
              <h3 className="font-serif text-sm font-bold text-[#292820] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#56624A]" />
                Chi Tiết Hành Trình Đơn Hàng
              </h3>

              <div className="space-y-3 pl-3 border-l-2 border-[#DED9CC]">
                {waybillLogs.map((log: any, idx: number) => (
                  <div key={idx} className="relative pl-4 group">
                    <div
                      className={`absolute -left-[19px] top-1 w-3 h-3 rounded-full border-2 border-white ${
                        idx === 0 ? 'bg-[#56624A] ring-2 ring-[#56624A]/30' : 'bg-[#C5BDAF]'
                      }`}
                    />
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1">
                      <strong className={`font-semibold ${idx === 0 ? 'text-[#56624A]' : 'text-[#292820]'}`}>
                        {log.title}
                      </strong>
                      <span className="text-[11px] text-[#777568] font-mono">{log.timeDisplay}</span>
                    </div>
                    <p className="text-xs text-[#777568] mt-0.5 leading-relaxed">{log.description}</p>
                    {log.location && (
                      <span className="inline-block text-[10px] text-[#8A6420] bg-[#FAF4E8] px-2 py-0.5 mt-1 border border-[#EAE0CD]">
                        📍 {log.location}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Modal In Phiếu Vận Đơn Điện Tử */}
        {showWaybillModal && order?.waybill && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white max-w-lg w-full p-6 sm:p-8 shadow-2xl relative border-2 border-[#B69A68] text-[#292820] font-sans">
              <button
                onClick={() => setShowWaybillModal(false)}
                className="absolute top-4 right-4 p-1 text-[#777568] hover:text-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center pb-4 border-b-2 border-black/80">
                <p className="font-serif text-2xl font-bold tracking-wider text-[#3F1713]">PTrangSuc</p>
                <p className="text-[11px] uppercase tracking-widest text-[#777568]">Phiếu Giao Hàng &amp; Vận Đơn Bưu Chính</p>
                <div className="mt-2 inline-block px-3 py-1 bg-black text-white font-mono text-xs font-bold">
                  {order.waybill.waybillNumber}
                </div>
              </div>

              <div className="py-4 space-y-3 text-xs border-b border-dashed border-[#DED9CC]">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <strong className="block text-[#777568] text-[10px] uppercase">1. Người gửi (Sender)</strong>
                    <p className="font-bold">PTrangSuc Kim Hoàn</p>
                    <p>Hotline: 0865 586 210</p>
                    <p className="text-[#777568]">68 Kim Hoàn, Cầu Giấy, Hà Nội</p>
                  </div>
                  <div>
                    <strong className="block text-[#777568] text-[10px] uppercase">2. Người nhận (Recipient)</strong>
                    <p className="font-bold">{order?.shippingSnapshot?.fullName || 'Khách hàng'}</p>
                    <p>SĐT: {order?.shippingSnapshot?.phone}</p>
                    <p className="text-[#777568]">{order?.shippingSnapshot?.streetAddress}, {order?.shippingSnapshot?.city}</p>
                  </div>
                </div>
              </div>

              <div className="py-3 text-xs space-y-1.5 border-b border-dashed border-[#DED9CC]">
                <div className="flex justify-between">
                  <span>Hãng vận chuyển:</span>
                  <strong className="text-right">{order.waybill.carrier}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Dịch vụ:</span>
                  <span className="text-right">{order.waybill.serviceName}</span>
                </div>
                <div className="flex justify-between">
                  <span>Trọng lượng &amp; Quy cách:</span>
                  <span className="font-mono">{order.waybill.weightGram}g · {order.waybill.packageDimensions}</span>
                </div>
                <div className="flex justify-between text-sm font-bold pt-1 text-[#3F1713]">
                  <span>Tiền thu người nhận (COD):</span>
                  <span>{order.paymentStatus === 'paid' ? '0 ₫ (ĐÃ THANH TOÁN)' : formatPrice(order.totalAmount || 0)}</span>
                </div>
              </div>

              <div className="pt-4 flex justify-between items-center gap-4">
                <div className="text-[10px] text-[#777568]">
                  * Chú ý: Cho xem hàng, đồng kiểm. Hàng trang sức có tem niêm phong đá quý.
                </div>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-[#56624A] text-white text-xs font-semibold hover:bg-[#444E3B] transition-colors cursor-pointer"
                >
                  Xác nhận In
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. Order Details and Items */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-7 bg-[#FBFAF6] border border-[#DED9CC] p-6 space-y-4">
            <h3 className="font-serif text-lg font-bold pb-3 border-b border-[#DED9CC]">
              Chi Tiết Sản Phẩm Đặt Mua
            </h3>

            <div className="space-y-4">
              {order?.orderItems?.map((item: any, idx: number) => (
                <div key={idx} className="flex justify-between items-start text-sm pb-3 border-b border-[#DED9CC]/60 last:border-b-0">
                  <div>
                    <p className="font-bold text-[#292820]">{item.productName}</p>
                    <p className="text-xs text-[#777568] mt-0.5">
                      Số lượng: {item.quantity}
                      {item.wristSizeMm && ` · Cỡ tay: ${item.wristSizeMm / 10}cm`}
                      {item.beadSizeMm && ` · Cỡ hạt: ${item.beadSizeMm}mm`}
                    </p>
                  </div>
                  <span className="whitespace-nowrap font-semibold text-[#56624A]">
                    {formatPrice(Number(item.unitPrice) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#DED9CC] space-y-1.5 text-xs text-[#777568]">
              <div className="flex justify-between">
                <span>Phí vận chuyển:</span>
                <span className="text-green-700 font-semibold">Miễn phí toàn quốc</span>
              </div>
              <div className="flex justify-between items-start">
                <span>Phương thức thanh toán:</span>
                <div className="text-right">
                  <strong className="text-[#292820]">
                    {order?.paymentMethod === 'BANK_TRANSFER' ? 'Chuyển khoản VietQR' : order?.paymentMethod || 'COD'}
                  </strong>
                  {order?.paymentStatus === 'paid' ? (
                    <span className="block text-[11px] text-green-700 font-bold">✓ Đã thanh toán</span>
                  ) : order?.paymentMethod === 'BANK_TRANSFER' ? (
                    <span className="block text-[11px] text-amber-700 font-bold">Chờ quét mã chuyển khoản</span>
                  ) : null}
                </div>
              </div>
              <div className="flex justify-between text-base font-bold text-[#292820] pt-2 border-t border-[#DED9CC]">
                <span>Tổng giá trị đơn:</span>
                <span className="whitespace-nowrap text-[#56624A]">{formatPrice(order?.totalAmount || 0)}</span>
              </div>
            </div>
          </div>

          {/* Delivery & Support */}
          <div className="md:col-span-5 space-y-6">
            <div className="bg-[#FBFAF6] border border-[#DED9CC] p-6 space-y-3">
              <h3 className="font-serif text-lg font-bold pb-2 border-b border-[#DED9CC]">
                Địa Chỉ Nhận Hàng
              </h3>
              <p className="font-semibold text-sm text-[#292820]">{order?.shippingSnapshot?.fullName || 'Khách hàng'}</p>
              <p className="text-xs text-[#777568]">{order?.shippingSnapshot?.phone}</p>
              <p className="text-xs text-[#777568] leading-relaxed">
                {order?.shippingSnapshot?.streetAddress}, {order?.shippingSnapshot?.city}
              </p>
            </div>

            <div className="bg-[#FBFAF6] border border-[#DED9CC] p-6">
              <h3 className="font-serif text-base font-bold text-[#292820] mb-2 flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-[#56624A]" />
                Cần Hỗ Trợ Đổi Size Hoặc Tư Vấn?
              </h3>
              <p className="text-xs text-[#777568] leading-relaxed mb-4">
                Đội ngũ nghệ nhân kim hoàn ZENORA luôn sẵn sàng lắng nghe và điều chỉnh lại cỡ hạt hoặc charm theo yêu cầu trước khi giao.
              </p>
              <div className="text-xs text-[#56624A] font-semibold space-y-1">
                <p>Hotline / Zalo: <strong>0865 586 210</strong></p>
                <p>Email: <strong>support@zenora.vn</strong></p>
              </div>
            </div>

            <div className="flex gap-3">
              <Link
                href="/"
                className="flex-1 py-3 text-center bg-[#56624A] text-[#FBFAF6] text-xs font-semibold hover:bg-[#444E3B] transition-colors"
              >
                Tiếp tục mua sắm
              </Link>
              <Link
                href="/don-hang"
                className="flex-1 py-3 text-center border border-[#56624A] text-[#56624A] text-xs font-semibold hover:bg-[#56624A]/5 transition-colors"
              >
                Xem tất cả đơn
              </Link>
            </div>
          </div>
        </div>
        </>
        )}

      </main>

      <Footer />
    </div>
  );
}
