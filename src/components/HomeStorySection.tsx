import { Phone } from 'lucide-react';
import { useState } from 'react';
import { STORE_MEDIA } from '../lib/media.ts';

export function HomeStorySection() {
  const [labImgError, setLabImgError] = useState(false);
  const [driedImgError, setDriedImgError] = useState(false);

  return (
    <section id="trang-chu" className="border-b border-[#E2E2DC] bg-[#F7F7F5]">
      <div className="mx-auto max-w-[1200px] px-6 py-16 lg:py-20">
        {/* Section Header */}
        <div className="max-w-3xl border-b border-[#E2E2DC] pb-8">
          <p className="text-xs font-medium text-[#52525B]">
            Trang chủ <span aria-hidden="true">·</span> Ấp Tân An, xã Tân An
          </p>
          <h2 className="headline-balance mt-2 font-display text-3xl font-bold text-[#18181B] sm:text-4xl lg:text-[2.65rem]">
            Hành trình xanh của Nhà Nấm Á Âu
          </h2>
          <p className="mt-2 font-display text-xl font-semibold text-[#1B4332]">
            Tinh hoa nấm mối đen sạch từ vùng đất quê hương
          </p>
        </div>

        {/* 2-Column Editorial Story Grid */}
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Sticky Visual & Contact Column */}
          <div className="space-y-6 lg:col-span-5">
            <div className="overflow-hidden border border-[#E2E2DC] bg-white">
              <div className="aspect-[4/3] w-full bg-[#EFEFEA]">
                {!labImgError ? (
                  <img
                    src={STORE_MEDIA.cultivation}
                    alt="Nhà nuôi trồng nấm mối đen kiểm soát nhiệt độ và độ ẩm tại Nhà Nấm Á Âu"
                    referrerPolicy="no-referrer"
                    onError={() => setLabImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center p-6 text-center text-xs text-[#52525B]">
                    Nhà nuôi trồng nấm sạch Nhà Nấm Á Âu — xã Tân An
                  </div>
                )}
              </div>
              <div className="border-t border-[#E2E2DC] px-5 py-3.5 text-xs text-[#52525B]">
                Nhà màng nuôi trồng nấm mối đen kiểm soát nhiệt độ, độ ẩm tại ấp Bình Chánh, xã Tân An
              </div>
            </div>

            <div className="overflow-hidden border border-[#E2E2DC] bg-white">
              <div className="aspect-[4/3] w-full bg-[#EFEFEA]">
                {!driedImgError ? (
                  <img
                    src={STORE_MEDIA.freezeDriedFeature}
                    alt="Sản phẩm nấm mối đen sấy thăng hoa, giữ trọn dinh dưỡng, bảo quản lên đến 12 tháng"
                    referrerPolicy="no-referrer"
                    onError={() => setDriedImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center p-6 text-center text-xs text-[#52525B]">
                    Nấm mối đen sấy thăng hoa Nhà Nấm Á Âu
                  </div>
                )}
              </div>
              <div className="border-t border-[#E2E2DC] px-5 py-3.5 text-xs font-medium text-[#18181B]">
                Sản phẩm nấm mối đen sấy thăng hoa, giữ trọn dinh dưỡng, bảo quản lên đến 12 tháng
              </div>
            </div>

            {/* Clean Hairline Business Contact Box */}
            <div className="border border-[#E2E2DC] bg-white p-6">
              <p className="text-xs font-semibold tracking-wide text-[#1B4332]">
                HỘ KINH DOANH NHÀ NẤM Á ÂU
              </p>
              <p className="mt-2 text-sm text-[#3F3F46]">
                Địa chỉ: Ấp Tân An, xã Tân An
              </p>
              <p className="mt-1.5 flex items-center gap-2 text-sm text-[#18181B]">
                <Phone className="h-4 w-4 shrink-0 text-[#1B4332]" aria-hidden="true" />
                <span>
                  Hotline &amp; Zalo kết nối:{' '}
                  <strong className="font-mono font-semibold tabular-nums">0903.867.170</strong>{' '}
                  (Ms. Dịu)
                </span>
              </p>
              <p className="mt-4 border-t border-[#EFEFEA] pt-3 text-xs font-medium text-[#52525B]">
                Uy tín tạo niềm tin · Chất lượng vươn tầm cao
              </p>
            </div>
          </div>

          {/* Right 4-Chapter Story Narrative */}
          <div className="space-y-8 lg:col-span-7">
            <article className="border border-[#E2E2DC] bg-white p-6 sm:p-8">
              <h3 className="font-display text-2xl font-bold text-[#18181B]">
                01. Khởi nguồn từ niềm đam mê nông nghiệp sạch
              </h3>
              <p className="mt-3 text-[15px] leading-[1.75] text-[#3F3F46]">
                Giữa nhịp sống hối hả của thời đại mới, tại vùng đất yên bình ấp Bình Chánh, xã Tân
                An, câu chuyện về Hộ kinh doanh nhà Nấm Á Âu được viết nên bằng tất cả tâm huyết,
                mồ hôi và tình yêu với nông nghiệp sạch của những người con gắn bó với ruộng đồng.
                Nhận thấy nhu cầu về thực phẩm an toàn, giàu dinh dưỡng ngày càng cao của người tiêu
                dùng, Nhà Nấm Á Âu ra đời với sứ mệnh mang đến những sản phẩm nấm chất lượng cao
                nhất, hoàn toàn tự nhiên và an toàn cho sức khỏe cộng đồng, vì thế Nấm mối đen được
                cấy meo từ nguồn tế bào của nấm mối tự nhiên.
              </p>
            </article>

            <article className="border border-[#E2E2DC] bg-white p-6 sm:p-8">
              <h3 className="font-display text-2xl font-bold text-[#18181B]">
                02. Giọt mồ hôi và khát vọng vươn lên
              </h3>
              <p className="mt-3 text-[15px] leading-[1.75] text-[#3F3F46]">
                Những ngày đầu thành lập không hề dễ dàng. Việc xây dựng cơ sở hạ tầng, kiểm soát
                nhiệt độ, độ ẩm và dinh dưỡng trong nhà nuôi trồng đòi hỏi sự tỉ mỉ và kiên nhẫn
                tuyệt đối. Có những đêm thức trắng để theo dõi sự phát triển của từng cụm nấm non,
                vượt qua bao thử thách về thời tiết và kỹ thuật, tập thể Nhà Nấm Á Âu chưa từng nản
                lòng. Từng cây nấm mối đen mập mạp, đậm vị ngọt tự nhiên lần lượt ra đời chính là
                minh chứng cho thành quả của sự nỗ lực không ngừng nghỉ.
              </p>

              <blockquote className="mt-6 border-y border-[#E2E2DC] py-5 font-display text-xl font-semibold italic leading-relaxed text-[#1B4332]">
                “Mỗi sản phẩm nấm làm ra không chỉ là thực phẩm, mà là cam kết về sức khỏe, là sự
                tận tâm gửi gắm từ vùng đất Tân An hiền hòa đến mọi gian bếp Việt.”
              </blockquote>
            </article>

            <article className="border border-[#E2E2DC] bg-white p-6 sm:p-8">
              <h3 className="font-display text-2xl font-bold text-[#18181B]">
                03. Khẳng định thương hiệu và vươn xa
              </h3>
              <p className="mt-3 text-[15px] leading-[1.75] text-[#3F3F46]">
                Bằng sự uy tín, chất lượng vượt trội và quy trình sản xuất khép kín từ nuôi trồng
                tươi đến các dòng sản phẩm sấy khô tiên tiến, Nhà Nấm Á Âu đã từng bước khẳng định
                được vị thế của mình trên thị trường. Không dừng lại ở thị trường địa phương, thương
                hiệu đang ngày càng vươn xa, mang nông sản sạch của quê hương đi muôn nơi, góp phần
                phát triển kinh tế địa phương và lan tỏa lối sống xanh.
              </p>
            </article>

            <article className="border border-[#E2E2DC] bg-white p-6 sm:p-8">
              <h3 className="font-display text-2xl font-bold text-[#18181B]">
                04. Hướng tới tương lai bền vững
              </h3>
              <p className="mt-3 text-[15px] leading-[1.75] text-[#3F3F46]">
                Hành trình phía trước còn dài, nhưng với nền tảng vững chắc từ tình yêu nghề và sự
                ủng hộ của quý khách hàng, Hộ kinh doanh nhà Nấm Á Âu tại ấp Bình Chánh, xã Tân An
                sẽ không ngừng đổi mới, nâng cao chất lượng dịch vụ và sản phẩm, viết tiếp những
                chương rực rỡ hơn trong chặng đường nông nghiệp xanh sạch đầy tự hào.
              </p>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
