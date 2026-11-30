'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Compass,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Copy,
  Check,
  Share2,
  Download,
  ShoppingBag,
  Briefcase,
  Coins,
  Heart,
  ShieldCheck,
  Users,
  Sun,
  Award,
  ChevronRight,
} from 'lucide-react';
import { ALL_PRODUCTS, getCatalogProducts, Product } from '@/lib/products';
import { formatVND } from '@ptrangsuc/shared-types';
import {
  calculateDetailedFengShui,
  DetailedElementInfo,
  FengShuiElement,
  getLunarYearFromSolar,
  getCanChiFromLunarYear,
  NAP_AM_TABLE,
} from '@/lib/lunar-fengshui';
import { RECIPIENTS, WISHES, RecipientOption, WishOption } from './questions';

export interface ConsultationFlowProps {
  onScrollTo?: (id: string) => void;
  onAddToCart?: (item: any) => void;
  isStandalonePage?: boolean;
}

const QUICK_YEARS = [1996, 1990, 1998, 2000, 1988];

const ELEMENT_STYLES: Record<
  FengShuiElement,
  {
    name: string;
    badgeBg: string;
    textColor: string;
    borderColor: string;
    glowColor: string;
    symbol: string;
    elementVi: string;
  }
> = {
  WOOD: {
    name: 'Mệnh Mộc',
    badgeBg: 'bg-[#1C4D3E]',
    textColor: 'text-[#8FE3BA]',
    borderColor: 'border-[#2E7D5B]',
    glowColor: '#2E7D5B',
    symbol: 'Mộc 🌲',
    elementVi: 'Mộc',
  },
  FIRE: {
    name: 'Mệnh Hỏa',
    badgeBg: 'bg-[#5A1414]',
    textColor: 'text-[#FCA5A5]',
    borderColor: 'border-[#B32B2B]',
    glowColor: '#B32B2B',
    symbol: 'Hỏa 🔥',
    elementVi: 'Hỏa',
  },
  EARTH: {
    name: 'Mệnh Thổ',
    badgeBg: 'bg-[#4A3215]',
    textColor: 'text-[#FDE68A]',
    borderColor: 'border-[#926019]',
    glowColor: '#926019',
    symbol: 'Thổ ⛰️',
    elementVi: 'Thổ',
  },
  METAL: {
    name: 'Mệnh Kim',
    badgeBg: 'bg-[#4A3F28]',
    textColor: 'text-[#FCE7B8]',
    borderColor: 'border-[#B8965A]',
    glowColor: '#B8965A',
    symbol: 'Kim ⚔️',
    elementVi: 'Kim',
  },
  WATER: {
    name: 'Mệnh Thủy',
    badgeBg: 'bg-[#12364A]',
    textColor: 'text-[#93C5FD]',
    borderColor: 'border-[#1D6088]',
    glowColor: '#1D6088',
    symbol: 'Thủy 🌊',
    elementVi: 'Thủy',
  },
};

// Poetic one-liners for personality / energy
const NAP_AM_POETRY: Record<string, string> = {
  'Giản Hạ Thủy': 'Nước dưới khe — Tĩnh tại mà sâu thẳm, linh hoạt chuyển dời, nội lực thâm sâu.',
  'Tuyền Trung Thủy': 'Nước trong suối — Thanh khiết mát lành, lòng dạ bao dung, uyển chuyển chan hòa.',
  'Đại Khê Thủy': 'Nước khe lớn — Sóng cuộn dạt dào, tầm nhìn khoáng đạt, biến hóa khôn lường.',
  'Trường Lưu Thủy': 'Nước sông dài — Bền bỉ vươn xa, ý chí kiên định, chảy mãi về biển lớn.',
  'Thiên Hà Thủy': 'Nước mưa trời — Tưới mát muôn loài, tâm hồn rộng lượng, tỏa phúc lành nhân gian.',
  'Đại Hải Thủy': 'Nước biển lớn — Mênh mông vô tận, khí phách anh hùng, dung chứa vạn vật.',
  'Lộ Bàng Thổ': 'Đất ven đường — Vững vàng chở che, kiên định trọng tín, điểm tựa bình yên.',
  'Thành Đầu Thổ': 'Đất trên thành — Kiên cố chở che, trung kiên cương trực, phong thái uy nghiêm.',
  'Ốc Thượng Thổ': 'Đất trên mái — Tránh mưa che nắng, chu đáo chở che, ấm áp gia đình.',
  'Bích Thượng Thổ': 'Đất trên tường — Vững chắc vuông tròn, giữ trọn phép tắc, hậu thuẫn an tâm.',
  'Đại Trạch Thổ': 'Đất đầm lầy — Màu mỡ sinh sôi, độ lượng bao dung, vượng khí hanh thông.',
  'Sa Trung Thổ': 'Đất pha cát — Tự do phóng khoáng, biến hóa tùy duyên, tĩnh tại an nhiên.',
  'Hải Trung Kim': 'Vàng trong biển — Viên ngọc ẩn mình, trí tuệ kín đáo, càng rèn càng sáng.',
  'Kiếm Phong Kim': 'Vàng mũi kiếm — Sắc bén cương nghị, tiên phong quyết đoán, bách chiến bách thắng.',
  'Bạch Lạp Kim': 'Vàng sáp ong — Thuần khiết tinh khôi, sáng tạo tinh tế, tâm tính lương thiện.',
  'Sa Trung Kim': 'Vàng trong cát — Kiên nhẫn tôi luyện, thành tựu vững bền, cốt cách thanh tao.',
  'Kim Bạch Kim': 'Vàng nén nguyên chất — Quyền quý tối thượng, khẳng định vị thế, rực rỡ vàng son.',
  'Thoa Xuyến Kim': 'Vàng trang sức — Đẹp đẽ kiêu sa, cuốn hút trang nhã, điểm xuyết thanh xuân.',
  'Đại Lâm Mộc': 'Gỗ rừng già — Vươn cao che chở, sinh khí dồi dào, vững chãi trước bão giông.',
  'Dương Liễu Mộc': 'Gỗ cây dương — Dẻo dai mềm mại, thích nghi khéo léo, tình cảm ấm áp.',
  'Tùng Bách Mộc': 'Gỗ tùng bách — Bất khuất hiên ngang, chịu đựng sương giá, khí tiết trượng phu.',
  'Bình Địa Mộc': 'Gỗ đồng bằng — Ôn hòa nhân hậu, sum suê tài lộc, dễ gần mến thương.',
  'Tang Đố Mộc': 'Gỗ cây dâu — Biến hóa tài tình, chăm chỉ cần lao, kết trái ngọt lành.',
  'Thạch Lựu Mộc': 'Gỗ cây lựu — Quả đỏ sum vầy, con cháu đề huề, sức sống mãnh liệt.',
  'Lư Trung Hỏa': 'Lửa trong lò — Nhiệt huyết rực cháy, bền bỉ kiên gan, sưởi ấm lòng người.',
  'Sơn Đầu Hỏa': 'Lửa đầu núi — Tỏa sáng từ xa, tài năng xuất chúng, danh tiếng vang xa.',
  'Tích Lịch Hỏa': 'Lửa sấm sét — Thần tốc uy dũng, quyết định sắc bén, đổi mới thần kỳ.',
  'Sơn Hạ Hỏa': 'Lửa chân núi — Khiêm nhường ấm áp, ẩn giấu thực tài, hậu vận vinh hoa.',
  'Phúc Đăng Hỏa': 'Lửa đèn dầu — Soi đường dẫn lối, thắp sáng trí tuệ, ấm cúng bình yên.',
  'Thiên Thượng Hỏa': 'Lửa trên trời — Ánh nắng chói chang, công minh chính trực, chiếu rọi nhân gian.',
};

export function ConsultationFlow({ onScrollTo, onAddToCart, isStandalonePage = true }: ConsultationFlowProps) {
  // Step navigation: 1 (Year) -> 2 (Wish) -> 3 (Recipient) -> 'revealing' -> 'result'
  const [step, setStep] = useState<1 | 2 | 3 | 'revealing' | 'result'>(1);
  const [birthYear, setBirthYear] = useState<number>(1996);
  const [useExactDate, setUseExactDate] = useState<boolean>(false);
  const [birthDate, setBirthDate] = useState<string>('1996-07-15');
  const [wish, setWish] = useState<WishOption>('career');
  const [recipient, setRecipient] = useState<RecipientOption>('self');
  const [catalogProducts, setCatalogProducts] = useState<Product[]>(ALL_PRODUCTS);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [result, setResult] = useState<DetailedElementInfo | null>(null);
  const [sessionId, setSessionId] = useState<string>('');
  const [copiedVoucher, setCopiedVoucher] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [isDownloadingCard, setIsDownloadingCard] = useState<boolean>(false);

  // Animation state
  const [animatingElement, setAnimatingElement] = useState<FengShuiElement>('WOOD');
  const animationTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize session & check localStorage cache
  useEffect(() => {
    let active = true;
    getCatalogProducts()
      .then((products) => {
        if (active) setCatalogProducts(products);
      })
      .catch((error) => {
        console.error('Không thể cập nhật sản phẩm gợi ý trong tư vấn bản mệnh:', error);
        if (active) setCatalogProducts([]);
      });

    const sid = 'sess-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    setSessionId(sid);

    try {
      const cached = localStorage.getItem('pts_last_menh');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.result && parsed.birthYear) {
          setBirthYear(parsed.birthYear);
          if (parsed.birthDate) {
            setBirthDate(parsed.birthDate);
            setUseExactDate(true);
          }
          if (parsed.wish) setWish(parsed.wish);
          if (parsed.recipient) setRecipient(parsed.recipient);
          setResult(parsed.result);
          setStep('result');
        }
      }
    } catch {}

    return () => {
      active = false;
    };
  }, []);

  // Compute live preview chip for step 1
  const livePreview = useMemo(() => {
    const y = birthYear;
    if (isNaN(y) || y < 1930 || y > 2030) return null;

    let dateStr = `${y}-07-01`;
    if (useExactDate && birthDate) {
      dateStr = birthDate;
    }
    try {
      const info = calculateDetailedFengShui(dateStr);
      return {
        canChi: info.canChi,
        element: info.element,
        elementName: ELEMENT_STYLES[info.element].name,
        napAm: info.napAm,
      };
    } catch {
      return null;
    }
  }, [birthYear, useExactDate, birthDate]);

  // Log analytics helper
  const logAnalytics = (payload: any) => {
    try {
      fetch('/api/analytics/consultations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          element: result?.element || livePreview?.element,
          wish,
          ...payload,
        }),
      }).then((response) => {
        if (!response.ok) console.error(`Dịch vụ ghi nhận tư vấn trả về mã ${response.status}.`);
      }).catch((error) => {
        console.error('Không thể ghi nhận tiến độ tư vấn bản mệnh:', error);
      });
    } catch (error) {
      console.error('Không thể gửi dữ liệu tư vấn bản mệnh:', error);
    }
  };

  // Step 1 Validation & Next
  const handleNextFromStep1 = () => {
    setErrorMsg('');
    const y = Number(birthYear);
    const currentYear = new Date().getFullYear();
    if (isNaN(y) || y < 1930 || y > currentYear) {
      setErrorMsg(`Vui lòng nhập năm sinh từ 1930 đến nay (${currentYear})`);
      return;
    }

    logAnalytics({ completedStep: 1 });
    setStep(2);
  };

  // Step 2 Next
  const handleNextFromStep2 = () => {
    logAnalytics({ completedStep: 2, wish });
    setStep(3);
  };

  // Step 3: Run Reveal Animation & Compute Result
  const handleCalculate = () => {
    const y = Number(birthYear);
    let dateStr = `${y}-07-01`;
    if (useExactDate && birthDate) {
      dateStr = birthDate;
    }

    const calculated = calculateDetailedFengShui(dateStr);
    setResult(calculated);

    // Cache to localStorage
    try {
      localStorage.setItem(
        'pts_last_menh',
        JSON.stringify({
          birthYear: y,
          birthDate: useExactDate ? birthDate : null,
          wish,
          recipient,
          result: calculated,
          timestamp: Date.now(),
        })
      );
    } catch {}

    // Check prefers-reduced-motion
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setStep('result');
      logAnalytics({
        isCompleted: 1,
        completedStep: 3,
        element: calculated.element,
      });
      return;
    }

    setStep('revealing');

    // Cycle through 5 elements for ~1.5 seconds
    const elementCycle: FengShuiElement[] = ['METAL', 'WATER', 'WOOD', 'FIRE', 'EARTH'];
    let idx = 0;
    const interval = setInterval(() => {
      idx = (idx + 1) % elementCycle.length;
      setAnimatingElement(elementCycle[idx]);
    }, 140);

    animationTimerRef.current = setTimeout(() => {
      clearInterval(interval);
      setAnimatingElement(calculated.element);
      setTimeout(() => {
        setStep('result');
        logAnalytics({
          isCompleted: 1,
          completedStep: 3,
          element: calculated.element,
        });
      }, 400);
    }, 1500);
  };

  const handleSkipAnimation = () => {
    if (animationTimerRef.current) clearTimeout(animationTimerRef.current);
    setStep('result');
    if (result) {
      logAnalytics({
        isCompleted: 1,
        completedStep: 3,
        element: result.element,
      });
    }
  };

  // Reset form
  const handleReset = () => {
    setStep(1);
    setErrorMsg('');
  };

  // Top 3 Recommended Products scoring
  const recommendedProducts = useMemo(() => {
    if (!result) return [];

    const userEl = result.element;
    const supportingEl = result.supportingElement;

    // Wish keywords
    const wishKeywords: Record<WishOption, string[]> = {
      career: ['vàng', '18k', 'quyền', 'thăng tiến', 'công sở', 'đính đá', 'rồng', 'ruby'],
      wealth: ['tài lộc', 'hoàng kim', 'citrine', 'vàng', 'thạch anh vàng', 'phú quý'],
      love: ['nhẫn', 'tình duyên', 'ruby', 'hoa như ý', 'đôi', 'tim', 'ngọc trai'],
      peace: ['ngọc bích', 'phỉ thúy', 'bình an', 'thanh tịnh', 'bồ đề', 'gỗ'],
      patron: ['sapphire', 'quý nhân', 'vàng 18k', 'mắt hổ', 'hộ thân'],
      confidence: ['trăng non', 'kim cương', 'sao', 'lộng lẫy', 'bạch kim', 'tỏa sáng'],
    };

    const scored = catalogProducts.map((prod) => {
      let score = 0;
      let reason = '';

      // Element match
      if (prod.element === userEl) {
        score += 45;
        reason = `Đồng hành cùng bản mệnh ${ELEMENT_STYLES[userEl].name}, bồi dưỡng trường khí cát lành.`;
      } else if (prod.element === supportingEl) {
        score += 40;
        reason = `Hành ${ELEMENT_STYLES[supportingEl].elementVi} tương sinh cho ${ELEMENT_STYLES[userEl].elementVi}, chiêu tài đón vượng khí.`;
      } else {
        score += 15;
        reason = `Màu sắc trang nhã, bổ trợ năng lượng cân bằng âm dương.`;
      }

      // Wish alignment
      const text = `${prod.name} ${prod.description} ${prod.material}`.toLowerCase();
      const kwList = wishKeywords[wish] || [];
      const matchedKw = kwList.filter((k) => text.includes(k));
      if (matchedKw.length > 0) {
        score += 25;
        const wishLabel = WISHES.find((w) => w.id === wish)?.label || '';
        reason = `${reason.replace(/\.$/, '')}, tiếp thêm cát khí cho ước nguyện ${wishLabel}.`;
      }

      // Recipient alignment
      if (recipient === 'mother') {
        if (text.includes('ngọc') || text.includes('vàng') || prod.category === 'vongtay') score += 15;
      } else if (recipient === 'lover') {
        if (prod.category === 'nhan' || prod.category === 'daychuyen') score += 15;
      }

      if (prod.isFeatured) score += 5;

      return {
        product: prod,
        score,
        reason,
      };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 3);
  }, [catalogProducts, result, wish, recipient]);

  // Handle Add to cart
  const handleAddToCart = (product: Product) => {
    if (onAddToCart) {
      onAddToCart({
        productId: product.id,
        productName: product.name,
        name: product.name,
        price: product.basePrice,
        unitPrice: product.basePrice,
        quantity: 1,
        imageUrl: product.images?.[0] || '/images/products/placeholder-jewelry.svg',
        material: product.material,
        slug: product.slug,
      });
    }
    logAnalytics({ clickedProductId: product.id });
  };

  // Copy voucher
  const handleCopyVoucher = () => {
    try {
      navigator.clipboard.writeText('FENGSHUI10');
      setCopiedVoucher(true);
      logAnalytics({ voucherCopied: 1 });
      setTimeout(() => setCopiedVoucher(false), 3000);
    } catch {}
  };

  // Share / Copy link
  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/tu-van-ngu-hanh` : '';
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Tra cứu Bản Mệnh Phong Thủy – PTrangSuc`,
          text: `Tôi thuộc ${result?.canChi} (${result?.napAm}), mệnh ${result?.name}. Khám phá bản mệnh của bạn ngay!`,
          url,
        });
        return;
      } catch {}
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {}
  };

  // Generate & Download Canvas Card
  const handleDownloadCard = () => {
    if (!result) return;
    setIsDownloadingCard(true);
    logAnalytics({ cardDownloaded: 1 });

    try {
      const canvas = document.createElement('canvas');
      const width = 1080;
      const height = 1520;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Background gradient
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#2D0E0B');
      bgGrad.addColorStop(0.5, '#1A0806');
      bgGrad.addColorStop(1, '#100504');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Gold Ornate Border
      ctx.strokeStyle = '#D9B672';
      ctx.lineWidth = 4;
      ctx.strokeRect(36, 36, width - 72, height - 72);

      ctx.strokeStyle = '#8A6420';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(48, 48, width - 96, height - 96);

      // Corner Accents
      const drawCorner = (x: number, y: number, angle: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.strokeStyle = '#D9B672';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 40);
        ctx.lineTo(0, 0);
        ctx.lineTo(40, 0);
        ctx.stroke();
        ctx.restore();
      };
      drawCorner(60, 60, 0);
      drawCorner(width - 60, 60, Math.PI / 2);
      drawCorner(width - 60, height - 60, Math.PI);
      drawCorner(60, height - 60, -Math.PI / 2);

      // Brand Title
      ctx.fillStyle = '#D9B672';
      ctx.font = 'bold 36px "Times New Roman", Times, serif';
      ctx.textAlign = 'center';
      ctx.fillText('PTrangSuc · Kim Hoàn Thủ Công', width / 2, 130);

      ctx.fillStyle = '#EBCB8B';
      ctx.font = '600 24px "Times New Roman", Times, serif';
      ctx.letterSpacing = '4px';
      ctx.fillText('THẺ BẢN MỆNH NGŨ HÀNH', width / 2, 180);

      // Element Radiant Halo
      const centerY = 390;
      const glowGrad = ctx.createRadialGradient(width / 2, centerY, 30, width / 2, centerY, 200);
      glowGrad.addColorStop(0, `${ELEMENT_STYLES[result.element].glowColor}99`);
      glowGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(width / 2, centerY, 200, 0, Math.PI * 2);
      ctx.fill();

      // Main Circle
      ctx.beginPath();
      ctx.arc(width / 2, centerY, 110, 0, Math.PI * 2);
      ctx.fillStyle = '#1D0C0A';
      ctx.fill();
      ctx.strokeStyle = '#D9B672';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Element text in circle
      ctx.fillStyle = ELEMENT_STYLES[result.element].textColor.replace('text-[', '').replace(']', '');
      ctx.font = 'bold 52px "Times New Roman", Times, serif';
      ctx.fillText(result.name, width / 2, centerY + 18);

      // Can Chi & Nạp Âm
      ctx.fillStyle = '#FAF4E6';
      ctx.font = 'bold 62px "Times New Roman", Times, serif';
      ctx.fillText(result.canChi, width / 2, 570);

      ctx.fillStyle = '#D9B672';
      ctx.font = 'italic 34px "Times New Roman", Times, serif';
      ctx.fillText(`${result.napAm} (${result.meaning})`, width / 2, 630);

      // Poetic One-Liner Box
      const poetry = NAP_AM_POETRY[result.napAm] || result.explanation;
      ctx.fillStyle = '#341512';
      ctx.fillRect(100, 680, width - 200, 110);
      ctx.strokeStyle = '#8A6420';
      ctx.lineWidth = 1;
      ctx.strokeRect(100, 680, width - 200, 110);

      ctx.fillStyle = '#E8D5B5';
      ctx.font = 'italic 25px "Times New Roman", Times, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`“ ${poetry} ”`, width / 2, 745);

      // Info Grid
      ctx.textAlign = 'left';
      const drawInfoLine = (label: string, val: string, yPos: number) => {
        ctx.fillStyle = '#B8965A';
        ctx.font = 'bold 28px "Times New Roman", Times, serif';
        ctx.fillText(label, 120, yPos);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '28px "Times New Roman", Times, serif';
        ctx.fillText(val, 380, yPos);
      };

      const wishLabel = WISHES.find((w) => w.id === wish)?.label || 'Bình an & vượng khí';
      drawInfoLine('Ý niệm hướng đến:', wishLabel, 860);
      drawInfoLine('Hành tương sinh:', `${result.supportingName} (${result.supportingDesc})`, 920);
      drawInfoLine('Màu sắc may mắn:', result.luckyColors, 980);
      drawInfoLine('Màu sắc cần tránh:', result.avoidColors, 1040);
      drawInfoLine('Đá quý & Kim hoàn:', result.luckyStones, 1100);

      // Voucher Bar
      ctx.fillStyle = '#4A1D1A';
      ctx.fillRect(100, 1170, width - 200, 100);
      ctx.strokeStyle = '#D9B672';
      ctx.lineWidth = 2;
      ctx.strokeRect(100, 1170, width - 200, 100);

      ctx.fillStyle = '#D9B672';
      ctx.font = '26px "Times New Roman", Times, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Đặc quyền thành viên: Giảm 10% trang sức hợp mệnh', width / 2, 1215);
      ctx.font = 'bold 32px monospace';
      ctx.fillStyle = '#FFF8E1';
      ctx.fillText('MÃ: FENGSHUI10', width / 2, 1255);

      // Footer
      ctx.fillStyle = '#9C7A58';
      ctx.font = '22px "Times New Roman", Times, serif';
      ctx.textAlign = 'center';
      ctx.fillText('www.ptrangsuc.vn · Giữ gìn khí chất, bồi đắp bình an', width / 2, 1370);
      ctx.fillText('© PTrangSuc – Tinh hoa kim hoàn Á Đông', width / 2, 1410);

      // Convert to blob and download
      canvas.toBlob((blob) => {
        if (!blob) return;
        const link = document.createElement('a');
        link.download = `The-Ban-Menh-PTrangSuc-${result.canChi.replace(/\s+/g, '-')}.png`;
        link.href = URL.createObjectURL(blob);
        link.click();
        setIsDownloadingCard(false);
      }, 'image/png');
    } catch {
      setIsDownloadingCard(false);
    }
  };

  return (
    <section className="py-14 sm:py-20 bg-[#FAF8F5] border-b border-[#D9B672]/30" id="ai-tu-van">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Card Container */}
        <div className="max-w-4xl mx-auto bg-[#FFFFFF] border border-[#D9B672]/40 shadow-xl overflow-hidden">
          {/* Card Header */}
          <div className="bg-[#3A1512] text-[#FBFAF6] p-6 sm:p-10 border-b border-[#D9B672]/30 text-center relative">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-[#4A1D1A] border border-[#D9B672]/50 text-[#EBCB8B] text-xs uppercase tracking-widest font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#EBCB8B]" />
              <span>TƯ VẤN PHONG THỦY CÁ NHÂN HÓA</span>
            </div>

            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#FBF4E2] leading-tight mb-3">
              Khám phá bản mệnh, tìm món trang sức hợp với bạn
            </h2>

            <p className="text-sm sm:text-base text-[#E0D5C1] font-light max-w-2xl mx-auto leading-relaxed">
              Chỉ mất 15 giây: nhập năm sinh, chọn điều bạn mong muốn, nhận ngay gợi ý trang sức hợp mệnh.
            </p>

            {/* 3 Trust Badges */}
            <div className="mt-6 pt-5 border-t border-[#D9B672]/20 flex items-center justify-center gap-6 sm:gap-12 flex-wrap text-xs sm:text-sm text-[#E0D5C1]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#D9B672]" />
                <span className="font-medium">Miễn phí hoàn toàn</span>
              </div>
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#D9B672]" />
                <span className="font-medium">Chỉ mất 15 giây</span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#D9B672]" />
                <span className="font-medium">Gợi ý riêng cho bạn</span>
              </div>
            </div>

            {/* Step Progress Dots (for steps 1, 2, 3) */}
            {step !== 'revealing' && step !== 'result' && (
              <div className="mt-6 flex items-center justify-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full transition-colors ${
                    step >= 1 ? 'bg-[#D9B672]' : 'bg-[#D9B672]/30'
                  }`}
                />
                <span className="w-8 h-[1px] bg-[#D9B672]/30" />
                <span
                  className={`w-2.5 h-2.5 rounded-full transition-colors ${
                    step >= 2 ? 'bg-[#D9B672]' : 'bg-[#D9B672]/30'
                  }`}
                />
                <span className="w-8 h-[1px] bg-[#D9B672]/30" />
                <span
                  className={`w-2.5 h-2.5 rounded-full transition-colors ${
                    step === 3 ? 'bg-[#D9B672]' : 'bg-[#D9B672]/30'
                  }`}
                />
              </div>
            )}
          </div>

          {/* Card Body */}
          <div className="p-6 sm:p-10">
            {/* ── STEP 1: NĂM SINH & LIVE PREVIEW ────────────────────────── */}
            {step === 1 && (
              <div className="space-y-6 max-w-xl mx-auto">
                <div className="text-center">
                  <span className="text-xs font-semibold text-[#8A6420] uppercase tracking-wider block mb-1">
                    Bước 1 / 3
                  </span>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#3F1713]">
                    Năm sinh của bạn (hoặc người nhận)
                  </h3>
                </div>

                {/* Quick-pick Year Chips */}
                <div>
                  <label className="block text-xs font-semibold text-[#665449] mb-2">
                    Chọn nhanh các năm phổ biến:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_YEARS.map((y) => (
                      <button
                        key={y}
                        type="button"
                        onClick={() => {
                          setBirthYear(y);
                          if (useExactDate) setBirthDate(`${y}-07-15`);
                        }}
                        className={`px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                          birthYear === y
                            ? 'bg-[#3A1512] text-[#F3E5AB] border-[#3A1512]'
                            : 'bg-[#FAF8F5] text-[#3F1713] border-[#CBB892] hover:bg-[#F3ECE0]'
                        }`}
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Year Input */}
                <div>
                  <label htmlFor="fs-year-input" className="block text-xs font-semibold text-[#3F1713] mb-1.5">
                    Nhập năm sinh dương lịch:
                  </label>
                  <input
                    id="fs-year-input"
                    type="number"
                    min={1930}
                    max={new Date().getFullYear()}
                    value={birthYear || ''}
                    onChange={(e) => setBirthYear(parseInt(e.target.value, 10))}
                    placeholder="Ví dụ: 1996"
                    className="w-full border border-[#CBB892] px-4 py-3 bg-[#FAF8F5] text-base text-[#292820] font-medium focus:outline-none focus:border-[#8A6420]"
                  />
                  {errorMsg && (
                    <p className="mt-1.5 text-xs text-red-700 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{errorMsg}</span>
                    </p>
                  )}
                </div>

                {/* Optional Full Birthdate Toggle for Pre-Tết Accuracy */}
                <div className="pt-2 border-t border-[#D9B672]/20">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#665449] font-medium">
                      Nhập ngày sinh chính xác (khuyên dùng nếu sinh tháng 1 hoặc gần Tết):
                    </span>
                    <button
                      type="button"
                      onClick={() => setUseExactDate(!useExactDate)}
                      className="text-xs text-[#8A6420] hover:text-[#5B2420] font-semibold underline ml-2 shrink-0"
                    >
                      {useExactDate ? 'Ẩn ngày cụ thể' : '+ Nhập ngày sinh'}
                    </button>
                  </div>

                  {useExactDate && (
                    <div className="mt-3 p-3 bg-[#FBF7EE] border border-[#D9B672]/40 space-y-2">
                      <label htmlFor="fs-exact-date" className="block text-xs font-semibold text-[#3F1713]">
                        Ngày sinh dương lịch:
                      </label>
                      <input
                        id="fs-exact-date"
                        type="date"
                        value={birthDate}
                        onChange={(e) => {
                          setBirthDate(e.target.value);
                          if (e.target.value) {
                            const y = parseInt(e.target.value.split('-')[0], 10);
                            if (y) setBirthYear(y);
                          }
                        }}
                        className="w-full border border-[#CBB892] px-3 py-2 bg-white text-sm text-[#292820] focus:outline-none focus:border-[#8A6420]"
                      />
                      <p className="text-[11px] text-[#7A6150] italic">
                        💡 Nếu bạn sinh trước Tết âm lịch, hệ thống sẽ tự động tính theo năm âm lịch trước đó để đảm bảo nạp âm và bản mệnh chuẩn xác nhất.
                      </p>
                    </div>
                  )}
                </div>

                {/* Instant Magic Preview Chip */}
                {livePreview && (
                  <div className="p-3.5 bg-[#FAF3E0] border border-[#D9B672]/50 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="w-4 h-4 text-[#8A6420] shrink-0" />
                      <div className="text-xs sm:text-sm text-[#3F1713]">
                        Dự tính: <strong>Năm {livePreview.canChi}</strong> · {livePreview.napAm} ·{' '}
                        <strong className="text-[#8A6420]">{livePreview.elementName}</strong>
                      </div>
                    </div>
                    <span className="text-[10px] text-[#8A6420] font-semibold uppercase tracking-wider hidden sm:inline">
                      Xem ngay ↓
                    </span>
                  </div>
                )}

                {/* Action button */}
                <button
                  type="button"
                  onClick={handleNextFromStep1}
                  className="w-full py-3.5 bg-[#3A1512] hover:bg-[#5B2420] text-[#F3E5AB] font-semibold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <span>Tiếp tục: Chọn điều bạn mong muốn</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* ── STEP 2: ĐIỀU BẠN MONG MUỐN NHẤT ──────────────────────── */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="text-center">
                  <span className="text-xs font-semibold text-[#8A6420] uppercase tracking-wider block mb-1">
                    Bước 2 / 3
                  </span>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#3F1713]">
                    Ý niệm bạn mong muốn bổ trợ năng lượng nhất?
                  </h3>
                  <p className="text-xs sm:text-sm text-[#70584B] mt-1">
                    Mỗi loại đá quý và chất vàng mang trường năng lượng riêng biệt trợ lực cho bạn.
                  </p>
                </div>

                {/* 6 Wish Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {WISHES.map((w) => {
                    const Icon = w.icon;
                    const isSelected = wish === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setWish(w.id)}
                        className={`p-4 text-left border transition-all cursor-pointer relative ${
                          isSelected
                            ? 'bg-[#FAF3E0] border-[#3A1512] ring-2 ring-[#3A1512]/20 shadow-sm'
                            : 'bg-[#FAF8F5] border-[#E2D5BE] hover:bg-[#F5ECE0]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`p-2 rounded-full shrink-0 ${
                              isSelected ? 'bg-[#3A1512] text-[#F3E5AB]' : 'bg-[#EFE4CE] text-[#8A6420]'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-serif text-sm font-bold text-[#3F1713]">
                              {w.label}
                            </h4>
                            <p className="text-xs text-[#70584B] mt-0.5 leading-snug">
                              {w.desc}
                            </p>
                          </div>
                        </div>
                        {isSelected && (
                          <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#8A6420]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Navigation Buttons */}
                <div className="flex items-center justify-between pt-4 border-t border-[#D9B672]/20">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8A6420] hover:text-[#3F1713] transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Quay lại bước 1</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNextFromStep2}
                    className="py-3 px-6 bg-[#3A1512] hover:bg-[#5B2420] text-[#F3E5AB] font-semibold text-xs sm:text-sm transition-colors flex items-center gap-2 shadow-md cursor-pointer"
                  >
                    <span>Tiếp tục: Người nhận trang sức</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP 3: MÓN TRANG SỨC DÀNH CHO AI ──────────────────────── */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="text-center">
                  <span className="text-xs font-semibold text-[#8A6420] uppercase tracking-wider block mb-1">
                    Bước 3 / 3
                  </span>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#3F1713]">
                    Món trang sức này bạn dự định dành cho ai?
                  </h3>
                  <p className="text-xs sm:text-sm text-[#70584B] mt-1">
                    Để gợi ý phom dáng, kích thước và phong cách chế tác phù hợp nhất.
                  </p>
                </div>

                {/* 4 Recipient Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-2xl mx-auto">
                  {RECIPIENTS.map((r) => {
                    const isSelected = recipient === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setRecipient(r.id)}
                        className={`p-4 text-left border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#FAF3E0] border-[#3A1512] ring-2 ring-[#3A1512]/20 shadow-sm'
                            : 'bg-[#FAF8F5] border-[#E2D5BE] hover:bg-[#F5ECE0]'
                        }`}
                      >
                        <h4 className="font-serif text-base font-bold text-[#3F1713]">{r.label}</h4>
                        <p className="text-xs text-[#70584B] mt-1">{r.desc}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Action Button */}
                <div className="max-w-xl mx-auto pt-4 space-y-3">
                  <button
                    type="button"
                    onClick={handleCalculate}
                    className="w-full py-4 bg-[#3A1512] hover:bg-[#5B2420] text-[#F3E5AB] font-serif font-bold text-base sm:text-lg transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer border border-[#D9B672]/60 hover:scale-[1.01]"
                  >
                    <Sparkles className="w-5 h-5 text-[#EBCB8B]" />
                    <span>XEM PHÂN TÍCH BẢN MỆNH & GỢI Ý TRANG SỨC</span>
                  </button>

                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8A6420] hover:text-[#3F1713] transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Quay lại chọn ý niệm</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ── 1.5S GLOWING ANIMATION REVEAL ────────────────────────── */}
            {step === 'revealing' && (
              <div className="py-12 text-center space-y-6">
                <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
                  <div
                    className="absolute inset-0 rounded-full border-4 border-dashed animate-spin"
                    style={{
                      borderColor: ELEMENT_STYLES[animatingElement].glowColor,
                      animationDuration: '2s',
                    }}
                  />
                  <div
                    className="w-24 h-24 rounded-full flex items-center justify-center text-white font-serif font-bold text-lg shadow-2xl transition-all duration-200"
                    style={{
                      backgroundColor: ELEMENT_STYLES[animatingElement].badgeBg.replace('bg-[', '').replace(']', ''),
                      boxShadow: `0 0 25px ${ELEMENT_STYLES[animatingElement].glowColor}`,
                    }}
                  >
                    {ELEMENT_STYLES[animatingElement].elementVi}
                  </div>
                </div>

                <div>
                  <h3 className="font-serif text-xl font-bold text-[#3F1713] animate-pulse">
                    Đang tra cứu Lục Thập Hoa Giáp & Nạp Âm...
                  </h3>
                  <p className="text-xs text-[#70584B] mt-1">
                    Tính toán thiên can, địa chi và trường năng lượng tương sinh ngũ hành.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSkipAnimation}
                  className="text-xs text-[#8A6420] hover:underline"
                >
                  Bỏ qua hiệu ứng →
                </button>
              </div>
            )}

            {/* ── 'WOW' RESULT CARD ────────────────────────────────────── */}
            {step === 'result' && result && (
              <div className="space-y-8 animate-fade-in">
                {/* Result Header Banner */}
                <div className="bg-gradient-to-r from-[#3A1512] via-[#2F110E] to-[#1F0B09] text-[#FBFAF6] p-6 sm:p-8 border border-[#D9B672]/40 relative shadow-md">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2">
                      <div className="inline-flex items-center gap-2 px-3 py-0.5 bg-[#D9B672]/20 border border-[#D9B672]/40 text-[#EBCB8B] text-xs font-semibold uppercase tracking-wider">
                        <span>Bản Mệnh Năm {result.solarYear} (Âm Lịch: {result.lunarYear})</span>
                      </div>
                      <h3 className="font-serif text-3xl sm:text-4xl font-bold text-[#FBF4E2]">
                        {result.canChi} · {result.name}
                      </h3>
                      <p className="text-[#D9B672] text-lg font-serif italic">
                        {result.napAm} ({result.meaning})
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#FAF8F5]/10 hover:bg-[#FAF8F5]/20 text-xs text-[#FAF8F5] border border-[#D9B672]/40 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Tra cứu lại</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleShare}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#D9B672] hover:bg-[#EBCB8B] text-xs font-bold text-[#2A1208] transition-colors"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? 'Đã sao chép link' : 'Chia sẻ'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Poetic quote */}
                  <div className="mt-4 pt-4 border-t border-[#D9B672]/20 text-sm text-[#E0D5C1] italic">
                    “ {NAP_AM_POETRY[result.napAm] || result.explanation} ”
                  </div>
                </div>

                {/* 2-Column: Ngũ Hành Wheel Diagram & Energy Analysis */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* Left: 5-Element Wheel SVG */}
                  <div className="lg:col-span-5 bg-[#FAF8F5] border border-[#D9B672]/30 p-6 text-center space-y-4">
                    <h4 className="font-serif text-base font-bold text-[#3F1713]">
                      Vòng Tròn Tương Sinh Ngũ Hành
                    </h4>
                    <p className="text-xs text-[#70584B]">
                      Mũi tên ngoài: <strong className="text-[#8A6420]">Tương sinh</strong> (trợ lực tốt nhất) · Đường trong: Tương khắc
                    </p>

                    {/* SVG Wheel */}
                    <div className="relative max-w-[280px] mx-auto">
                      <svg viewBox="0 0 300 300" className="w-full h-auto">
                        <defs>
                          <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#D9B672" />
                          </marker>
                        </defs>

                        {/* Outer Circle Ring */}
                        <circle cx="150" cy="150" r="110" fill="none" stroke="#D9B672" strokeWidth="1.5" strokeOpacity="0.4" strokeDasharray="3 4" />

                        {/* Outer Generating Arrows */}
                        {/* Kim (150, 40) -> Thủy (254, 115) -> Mộc (214, 238) -> Hỏa (86, 238) -> Thổ (46, 115) -> Kim */}
                        <path d="M 165 44 A 110 110 0 0 1 245 105" fill="none" stroke="#D9B672" strokeWidth="2" markerEnd="url(#arrow)" />
                        <path d="M 252 130 A 110 110 0 0 1 220 225" fill="none" stroke="#D9B672" strokeWidth="2" markerEnd="url(#arrow)" />
                        <path d="M 200 244 A 110 110 0 0 1 100 244" fill="none" stroke="#D9B672" strokeWidth="2" markerEnd="url(#arrow)" />
                        <path d="M 80 225 A 110 110 0 0 1 48 130" fill="none" stroke="#D9B672" strokeWidth="2" markerEnd="url(#arrow)" />
                        <path d="M 55 105 A 110 110 0 0 1 135 44" fill="none" stroke="#D9B672" strokeWidth="2" markerEnd="url(#arrow)" />

                        {/* Inner Restraining Star Lines */}
                        <line x1="150" y1="40" x2="214" y2="238" stroke="#8A6420" strokeWidth="0.8" strokeDasharray="2 3" opacity="0.3" />
                        <line x1="214" y1="238" x2="46" y2="115" stroke="#8A6420" strokeWidth="0.8" strokeDasharray="2 3" opacity="0.3" />
                        <line x1="46" y1="115" x2="254" y2="115" stroke="#8A6420" strokeWidth="0.8" strokeDasharray="2 3" opacity="0.3" />
                        <line x1="254" y1="115" x2="86" y2="238" stroke="#8A6420" strokeWidth="0.8" strokeDasharray="2 3" opacity="0.3" />
                        <line x1="86" y1="238" x2="150" y2="40" stroke="#8A6420" strokeWidth="0.8" strokeDasharray="2 3" opacity="0.3" />

                        {/* 5 Element Nodes */}
                        {[
                          { key: 'METAL', name: 'Kim', cx: 150, cy: 40, color: '#4A3F28', text: '#FCE7B8' },
                          { key: 'WATER', name: 'Thủy', cx: 254, cy: 115, color: '#12364A', text: '#93C5FD' },
                          { key: 'WOOD', name: 'Mộc', cx: 214, cy: 238, color: '#1C4D3E', text: '#8FE3BA' },
                          { key: 'FIRE', name: 'Hỏa', cx: 86, cy: 238, color: '#5A1414', text: '#FCA5A5' },
                          { key: 'EARTH', name: 'Thổ', cx: 46, cy: 115, color: '#4A3215', text: '#FDE68A' },
                        ].map((node) => {
                          const isSelf = result.element === node.key;
                          const isSupporting = result.supportingElement === node.key;
                          return (
                            <g key={node.key}>
                              {isSelf && (
                                <circle cx={node.cx} cy={node.cy} r="28" fill="#D9B672" fillOpacity="0.3" />
                              )}
                              <circle
                                cx={node.cx}
                                cy={node.cy}
                                r="22"
                                fill={node.color}
                                stroke={isSelf ? '#D9B672' : isSupporting ? '#FDE68A' : '#8A6420'}
                                strokeWidth={isSelf ? 3 : 1.5}
                              />
                              <text
                                x={node.cx}
                                y={node.cy + 5}
                                textAnchor="middle"
                                fill={node.text}
                                fontSize="12"
                                fontWeight="bold"
                                fontFamily="'Times New Roman', serif"
                              >
                                {node.name}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                    <div className="text-xs text-[#5B473B] space-y-1 text-left bg-[#F4EDE0] p-3 border border-[#D9B672]/30">
                      <div>
                        ✨ <strong>Bản mệnh:</strong> {result.name}
                      </div>
                      <div>
                        🌿 <strong>Tương sinh:</strong> {result.supportingName} ({result.supportingDesc})
                      </div>
                      <div>
                        ⚠️ <strong>Tương khắc:</strong> {result.restrainingName}
                      </div>
                    </div>
                  </div>

                  {/* Right: Detailed Personality & Energy Analysis */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="bg-[#FAF8F5] border border-[#D9B672]/30 p-6 space-y-3">
                      <h4 className="font-serif text-lg font-bold text-[#3F1713]">
                        Khí Chất & Năng Lượng Bản Mệnh
                      </h4>
                      <p className="text-sm text-[#554238] leading-relaxed">
                        {result.explanation}
                      </p>

                      <div className="pt-3 border-t border-[#D9B672]/20 space-y-2 text-xs sm:text-sm">
                        <div className="flex items-start gap-2 text-[#3F1713]">
                          <span className="font-bold shrink-0 text-[#8A6420]">● Năng lượng cần bổ trợ:</span>
                          <span>Hành {result.supportingName} tương sinh, giúp nuôi dưỡng nội lực và gia tăng may mắn bền vững.</span>
                        </div>
                        <div className="flex items-start gap-2 text-[#3F1713]">
                          <span className="font-bold shrink-0 text-[#8A6420]">● Màu sắc nên dùng:</span>
                          <span>{result.luckyColors}</span>
                        </div>
                        <div className="flex items-start gap-2 text-[#3F1713]">
                          <span className="font-bold shrink-0 text-red-800">● Màu sắc nên tránh:</span>
                          <span>{result.avoidColors}</span>
                        </div>
                        <div className="flex items-start gap-2 text-[#3F1713]">
                          <span className="font-bold shrink-0 text-[#8A6420]">● Đá quý & kim hoàn hợp:</span>
                          <span>{result.luckyStones} · {result.luckyMaterials}</span>
                        </div>
                      </div>
                    </div>

                    {/* Voucher Hook Box */}
                    <div className="bg-[#FAF3E0] border border-[#D9B672] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#8A6420] block">
                          Đặc quyền tra cứu phong thủy
                        </span>
                        <h5 className="font-serif text-base font-bold text-[#3F1713]">
                          Ưu đãi 10% cho trang sức hợp mệnh của bạn
                        </h5>
                        <p className="text-xs text-[#70584B]">
                          Nhập mã <strong className="font-mono text-[#3F1713]">FENGSHUI10</strong> khi thanh toán giỏ hàng.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleCopyVoucher}
                        className="px-4 py-2 bg-[#3A1512] hover:bg-[#5B2420] text-[#F3E5AB] font-semibold text-xs transition-colors shrink-0 flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        {copiedVoucher ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedVoucher ? 'Đã sao chép mã!' : 'Sao chép mã'}</span>
                      </button>
                    </div>

                    {/* Download Canvas Card Button */}
                    <div className="pt-2 flex items-center justify-between flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleDownloadCard}
                        disabled={isDownloadingCard}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FAF8F5] hover:bg-[#F3ECE0] text-[#3F1713] border border-[#8A6420] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-4 h-4 text-[#8A6420]" />
                        <span>{isDownloadingCard ? 'Đang tạo thẻ...' : 'Tải thẻ bản mệnh phong thủy (PNG)'}</span>
                      </button>

                      <span className="text-[11px] text-[#70584B]">
                        Lưu về máy để xem lại màu sắc & đá quý hợp mệnh bất kỳ lúc nào.
                      </span>
                    </div>
                  </div>
                </div>

                {/* ── TOP 3 RECOMMENDED PRODUCTS ────────────────────────── */}
                <div className="pt-8 border-t border-[#D9B672]/30 space-y-6">
                  <div>
                    <span className="text-xs font-semibold text-[#8A6420] uppercase tracking-wider block mb-1">
                      Gợi Ý Độc Quyền Cho Bạn
                    </span>
                    <h4 className="font-serif text-2xl font-bold text-[#3F1713]">
                      Top 3 món trang sức tương sinh với bản mệnh {result.canChi}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#70584B] mt-1">
                      Được nghệ nhân kim hoàn chọn lọc dựa trên mệnh {result.name}, ý niệm{' '}
                      <strong>{WISHES.find((w) => w.id === wish)?.label}</strong> và đối tượng người đeo.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {recommendedProducts.map(({ product, reason }) => (
                      <div
                        key={product.id}
                        className="bg-[#FFFFFF] border border-[#D9B672]/40 shadow-sm flex flex-col justify-between hover:border-[#8A6420] transition-colors group"
                      >
                        <div>
                          {/* Product Image */}
                          <div className="relative aspect-square overflow-hidden bg-[#FAF8F5] border-b border-[#D9B672]/20">
                            <img
                              src={product.images?.[0] || '/images/products/placeholder-jewelry.svg'}
                              alt={product.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute top-2 left-2 bg-[#3A1512] text-[#F3E5AB] text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border border-[#D9B672]/40">
                              Hợp mệnh {ELEMENT_STYLES[product.element]?.elementVi || product.element}
                            </span>
                          </div>

                          {/* Info */}
                          <div className="p-4 space-y-2">
                            <Link
                              href={`/san-pham/${product.slug}`}
                              className="font-serif text-base font-bold text-[#3F1713] hover:text-[#8A6420] transition-colors line-clamp-2 block"
                            >
                              {product.name}
                            </Link>

                            <div className="font-serif text-lg font-bold text-[#B8860B]">
                              {formatVND(product.basePrice)}
                            </div>

                            <p className="text-xs text-[#5B473B] line-clamp-2 leading-relaxed">
                              {product.material}
                            </p>

                            {/* Personalized Reason Line */}
                            <div className="p-2.5 bg-[#FAF3E0] border border-[#D9B672]/30 text-[11px] text-[#70584B] leading-snug">
                              💡 <strong>Lý do hợp:</strong> {reason}
                            </div>
                          </div>
                        </div>

                        {/* Card CTA */}
                        <div className="p-4 pt-0">
                          <button
                            type="button"
                            onClick={() => handleAddToCart(product)}
                            className="w-full py-2.5 bg-[#4A1512] hover:bg-[#5B2420] text-[#F9E8B2] text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Thêm vào giỏ hàng</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="text-center pt-4">
                    <Link
                      href="/bo-suu-tap"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8A6420] hover:text-[#3F1713] transition-colors hover:underline"
                    >
                      <span>Khám phá thêm các tuyệt tác trong bộ sưu tập</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
