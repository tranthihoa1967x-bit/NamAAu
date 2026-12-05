import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { STORE_MEDIA } from '../lib/media.ts';

export function HeroSection() {
  const [imgError, setImgError] = useState(false);

  return (
    <section id="top" className="border-b border-[#E2E2DC] bg-white">
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-stretch lg:grid-cols-12">
        {/* Left editorial anchor */}
        <div className="flex flex-col justify-between px-6 py-12 lg:col-span-6 lg:py-16 lg:pr-12">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#52525B]">
              Ấp Tân An, xã Tân An <span aria-hidden="true">·</span> Cấy meo từ nấm mối tự nhiên{' '}
              <span aria-hidden="true">·</span> Sạch 100%
            </p>

            <h1 className="headline-balance mt-5 font-display text-[clamp(2.35rem,4vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-[#18181B]">
              Tinh hoa nấm mối đen sạch từ vùng đất Tân An.
            </h1>

            <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[#52525B]">
              Chuyên canh tác và chế biến Nấm Mối Đen tươi hái sáng sớm, Nấm Mối Đen sấy thăng hoa
              bảo quản 12 tháng, bột nêm và trà nấm thảo mộc. Giao hàng tận nơi toàn quốc, hỗ trợ
              thanh toán COD minh bạch.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <a
                href="#catalog"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#1B4332] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#143326] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] whitespace-nowrap shrink-0"
              >
                <span>Chọn mua nấm mối đen</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>

              <a
                href="#trang-chu"
                className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#18181B] underline decoration-[#D4D4CE] underline-offset-4 transition-colors hover:decoration-[#18181B] whitespace-nowrap shrink-0"
              >
                Đọc hành trình xanh
              </a>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-3 gap-6 border-t border-[#E2E2DC] pt-6">
            <div>
              <p className="font-mono text-lg font-medium text-[#18181B] tabular-nums">100%</p>
              <p className="mt-1 text-xs text-[#52525B]">Meo giống nấm mối tự nhiên</p>
            </div>
            <div>
              <p className="font-mono text-lg font-medium text-[#18181B] tabular-nums">12 tháng</p>
              <p className="mt-1 text-xs text-[#52525B]">Bảo quản nấm sấy thăng hoa</p>
            </div>
            <div>
              <p className="font-mono text-lg font-medium text-[#18181B] tabular-nums">
                800.000 ₫
              </p>
              <p className="mt-1 text-xs text-[#52525B]">Miễn phí vận chuyển từ</p>
            </div>
          </div>
        </div>

        {/* Right full-height visual showcase */}
        <div className="relative min-h-[320px] bg-[#EFEFEA] lg:col-span-6 lg:min-h-[540px]">
          {!imgError ? (
            <img
              src={STORE_MEDIA.hero}
              alt="Nấm mối đen tươi mũ nâu sẫm thân trắng giòn của Nhà Nấm Á Âu trên phiến đá"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#EFEFEA] p-8 text-center">
              <div>
                <p className="font-display text-2xl font-semibold text-[#18181B]">
                  Nhà Nấm Á Âu
                </p>
                <p className="mt-2 text-sm text-[#52525B]">
                  Chuyên Nấm Mối Đen sạch tại Ấp Tân An, xã Tân An
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
