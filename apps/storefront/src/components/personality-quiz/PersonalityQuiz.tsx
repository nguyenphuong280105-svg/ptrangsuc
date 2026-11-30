'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, Download, RotateCcw, Share2, Sparkles } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { AuthModal } from '@/components/AuthModal';
import { ProductCard } from '@/components/ProductCard';
import { ALL_PRODUCTS, getCatalogProducts, type Product } from '@/lib/products';
import { calculateDetailedFengShui, ELEMENT_PROFILES } from '@/lib/lunar-fengshui';
import {
  isCompletePersonalityAnswers,
  normalizeSharedQuizAnswers,
  PERSONALITY_PROFILES,
  scorePersonality,
  type PersonalityAnswers,
} from '@/lib/quiz-scoring';
import { PERSONALITY_QUESTIONS } from './questions';

const ELEMENT_NAMES: Record<string, string> = {
  METAL: 'Kim',
  WOOD: 'Mộc',
  WATER: 'Thủy',
  FIRE: 'Hỏa',
  EARTH: 'Thổ',
};
const STEP_COUNT = PERSONALITY_QUESTIONS.length + 1;
const CURRENT_YEAR = new Date().getFullYear();
const ELEMENT_PRODUCT_TERMS: Record<string, string[]> = {
  METAL: ['trắng', 'bạc', 'thạch anh trắng', 'bạch ngọc', 'ánh kim'],
  WOOD: ['xanh', 'ngọc bích', 'phỉ thúy', 'gỗ'],
  WATER: ['xanh dương', 'xanh lam', 'đen', 'ngọc trai', 'obsidian', 'hắc'],
  FIRE: ['đỏ', 'hồng', 'ruby', 'garnet', 'cam', 'tím'],
  EARTH: ['vàng', 'nâu', 'be', 'thạch anh vàng', 'mắt hổ'],
};

function getQuizSessionId() {
  const key = 'pts_personality_quiz_session';
  try {
    let id = sessionStorage.getItem(key);
    if (!id) {
      id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `quiz-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem(key, id);
    }
    return id;
  } catch {
    return `quiz-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

function shareUrl(answers: PersonalityAnswers) {
  const params = new URLSearchParams({ ketQua: '1' });
  for (const question of PERSONALITY_QUESTIONS) {
    const choice = answers[question.id];
    if (choice) params.set(question.id, choice);
  }
  return `${window.location.origin}/trac-nghiem-phong-thuy?${params.toString()}`;
}

function rankProducts(products: Product[], element: string, answers: PersonalityAnswers) {
  const ranked = products.map((product) => {
    const sameElement = product.element === element;
    const productDetails = [
      product.primaryColor,
      product.stoneType,
      product.material,
      product.name,
    ].filter(Boolean).join(' ').toLocaleLowerCase('vi');
    const colorOrStoneMatch = ELEMENT_PRODUCT_TERMS[element]?.some((term) =>
      productDetails.includes(term),
    ) ?? false;
    const score = (sameElement ? 5 : 0) + (colorOrStoneMatch ? 2 : 0);
    const reason = sameElement && colorOrStoneMatch
      ? `Màu sắc hoặc chất đá gợi nhắc hành ${ELEMENT_NAMES[element]}, đồng điệu với năng lượng nổi bật của bạn.`
      : sameElement
        ? `Sản phẩm được xếp theo hành ${ELEMENT_NAMES[element]}, năng lượng nổi bật từ câu trả lời của bạn.`
        : colorOrStoneMatch
          ? `Sắc màu hoặc chất đá phù hợp bảng màu gợi ý cho hành ${ELEMENT_NAMES[element]}.`
          : `Một lựa chọn khác để bạn tham khảo cùng phong cách và bảng màu của mình.`;
    return { product, score, reason };
  });
  return ranked
    .sort((a, b) => b.score - a.score || a.product.basePrice - b.product.basePrice)
    .slice(0, 6);
}

export function PersonalityQuiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<PersonalityAnswers>({});
  const [resultReady, setResultReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>(ALL_PRODUCTS);
  const [sharedView, setSharedView] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    getCatalogProducts()
      .then((products) => {
        if (active) setCatalogProducts(products);
      })
      .catch((error) => {
        console.error('Không thể cập nhật sản phẩm gợi ý trong trắc nghiệm:', error);
        if (active) setCatalogProducts([]);
      });

    try {
      const savedUser = localStorage.getItem('pts_user');
      const savedCart = localStorage.getItem('pts_cart');
      if (savedUser) setCurrentUser(JSON.parse(savedUser));
      if (savedCart) setCartItems(JSON.parse(savedCart));
    } catch (error) {
      console.error('Không thể tải thông tin phiên mua sắm:', error);
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('ketQua') === '1') {
      const sharedAnswers = normalizeSharedQuizAnswers(params);
      if (sharedAnswers) {
        setAnswers(sharedAnswers);
        setResultReady(true);
        setSharedView(true);
      }
    }
    return () => {
      active = false;
    };
  }, []);

  const result = useMemo(
    () => (isCompletePersonalityAnswers(answers) ? scorePersonality(answers) : null),
    [answers],
  );
  const recommendations = useMemo(
    () => (result ? rankProducts(catalogProducts, result.element, answers) : []),
    [catalogProducts, result, answers],
  );

  const saveCart = (items: any[]) => {
    setCartItems(items);
    try {
      localStorage.setItem('pts_cart', JSON.stringify(items));
    } catch (error) {
      console.error('Không thể lưu giỏ hàng:', error);
    }
  };

  const handleAddToCart = (item: any) => {
    const existing = cartItems.find((cartItem) =>
      cartItem.productId === item.productId || cartItem.id === item.productId,
    );
    const updated = existing
      ? cartItems.map((cartItem) =>
          cartItem.productId === item.productId || cartItem.id === item.productId
            ? { ...cartItem, quantity: (Number(cartItem.quantity) || 1) + item.quantity }
            : cartItem,
        )
      : [...cartItems, { ...item, id: item.productId || `quiz-${Date.now()}` }];
    saveCart(updated);
    setIsCartOpen(true);
  };

  const handleAuthSuccess = (user: any) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('pts_user', JSON.stringify(user));
    } catch (error) {
      console.error('Không thể lưu phiên khách hàng:', error);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('pts_user');
    } catch (error) {
      console.error('Không thể xóa phiên khách hàng:', error);
    }
  };

  const trackProgress = async (completedQuestions: number, completed = false) => {
    try {
      const response = await fetch('/api/analytics/personality-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          sessionId: getQuizSessionId(),
          completedQuestions,
          isCompleted: completed,
          persona: completed ? result?.element : undefined,
          recommendedProducts: completed ? recommendations.map(({ product }) => product.id) : undefined,
        }),
        keepalive: true,
      });
      if (!response.ok) {
        console.error(`Dịch vụ ghi nhận tiến độ trả về mã ${response.status}.`);
      }
    } catch (error) {
      console.error('Không thể ghi nhận tiến độ trắc nghiệm:', error);
    }
  };

  const finishQuiz = () => {
    if (!isCompletePersonalityAnswers(answers)) return;
    setResultReady(true);
    setSharedView(false);
    const url = shareUrl(answers);
    window.history.replaceState(null, '', url);
    void trackProgress(PERSONALITY_QUESTIONS.length, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetQuiz = () => {
    setStep(0);
    setAnswers({});
    setResultReady(false);
    setSharedView(false);
    window.history.replaceState(null, '', '/trac-nghiem-phong-thuy');
  };

  const handleShare = async () => {
    if (!isCompletePersonalityAnswers(answers) || !result) return;
    const url = shareUrl(answers);
    const title = `Kết quả của tôi: ${result.persona.name}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: result.persona.description, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') {
        console.error('Không thể chia sẻ kết quả:', error);
      }
    }
  };

  const handleDownload = () => {
    if (!result) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 800;
    const context = canvas.getContext('2d');
    if (!context) {
      console.error('Trình duyệt không hỗ trợ tạo thẻ kết quả.');
      return;
    }
    const background = context.createLinearGradient(0, 0, 1200, 800);
    background.addColorStop(0, '#351511');
    background.addColorStop(1, '#70452D');
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = '#D9B672';
    context.lineWidth = 3;
    context.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);
    context.textAlign = 'center';
    context.fillStyle = '#EBCB8B';
    context.font = '32px "Times New Roman"';
    context.fillText('TRẮC NGHIỆM PHONG THỦY', 600, 145);
    context.fillStyle = '#FFF8E8';
    context.font = 'bold 62px "Times New Roman"';
    context.fillText(result.persona.name, 600, 270);
    context.fillStyle = '#F1E6D0';
    context.font = '30px "Times New Roman"';
    context.fillText(`Năng lượng nổi bật: hành ${ELEMENT_NAMES[result.element]}`, 600, 350);
    context.fillText(`Năng lượng phụ: hành ${ELEMENT_NAMES[result.secondaryElement]}`, 600, 405);
    context.font = '25px "Times New Roman"';
    context.fillText('Phong thủy mang tính tham khảo; hãy chọn món trang sức bạn yêu thích.', 600, 690);
    canvas.toBlob((blob) => {
      if (!blob) {
        console.error('Không thể tạo ảnh thẻ kết quả.');
        return;
      }
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = 'the-ket-qua-trac-nghiem.png';
      link.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  const cartCount = cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);

  return (
    <div className="times-new-roman flex min-h-screen flex-col bg-[#F3F0E8] text-[#292820]">
      <Header
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      <section className="border-b border-[#D9B672]/40 bg-gradient-to-b from-[#3A1512] to-[#1F0B09] px-4 py-10 text-[#FBFAF6] sm:py-14">
        <div className="mx-auto max-w-5xl">
          <nav aria-label="Đường dẫn" className="mb-6 flex flex-wrap items-center gap-2 text-base text-[#D9B672]">
            <Link href="/" className="hover:underline">Trang chủ</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page" className="text-[#FBFAF6]">Trắc nghiệm phong thủy</span>
          </nav>
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-[#EBCB8B]">
            <Sparkles className="h-4 w-4" /> Khám phá phong cách và năng lượng riêng
          </p>
          <h1 className="font-serif text-3xl font-bold leading-tight text-[#FBF4E2] sm:text-5xl">
            Trắc nghiệm phong thủy
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-[#E0D5C1]">
            Trả lời những tình huống gần gũi về nhịp sống, tâm trạng và gu trang sức để khám phá một phong cách dành riêng cho bạn.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {resultReady && result ? (
          <section aria-live="polite" className="space-y-8">
            <div className="border border-[#D9B672]/60 bg-[#FAF8F3] p-5 shadow-sm sm:p-9">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#8A6420]">
                Năng lượng nổi bật · Hành {ELEMENT_NAMES[result.element]}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold text-[#3F1713] sm:text-5xl">{result.persona.name}</h2>
              <p className="mt-4 max-w-4xl text-lg leading-relaxed text-[#554238]">{result.persona.description}</p>

              <div className="mt-7 grid gap-5 md:grid-cols-2">
                <div className="border border-[#D9B672]/40 bg-white p-5">
                  <h3 className="font-serif text-xl font-bold text-[#3F1713]">Điểm mạnh của bạn</h3>
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-lg text-[#554238]">
                    {result.persona.strengths.map((strength) => <li key={strength}>{strength}</li>)}
                  </ul>
                </div>
                <div className="border border-[#D9B672]/40 bg-white p-5">
                  <h3 className="font-serif text-xl font-bold text-[#3F1713]">Năng lượng nên bồi đắp</h3>
                  <p className="mt-3 text-lg leading-relaxed text-[#554238]">{result.persona.nurture}</p>
                </div>
                <div className="border border-[#D9B672]/40 bg-white p-5">
                  <h3 className="font-serif text-xl font-bold text-[#3F1713]">Bảng màu gợi ý</h3>
                  <p className="mt-3 text-lg text-[#554238]">{result.persona.palette.join(' · ')}</p>
                </div>
                <div className="border border-[#D9B672]/40 bg-white p-5">
                  <h3 className="font-serif text-xl font-bold text-[#3F1713]">Phong cách và chất liệu</h3>
                  <p className="mt-3 text-lg leading-relaxed text-[#554238]">{result.persona.jewelryStyle}</p>
                  <p className="mt-2 text-base text-[#70584B]">{result.persona.materials.join(' · ')}</p>
                </div>
              </div>
              <div className="mt-5 border border-[#D9B672]/50 bg-[#FAF3E0] p-5">
                <h3 className="font-serif text-xl font-bold text-[#3F1713]">
                  Năng lượng phụ · Hành {ELEMENT_NAMES[result.secondaryElement]}
                </h3>
                <p className="mt-2 text-lg text-[#554238]">{result.secondaryPersona.name}</p>
                <p className="mt-1 text-base leading-relaxed text-[#70584B]">{result.secondaryPersona.jewelryStyle}</p>
              </div>

              {Number.isInteger(answers.birthYear) && answers.birthYear! >= 1930 && answers.birthYear! <= CURRENT_YEAR && (
                <BirthElementSummary
                  birthYear={answers.birthYear!}
                  personaElement={result.element}
                />
              )}

              <div className="mt-7 flex flex-wrap gap-3">
                <button type="button" onClick={resetQuiz} className="inline-flex min-h-11 items-center gap-2 border border-[#5B2420] px-4 text-base font-semibold text-[#3F1713] hover:bg-[#F3E6C4]">
                  <RotateCcw className="h-4 w-4" /> Làm lại trắc nghiệm
                </button>
                <button type="button" onClick={() => void handleShare()} className="inline-flex min-h-11 items-center gap-2 bg-[#3A1512] px-4 text-base font-semibold text-[#F3E5AB] hover:bg-[#5B2420]">
                  <Share2 className="h-4 w-4" /> {copied ? 'Đã sao chép liên kết' : 'Chia sẻ kết quả'}
                </button>
                <button type="button" onClick={handleDownload} className="inline-flex min-h-11 items-center gap-2 border border-[#8A6420] px-4 text-base font-semibold text-[#3F1713] hover:bg-[#FAF3E0]">
                  <Download className="h-4 w-4" /> Tải thẻ kết quả
                </button>
              </div>
              {sharedView && <p className="mt-3 text-base text-[#70584B]">Bạn đang xem kết quả được chia sẻ. Năm sinh không được đưa vào liên kết.</p>}
            </div>

            <section aria-labelledby="recommended-products-title">
              <div className="mb-5">
                <h2 id="recommended-products-title" className="font-serif text-2xl font-bold text-[#3F1713] sm:text-3xl">
                  Sáu món trang sức có thể hợp với bạn
                </h2>
                <p className="mt-2 text-lg text-[#70584B]">Mỗi gợi ý có lý do và giá niêm yết để bạn dễ tham khảo.</p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {recommendations.map(({ product, reason }) => (
                  <ProductCard key={product.id} product={product} reason={reason} onAddToCart={handleAddToCart} />
                ))}
              </div>
            </section>

            <p className="border-l-4 border-[#D9B672] bg-[#FAF3E0] px-4 py-3 text-base text-[#5B473B]">
              Phong thủy mang tính tham khảo, hãy chọn món trang sức bạn yêu thích và thoải mái khi đeo.
            </p>
          </section>
        ) : (
          <section className="mx-auto max-w-3xl border border-[#D9B672]/60 bg-[#FAF8F3] p-5 shadow-sm sm:p-9">
            <div
              className="mb-7"
              role="progressbar"
              aria-label="Tiến độ trắc nghiệm"
              aria-valuemin={1}
              aria-valuemax={STEP_COUNT}
              aria-valuenow={Math.min(step + 1, STEP_COUNT)}
            >
              <div className="mb-2 flex items-center justify-between gap-3 text-base font-semibold text-[#5B2420]">
                <span>Bước {step + 1} / {STEP_COUNT}</span>
                <span>{Math.round(((step + 1) / STEP_COUNT) * 100)}%</span>
              </div>
              <div className="h-2 overflow-hidden bg-[#E8DDC9]">
                <div className="h-full bg-[#8A6420] transition-all" style={{ width: `${((step + 1) / STEP_COUNT) * 100}%` }} />
              </div>
            </div>

            {step < PERSONALITY_QUESTIONS.length ? (
              <>
                <h2 className="font-serif text-2xl font-bold leading-snug text-[#3F1713] sm:text-3xl">
                  {step + 1}. {PERSONALITY_QUESTIONS[step].prompt}
                </h2>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {PERSONALITY_QUESTIONS[step].choices.map((choice) => {
                    const selected = answers[PERSONALITY_QUESTIONS[step].id] === choice.id;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setAnswers((previous) => ({
                          ...previous,
                          [PERSONALITY_QUESTIONS[step].id]: choice.id,
                        }))}
                        className={`flex min-h-20 items-center gap-4 border p-4 text-left text-lg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A6420] ${
                          selected
                            ? 'border-[#8A6420] bg-[#FAF3E0] text-[#3F1713] ring-1 ring-[#8A6420]'
                            : 'border-[#E2D5BE] bg-white text-[#554238] hover:border-[#8A6420] hover:bg-[#FBF7EF]'
                        }`}
                      >
                        <span aria-hidden="true" className="text-2xl">{choice.icon}</span>
                        <span className="flex-1">{choice.label}</span>
                        {selected && <Check aria-hidden="true" className="h-5 w-5 shrink-0 text-[#8A6420]" />}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#8A6420]">Câu 10 · Không bắt buộc</p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-[#3F1713] sm:text-3xl">
                  Năm sinh của bạn để bổ sung phần “Hợp với bản mệnh của bạn”
                </h2>
                <p className="mt-2 text-lg leading-relaxed text-[#70584B]">
                  Năm sinh chỉ bổ sung phần tra cứu bản mệnh riêng; không làm thay đổi kiểu tính cách được chấm từ các câu trả lời.
                </p>
                <label htmlFor="quiz-birth-year" className="mt-6 block text-lg font-semibold text-[#3F1713]">Năm sinh (không bắt buộc)</label>
                <input
                  id="quiz-birth-year"
                  type="number"
                  inputMode="numeric"
                  min={1930}
                  max={CURRENT_YEAR}
                  step={1}
                  value={answers.birthYear ?? ''}
                  onChange={(event) => {
                    const value = event.target.value;
                    setAnswers((previous) => ({
                      ...previous,
                      birthYear: value ? Number(value) : undefined,
                    }));
                  }}
                  placeholder="Ví dụ: 1995"
                  className="mt-2 min-h-12 w-full max-w-xs border border-[#D9C9AC] bg-white px-3 text-lg text-[#3F1713] outline-none focus:border-[#8A6420] focus:ring-1 focus:ring-[#8A6420]"
                />
              </>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8DDC9] pt-5">
              <button
                type="button"
                onClick={() => setStep((previous) => Math.max(0, previous - 1))}
                disabled={step === 0}
                className="inline-flex min-h-11 items-center gap-2 border border-[#D9C9AC] px-4 text-base font-semibold text-[#5B2420] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" /> Quay lại
              </button>
              {step < PERSONALITY_QUESTIONS.length ? (
                <button
                  type="button"
                  disabled={!answers[PERSONALITY_QUESTIONS[step].id]}
                  onClick={() => {
                    const completedQuestions = step + 1;
                    setStep((previous) => previous + 1);
                    void trackProgress(completedQuestions);
                  }}
                  className="inline-flex min-h-11 items-center gap-2 bg-[#3A1512] px-5 text-base font-semibold text-[#F3E5AB] hover:bg-[#5B2420] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Tiếp theo <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!isCompletePersonalityAnswers(answers) || (answers.birthYear !== undefined && (!Number.isInteger(answers.birthYear) || answers.birthYear < 1930 || answers.birthYear > CURRENT_YEAR))}
                  onClick={finishQuiz}
                  className="inline-flex min-h-11 items-center gap-2 bg-[#3A1512] px-5 text-base font-semibold text-[#F3E5AB] hover:bg-[#5B2420] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Xem kết quả <Sparkles className="h-4 w-4" />
                </button>
              )}
            </div>
          </section>
        )}
        <div className="mx-auto mt-8 max-w-3xl text-center">
          <Link href="/tu-van-ngu-hanh" className="inline-flex min-h-11 items-center text-lg font-semibold text-[#5B2420] underline underline-offset-4">
            Muốn biết bản mệnh chính xác? Xem Tư vấn bản mệnh →
          </Link>
        </div>
      </main>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={(id, delta) => saveCart(cartItems.map((item) =>
          item.productId === id || item.id === id
            ? { ...item, quantity: Math.max(0, (Number(item.quantity) || 1) + delta) }
            : item,
        ).filter((item) => item.quantity > 0))}
        onRemoveItem={(id) => saveCart(cartItems.filter((item) => item.productId !== id && item.id !== id))}
        onClearCart={() => saveCart([])}
      />
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} onSuccess={handleAuthSuccess} />
      <Footer />
    </div>
  );
}

function BirthElementSummary({ birthYear, personaElement }: { birthYear: number; personaElement: string }) {
  const exactBirth = calculateDetailedFengShui(`${birthYear}-07-01`);
  const elementName = ELEMENT_NAMES[exactBirth.element];
  const differs = exactBirth.element !== personaElement;
  return (
    <div className="mt-5 border border-[#D9B672]/50 bg-[#FAF3E0] p-5">
      <h3 className="font-serif text-xl font-bold text-[#3F1713]">Hợp với bản mệnh của bạn</h3>
      <p className="mt-2 text-lg leading-relaxed text-[#554238]">
        Năm {birthYear} có can chi {exactBirth.canChi}, nạp âm {exactBirth.napAm}; bản mệnh theo năm sinh là hành {elementName}.
      </p>
      {differs && (
        <p className="mt-2 text-base leading-relaxed text-[#70584B]">
          Kiểu tính cách “{PERSONALITY_PROFILES[personaElement as keyof typeof PERSONALITY_PROFILES].name}” được suy ra từ thói quen và sở thích trong trắc nghiệm; bản mệnh {elementName} được tra riêng theo năm sinh. Hai nội dung trả lời hai câu hỏi khác nhau nên có thể không trùng nhau.
        </p>
      )}
      <p className="mt-2 text-base text-[#70584B]">
        Gợi ý theo bản mệnh: {ELEMENT_PROFILES[exactBirth.element].supportingName} tương sinh với hành {elementName}.
      </p>
    </div>
  );
}
