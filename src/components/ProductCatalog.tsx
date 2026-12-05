import { Search } from 'lucide-react';
import { useState } from 'react';
import type { Product, ProductCategory, ProductVariant } from '../../shared/types.ts';
import { formatVnd, getCategoryLabel } from '../lib/format.ts';
import { PRODUCT_IMAGE_MAP } from '../lib/media.ts';

interface ProductCatalogProps {
  products: Product[];
  loading: boolean;
  error: string | null;
  activeCategory: 'all' | ProductCategory;
  searchQuery: string;
  onCategoryChange: (cat: 'all' | ProductCategory) => void;
  onSearchChange: (q: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, variant: ProductVariant) => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | ProductCategory; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'fresh', label: 'Nấm tươi' },
  { id: 'dried', label: 'Sấy thăng hoa & Khô' },
  { id: 'processed', label: 'Chế biến & Trà nấm' },
];

function BlackTermiteSpecimenPlate({
  imageKey,
  name,
  latinName,
}: {
  imageKey: string;
  name: string;
  latinName: string;
}) {
  const isCluster = imageKey === 'svg-nmd-cluster';
  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#EFEFEA] p-6 text-[#18181B]">
      <div className="flex items-center justify-between font-mono text-[11px] text-[#52525B]">
        <span>NẤM MỐI ĐEN · TÂN AN</span>
        <span>{isCluster ? 'MẪU 02' : 'MẪU 04'}</span>
      </div>

      <div className="my-auto flex items-center justify-center py-2">
        {isCluster ? (
          <svg
            viewBox="0 0 220 140"
            className="h-32 w-48 text-[#1B4332]"
            fill="none"
            aria-hidden="true"
          >
            {/* Slender white stems & domed dark brown caps of Black Termite Mushroom */}
            <path d="M90 120 C90 95, 86 72, 84 52" stroke="#18181B" strokeWidth="5" strokeLinecap="round" />
            <path d="M112 120 C112 90, 114 66, 116 42" stroke="#18181B" strokeWidth="6" strokeLinecap="round" />
            <path d="M134 120 C134 98, 138 78, 142 62" stroke="#18181B" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M84 52 C70 50, 62 40, 84 30 C104 40, 98 50, 84 52 Z" fill="#4B3621" stroke="#18181B" strokeWidth="1.4" />
            <path d="M116 42 C96 40, 88 26, 116 16 C144 26, 136 40, 116 42 Z" fill="#3B2A1A" stroke="#18181B" strokeWidth="1.4" />
            <path d="M142 62 C128 60, 122 50, 142 42 C160 50, 156 60, 142 62 Z" fill="#5A422B" stroke="#18181B" strokeWidth="1.4" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 220 140"
            className="h-32 w-48 text-[#1B4332]"
            fill="none"
            aria-hidden="true"
          >
            <rect x="64" y="34" width="92" height="84" rx="6" fill="#F7F7F5" stroke="#18181B" strokeWidth="1.5" />
            <path d="M96 98 C96 82, 98 68, 100 58" stroke="#5A422B" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M120 100 C120 84, 122 72, 124 62" stroke="#5A422B" strokeWidth="4" strokeLinecap="round" />
            <path d="M100 58 C88 57, 84 49, 100 44 C115 49, 112 57, 100 58 Z" fill="#3B2A1A" stroke="#18181B" strokeWidth="1.2" />
            <path d="M124 62 C113 61, 110 54, 124 49 C137 54, 134 61, 124 62 Z" fill="#4B3621" stroke="#18181B" strokeWidth="1.2" />
          </svg>
        )}
      </div>

      <div className="border-t border-[#D8D8D0] pt-2.5">
        <p className="font-display text-base font-semibold italic text-[#18181B]">
          {latinName}
        </p>
        <p className="text-[11px] text-[#52525B]">{name}</p>
      </div>
    </div>
  );
}

function ProductCard({
  product,
  onSelect,
  onQuickAdd,
}: {
  product: Product;
  onSelect: () => void;
  onQuickAdd: (variant: ProductVariant) => void;
}) {
  const [imgError, setImgError] = useState(false);
  const photoUrl = PRODUCT_IMAGE_MAP[product.imageKey];
  const defaultVariant = product.variants[0];
  const totalStock = product.variants.reduce((acc, v) => acc + v.stock, 0);

  return (
    <article className="group flex flex-col border border-[#E2E2DC] bg-white transition-transform duration-200 hover:-translate-y-0.5">
      <button
        type="button"
        onClick={onSelect}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFEFEA] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] cursor-pointer"
      >
        {photoUrl && !imgError ? (
          <img
            src={photoUrl}
            alt={product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <BlackTermiteSpecimenPlate
            imageKey={product.imageKey}
            name={product.name}
            latinName={product.latinName}
          />
        )}
      </button>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="text-xs text-[#52525B]">
            <span>{getCategoryLabel(product.category)}</span>
            <span aria-hidden="true"> · </span>
            <span>{product.origin}</span>
            {product.featuredNote && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-medium text-[#1B4332]">{product.featuredNote}</span>
              </>
            )}
          </p>

          <h3 className="mt-2 text-base font-semibold leading-snug text-[#18181B]">
            <button
              type="button"
              onClick={onSelect}
              className="text-left hover:underline underline-offset-4 cursor-pointer"
            >
              {product.name}
            </button>
          </h3>

          <p className="mt-1 text-xs italic text-[#71717A]">{product.latinName}</p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#EFEFEA] pt-4">
          <div>
            {defaultVariant ? (
              <>
                <p className="font-mono text-[15px] font-medium text-[#18181B] tabular-nums">
                  {formatVnd(defaultVariant.priceVnd)}
                </p>
                <p className="text-[11px] text-[#71717A]">
                  {defaultVariant.weightLabel} · Còn {totalStock} sp
                </p>
              </>
            ) : (
              <p className="text-xs text-[#71717A]">Hết hàng</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSelect}
              className="min-h-[40px] rounded-md border border-[#E2E2DC] px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#EFEFEA] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Chi tiết
            </button>
            {defaultVariant && (
              <button
                type="button"
                disabled={defaultVariant.stock <= 0}
                onClick={() => onQuickAdd(defaultVariant)}
                className="min-h-[40px] rounded-md bg-[#1B4332] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#143326] disabled:cursor-not-allowed disabled:bg-[#A1A1AA] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {defaultVariant.stock > 0 ? 'Thêm' : 'Hết hàng'}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductCatalog({
  products,
  loading,
  error,
  activeCategory,
  searchQuery,
  onCategoryChange,
  onSearchChange,
  onSelectProduct,
  onQuickAdd,
}: ProductCatalogProps) {
  return (
    <section id="catalog" className="mx-auto max-w-[1200px] px-6 py-16">
      <div className="flex flex-col gap-6 border-b border-[#E2E2DC] pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#52525B]">Chuyên canh tại Ấp Tân An, xã Tân An</p>
          <h2 className="headline-balance mt-2 font-display text-3xl font-bold text-[#18181B] sm:text-4xl">
            Sản phẩm Nấm Mối Đen
          </h2>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div
            role="tablist"
            aria-label="Lọc theo dòng sản phẩm nấm mối đen"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EFEFEA] p-1"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onCategoryChange(tab.id)}
                  className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#18181B] shadow-xs'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm nấm tươi, sấy thăng hoa..."
              aria-label="Tìm kiếm sản phẩm nấm mối đen"
              className="min-h-[40px] w-full rounded-lg border border-[#E2E2DC] bg-white py-2 pr-3 pl-9 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#1B4332] focus:outline-none sm:w-64"
            />
          </div>
        </div>
      </div>

      {loading && (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="border border-[#E2E2DC] bg-white p-5">
              <div className="aspect-[4/3] w-full bg-[#EFEFEA]" />
              <div className="mt-4 h-4 w-2/3 bg-[#EFEFEA]" />
              <div className="mt-2 h-4 w-1/3 bg-[#EFEFEA]" />
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="mt-10 border border-[#FECACA] bg-[#FEF2F2] p-6 text-sm text-[#991B1B]">
          Không thể tải danh mục sản phẩm: {error}
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="mt-10 border border-[#E2E2DC] bg-white p-10 text-center">
          <p className="text-sm font-medium text-[#18181B]">
            Không tìm thấy sản phẩm nấm mối đen phù hợp với từ khóa hiện tại.
          </p>
          <button
            type="button"
            onClick={() => {
              onCategoryChange('all');
              onSearchChange('');
            }}
            className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-[#E2E2DC] px-4 py-2 text-xs font-medium text-[#18181B] hover:bg-[#EFEFEA] cursor-pointer"
          >
            Xem toàn bộ sản phẩm
          </button>
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <div className="mt-10 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={() => onSelectProduct(product)}
              onQuickAdd={(variant) => onQuickAdd(product, variant)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
