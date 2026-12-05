import { X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type {
  OrderPublicView,
  Product,
  ProductCategory,
  ProductVariant,
} from '../shared/types.ts';
import { AdminModal } from './components/AdminModal.tsx';
import { CartDrawer, type CartItem } from './components/CartDrawer.tsx';
import { CraftAndTrackingSection } from './components/CraftAndTrackingSection.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { HomeStorySection } from './components/HomeStorySection.tsx';
import { Navbar, type NavTab } from './components/Navbar.tsx';
import { ProductCatalog } from './components/ProductCatalog.tsx';
import { ProductModal } from './components/ProductModal.tsx';
import { fetchProducts } from './lib/api.ts';

export function App() {
  const [bannerVisible, setBannerVisible] = useState(true);
  const [activeNavTab, setActiveNavTab] = useState<NavTab>('home');
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState<'all' | ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [recentOrder, setRecentOrder] = useState<OrderPublicView | null>(null);

  const [adminOpen, setAdminOpen] = useState(false);
  // Bearer token stays strictly in React memory (never persisted to localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [toastText, setToastText] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    setProductsError(null);
    try {
      const list = await fetchProducts(activeCategory, searchQuery);
      setProducts(list);
    } catch (err) {
      setProductsError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu');
    } finally {
      setLoadingProducts(false);
    }
  }, [activeCategory, searchQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadProducts();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadProducts]);

  useEffect(() => {
    if (!toastText) return;
    const timer = window.setTimeout(() => setToastText(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastText]);

  function handleAddToCart(product: Product, variant: ProductVariant, quantity: number) {
    if (variant.stock <= 0) return;
    setCartItems((prev) => {
      const idx = prev.findIndex((item) => item.variant.sku === variant.sku);
      if (idx >= 0) {
        const next = [...prev];
        const nextQty = Math.min(variant.stock, next[idx].quantity + quantity);
        next[idx] = { ...next[idx], quantity: nextQty };
        return next;
      }
      return [...prev, { product, variant, quantity: Math.min(variant.stock, quantity) }];
    });
    setToastText(`Đã thêm ${product.name} (${variant.weightLabel}) vào giỏ`);
  }

  function handleUpdateQuantity(sku: string, quantity: number) {
    setCartItems((prev) =>
      prev.map((item) => (item.variant.sku === sku ? { ...item, quantity } : item))
    );
  }

  function handleRemoveItem(sku: string) {
    setCartItems((prev) => prev.filter((item) => item.variant.sku !== sku));
  }

  function handleOrderConfirmed(order: OrderPublicView) {
    setCartItems([]);
    setRecentOrder(order);
    void loadProducts();
  }

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F7F5] text-[#18181B]">
      {bannerVisible && (
        <div className="flex min-h-[36px] items-center justify-between bg-[#1B4332] px-6 py-1.5 text-xs text-white">
          <div className="mx-auto flex max-w-[1200px] flex-1 items-center justify-center text-center">
            <span>
              Miễn phí vận chuyển toàn quốc cho đơn từ 800.000 ₫ · Hotline &amp; Zalo:
              0903.867.170 (Ms. Dịu)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setBannerVisible(false)}
            aria-label="Ẩn thông báo vận chuyển"
            className="ml-3 inline-flex h-6 w-6 items-center justify-center rounded text-white/80 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <Navbar
        activeTab={activeNavTab}
        cartCount={totalCartCount}
        onSelectTab={setActiveNavTab}
        onOpenCart={() => setCartOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      <main className="flex-1">
        <HeroSection />
        <HomeStorySection />
        <ProductCatalog
          products={products}
          loading={loadingProducts}
          error={productsError}
          activeCategory={activeCategory}
          searchQuery={searchQuery}
          onCategoryChange={setActiveCategory}
          onSearchChange={setSearchQuery}
          onSelectProduct={setSelectedProduct}
          onQuickAdd={(product, variant) => handleAddToCart(product, variant, 1)}
        />
        <CraftAndTrackingSection recentOrder={recentOrder} />
      </main>

      <footer className="border-t border-[#E2E2DC] bg-[#F7F7F5]">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-6 py-10 text-xs text-[#52525B] md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-display text-lg font-bold text-[#18181B]">
              Hộ kinh doanh Nhà Nấm Á Âu
            </p>
            <p className="mt-1">
              Địa chỉ: Ấp Tân An, xã Tân An · Hotline &amp; Zalo kết nối: 0903.867.170 (Ms. Dịu) ·
              Uy tín tạo niềm tin - Chất lượng vươn tầm cao.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a
              href="#trang-chu"
              onClick={() => setActiveNavTab('home')}
              className="hover:text-[#18181B]"
            >
              Trang chủ
            </a>
            <a
              href="#catalog"
              onClick={() => setActiveNavTab('catalog')}
              className="hover:text-[#18181B]"
            >
              Sản phẩm
            </a>
            <a
              href="#tracking"
              onClick={() => setActiveNavTab('tracking')}
              className="hover:text-[#18181B]"
            >
              Tra cứu đơn
            </a>
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="hover:text-[#18181B] cursor-pointer"
            >
              Quản trị
            </button>
          </div>
        </div>
      </footer>

      {toastText && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-6 bottom-6 z-40 flex items-center gap-3 border border-[#1B4332] bg-white px-4 py-3 text-xs font-medium text-[#18181B] shadow-md"
        >
          <span>{toastText}</span>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="font-semibold text-[#1B4332] underline underline-offset-4 cursor-pointer"
          >
            Xem giỏ
          </button>
        </div>
      )}

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onOrderConfirmed={handleOrderConfirmed}
      />

      <AdminModal
        open={adminOpen}
        adminToken={adminToken}
        products={products}
        onTokenChange={setAdminToken}
        onInventoryUpdated={() => void loadProducts()}
        onClose={() => setAdminOpen(false)}
      />
    </div>
  );
}

export default App;
