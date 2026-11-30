'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { formatPrice } from '@/lib/products';
import {
  getOrderPaymentStatus,
  notifyCustomerPaid,
  retryOrderPayment,
} from '@/lib/api';
import {
  QrCode,
  Copy,
  Check,
  Clock,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Building2,
  CreditCard,
  User,
  Sparkles,
} from 'lucide-react';

export default function VietQRPaymentPage() {
  const router = useRouter();
  const params = useParams();
  const orderNumber = (params?.orderNumber as string) || '';

  const [paymentData, setPaymentData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isNotifying, setIsNotifying] = useState(false);
  const [notified, setNotified] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(900); // 15 mins default
  const [loadError, setLoadError] = useState('');
  const [statusWarning, setStatusWarning] = useState('');
  const [copyError, setCopyError] = useState('');
  const [countdown, setCountdown] = useState<number>(5);
  const [isAutoRedirecting, setIsAutoRedirecting] = useState<boolean>(true);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const pollRef = useRef<NodeJS.Timeout | null>(null);
  const redirectTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch initial payment status
  const loadStatus = async () => {
    if (!orderNumber) return;
    try {
      const data = await getOrderPaymentStatus(orderNumber);
      setPaymentData(data);
      setRemainingSeconds(data.remainingSeconds || 0);
      if (data.isPaid || data.paymentStatus === 'paid') {
        setIsPaid(true);
      }
      if (data.isExpired || data.paymentStatus === 'expired') {
        setIsExpired(true);
      }
      if (data.customerNotifiedPayment) {
        setNotified(true);
      }
    } catch (err) {
      console.error('Không thể tải trạng thái thanh toán:', err);
      setLoadError(err instanceof Error ? err.message : 'Không thể tải thông tin thanh toán.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, [orderNumber]);

  // Countdown timer effect
  useEffect(() => {
    if (isPaid || isExpired) return;

    timerRef.current = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setIsExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaid, isExpired]);

  // Live polling effect (every 2 seconds để phát hiện ngay khi SePay báo có tiền)
  useEffect(() => {
    if (isPaid) return;

    pollRef.current = setInterval(async () => {
      try {
        const data = await getOrderPaymentStatus(orderNumber);
        if (data.isPaid || data.paymentStatus === 'paid') {
          setIsPaid(true);
          setPaymentData(data);
          setStatusWarning('');
          if (typeof window !== 'undefined') {
            try {
              window.localStorage.removeItem('pts_cart');
              window.dispatchEvent(new Event('pts_cart_updated'));
            } catch {
              // ignore
            }
          }
          if (pollRef.current) clearInterval(pollRef.current);
        } else if (data.isExpired || data.paymentStatus === 'expired') {
          setIsExpired(true);
          setPaymentData(data);
          setStatusWarning('');
        }
      } catch (e) {
        console.error('Không thể cập nhật trạng thái thanh toán:', e);
        setStatusWarning('Chưa thể cập nhật trạng thái thanh toán. Hệ thống sẽ tiếp tục kiểm tra tự động.');
      }
    }, 2000);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [orderNumber, isPaid]);

  // Tự động đếm ngược 5 giây và quay về trang chủ khi thanh toán thành công
  useEffect(() => {
    if (!isPaid || !isAutoRedirecting) {
      if (redirectTimerRef.current) clearInterval(redirectTimerRef.current);
      return;
    }

    redirectTimerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (redirectTimerRef.current) clearInterval(redirectTimerRef.current);
          router.push('/');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (redirectTimerRef.current) clearInterval(redirectTimerRef.current);
    };
  }, [isPaid, isAutoRedirecting, router]);

  const copyToClipboard = async (text: string, fieldName: string) => {
    setCopyError('');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error('Không thể sao chép thông tin thanh toán:', error);
      setCopyError('Không thể sao chép tự động. Vui lòng chọn và sao chép thông tin thủ công.');
    }
  };

  const handleNotifyCustomerPaid = async () => {
    setIsNotifying(true);
    try {
      await notifyCustomerPaid(orderNumber);
      setNotified(true);
    } catch (err: any) {
      alert(err.message || 'Không thể gửi thông báo, vui lòng thử lại');
    } finally {
      setIsNotifying(false);
    }
  };

  const handleRetryPayment = async () => {
    setIsRetrying(true);
    try {
      const updated = await retryOrderPayment(orderNumber);
      setPaymentData(updated);
      setIsExpired(false);
      setRemainingSeconds(900);
      void loadStatus();
    } catch (err: any) {
      alert(err.message || 'Không thể gia hạn thanh toán, vui lòng thử lại');
    } finally {
      setIsRetrying(false);
    }
  };

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const totalAmount = paymentData?.totalAmount || 0;
  const bankInfo = paymentData?.bankInfo || { bankName: '', bin: '', accountNumber: '', accountHolder: '' };

  const isSandbox = paymentData?.paymentMode === 'sandbox';

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F0E8] text-[#292820]">
      <Header
        cartCount={0}
        onOpenCart={() => {}}
        currentUser={null}
        onOpenAuth={() => {}}
        onLogout={() => {}}
      />

      {/* SANDBOX BANNER (Only in sandbox mode) */}
      {isSandbox && (
        <div className="bg-[#B8965A]/15 border-b border-[#B8965A]/40 text-[#543E19] px-4 py-2.5 text-xs text-center font-medium">
          <div className="max-w-4xl mx-auto flex items-center justify-center gap-2">
            <span className="bg-[#B8965A] text-white text-[10px] uppercase font-bold px-1.5 py-0.5 tracking-wider">
              Chế độ thử nghiệm
            </span>
            <span>
              Hệ thống đang chạy trong môi trường <strong>thử nghiệm</strong>. Không chuyển tiền thật; quản trị viên có thể mô phỏng giao dịch trong bảng điều khiển.
            </span>
          </div>
        </div>
      )}

      {/* Top Banner */}
      <div className="bg-[#34372D] text-[#FBFAF6] py-8 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-xs text-[#B69A68] mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Thanh toán an toàn · Chuẩn bảo mật Napas VietQR 24/7</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold">
            {isPaid ? 'Thanh Toán Thành Công!' : 'Quét Mã VietQR Để Thanh Toán'}
          </h1>
          <p className="text-xs sm:text-sm text-[#DED9CC] mt-1 font-light">
            Đơn hàng #{orderNumber} · PTrangSuc Vàng, Bạc và Ngọc
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-8">
        {loading ? (
          <div className="text-center py-20 bg-[#FBFAF6] border border-[#DED9CC] p-8">
            <RefreshCw className="w-8 h-8 mx-auto mb-3 animate-spin text-[#56624A]" />
            <p className="text-sm text-[#777568]">Đang khởi tạo mã VietQR động cho đơn hàng...</p>
          </div>
        ) : loadError ? (
          <div className="bg-[#FBFAF6] border border-red-200 p-8 text-center space-y-3">
            <AlertTriangle className="w-10 h-10 mx-auto text-red-600" />
            <h2 className="font-serif text-xl font-bold text-red-800">Không thể mở thông tin đơn hàng</h2>
            <p className="text-sm text-[#777568]">{loadError}</p>
            <Link href="/don-hang" className="inline-flex px-4 py-2 bg-[#4A5240] text-white text-sm">Quay lại đơn hàng</Link>
          </div>
        ) : isPaid ? (
          /* SUCCESS SCREEN */
          <div className="bg-[#FBFAF6] border-2 border-[#56624A] p-8 text-center space-y-6 shadow-md rounded-lg">
            <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-inner animate-pulse">
              <CheckCircle2 className="w-12 h-12" />
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wider border border-emerald-300">
                <Check className="w-4 h-4 text-emerald-700 stroke-[3]" />
                <span>SePay Đã Nhận Được Tiền Thành Công</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#292820] mt-3">
                Đặt Hàng &amp; Thanh Toán Thành Công!
              </h2>
              <p className="text-sm sm:text-base text-[#5A584E] max-w-lg mx-auto leading-relaxed">
                Hệ thống ngân hàng SePay đã xác nhận chuyển khoản số tiền{' '}
                <strong className="text-[#8A261D] font-bold">{formatPrice(paymentData?.paidAmount || totalAmount)}</strong>{' '}
                cho đơn hàng <strong className="font-mono text-[#292820]">#{orderNumber}</strong>. Cảm ơn Quý khách đã tin chọn PTrangSuc!
              </p>
            </div>

            {/* Receipt Summary Box */}
            <div className="bg-[#FAF8F5] border border-[#E5E0D5] p-5 max-w-lg mx-auto text-left text-xs sm:text-sm space-y-2.5 rounded shadow-xs">
              <div className="flex justify-between pb-2 border-b border-[#E5E0D5]">
                <span className="text-[#8A8578]">Mã đơn hàng:</span>
                <strong className="font-mono text-[#2A2820] text-sm">{orderNumber}</strong>
              </div>
              <div className="flex justify-between pb-2 border-b border-[#E5E0D5]">
                <span className="text-[#8A8578]">Số tiền SePay đã khớp:</span>
                <strong className="text-[#8A261D] text-base font-bold">{formatPrice(paymentData?.paidAmount || totalAmount)}</strong>
              </div>
              <div className="flex justify-between pb-2 border-b border-[#E5E0D5]">
                <span className="text-[#8A8578]">Phương thức thanh toán:</span>
                <span className="text-[#2A2820] font-medium">VietQR · MBBank (SePay tự động)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8A8578]">Trạng thái đơn hàng:</span>
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 inline" /> Đã xác nhận &amp; Đang chuẩn bị chế tác
                </span>
              </div>
            </div>

            {/* Countdown Auto-redirect Strip */}
            <div className="bg-[#FAF8F5] border border-[#56624A]/40 p-4 max-w-lg mx-auto rounded space-y-2.5">
              <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-[#56624A]">
                <span className="flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4 animate-spin text-[#56624A]" />
                  <span>
                    {isAutoRedirecting
                      ? `Tự động quay về trang chủ chính sau ${countdown} giây...`
                      : 'Đã tạm dừng tự động quay về trang chủ'}
                  </span>
                </span>
                {isAutoRedirecting && (
                  <span className="font-mono text-xs bg-[#56624A] text-white px-2 py-0.5 rounded font-bold">
                    {countdown}s
                  </span>
                )}
              </div>

              {/* Progress bar */}
              {isAutoRedirecting && (
                <div className="w-full bg-[#E5E0D5] h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#56624A] h-full transition-all duration-1000 ease-linear rounded-full"
                    style={{ width: `${((5 - countdown) / 5) * 100}%` }}
                  />
                </div>
              )}

              <div className="flex items-center justify-between text-[11px] text-[#777568]">
                <span>Quý khách có thể bấm về trang chủ ngay hoặc xem đơn hàng.</span>
                <button
                  type="button"
                  onClick={() => setIsAutoRedirecting(!isAutoRedirecting)}
                  className="underline hover:text-[#56624A] cursor-pointer"
                >
                  {isAutoRedirecting ? 'Dừng đếm ngược' : 'Tiếp tục đếm ngược'}
                </button>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2 max-w-lg mx-auto">
              <button
                type="button"
                onClick={() => router.push('/')}
                className="flex-1 px-6 py-3.5 bg-[#4A5240] text-white text-xs sm:text-sm font-semibold uppercase tracking-wider hover:bg-[#34372D] transition-colors flex items-center justify-center gap-2 rounded shadow-xs cursor-pointer"
              >
                <span>Quay Về Trang Chủ Ngay</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                href={`/don-hang/${orderNumber}`}
                onClick={() => setIsAutoRedirecting(false)}
                className="px-5 py-3.5 border border-[#4A5240] text-[#4A5240] text-xs sm:text-sm font-semibold hover:bg-[#4A5240]/10 transition-colors flex items-center justify-center rounded cursor-pointer"
              >
                Xem chi tiết đơn hàng
              </Link>
            </div>
          </div>
        ) : (
          /* PAYMENT ACTIVE OR EXPIRED SCREEN */
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: QR Code & Status */}
            <div className="md:col-span-5 bg-[#FBFAF6] border border-[#DED9CC] p-6 text-center space-y-4">
              
              {/* Countdown Banner */}
              <div className={`p-3 border text-xs flex items-center justify-between ${
                isExpired
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : remainingSeconds < 180
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-[#56624A]/10 border-[#56624A]/30 text-[#444E3B]'
              }`}>
                <div className="flex items-center gap-2 font-medium">
                  <Clock className="w-4 h-4" />
                  <span>{isExpired ? 'Hết hạn thanh toán' : 'Thời gian giữ đơn còn lại:'}</span>
                </div>
                <strong className="font-mono text-base font-bold">
                  {isExpired ? '00:00' : timeFormatted}
                </strong>
              </div>

              {/* QR Image Box */}
              <div className="relative p-4 bg-white border border-[#DED9CC] shadow-inner inline-block w-full max-w-[320px]">
                {isExpired ? (
                  <div className="py-16 text-center space-y-3">
                    <AlertTriangle className="w-12 h-12 mx-auto text-red-500" />
                    <p className="text-sm font-bold text-red-700">Mã QR đã hết hạn</p>
                    <p className="text-xs text-[#777568]">Đơn hàng đã tự động hủy để giải phóng kho sản phẩm.</p>
                    <button
                      onClick={handleRetryPayment}
                      disabled={isRetrying}
                      className="px-4 py-2 bg-[#56624A] text-white text-xs font-semibold hover:bg-[#444E3B] transition-colors"
                    >
                      {isRetrying ? 'Đang tạo mã thanh toán mới…' : 'Thanh toán lại'}
                    </button>
                  </div>
                ) : (
                  <>
                    {paymentData?.qrDataUrl ? <img
                        src={paymentData.qrDataUrl}
                      alt={`Mã QR Thanh Toán #${orderNumber}`}
                        className="w-full h-auto aspect-square object-contain mx-auto"
                      /> : (
                        <p className="p-12 text-sm text-red-700">Không thể tạo mã QR cho đơn hàng. Vui lòng liên hệ cửa hàng để được hỗ trợ.</p>
                      )}
                    <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-[#777568]">
                      <Sparkles className="w-3.5 h-3.5 text-[#B69A68]" />
                      <span>Mã QR tự động cập nhật số tiền &amp; mã đơn</span>
                    </div>
                  </>
                )}
              </div>

              {/* Status indicator */}
              <div className="pt-2 flex items-center justify-center gap-2 text-xs text-[#777568]">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                <span>Đang chờ nhận tiền từ ứng dụng ngân hàng...</span>
              </div>
              {statusWarning && <p className="text-xs text-amber-800" role="status">{statusWarning}</p>}
              {copyError && <p className="text-xs text-red-700" role="alert">{copyError}</p>}

              {/* Tự động đối soát SePay - Không cần duyệt thủ công */}
              <div className="p-3.5 bg-white border border-[#DED9CC] rounded text-left text-xs space-y-1.5 shadow-xs">
                <p className="font-semibold text-[#56624A] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#56624A]" />
                  <span>Tự Động Xác Nhận 100% Qua SePay</span>
                </p>
                <p className="text-[11px] text-[#777568] leading-relaxed">
                  Quý khách chỉ cần chuyển khoản đúng số tiền và nội dung. Hệ thống SePay sẽ tự động khớp lệnh ngay lập tức (1-3 giây) và tự động chuyển về trang chủ mà không cần thao tác hay chờ duyệt thủ công.
                </p>
              </div>
            </div>

            {/* Right Column: Bank Transfer Information with Copy Buttons */}
            <div className="md:col-span-7 bg-[#FBFAF6] border border-[#DED9CC] p-6 space-y-6">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#292820] mb-1">
                  Thông Tin Chuyển Khoản Ngân Hàng
                </h2>
                <p className="text-xs text-[#777568]">
                  Quét mã QR bằng ứng dụng ngân hàng (Mobile Banking) hoặc chuyển khoản thủ công theo thông tin chính xác bên dưới:
                </p>
              </div>

              {/* Bank Details Table */}
              <div className="space-y-3">
                {/* 1. Bank */}
                <div className="p-3 bg-white border border-[#DED9CC] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Building2 className="w-5 h-5 text-[#56624A]" />
                    <div>
                      <p className="text-[11px] text-[#777568] uppercase font-semibold">Ngân hàng thụ hưởng</p>
                      <p className="text-sm font-bold text-[#292820]">{bankInfo.bankName}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => copyToClipboard(bankInfo.bankName, 'bank')}
                    className="p-1.5 text-[#777568] hover:text-[#292820] text-xs flex items-center gap-1"
                    title="Sao chép tên ngân hàng"
                  >
                    {copiedField === 'bank' ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                {/* 2. Account Number */}
                <div className="p-3 bg-white border border-[#DED9CC] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CreditCard className="w-5 h-5 text-[#56624A]" />
                    <div>
                      <p className="text-[11px] text-[#777568] uppercase font-semibold">Số tài khoản</p>
                      <p className="text-base font-bold font-mono text-[#56624A]">{bankInfo.accountNumber}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => copyToClipboard(bankInfo.accountNumber, 'accountNumber')}
                    className="px-3 py-1.5 bg-[#FAF8F5] border border-[#DED9CC] text-xs font-semibold hover:bg-[#56624A] hover:text-white transition-colors flex items-center gap-1.5"
                  >
                    {copiedField === 'accountNumber' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-green-600" />
                        <span className="text-green-600">Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Sao chép STK</span>
                      </>
                    )}
                  </button>
                </div>

                {/* 3. Account Holder */}
                <div className="p-3 bg-white border border-[#DED9CC] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <User className="w-5 h-5 text-[#56624A]" />
                    <div>
                      <p className="text-[11px] text-[#777568] uppercase font-semibold">Tên chủ tài khoản</p>
                      <p className="text-sm font-bold uppercase text-[#292820]">{bankInfo.accountHolder}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => copyToClipboard(bankInfo.accountHolder, 'accountHolder')}
                    className="p-1.5 text-[#777568] hover:text-[#292820] text-xs"
                    title="Sao chép tên chủ tài khoản"
                  >
                    {copiedField === 'accountHolder' ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                {/* 4. Exact Amount */}
                <div className="p-3 bg-white border border-[#B69A68] bg-[#FAF4E8]/40 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-[#777568] uppercase font-semibold">Số tiền cần chuyển chính xác</p>
                    <p className="text-xl font-bold font-serif text-[#8A261D]">{formatPrice(totalAmount)}</p>
                  </div>
                  <button
                    onClick={() => copyToClipboard(String(totalAmount), 'amount')}
                    className="px-3 py-1.5 bg-[#8A261D] text-white text-xs font-semibold hover:bg-[#681C15] transition-colors flex items-center gap-1.5"
                  >
                    {copiedField === 'amount' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Sao chép số tiền</span>
                      </>
                    )}
                  </button>
                </div>

                {/* 5. Transfer Content / Note */}
                <div className="p-3 bg-white border-2 border-[#56624A] bg-[#56624A]/5 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-[11px] text-[#56624A] uppercase font-bold">Nội dung chuyển khoản (Bắt buộc ghi đúng)</p>
                    </div>
                    <p className="text-lg font-bold font-mono text-[#292820] tracking-wider mt-0.5">{orderNumber}</p>
                  </div>
                  <button
                    onClick={() => copyToClipboard(orderNumber, 'content')}
                    className="px-3 py-1.5 bg-[#56624A] text-white text-xs font-semibold hover:bg-[#34372D] transition-colors flex items-center gap-1.5"
                  >
                    {copiedField === 'content' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Sao chép nội dung</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Important Instruction Notice */}
              <div className="bg-[#FAF4E8] border-l-4 border-[#B69A68] p-4 text-xs text-[#5A5240] space-y-1.5 leading-relaxed">
                <p className="font-bold text-[#7A5714] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Lưu ý quan trọng khi chuyển khoản:</span>
                </p>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Vui lòng giữ nguyên mã <strong>{orderNumber}</strong> trong nội dung chuyển tiền để hệ thống tự động đối soát và kích hoạt đơn sau 3 giây.</li>
                  <li>Nếu chuyển khoản liên ngân hàng, vui lòng chọn hình thức <strong>Chuyển nhanh Napas 24/7</strong> để tiền vào tài khoản tức thì.</li>
                  <li>Sau khi chuyển thành công, bạn không cần gọi điện hay nhắn tin — hệ thống sẽ tự động cập nhật ngay trên trang này!</li>
                </ul>
              </div>

            </div>

          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
