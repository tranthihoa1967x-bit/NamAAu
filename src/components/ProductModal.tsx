import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Product, ProductVariant } from '../../shared/types.ts';
import { formatVnd, getCategoryLabel } from '../lib/format.ts';
import { PRODUCT_IMAGE_MAP } from '../lib/media.ts';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, variant: ProductVariant, quantity: number) => void;
}

export function ProductModal({ product, onClose, onAddToCart }: ProductModalProps) {
  const [selectedSku, setSelectedSku] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedSku(product.variants[0]?.sku ?? '');
      setQuantity(1);
      setImgError(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const activeVariant =
    product.variants.find((v) => v.sku === selectedSku) ?? product.variants[0];
  const photoUrl = PRODUCT_IMAGE_MAP[product.imageKey];
  const maxQty = activeVariant ? Math.max(1, Math.min(20, activeVariant.stock)) : 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto border border-[#E2E2DC] bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chi tiết sản phẩm"
          className="absolute top-4 right-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E2DC] bg-white text-[#18181B] hover:bg-[#EFEFEA] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left media & botanical origin */}
          <div className="border-b border-[#E2E2DC] bg-[#EFEFEA] md:col-span-6 md:border-r md:border-b-0">
            <div className="aspect-[4/3] w-full overflow-hidden">
              {photoUrl && !imgError ? (
                <img
                  src={photoUrl}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col justify-center p-8 text-center">
                  <p className="font-display text-2xl font-semibold italic text-[#18181B]">
                    {product.latinName}
                  </p>
                  <p className="mt-2 text-sm text-[#52525B]">{product.name}</p>
                </div>
              )}
            </div>

            <div className="space-y-4 p-6 text-sm text-[#3F3F46]">
              <div>
                <p className="text-xs font-semibold text-[#18181B]">Nguồn gốc &amp; Canh tác</p>
                <p className="mt-1 leading-relaxed">{product.botanicalNotes}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#18181B]">Hướng dẫn sử dụng</p>
                <p className="mt-1 leading-relaxed">{product.usageGuide}</p>
              </div>
            </div>
          </div>

          {/* Right contiguous purchase module */}
          <div className="flex flex-col justify-between p-6 md:col-span-6 md:p-8">
            <div>
              <p className="text-xs text-[#52525B]">
                {getCategoryLabel(product.category)} <span aria-hidden="true">·</span>{' '}
                {product.origin}
              </p>

              <h2
                id="pdp-title"
                className="headline-balance mt-2 font-display text-3xl font-bold text-[#18181B]"
              >
                {product.name}
              </h2>

              <p className="mt-1 text-sm italic text-[#71717A]">{product.latinName}</p>

              <p className="mt-4 text-sm leading-relaxed text-[#3F3F46]">
                {product.shortDescription}
              </p>

              {activeVariant && (
                <div className="mt-6 border-t border-[#E2E2DC] pt-5">
                  <div className="flex items-baseline justify-between">
                    <span className="font-mono text-2xl font-medium text-[#18181B] tabular-nums">
                      {formatVnd(activeVariant.priceVnd)}
                    </span>
                    <span className="text-xs text-[#52525B] tabular-nums">
                      {activeVariant.stock > 0
                        ? `Còn ${activeVariant.stock} sản phẩm (${activeVariant.sku})`
                        : 'Tạm hết hàng'}
                    </span>
                  </div>

                  {/* Variant selector */}
                  <div className="mt-5">
                    <p className="text-xs font-medium text-[#52525B]">Chọn quy cách</p>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {product.variants.map((variant) => {
                        const selected = variant.sku === activeVariant.sku;
                        return (
                          <button
                            key={variant.sku}
                            type="button"
                            onClick={() => {
                              setSelectedSku(variant.sku);
                              setQuantity(1);
                            }}
                            className={`flex min-h-[44px] flex-col items-start justify-center rounded-lg border px-3.5 py-2 text-left transition-colors cursor-pointer ${
                              selected
                                ? 'border-[#1B4332] bg-[#EFF6F2] text-[#18181B]'
                                : 'border-[#E2E2DC] bg-white text-[#52525B] hover:border-[#A1A1AA]'
                            }`}
                          >
                            <span className="text-xs font-semibold text-[#18181B]">
                              {variant.label}
                            </span>
                            <span className="font-mono text-xs tabular-nums">
                              {formatVnd(variant.priceVnd)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quantity stepper */}
                  <div className="mt-5 flex items-center justify-between">
                    <span className="text-xs font-medium text-[#52525B]">Số lượng</span>
                    <div className="inline-flex items-center rounded-lg border border-[#E2E2DC]">
                      <button
                        type="button"
                        aria-label="Giảm số lượng"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="inline-flex h-10 w-10 items-center justify-center text-[#18181B] hover:bg-[#EFEFEA] cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[2.5rem] text-center font-mono text-sm tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Tăng số lượng"
                        onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                        className="inline-flex h-10 w-10 items-center justify-center text-[#18181B] hover:bg-[#EFEFEA] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {activeVariant && (
              <div className="mt-8 border-t border-[#E2E2DC] pt-5">
                <button
                  type="button"
                  disabled={activeVariant.stock <= 0}
                  onClick={() => {
                    onAddToCart(product, activeVariant, quantity);
                    onClose();
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#1B4332] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#143326] disabled:cursor-not-allowed disabled:bg-[#A1A1AA] cursor-pointer"
                >
                  {activeVariant.stock > 0
                    ? `Thêm vào giỏ · ${formatVnd(activeVariant.priceVnd * quantity)}`
                    : 'Tạm hết hàng'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
