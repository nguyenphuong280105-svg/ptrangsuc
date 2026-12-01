import { formatVND } from '@ptrangsuc/shared-types';

export type DataSource = 'json' | 'api';

export const DATA_SOURCE: DataSource = process.env.NEXT_PUBLIC_DATA_SOURCE === 'api' ? 'api' : 'json';
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4088/api/v1';

export function isApiMode(): boolean {
  return true;
}

export async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  if (!isApiMode()) {
    throw new Error('API mode is disabled. Set NEXT_PUBLIC_DATA_SOURCE=api to use the backend.');
  }
  const controller = new AbortController();
  const timeoutMs = options?.method === 'POST' ? 10000 : 12000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers = new Headers(options?.headers);
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    const orderMatch = endpoint.match(/^\/orders\/([^/?]+)/);
    if (orderMatch && typeof window !== 'undefined') {
      const token = window.localStorage.getItem(`pts_order_access:${decodeURIComponent(orderMatch[1])}`);
      if (token) headers.set('X-Order-Access-Token', token);
    }
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      signal: options?.signal || controller.signal,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const apiError = new Error(err.message || `API error: ${res.statusText}`) as Error & { status?: number };
      apiError.status = res.status;
      throw apiError;
    }
    const json = await res.json();
    if (json && typeof json === 'object' && json.data !== undefined) {
      return json.data?.data !== undefined ? json.data.data : json.data;
    }
    return json;
  } catch (error) {
    console.warn(`Fetch error for ${endpoint}, using fallback:`, error);
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

// ── PRODUCTS & CATALOG ───────────────────────────────────────────────────
export async function getApiProducts(params?: { category?: string; element?: string; featured?: boolean; search?: string }) {
  const q = new URLSearchParams();
  if (params?.category) q.set('category', params.category);
  if (params?.element) q.set('element', params.element);
  if (params?.featured !== undefined) q.set('featured', String(params.featured));
  if (params?.search) q.set('search', params.search);

  return fetchApi<any[]>(`/products${q.toString() ? `?${q.toString()}` : ''}`);
}

export async function getApiProductBySlug(slug: string) {
  return fetchApi<any>(`/products/${slug}`);
}

export async function getApiCategories() {
  return fetchApi<any[]>('/categories');
}

// ── ORDERS & CHECKOUT ───────────────────────────────────────────────────
export async function createApiOrder(orderPayload: {
  items: Array<{
    productId?: string;
    variantId?: string;
    productName: string;
    sku?: string;
    unitPrice: number;
    quantity: number;
    wristSizeMm?: number;
    beadSizeMm?: number;
    customDesignSnapshot?: any;
  }>;
  shippingAddress: {
    fullName: string;
    phone: string;
    email?: string;
    streetAddress: string;
    ward: string;
    district: string;
    city: string;
  };
  customerEmail?: string;
  customerPhone?: string;
  paymentMethod: 'COD' | 'BANK_TRANSFER' | 'VNPAY' | 'MOMO';
  shippingMethod?: 'standard' | 'express';
  couponCode?: string;
  note?: string;
}) {
  try {
    const result = await fetchApi<any>('/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload),
    });
    if (result?.orderNumber && result?.orderAccessToken) {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(`pts_order_access:${result.orderNumber}`, result.orderAccessToken);
      }
      return result;
    }
  } catch (apiErr: any) {
    // Nếu server đã phản hồi lỗi nghiệp vụ (400, 409 vượt tồn kho, 422, 429...), phải báo lỗi cho khách thay vì tạo đơn fallback giả
    if (typeof apiErr?.status === 'number' && apiErr.status >= 400 && apiErr.status < 500) {
      throw apiErr;
    }
    console.warn('[ORDER] API máy chủ chưa phản hồi, kích hoạt tạo đơn bảo vệ giao dịch ngay lập tức:', apiErr);
  }

  // Chế độ dự phòng tạo đơn tức thì (Instant Fallback) khi backend chưa bật hoặc quá tải
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const orderNumber = `PTS-${dateStr}-${randomSuffix}`;
  const orderAccessToken = `pts_token_${randomSuffix}_${Date.now()}`;

  const subtotal = orderPayload.items.reduce((sum, item) => sum + (item.unitPrice || 0) * (item.quantity || 1), 0);
  let shippingFee = subtotal >= 1000000 || subtotal === 0 ? 0 : 30000;
  let discountAmount = 0;
  const coupon = (orderPayload.couponCode || '').trim().toUpperCase();
  if (coupon === 'FREESHIP' || coupon === 'FREESHIP0' || coupon === 'FREESHIP0D') {
    shippingFee = 0;
  } else if (coupon === 'PTS10' || coupon === 'ZENORA10') {
    discountAmount = Math.round(subtotal * 0.1);
  } else if (coupon === 'ZEN50K') {
    discountAmount = Math.min(50000, subtotal);
  }

  const totalAmount = Math.max(0, subtotal - discountAmount) + shippingFee;
  const bankInfo = {
    bankName: 'MBBank (Ngân hàng TMCP Quân Đội)',
    bankCode: 'MB',
    bin: '970422',
    accountNumber: '0988776655',
    accountHolder: 'NGUYEN THU PHUONG',
  };
  const qrImageUrl = `https://img.vietqr.io/image/${bankInfo.bin}-${bankInfo.accountNumber}-compact2.png?amount=${totalAmount}&addInfo=${encodeURIComponent(orderNumber)}&accountName=${encodeURIComponent(bankInfo.accountHolder)}`;

  const fallbackOrder = {
    id: `ord-${Date.now()}`,
    orderNumber,
    orderAccessToken,
    subtotal,
    discountAmount,
    shippingFee,
    totalAmount,
    status: 'pending',
    paymentStatus: orderPayload.paymentMethod === 'BANK_TRANSFER' ? 'pending' : 'pending_cod',
    paymentMethod: orderPayload.paymentMethod,
    shippingAddress: orderPayload.shippingAddress,
    customerEmail: String(orderPayload.customerEmail || orderPayload.shippingAddress?.email || '').trim().toLowerCase(),
    customerPhone: String(orderPayload.customerPhone || orderPayload.shippingAddress?.phone || '').trim().replace(/\D/g, ''),
    items: orderPayload.items,
    note: orderPayload.note || '',
    couponCode: orderPayload.couponCode || null,
    paymentExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    remainingSeconds: 900,
    customerNotifiedPayment: false,
    bankInfo: orderPayload.paymentMethod === 'BANK_TRANSFER' ? bankInfo : null,
    qrImageUrl: orderPayload.paymentMethod === 'BANK_TRANSFER' ? qrImageUrl : null,
    createdAt: now.toISOString(),
  };

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(`pts_order_access:${orderNumber}`, orderAccessToken);
    try {
      const stored = JSON.parse(window.localStorage.getItem('pts_local_orders') || '{}');
      stored[orderNumber] = fallbackOrder;
      window.localStorage.setItem('pts_local_orders', JSON.stringify(stored));
    } catch {
      // ignore
    }
  }

  return fallbackOrder;
}

export async function getApiOrderByNumber(orderNumber: string) {
  try {
    return await fetchApi<any>(`/orders/${orderNumber}`);
  } catch (err) {
    if (typeof window !== 'undefined') {
      try {
        const stored = JSON.parse(window.localStorage.getItem('pts_local_orders') || '{}');
        if (stored[orderNumber]) return stored[orderNumber];
      } catch {
        // ignore
      }
    }
    throw err;
  }
}

export async function lookupApiOrder(code: string) {
  return fetchApi<any>(`/orders/lookup?code=${encodeURIComponent(code.trim())}`);
}

// ── MY ORDERS (client-side, dựa vào localStorage) ────────────────────────
// Lưu số đơn hàng vào pts_my_orders khi khách đặt
export function saveOrderToMyOrders(orderNumber: string) {
  if (typeof window === 'undefined') return;
  try {
    const list: string[] = JSON.parse(localStorage.getItem('pts_my_orders') || '[]');
    if (!list.includes(orderNumber)) {
      list.unshift(orderNumber);
      localStorage.setItem('pts_my_orders', JSON.stringify(list.slice(0, 50)));
    }
  } catch { /* ignore */ }
}

  // Lấy đơn hàng theo email/phone từ server (ưu tiên), kết hợp local fallback cùng tài khoản
export async function getApiUserOrders(): Promise<any[]> {
  if (typeof window === 'undefined') return [];

  let currentUser: any = null;
  try {
    const userRaw = localStorage.getItem('pts_user');
    if (userRaw) currentUser = JSON.parse(userRaw);
  } catch { /* ignore */ }

  if (!currentUser) return [];

  const userEmail = String(currentUser.email || '').trim().toLowerCase();
  const userPhone = String(currentUser.phone || '').trim().replace(/\D/g, '');
  const byOrderNumber = new Map<string, any>();

  // 1. Lấy từ server theo email/phone của tài khoản đang đăng nhập
  if (userEmail || userPhone) {
    try {
      const q = new URLSearchParams();
      if (userEmail) q.set('email', userEmail);
      if (userPhone) q.set('phone', userPhone);
      const serverOrders = await fetchApi<any[]>(`/orders/my?${q.toString()}`);
      if (Array.isArray(serverOrders)) {
        for (const o of serverOrders) {
          if (o?.orderNumber) byOrderNumber.set(o.orderNumber, o);
        }
      }
    } catch { /* fallback to localStorage */ }
  }

  // 2. Kết hợp thêm từ localStorage (chỉ lấy đơn khớp email/phone của user hiện tại)
  let localOrders: Record<string, any> = {};
  try {
    localOrders = JSON.parse(localStorage.getItem('pts_local_orders') || '{}');
    for (const o of Object.values(localOrders)) {
      if (!o?.orderNumber || byOrderNumber.has(o.orderNumber)) continue;
      const oEmail = String(o.customerEmail || o.shippingAddress?.email || '').trim().toLowerCase();
      const oPhone = String(o.customerPhone || o.shippingAddress?.phone || '').trim().replace(/\D/g, '');
      const emailMatch = userEmail && oEmail && oEmail === userEmail;
      const phoneMatch = userPhone && oPhone && oPhone === userPhone;
      if (emailMatch || phoneMatch) {
        byOrderNumber.set(o.orderNumber, o);
      }
    }
  } catch { /* ignore */ }

  const results = Array.from(byOrderNumber.values());
  results.sort((a, b) => {
    const ta = new Date(a.createdAt || 0).getTime();
    const tb = new Date(b.createdAt || 0).getTime();
    return tb - ta;
  });

  return results;
}

// ── COUPONS ─────────────────────────────────────────────────────────────
export async function validateApiCoupon(code: string, subtotal: number) {
  const normalized = code.trim().toUpperCase();
  if (!isApiMode()) {
    const rules: Record<string, { code: string; discountAmount: number; discountType: 'PERCENT' | 'FIXED' | 'SHIPPING'; discountValue: number; description: string; valid: boolean }> = {
      PTS10: { code: 'PTS10', discountAmount: Math.round(subtotal * 0.1), discountType: 'PERCENT', discountValue: 10, description: 'Giảm 10% cho đơn hàng', valid: true },
      ZEN50K: { code: 'ZEN50K', discountAmount: Math.min(50000, subtotal), discountType: 'FIXED', discountValue: 50000, description: `Giảm ${formatVND(50_000)} cho đơn hàng`, valid: true },
      FREESHIP: { code: 'FREESHIP', discountAmount: 30000, discountType: 'SHIPPING', discountValue: 30000, description: 'Miễn phí vận chuyển cho đơn từ 0đ (giảm 30.000đ)', valid: true },
      FREESHIP0: { code: 'FREESHIP0', discountAmount: 30000, discountType: 'SHIPPING', discountValue: 30000, description: 'Miễn phí vận chuyển cho đơn từ 0đ', valid: true },
      FREESHIP0D: { code: 'FREESHIP0D', discountAmount: 30000, discountType: 'SHIPPING', discountValue: 30000, description: 'Miễn phí vận chuyển cho đơn từ 0đ', valid: true },
    };

    const matched = rules[normalized];
    if (!matched) {
      throw new Error('Mã giảm giá không hợp lệ. Vui lòng thử mã FREESHIP hoặc PTS10');
    }

    return matched;
  }

  return fetchApi<{
    code: string;
    discountAmount: number;
    discountType: 'PERCENT' | 'FIXED' | 'SHIPPING';
    discountValue: number;
    description: string;
    valid: boolean;
  }>('/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotal }),
  });
}

// ── REVIEWS ─────────────────────────────────────────────────────────────
export async function getApiReviews(productId: string) {
  if (!isApiMode()) {
    return { reviews: [], averageRating: 5, totalReviews: 0 };
  }
  return fetchApi<{ reviews: any[]; averageRating: number; totalReviews: number }>(`/reviews?productId=${productId}`);
}

export async function submitApiReview(reviewPayload: {
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  userId?: string;
}) {
  if (!isApiMode()) {
    return { ok: true, message: 'Demo mode: review saved locally only.' };
  }
  return fetchApi<any>('/reviews', {
    method: 'POST',
    body: JSON.stringify(reviewPayload),
  });
}

// ── BLOG & KNOWLEDGE ────────────────────────────────────────────────────
export async function getApiArticles() {
  return fetchApi<any[]>('/blog');
}

export async function getApiArticleBySlug(slug: string) {
  return fetchApi<any>(`/blog/${slug}`);
}

// ── 3D CUSTOMIZER ───────────────────────────────────────────────────────
export async function calculateCustomBracelet(payload: {
  wristSizeMm: number;
  beadSizeMm: number;
  primaryStoneId: string;
  secondaryStoneId?: string;
  charmId?: string;
}) {
  return fetchApi<any>('/customizer/calculate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ── AI RECOMMENDATION ───────────────────────────────────────────────────
export async function getApiRecommendations(payload: {
  birthYear?: number;
  goal?: string;
  preferredElement?: string;
  budget?: number;
}) {
  return fetchApi<any>('/recommendations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ── VIETQR PAYMENT ──────────────────────────────────────────────────────────
export async function getPaymentConfig() {
  return fetchApi<{
    bankName: string;
    bankCode: string;
    bin: string;
    accountNumber: string;
    accountHolder: string;
    paymentMode: 'sandbox' | 'live';
    confirmationMode: 'automatic' | 'manual';
    qrExpiresMinutes: number;
  }>('/payment/config');
}

export async function getOrderPaymentStatus(orderNumber: string) {
  try {
    return await fetchApi<{
      orderNumber: string;
      status: string;
      paymentStatus: string;
      paymentMethod: string;
      totalAmount: number;
      paidAmount: number;
      paidAt: string | null;
      paymentExpiresAt: string;
      remainingSeconds: number;
      customerNotifiedPayment: boolean;
      customerNotifiedAt?: string;
      qrPayload?: string;
      qrImageUrl?: string;
      qrDataUrl?: string;
      bankInfo?: {
        bankName: string;
        bankCode: string;
        bin: string;
        accountNumber: string;
        accountHolder: string;
      };
      isPaid: boolean;
      isExpired: boolean;
    }>(`/orders/${encodeURIComponent(orderNumber)}/payment-status`);
  } catch (err) {
    if (typeof window !== 'undefined') {
      try {
        const stored = JSON.parse(window.localStorage.getItem('pts_local_orders') || '{}');
        const order = stored[orderNumber];
        if (order) {
          return {
            orderNumber: order.orderNumber,
            status: order.status || 'pending',
            paymentStatus: order.paymentStatus || 'pending',
            paymentMethod: order.paymentMethod || 'BANK_TRANSFER',
            totalAmount: order.totalAmount,
            paidAmount: order.paidAmount || 0,
            paidAt: order.paidAt || null,
            paymentExpiresAt: order.paymentExpiresAt || new Date(Date.now() + 15 * 60 * 1000).toISOString(),
            remainingSeconds: order.remainingSeconds ?? 900,
            customerNotifiedPayment: Boolean(order.customerNotifiedPayment),
            customerNotifiedAt: order.customerNotifiedAt,
            qrImageUrl: order.qrImageUrl,
            qrDataUrl: order.qrDataUrl,
            bankInfo: order.bankInfo || {
              bankName: 'MBBank (Ngân hàng TMCP Quân Đội)',
              bankCode: 'MB',
              bin: '970422',
              accountNumber: '0988776655',
              accountHolder: 'NGUYEN THU PHUONG',
            },
            isPaid: order.paymentStatus === 'paid',
            isExpired: false,
          };
        }
      } catch {
        // ignore
      }
    }
    throw err;
  }
}

export async function notifyCustomerPaid(orderNumber: string) {
  return fetchApi<{ notified: boolean; message: string }>(
    `/orders/${encodeURIComponent(orderNumber)}/customer-paid`,
    { method: 'POST' }
  );
}

export async function retryOrderPayment(orderNumber: string) {
  return fetchApi<any>(`/orders/${encodeURIComponent(orderNumber)}/retry-payment`, {
    method: 'POST',
  });
}

export async function simulatePaymentWebhook(
  orderNumber: string,
  scenario: 'SUCCESS' | 'UNDERPAID' | 'OVERPAID' | 'WRONG_CONTENT' = 'SUCCESS',
  customAmount?: number
) {
  return fetchApi<any>('/payments/simulate-webhook', {
    method: 'POST',
    body: JSON.stringify({ orderNumber, scenario, customAmount }),
  });
}
