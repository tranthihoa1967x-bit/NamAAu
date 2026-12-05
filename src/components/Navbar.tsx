import { ShoppingBag, Menu, X } from 'lucide-react';
import { useState } from 'react';

export type NavTab = 'home' | 'catalog' | 'tracking';

interface NavbarProps {
  activeTab: NavTab;
  cartCount: number;
  onSelectTab: (tab: NavTab) => void;
  onOpenCart: () => void;
  onOpenAdmin: () => void;
}

export function Navbar({
  activeTab,
  cartCount,
  onSelectTab,
  onOpenCart,
  onOpenAdmin,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleNavClick(tab: NavTab, href: string) {
    onSelectTab(tab);
    setMobileMenuOpen(false);
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E2DC] bg-[#F7F7F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-3.5">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#trang-chu"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('home', '#trang-chu');
          }}
          className="font-display text-2xl font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332]"
        >
          Nhà Nấm Á Âu
        </a>

        {/* Zone 2: 4 concise single-line navigation links including Trang chủ */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52525B]"
        >
          <a
            href="#trang-chu"
            aria-current={activeTab === 'home' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('home', '#trang-chu');
            }}
            className={`hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'home' ? 'text-[#18181B] underline decoration-[#1B4332]' : ''
            }`}
          >
            Trang chủ
          </a>
          <a
            href="#catalog"
            aria-current={activeTab === 'catalog' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('catalog', '#catalog');
            }}
            className={`hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'catalog' ? 'text-[#18181B] underline decoration-[#1B4332]' : ''
            }`}
          >
            Sản phẩm
          </a>
          <a
            href="#tracking"
            aria-current={activeTab === 'tracking' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('tracking', '#tracking');
            }}
            className={`hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'tracking' ? 'text-[#18181B] underline decoration-[#1B4332]' : ''
            }`}
          >
            Tra cứu đơn
          </a>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Quản trị
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#143326] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Giỏ hàng</span>
            <span className="font-mono text-xs tabular-nums">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E2DC] text-[#18181B] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Menu di động"
          className="border-t border-[#E2E2DC] bg-[#F7F7F5] px-6 py-4 md:hidden"
        >
          <div className="flex flex-col gap-3 text-sm font-medium text-[#3F3F46]">
            <a
              href="#trang-chu"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('home', '#trang-chu');
              }}
              className="py-1.5 hover:text-[#18181B]"
            >
              Trang chủ
            </a>
            <a
              href="#catalog"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('catalog', '#catalog');
              }}
              className="py-1.5 hover:text-[#18181B]"
            >
              Sản phẩm
            </a>
            <a
              href="#tracking"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('tracking', '#tracking');
              }}
              className="py-1.5 hover:text-[#18181B]"
            >
              Tra cứu đơn
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="py-1.5 text-left hover:text-[#18181B]"
            >
              Quản trị
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
