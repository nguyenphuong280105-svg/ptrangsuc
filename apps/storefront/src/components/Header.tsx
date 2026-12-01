'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShoppingBag, Search, Menu, X, Sparkles, Compass,
  User, LogOut, LogIn, UserPlus, ChevronDown,
} from 'lucide-react';

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
  currentUser: any | null;
  onOpenAuth: () => void;
  onLogout: () => void;
}

interface UtilityDropdownProps {
  label: string;
  icon: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  align?: 'left' | 'center' | 'right';
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { label: 'Nhẫn', href: '/nhan' },
  { label: 'Dây chuyền', href: '/daychuyen' },
  { label: 'Vòng tay', href: '/vongtay' },
  { label: 'Bông tai', href: '/bongtai' },
  { label: 'Bộ sưu tập', href: '/bo-suu-tap' },
  { label: 'Tra mã vận đơn', href: '/don-hang' },
];

const ELEMENTS = [
  { label: 'Kim', slug: 'kim' },
  { label: 'Mộc', slug: 'moc' },
  { label: 'Thủy', slug: 'thuy' },
  { label: 'Hỏa', slug: 'hoa' },
  { label: 'Thổ', slug: 'tho' },
];

function UtilityDropdown({
  label,
  icon,
  open,
  onOpenChange,
  align = 'center',
  children,
}: UtilityDropdownProps) {
  const popupId = useId();
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerType = useRef<string | null>(null);
  const skipFocusOpen = useRef(false);

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };

  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => onOpenChange(false), 120);
  };

  const alignment = align === 'left'
    ? 'left-0'
    : align === 'right'
      ? 'right-0'
      : 'left-1/2 -translate-x-1/2';

  return (
    <div
      className="group relative shrink-0"
      onMouseEnter={() => { cancelClose(); onOpenChange(true); }}
      onMouseLeave={scheduleClose}
      onFocus={() => {
        if (skipFocusOpen.current) {
          skipFocusOpen.current = false;
          return;
        }
        if (!pointerType.current) onOpenChange(true);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) scheduleClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          cancelClose();
          onOpenChange(false);
          const trigger = event.currentTarget.querySelector('button') as HTMLButtonElement | null;
          if (trigger && document.activeElement !== trigger) {
            skipFocusOpen.current = true;
            trigger.focus();
          }
        }
      }}
    >
      <button
        type="button"
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={popupId}
        aria-describedby={open ? undefined : `${popupId}-tooltip`}
        onPointerDown={(event) => { pointerType.current = event.pointerType; }}
        onClick={() => {
          if (pointerType.current === 'touch') onOpenChange(!open);
          else if (!open) onOpenChange(true);
          pointerType.current = null;
        }}
        className="flex h-11 w-11 shrink-0 items-center justify-center text-[#EBCB8B] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9B672]"
      >
        {icon}
      </button>
      <span
        id={`${popupId}-tooltip`}
        role="tooltip"
        className={`pointer-events-none absolute left-1/2 top-full z-[60] mt-1 -translate-x-1/2 whitespace-nowrap border border-[#D9B672]/40 bg-[#2E100D] px-2.5 py-1 text-[13px] text-[#F1E6D0] shadow-lg transition-opacity ${
          open ? 'hidden' : 'invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100'
        }`}
      >
        {label}
      </span>
      <div
        id={popupId}
        role="group"
        aria-hidden={!open}
        inert={!open}
        className={`absolute top-full z-50 w-80 pt-2 transition-[opacity,transform] duration-200 ease-out ${alignment} ${
          open
            ? 'visible translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-2 opacity-0'
        }`}
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
      >
        <div className="relative border border-[#D9B672]/60 bg-[#3A1512] p-5 text-[#F1E6D0] shadow-xl">
          <span
            className={`absolute -top-1.5 h-3 w-3 rotate-45 border-l border-t border-[#D9B672]/60 bg-[#3A1512] ${
              align === 'right' ? 'right-4' : align === 'left' ? 'left-4' : 'left-1/2 -translate-x-1/2'
            }`}
          />
          {children}
        </div>
      </div>
    </div>
  );
}

function DesignDropdownContent({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="relative space-y-3.5">
      <div>
        <h2 className="font-serif text-[21px] font-semibold text-[#EBCB8B]">Thiết Kế 3D</h2>
        <p className="mt-1.5 text-[16px] leading-relaxed text-[#D8C6A6]">
          Tự phối vòng và xem trước sản phẩm theo góc 360°
        </p>
      </div>
      <Link
        href="/thiet-ke-3d"
        onClick={onNavigate}
        className="flex min-h-12 items-center justify-center bg-[#D9B672] px-5 text-[16px] font-semibold text-[#3A1512] transition-colors hover:bg-[#EBCB8B]"
      >
        Bắt đầu thiết kế
      </Link>
    </div>
  );
}

function ElementDropdownContent({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="relative space-y-3.5">
      <div>
        <h2 className="font-serif text-[21px] font-semibold text-[#EBCB8B]">Chọn Theo Mệnh</h2>
        <p className="mt-1.5 text-[16px] leading-relaxed text-[#D8C6A6]">
          Gợi ý trang sức hợp bản mệnh của bạn
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {ELEMENTS.map((element) => (
          <Link
            key={element.slug}
            href={`/menh/${element.slug}`}
            onClick={onNavigate}
            className="inline-flex min-h-11 min-w-11 items-center justify-center border border-[#D9B672]/50 px-3 text-[16px] font-medium text-[#F1E6D0] transition-colors hover:border-[#EBCB8B] hover:bg-[#5B2420]"
          >
            {element.label}
          </Link>
        ))}
      </div>
      <Link
        href="/tu-van-ngu-hanh"
        onClick={onNavigate}
        className="inline-flex min-h-11 items-center text-[16px] text-[#EBCB8B] hover:text-white underline underline-offset-4"
      >
        Tư vấn bản mệnh phong thủy →
      </Link>
      <Link
        href="/trac-nghiem-phong-thuy"
        onClick={onNavigate}
        className="inline-flex min-h-11 items-center text-[16px] text-[#EBCB8B] hover:text-white underline underline-offset-4"
      >
        Trắc nghiệm phong thủy →
      </Link>
    </div>
  );
}

export const Header: React.FC<HeaderProps> = ({
  cartCount,
  onOpenCart,
  currentUser,
  onOpenAuth,
  onLogout,
}) => {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openDropdown, setOpenDropdown] = useState<'design' | 'element' | 'account' | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState<'design' | 'element' | null>(null);
  const [localUser, setLocalUser] = useState<any | null>(null);

  useEffect(() => {
    const syncUser = () => {
      try {
        const raw = localStorage.getItem('pts_user');
        setLocalUser(raw ? JSON.parse(raw) : null);
      } catch {
        setLocalUser(null);
      }
    };
    syncUser();
    window.addEventListener('storage', syncUser);
    window.addEventListener('pts_auth_change', syncUser);
    return () => {
      window.removeEventListener('storage', syncUser);
      window.removeEventListener('pts_auth_change', syncUser);
    };
  }, [pathname]);

  const effectiveUser = currentUser ?? localUser;

  const handleLogoutClick = () => {
    try {
      localStorage.removeItem('pts_user');
    } catch {}
    setLocalUser(null);
    window.dispatchEvent(new Event('pts_auth_change'));
    onLogout();
  };

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (searchQuery.trim()) setSearchOpen(false);
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    setMobileExpanded(null);
  };

  return (
    <>
      {/* 1. Top Promo Banner (15px - 16px) */}
      <div className="bg-[#3A1512] text-[#D8C6A6] text-[10px] sm:text-[15px] md:text-[16px] py-1.5 sm:py-2.5 px-2.5 sm:px-4 text-center tracking-wider font-light border-b border-[#D9B672]/30">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-3">
          <span className="line-clamp-2 sm:line-clamp-1">Giao nhanh toàn quốc · Đổi size miễn phí trong 7 ngày · Vàng 18K, Bạc 925 &amp; Ngọc thật có kiểm định</span>
        </div>
      </div>

      {/* 2. Main Sticky Navigation Bar (Height: 52px mobile, 82px desktop) */}
      <header className="sticky top-0 z-40 border-b border-[#D9B672]/30 bg-[#3A1512] text-[#F1E6D0] shadow-md">
        <div className="mx-auto flex h-[52px] sm:h-[82px] max-w-7xl items-center justify-between gap-1 sm:gap-2 min-[1100px]:gap-4 px-2.5 sm:px-6 lg:px-8">
          
          {/* Zone 1: Logo & Tagline */}
          <Link href="/" className="group flex shrink-0 items-center gap-1.5 sm:gap-3" aria-label="PTrangSuc - Trang chủ">
            <svg className="h-7 w-7 sm:h-10 sm:w-10 min-[1100px]:h-11 min-[1100px]:w-11 shrink-0 transition-transform group-hover:scale-105" viewBox="0 0 42 42" aria-hidden="true">
              <rect x="1.5" y="1.5" width="39" height="39" fill="none" stroke="#D9B672" strokeWidth="1.4" />
              <rect x="5" y="5" width="32" height="32" fill="none" stroke="#D9B672" strokeOpacity=".4" strokeWidth=".8" />
              <path d="M15 12v19" stroke="#EBCB8B" strokeWidth="2.2" strokeLinecap="square" fill="none" />
              <circle cx="23.5" cy="19" r="7.5" fill="none" stroke="#EBCB8B" strokeWidth="2.2" />
              <path d="M23.5 8.2l3 3.4-3 3.4-3-3.4z" fill="#EBCB8B" />
            </svg>
            <span className="flex flex-col leading-none">
              <span className="whitespace-nowrap font-serif text-[17px] sm:text-[27px] min-[1100px]:text-[30px] font-semibold tracking-wide text-[#F1E6D0]">
                PTrangSuc
              </span>
              <span className="mt-1 hidden whitespace-nowrap text-[14px] sm:text-[15px] font-medium tracking-[0.06em] text-[#D9B672] min-[1100px]:block">
                Vàng, bạc và ngọc
              </span>
            </span>
          </Link>

          {/* Zone 2: Category Links (16px, font-medium 500, nowrap, gap 28px-32px, hidden below 1100px) */}
          <nav
            aria-label="Danh mục sản phẩm"
            className="hidden min-[1100px]:flex min-w-0 flex-1 items-center justify-center gap-[28px] min-[1280px]:gap-[32px] text-[16px] font-medium text-[#D8C6A6]"
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap border-b-2 border-transparent px-1 transition-colors hover:border-[#D9B672] hover:text-[#EBCB8B] ${
                  pathname === item.href ? 'border-[#D9B672] text-[#EBCB8B]' : ''
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Zone 3: Utility Icons (24px-26px icons, ~20px even spacing on desktop) */}
          <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-2.5 min-[1100px]:gap-5">
            {/* Search Icon */}
            <button
              type="button"
              onClick={() => setSearchOpen(!searchOpen)}
              className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center text-[#F1E6D0] transition-colors hover:text-[#EBCB8B]"
              aria-label="Tìm kiếm"
              aria-expanded={searchOpen}
            >
              <Search className="h-[20px] w-[20px] sm:h-[25px] sm:w-[25px]" />
            </button>

            {/* 3D Design Icon Dropdown (>= 1100px) */}
            <div className="hidden min-[1100px]:block">
              <UtilityDropdown
                label="Thiết Kế 3D"
                icon={<Compass className="h-[25px] w-[25px]" aria-hidden="true" />}
                open={openDropdown === 'design'}
                onOpenChange={(open) => setOpenDropdown(open ? 'design' : null)}
              >
                <DesignDropdownContent onNavigate={() => setOpenDropdown(null)} />
              </UtilityDropdown>
            </div>

            {/* Chọn Theo Mệnh Icon Dropdown (>= 1100px) */}
            <div className="hidden min-[1100px]:block">
              <UtilityDropdown
                label="Chọn Theo Mệnh"
                icon={<Sparkles className="h-[25px] w-[25px]" aria-hidden="true" />}
                open={openDropdown === 'element'}
                onOpenChange={(open) => setOpenDropdown(open ? 'element' : null)}
              >
                <ElementDropdownContent onNavigate={() => setOpenDropdown(null)} />
              </UtilityDropdown>
            </div>

            {/* Account Dropdown */}
            <UtilityDropdown
              label="Tài khoản"
              icon={<User className="h-[22px] w-[22px] sm:h-[25px] sm:w-[25px]" aria-hidden="true" />}
              open={openDropdown === 'account'}
              onOpenChange={(open) => setOpenDropdown(open ? 'account' : null)}
              align="right"
            >
              {effectiveUser ? (
                <div className="relative -m-5 bg-[#EFE4CE] py-2 text-[#3F1713]">
                  <div className="border-b border-[rgba(63,23,19,0.15)] bg-[#F7EFDF] px-4 py-3">
                    <span className="mb-1 block text-[13px] font-semibold uppercase text-[#8A6420]">Đã đăng nhập</span>
                    <p className="truncate font-serif text-[19px] font-bold">{effectiveUser.fullName || effectiveUser.name || effectiveUser.email}</p>
                    {effectiveUser.email && (
                      <p className="truncate text-[15px] text-[#7B5B46]">{effectiveUser.email}</p>
                    )}
                  </div>
                  <Link
                    href="/don-hang"
                    className="flex min-h-12 items-center gap-2 px-4 text-[16px] font-medium hover:bg-[#E7D8BA]"
                    onClick={() => setOpenDropdown(null)}
                  >
                    <ShoppingBag className="h-4 w-4 text-[#8A6420]" /> Đơn hàng của tôi
                  </Link>
                  <button
                    type="button"
                    onClick={() => { handleLogoutClick(); setOpenDropdown(null); }}
                    className="flex min-h-12 w-full items-center gap-2 border-t border-[rgba(63,23,19,0.15)] px-4 text-left text-[16px] font-medium text-red-700 hover:bg-[#FDEAEA] cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" /> Đăng xuất
                  </button>
                </div>
              ) : (
                <div className="relative -m-5 bg-[#EFE4CE] py-2 text-[#3F1713]">
                  <Link
                    href="/account/login"
                    onClick={() => setOpenDropdown(null)}
                    className="flex min-h-12 w-full items-center gap-2.5 px-4 text-left text-[16px] font-semibold hover:bg-[#E7D8BA]"
                  >
                    <LogIn className="h-4 w-4 text-[#8A6420]" /> Đăng nhập
                  </Link>
                  <button
                    type="button"
                    onClick={() => { onOpenAuth(); setOpenDropdown(null); }}
                    className="flex min-h-12 w-full items-center gap-2.5 px-4 text-left text-[16px] font-medium hover:bg-[#E7D8BA] cursor-pointer"
                  >
                    <UserPlus className="h-4 w-4 text-[#8A6420]" /> Đăng ký
                  </button>
                </div>
              )}
            </UtilityDropdown>

            {/* Cart Icon & Badge (Badge text: 13px, no clipping) */}
            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center text-[#F1E6D0] transition-colors hover:text-[#EBCB8B]"
              aria-label={`Giỏ hàng${cartCount > 0 ? `, ${cartCount} sản phẩm` : ''}`}
            >
              <ShoppingBag className="h-[20px] w-[20px] sm:h-[25px] sm:w-[25px]" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 flex h-[18px] min-w-[18px] sm:h-[22px] sm:min-w-[22px] items-center justify-center rounded-full bg-[#D9B672] px-1 text-[11px] sm:text-[13px] font-bold text-[#3A1512] leading-none shadow-sm">
                  {cartCount > 9 ? '9+' : cartCount}
                </span>
              )}
            </button>

            {/* Mobile Hamburger Toggle (< 1100px) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center text-[#F1E6D0] transition-colors hover:text-[#EBCB8B] min-[1100px]:hidden"
              aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="header-mobile-menu"
            >
              {mobileMenuOpen ? <X className="h-[22px] w-[22px] sm:h-[26px] sm:w-[26px]" /> : <Menu className="h-[22px] w-[22px] sm:h-[26px] sm:w-[26px]" />}
            </button>
          </div>
        </div>

        {/* Search Overlay */}
        {searchOpen && (
          <div className="border-t border-[#D9B672]/20 bg-[#2E100D] px-4 py-3">
            <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-2xl gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Tìm kiếm vòng, nhẫn, loại đá..."
                className="min-h-12 flex-1 border border-[#D9B672]/40 bg-[#1E0A09] px-4 text-[16px] text-[#F1E6D0] placeholder-[#8A7060] focus:border-[#D9B672] focus:outline-none"
                autoFocus
              />
              <button
                type="submit"
                className="min-h-12 bg-[#D9B672] px-6 text-[16px] font-semibold text-[#3A1512] transition-colors hover:bg-[#EBCB8B]"
              >
                Tìm
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="flex min-h-12 min-w-12 items-center justify-center text-[#D8C6A6] hover:text-white"
                aria-label="Đóng tìm kiếm"
              >
                <X className="h-6 w-6" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Menu Drawer (< 1100px, text >= 18px, tap target >= 44px) */}
        {mobileMenuOpen && (
          <div id="header-mobile-menu" className="border-t border-[#D9B672]/20 bg-[#2E100D] min-[1100px]:hidden">
            <nav aria-label="Điều hướng trên thiết bị di động" className="flex max-h-[calc(100dvh-82px)] flex-col overflow-y-auto py-2">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex min-h-[44px] shrink-0 items-center whitespace-nowrap border-b border-[#D9B672]/10 px-6 text-[16px] sm:text-[17px] text-[#D8C6A6] transition-colors hover:bg-[#3A1512] hover:text-[#EBCB8B]"
                  onClick={closeMobileMenu}
                >
                  {item.label}
                </Link>
              ))}

              {/* Mobile 3D Design Accordion */}
              <button
                type="button"
                aria-haspopup="true"
                aria-expanded={mobileExpanded === 'design'}
                onClick={() => setMobileExpanded(mobileExpanded === 'design' ? null : 'design')}
                className="flex min-h-[44px] items-center justify-between border-b border-[#D9B672]/10 px-6 text-left text-[16px] sm:text-[17px] text-[#EBCB8B]"
              >
                <span className="flex items-center gap-2.5">
                  <Compass className="h-[22px] w-[22px]" /> Thiết Kế 3D
                </span>
                <ChevronDown className={`h-5 w-5 transition-transform ${mobileExpanded === 'design' ? 'rotate-180' : ''}`} />
              </button>
              {mobileExpanded === 'design' && (
                <div className="border-b border-[#D9B672]/10 px-6 py-4 bg-[#230C0A]">
                  <p className="text-[16px] leading-relaxed text-[#D8C6A6]">
                    Tự phối vòng và xem trước sản phẩm theo góc 360°
                  </p>
                  <Link
                    href="/thiet-ke-3d"
                    onClick={closeMobileMenu}
                    className="mt-3 flex min-h-[46px] items-center justify-center bg-[#D9B672] px-4 text-[16px] font-semibold text-[#3A1512]"
                  >
                    Bắt đầu thiết kế
                  </Link>
                </div>
              )}

              {/* Mobile Chọn Theo Mệnh Accordion */}
              <button
                type="button"
                aria-haspopup="true"
                aria-expanded={mobileExpanded === 'element'}
                onClick={() => setMobileExpanded(mobileExpanded === 'element' ? null : 'element')}
                className="flex min-h-[48px] items-center justify-between border-b border-[#D9B672]/10 px-6 text-left text-[18px] sm:text-[19px] text-[#EBCB8B]"
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="h-[22px] w-[22px]" /> Chọn Theo Mệnh
                </span>
                <ChevronDown className={`h-5 w-5 transition-transform ${mobileExpanded === 'element' ? 'rotate-180' : ''}`} />
              </button>
              {mobileExpanded === 'element' && (
                <div className="border-b border-[#D9B672]/10 px-6 py-4 bg-[#230C0A]">
                  <p className="text-[16px] leading-relaxed text-[#D8C6A6]">
                    Gợi ý trang sức hợp bản mệnh của bạn
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {ELEMENTS.map((element) => (
                      <Link
                        key={element.slug}
                        href={`/menh/${element.slug}`}
                        onClick={closeMobileMenu}
                        className="flex min-h-11 min-w-11 items-center justify-center border border-[#D9B672]/50 px-3 text-[16px] font-medium text-[#F1E6D0] hover:bg-[#5B2420]"
                      >
                        {element.label}
                      </Link>
                    ))}
                  </div>
                  <Link
                    href="/tu-van-ngu-hanh"
                    onClick={closeMobileMenu}
                    className="mt-3 inline-flex min-h-11 items-center text-[16px] text-[#EBCB8B] underline underline-offset-4"
                  >
                    Tư vấn bản mệnh phong thủy →
                  </Link>
                  <Link
                    href="/trac-nghiem-phong-thuy"
                    onClick={closeMobileMenu}
                    className="mt-2 inline-flex min-h-11 items-center text-[16px] text-[#EBCB8B] underline underline-offset-4"
                  >
                    Trắc nghiệm phong thủy →
                  </Link>
                </div>
              )}

              {/* Mobile Account Section */}
              <div className="mt-2 border-t border-[#D9B672]/20 px-4 pt-2 pb-4">
                {effectiveUser ? (
                  <>
                    <p className="px-2 py-1.5 text-[15px] text-[#D9B672]">
                      Xin chào, {effectiveUser.fullName || effectiveUser.name || effectiveUser.email}
                    </p>
                    <Link
                      href="/don-hang"
                      onClick={closeMobileMenu}
                      className="flex min-h-[48px] items-center gap-2 px-2 text-left text-[17px] text-[#EBCB8B]"
                    >
                      <ShoppingBag className="h-5 w-5" /> Đơn hàng của tôi
                    </Link>
                    <button
                      type="button"
                      onClick={() => { handleLogoutClick(); closeMobileMenu(); }}
                      className="flex min-h-[48px] w-full items-center gap-2 px-2 text-left text-[17px] text-red-400"
                    >
                      <LogOut className="h-5 w-5" /> Đăng xuất
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col">
                    <Link
                      href="/account/login"
                      onClick={closeMobileMenu}
                      className="flex min-h-[48px] items-center gap-2 px-2 text-left text-[18px] text-[#EBCB8B]"
                    >
                      <LogIn className="h-5 w-5" /> Đăng nhập
                    </Link>
                    <button
                      type="button"
                      onClick={() => { onOpenAuth(); closeMobileMenu(); }}
                      className="flex min-h-[48px] items-center gap-2 px-2 text-left text-[18px] text-[#EBCB8B]"
                    >
                      <UserPlus className="h-5 w-5" /> Đăng ký
                    </button>
                  </div>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>
    </>
  );
};
