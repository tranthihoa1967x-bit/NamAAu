import { Lock, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { OrderPublicView } from '../../shared/types.ts';
import { trackOrder } from '../lib/api.ts';
import {
  formatVnd,
  getOrderStatusLabel,
  getOrderStatusTone,
  getPaymentMethodLabel,
} from '../lib/format.ts';

interface CraftAndTrackingSectionProps {
  recentOrder: OrderPublicView | null;
}

export function CraftAndTrackingSection({ recentOrder }: CraftAndTrackingSectionProps) {
  const [orderCode, setOrderCode] = useState(recentOrder?.orderCode ?? '');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<OrderPublicView | null>(null);

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setTrackedOrder(null);
    try {
      const order = await trackOrder(orderCode.trim().toUpperCase(), phoneLast4.trim());
      setTrackedOrder(order);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không tìm thấy đơn hàng');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="tracking" className="border-t border-[#E2E2DC] bg-white">
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-10 px-6 py-16 lg:grid-cols-12">
        {/* Left: Customer Order & Delivery Support */}
        <div className="lg:col-span-6">
          <p className="text-xs font-medium text-[#52525B]">
            Giao nhận &amp; Chăm sóc khách hàng
          </p>
          <h2 className="headline-balance mt-2 font-display text-3xl font-bold text-[#18181B]">
            Đồng hành cùng từng bữa cơm sạch của gia đình Việt.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#52525B]">
            Nấm mối đen tươi được thu hoạch mỗi sáng tại Ấp Tân An, xã Tân An và đóng gói thoáng
            khí giữ trọn độ giòn ngọt. Với đơn hàng từ 800.000 ₫, Nhà Nấm Á Âu miễn phí giao hàng
            trên toàn quốc.
          </p>

          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[#E2E2DC] pt-5 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold text-[#18181B]">Tư vấn trực tiếp</dt>
              <dd className="mt-1 text-xs leading-relaxed text-[#52525B]">
                Hotline &amp; Zalo: <span className="font-mono font-medium">0903.867.170</span>{' '}
                (Ms. Dịu).
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[#18181B]">Thanh toán linh hoạt</dt>
              <dd className="mt-1 text-xs leading-relaxed text-[#52525B]">
                Hỗ trợ thanh toán khi nhận hàng (COD) hoặc chuyển khoản ngân hàng.
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[#18181B]">Kiểm tra đơn dễ dàng</dt>
              <dd className="mt-1 text-xs leading-relaxed text-[#52525B]">
                Theo dõi tiến độ đóng gói và giao hàng bằng mã đơn cùng 4 số cuối SĐT.
              </dd>
            </div>
          </dl>
        </div>

        {/* Right: Order Lookup Form */}
        <div className="border border-[#E2E2DC] bg-[#F7F7F5] p-6 lg:col-span-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#18181B]">
            <Lock className="h-4 w-4 text-[#1B4332]" aria-hidden="true" />
            <h3>Tra cứu đơn hàng an toàn</h3>
          </div>
          <p className="mt-1 text-xs text-[#52525B]">
            Nhập mã đơn hàng (ví dụ <span className="font-mono">NA-7K2P9Q</span>) và 4 chữ số cuối
            số điện thoại đặt hàng.
          </p>

          <form onSubmit={handleLookup} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
            <input
              type="text"
              required
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value)}
              placeholder="Mã đơn (NA-XXXXXX)"
              aria-label="Mã đơn hàng"
              className="min-h-[42px] rounded-lg border border-[#E2E2DC] bg-white px-3 py-2 font-mono text-xs uppercase text-[#18181B] placeholder:normal-case focus:border-[#1B4332] focus:outline-none sm:col-span-5"
            />
            <input
              type="text"
              required
              maxLength={4}
              value={phoneLast4}
              onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="4 số cuối SĐT"
              aria-label="4 chữ số cuối số điện thoại"
              className="min-h-[42px] rounded-lg border border-[#E2E2DC] bg-white px-3 py-2 font-mono text-xs text-[#18181B] placeholder:font-sans focus:border-[#1B4332] focus:outline-none sm:col-span-4"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#143326] disabled:bg-[#71717A] whitespace-nowrap sm:col-span-3 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{loading ? 'Đang tìm...' : 'Kiểm tra'}</span>
            </button>
          </form>

          {errorMsg && (
            <p className="mt-3 border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
              {errorMsg}
            </p>
          )}

          {trackedOrder && (
            <div className="mt-4 border border-[#E2E2DC] bg-white p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-semibold text-[#18181B]">
                  {trackedOrder.orderCode}
                </span>
                <span
                  className={`border px-2 py-0.5 font-medium ${getOrderStatusTone(
                    trackedOrder.status
                  )}`}
                >
                  {getOrderStatusLabel(trackedOrder.status)}
                </span>
              </div>
              <p className="mt-2 text-[#3F3F46]">
                Khách hàng: {trackedOrder.customerName} ({trackedOrder.phoneMasked}) ·{' '}
                {trackedOrder.addressSummary}
              </p>
              <p className="mt-1 text-[#52525B]">
                {getPaymentMethodLabel(trackedOrder.paymentMethod)} · Tổng:{' '}
                <span className="font-mono font-semibold text-[#18181B] tabular-nums">
                  {formatVnd(trackedOrder.totalVnd)}
                </span>
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
