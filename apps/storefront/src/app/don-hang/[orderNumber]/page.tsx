'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { formatPrice } from '@/lib/products';
import { getApiOrderByNumber } from '@/lib/api';
import {
  CheckCircle2, Clock, Package, Truck, Check,
  AlertCircle, Home, ShoppingBag, PhoneCall, Copy, ArrowRight, QrCode,
  ExternalLink, Printer, MapPin, ShieldCheck, X
} from 'lucide-react';

const TIMELINE_STEPS = [
  { key: 'PENDING', label: 'Chờ xác nhận', desc: 'Đơn hàng đã được tiếp nhận vào hệ thống' },
  { key: 'CONFIRMED', label: 'Đã xác nhận', desc: 'Nghệ nhân kiểm tra vật liệu và đá quý' },
  { key: 'PROCESSING', label: 'Đang chế tác', desc: 'Xâu chuỗi, đo kích thước và kiểm định' },
  { key: 'SHIPPING', label: 'Đang giao hàng', desc: 'Đã bàn giao đơn vị vận chuyển toàn quốc' },
  { key: 'DELIVERED', label: 'Giao thành công', desc: 'Khách hàng nhận và kiểm tra kiện hàng' },
];

export default function OrderTrackingDetailPage() {
  const params = useParams();
  const orderNumber = (params?.orderNumber as string) || '';
  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedWaybill, setCopiedWaybill] = useState(false);
  const [showWaybillModal, setShowWaybillModal] = useState(false);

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

  const currentStepIndex = TIMELINE_STEPS.findIndex((s) => s.key === String(order?.status || 'PENDING').toUpperCase());
  const activeIndex = currentStepIndex >= 0 ? currentStepIndex : (order?.waybill ? 3 : 0);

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

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-12 space-y-8" aria-live="polite">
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

        {/* 1. Visual Progress Timeline */}
        <div className="bg-[#FBFAF6] border border-[#DED9CC] p-6 sm:p-8">
          <h2 className="font-serif text-xl font-bold mb-8 text-[#292820] flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#56624A]" />
            Tiến Trình Chế Tác &amp; Giao Hàng
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 relative">
            {TIMELINE_STEPS.map((step, idx) => {
              const isDone = idx <= activeIndex;
              const isCurrent = idx === activeIndex;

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

        {/* 1.5. Thông Tin Vận Đơn Bưu Chính & Hành Trình Giao Hàng */}
        {order?.waybill && (
          <div className="bg-[#FBFAF6] border border-[#DED9CC] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DED9CC]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#56624A]/10 text-[#56624A] flex items-center justify-center flex-none">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-serif text-lg sm:text-xl font-bold text-[#292820]">
                      Thông Tin Vận Đơn &amp; Hành Trình Bưu Chính
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-[#56624A] text-white">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {order.waybill.statusText || 'Đang giao hàng'}
                    </span>
                  </div>
                  <p className="text-xs text-[#777568] mt-0.5">
                    Đơn vị phụ trách:{' '}
                    <strong className="text-[#292820]">{order.waybill.carrier}</strong> ·{' '}
                    {order.waybill.serviceName}
                  </p>
                </div>
              </div>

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
            </div>

            {/* Thông số vận đơn */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-[#FAF8F3] border border-[#EBE6DB] text-xs">
              <div>
                <span className="text-[#777568] block mb-1">Mã vận đơn bưu chính:</span>
                <div className="flex items-center gap-1.5">
                  <strong className="font-mono text-sm text-[#8A6420]">
                    {order.waybill.waybillNumber}
                  </strong>
                  <button
                    onClick={() => copyWaybillNumber(order.waybill.waybillNumber)}
                    className="p-1 hover:text-[#56624A] text-[#777568]"
                    title="Chép mã vận đơn"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  {copiedWaybill && <span className="text-[10px] text-green-600 font-bold">Đã chép!</span>}
                </div>
                <span className="text-[11px] text-[#777568] block mt-1">
                  Trọng lượng: {order.waybill.weightGram || 280}g · {order.waybill.packageDimensions || '15x12x8 cm'}
                </span>
              </div>

              <div>
                <span className="text-[#777568] block mb-1">Bưu tá phụ trách phát:</span>
                <strong className="text-[#292820] block font-medium">
                  {order.waybill.shipper?.fullName || 'Nguyễn Văn Nam'}
                </strong>
                <a
                  href={`tel:${order.waybill.shipper?.phone || '0982114223'}`}
                  className="text-xs text-[#56624A] font-semibold hover:underline block mt-0.5"
                >
                  SĐT: {order.waybill.shipper?.phone || '0982.114.223'}
                </a>
                <span className="text-[11px] text-[#777568] block mt-0.5">
                  {order.waybill.shipper?.hub || 'Bưu cục phát tại địa phương'}
                </span>
              </div>

              <div>
                <span className="text-[#777568] block mb-1">Thời gian dự kiến nhận:</span>
                <strong className="text-emerald-800 text-sm block font-serif font-bold">
                  {order.waybill.estimatedDelivery || '1-2 ngày tới'}
                </strong>
                <span className="text-[11px] text-[#777568] block mt-1 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#56624A]" />
                  Kiện hàng niêm phong &amp; bảo hiểm trang sức
                </span>
              </div>
            </div>

            {/* Chi tiết lịch sử hành trình */}
            {Array.isArray(order.waybill.trackingLogs) && order.waybill.trackingLogs.length > 0 && (
              <div className="space-y-4 pt-2">
                <h3 className="font-serif text-sm font-bold text-[#292820] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#56624A]" />
                  Chi Tiết Lịch Sử Luân Chuyển Bưu Cục
                </h3>

                <div className="space-y-3 pl-3 border-l-2 border-[#DED9CC]">
                  {order.waybill.trackingLogs.map((log: any, idx: number) => (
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
            )}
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
