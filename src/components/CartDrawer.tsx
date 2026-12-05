import { CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  FREE_SHIPPING_THRESHOLD_VND,
  STANDARD_SHIPPING_FEE_VND,
  type OrderPublicView,
  type PaymentMethod,
  type Product,
  type ProductVariant,
} from '../../shared/types.ts';
import { submitOrder } from '../lib/api.ts';
import { formatVnd, getOrderStatusLabel, getPaymentMethodLabel } from '../lib/format.ts';

export interface CartItem {
  product: Product;
  variant: ProductVariant;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (sku: string, quantity: number) => void;
  onRemoveItem: (sku: string) => void;
  onOrderConfirmed: (order: OrderPublicView) => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onOrderConfirmed,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [wardDistrict, setWardDistrict] = useState('');
  const [city, setCity] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderPublicView | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.variant.priceVnd * item.quantity,
    0
  );
  const shippingFee =
    items.length === 0 || subtotal >= FREE_SHIPPING_THRESHOLD_VND
      ? 0
      : STANDARD_SHIPPING_FEE_VND;
  const total = subtotal + shippingFee;
  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD_VND - subtotal);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const order = await submitOrder({
        customerName,
        phone,
        email,
        address,
        wardDistrict,
        city,
        paymentMethod,
        note,
        items: items.map((i) => ({
          productId: i.product.id,
          variantSku: i.variant.sku,
          quantity: i.quantity,
        })),
      });
      setConfirmedOrder(order);
      onOrderConfirmed(order);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tạo đơn hàng');
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetAndClose() {
    setConfirmedOrder(null);
    setErrorMsg(null);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Giỏ hàng và thanh toán"
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      onClick={handleResetAndClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-[#E2E2DC] bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E2E2DC] px-6 py-4">
          <h2 className="font-display text-2xl font-bold text-[#18181B]">
            {confirmedOrder ? 'Xác nhận đơn hàng' : 'Giỏ hàng của bạn'}
          </h2>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Đóng giỏ hàng"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E2DC] text-[#18181B] hover:bg-[#EFEFEA] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {confirmedOrder ? (
            <div className="space-y-6">
              <div className="border border-[#C7DDD2] bg-[#EFF6F2] p-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1B4332]" />
                  <div>
                    <p className="text-sm font-semibold text-[#18181B]">
                      Đơn hàng <span className="font-mono">{confirmedOrder.orderCode}</span> —{' '}
                      {getOrderStatusLabel(confirmedOrder.status)}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#3F3F46]">
                      Lưu lại mã đơn hàng và 4 số cuối điện thoại ({confirmedOrder.phoneMasked})
                      để tra cứu trạng thái giao hàng bất cứ lúc nào.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 border border-[#E2E2DC] p-5 text-sm">
                <p className="font-semibold text-[#18181B]">Thông tin nhận hàng</p>
                <p className="text-[#3F3F46]">
                  {confirmedOrder.customerName} · {confirmedOrder.phoneMasked}
                </p>
                <p className="text-[#3F3F46]">{confirmedOrder.addressSummary}</p>
                <p className="text-[#52525B]">
                  {getPaymentMethodLabel(confirmedOrder.paymentMethod)}
                </p>
              </div>

              {confirmedOrder.paymentMethod === 'bank_transfer' && (
                <div className="border border-[#E2E2DC] bg-[#F7F7F5] p-5 text-xs leading-relaxed text-[#3F3F46]">
                  <p className="font-semibold text-[#18181B]">Hướng dẫn chuyển khoản</p>
                  <p className="mt-1">
                    Ngân hàng Vietcombank · STK:{' '}
                    <span className="font-mono font-medium text-[#18181B]">1029 8842 01</span> ·
                    Chủ TK: HO KINH DOANH NHA NAM A AU
                  </p>
                  <p className="mt-1">
                    Nội dung chuyển khoản:{' '}
                    <span className="font-mono font-semibold text-[#1B4332]">
                      {confirmedOrder.orderCode}
                    </span>
                  </p>
                </div>
              )}

              <div className="border-t border-[#E2E2DC] pt-4">
                <p className="text-xs font-semibold text-[#52525B]">Chi tiết sản phẩm</p>
                <ul className="mt-3 divide-y divide-[#EFEFEA] text-sm">
                  {confirmedOrder.items.map((item) => (
                    <li
                      key={item.variantSku}
                      className="flex items-center justify-between py-2.5"
                    >
                      <div>
                        <p className="font-medium text-[#18181B]">{item.productName}</p>
                        <p className="text-xs text-[#71717A]">
                          {item.variantLabel} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-mono text-sm tabular-nums text-[#18181B]">
                        {formatVnd(item.lineTotalVnd)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 space-y-1.5 border-t border-[#E2E2DC] pt-4 text-sm">
                  <div className="flex justify-between text-[#52525B]">
                    <span>Tạm tính</span>
                    <span className="font-mono tabular-nums">
                      {formatVnd(confirmedOrder.subtotalVnd)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#52525B]">
                    <span>Phí vận chuyển</span>
                    <span className="font-mono tabular-nums">
                      {confirmedOrder.shippingFeeVnd === 0
                        ? 'Miễn phí'
                        : formatVnd(confirmedOrder.shippingFeeVnd)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 text-base font-semibold text-[#18181B]">
                    <span>Tổng thanh toán</span>
                    <span className="font-mono tabular-nums">
                      {formatVnd(confirmedOrder.totalVnd)}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetAndClose}
                className="min-h-[44px] w-full rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#143326] cursor-pointer"
              >
                Tiếp tục mua sắm
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm font-medium text-[#18181B]">Giỏ hàng hiện đang trống.</p>
              <p className="mt-2 text-xs text-[#71717A]">
                Hãy chọn sản phẩm nấm dược liệu hoặc nấm ẩm thực bạn quan tâm.
              </p>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="mt-6 inline-flex min-h-[40px] items-center rounded-lg border border-[#E2E2DC] px-4 py-2 text-xs font-medium text-[#18181B] hover:bg-[#EFEFEA] cursor-pointer"
              >
                Xem sản phẩm
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Free shipping note */}
              <div className="border border-[#E2E2DC] bg-[#F7F7F5] px-4 py-3 text-xs text-[#3F3F46]">
                {remainingForFreeShip > 0 ? (
                  <span>
                    Mua thêm{' '}
                    <strong className="font-mono tabular-nums text-[#18181B]">
                      {formatVnd(remainingForFreeShip)}
                    </strong>{' '}
                    để được miễn phí vận chuyển toàn quốc.
                  </span>
                ) : (
                  <span className="font-medium text-[#1B4332]">
                    Đơn hàng của bạn đã đủ điều kiện miễn phí vận chuyển toàn quốc.
                  </span>
                )}
              </div>

              {/* Cart Items */}
              <ul className="divide-y divide-[#E2E2DC] border-t border-b border-[#E2E2DC]">
                {items.map((item) => (
                  <li key={item.variant.sku} className="flex items-start justify-between gap-4 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#18181B]">{item.product.name}</p>
                      <p className="mt-0.5 text-xs text-[#52525B]">
                        {item.variant.label} ·{' '}
                        <span className="font-mono tabular-nums">
                          {formatVnd(item.variant.priceVnd)}
                        </span>
                      </p>

                      <div className="mt-3 flex items-center gap-3">
                        <div className="inline-flex items-center rounded-md border border-[#E2E2DC]">
                          <button
                            type="button"
                            aria-label="Giảm số lượng"
                            onClick={() =>
                              onUpdateQuantity(item.variant.sku, Math.max(1, item.quantity - 1))
                            }
                            className="inline-flex h-8 w-8 items-center justify-center hover:bg-[#EFEFEA] cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[2rem] text-center font-mono text-xs tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Tăng số lượng"
                            onClick={() =>
                              onUpdateQuantity(
                                item.variant.sku,
                                Math.min(item.variant.stock, item.quantity + 1)
                              )
                            }
                            className="inline-flex h-8 w-8 items-center justify-center hover:bg-[#EFEFEA] cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.variant.sku)}
                          aria-label={`Xóa ${item.product.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-[#71717A] hover:text-[#991B1B] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <span className="font-mono text-sm font-medium text-[#18181B] tabular-nums">
                      {formatVnd(item.variant.priceVnd * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Totals */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[#52525B]">
                  <span>Tạm tính</span>
                  <span className="font-mono tabular-nums">{formatVnd(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#52525B]">
                  <span>Phí giao hàng</span>
                  <span className="font-mono tabular-nums">
                    {shippingFee === 0 ? 'Miễn phí' : formatVnd(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E2E2DC] pt-3 text-base font-semibold text-[#18181B]">
                  <span>Tổng cộng</span>
                  <span className="font-mono tabular-nums">{formatVnd(total)}</span>
                </div>
              </div>

              {/* Checkout Form */}
              <form onSubmit={handleSubmit} className="space-y-4 border-t border-[#E2E2DC] pt-6">
                <h3 className="text-sm font-semibold text-[#18181B]">Thông tin giao hàng</h3>

                {errorMsg && (
                  <div
                    role="alert"
                    className="border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]"
                  >
                    {errorMsg}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#3F3F46]">
                      Họ và tên *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nguyễn Minh Anh"
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-[#E2E2DC] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3F3F46]">
                      Số điện thoại *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0912345678"
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-[#E2E2DC] px-3 py-2 font-mono text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3F3F46]">
                    Email nhận thông báo (không bắt buộc)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#E2E2DC] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3F3F46]">
                    Số nhà, tên đường *
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="24 Trần Hưng Đạo"
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#E2E2DC] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#3F3F46]">
                      Phường/Xã, Quận/Huyện *
                    </label>
                    <input
                      type="text"
                      required
                      value={wardDistrict}
                      onChange={(e) => setWardDistrict(e.target.value)}
                      placeholder="Phường 1, Quận 1"
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-[#E2E2DC] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3F3F46]">
                      Tỉnh/Thành phố *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="TP. Hồ Chí Minh"
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-[#E2E2DC] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-[#3F3F46]">Phương thức thanh toán</p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label
                      className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs ${
                        paymentMethod === 'cod'
                          ? 'border-[#1B4332] bg-[#EFF6F2] font-medium text-[#18181B]'
                          : 'border-[#E2E2DC] text-[#52525B]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'cod'}
                        onChange={() => setPaymentMethod('cod')}
                        className="accent-[#1B4332]"
                      />
                      <span>Thanh toán COD</span>
                    </label>

                    <label
                      className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs ${
                        paymentMethod === 'bank_transfer'
                          ? 'border-[#1B4332] bg-[#EFF6F2] font-medium text-[#18181B]'
                          : 'border-[#E2E2DC] text-[#52525B]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'bank_transfer'}
                        onChange={() => setPaymentMethod('bank_transfer')}
                        className="accent-[#1B4332]"
                      />
                      <span>Chuyển khoản</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3F3F46]">
                    Ghi chú giao hàng
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Giao giờ hành chính..."
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#E2E2DC] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#1B4332] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#143326] disabled:bg-[#71717A] cursor-pointer"
                >
                  {submitting
                    ? 'Đang xác thực & tạo đơn...'
                    : `Xác nhận đặt hàng · ${formatVnd(total)}`}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
