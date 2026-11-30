import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SupportPageLayout } from '@/components/SupportPageLayout';
import { SUPPORT_PAGES } from '@/lib/support';
import {
  Ruler, ShieldCheck, RefreshCw, Truck, Sparkles,
  CheckCircle2, AlertCircle, HelpCircle, ArrowRight
} from 'lucide-react';
import Link from 'next/link';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return SUPPORT_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = SUPPORT_PAGES.find((p) => p.slug === slug);
  if (!page) return { title: 'Hỗ trợ khách hàng | PTrangSuc' };

  return {
    title: `${page.title} | PTrangSuc – Trang Sức Thủ Công`,
    description: page.description,
  };
}

export default async function SupportDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const pageInfo = SUPPORT_PAGES.find((p) => p.slug === slug);

  if (!pageInfo) {
    notFound();
  }

  return (
    <SupportPageLayout
      currentSlug={slug}
      title={pageInfo.title}
      subtitle={pageInfo.description}
    >
      {slug === 'huong-dan-do-size' && <SizeGuideContent />}
      {slug === 'chinh-sach-bao-hanh' && <WarrantyContent />}
      {slug === 'doi-tra' && <ReturnsContent />}
      {slug === 'van-chuyen' && <ShippingContent />}
      {slug === 'bao-quan' && <JewelryCareContent />}
      {slug === 'chinh-sach-bao-mat' && <PrivacyContent />}
    </SupportPageLayout>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// NỘI DUNG 1: HƯỚNG DẪN ĐO SIZE
// ─────────────────────────────────────────────────────────────────────────────
function SizeGuideContent() {
  const ringSizes = [
    { size: 7, diameter: '15.0 mm', circumference: '47.0 mm' },
    { size: 8, diameter: '15.3 mm', circumference: '48.0 mm' },
    { size: 9, diameter: '15.6 mm', circumference: '49.0 mm' },
    { size: 10, diameter: '16.0 mm', circumference: '50.2 mm' },
    { size: 11, diameter: '16.3 mm', circumference: '51.2 mm' },
    { size: 12, diameter: '16.6 mm', circumference: '52.1 mm' },
    { size: 13, diameter: '17.0 mm', circumference: '53.4 mm' },
    { size: 14, diameter: '17.3 mm', circumference: '54.3 mm' },
    { size: 15, diameter: '17.6 mm', circumference: '55.3 mm' },
    { size: 16, diameter: '18.0 mm', circumference: '56.5 mm' },
    { size: 17, diameter: '18.3 mm', circumference: '57.5 mm' },
    { size: 18, diameter: '18.6 mm', circumference: '58.4 mm' },
  ];

  return (
    <>
      <div className="bg-[#F7EFDF] border-l-4 border-[#8A6420] p-4 text-xs text-[#5B3A28] leading-relaxed">
        <strong>Lưu ý quan trọng:</strong> Kích thước ngón tay có thể thay đổi nhẹ theo nhiệt độ cơ thể và thời điểm trong ngày (ngón tay thường nở hơn vào buổi tối hoặc khi trời ấm). PTrangSuc <strong>miễn phí đổi size lần đầu trong 7 ngày</strong> nếu chiếc nhẫn chưa thật sự vừa vặn.
      </div>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713] flex items-center gap-2">
          <span className="w-6 h-6 bg-[#5B2420] text-[#F4E9D2] text-xs flex items-center justify-center font-bold">1</span>
          Cách đo cỡ nhẫn tại nhà bằng chỉ hoặc dải giấy
        </h2>
        <p className="text-xs text-[#5A584D]">
          Đây là phương pháp đơn giản nhất với độ chính xác cao khi bạn chưa có sẵn chiếc nhẫn mẫu.
        </p>

        <ol className="space-y-3 pl-4 list-decimal text-xs text-[#3A3830]">
          <li><strong>Chuẩn bị:</strong> Một sợi chỉ nhỏ (hoặc mảnh giấy bản rộng khoảng 5mm), một cây bút và một chiếc thước kẻ milimet.</li>
          <li><strong>Quấn quanh ngón tay:</strong> Quấn sợi chỉ quanh đốt ngón tay đeo nhẫn. Kéo vừa khít, không siết quá chặt và không để lỏng. Lưu ý kéo thử qua khớp ngón tay để nhẫn có thể trượt qua dễ dàng.</li>
          <li><strong>Đánh dấu:</strong> Dùng bút chấm một điểm tại vị trí hai đầu sợi chỉ gặp nhau.</li>
          <li><strong>Đo chiều dài:</strong> Trải thẳng sợi chỉ trên mặt phẳng và đo từ điểm đầu đến điểm đã đánh dấu. Chiều dài này chính là <em>chu vi ngón tay</em> (mm).</li>
          <li><strong>Tra bảng kích thước:</strong> Đối chiếu số đo vừa đo được với bảng quy đổi size nhẫn chuẩn dưới đây.</li>
        </ol>
      </section>

      {/* Bảng quy đổi */}
      <section className="space-y-3 pt-2">
        <h3 className="font-serif text-xl font-semibold text-[#3F1713]">
          Bảng quy đổi size nhẫn tiêu chuẩn PTrangSuc
        </h3>
        <div className="overflow-x-auto border border-[rgba(63,23,19,0.22)]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#5B2420] text-[#F4E9D2]">
                <th className="p-2.5 font-semibold">Size nhẫn</th>
                <th className="p-2.5 font-semibold">Đường kính lọt lòng</th>
                <th className="p-2.5 font-semibold">Chu vi ngón tay</th>
                <th className="p-2.5 font-semibold hidden sm:table-cell">Gợi ý đối tượng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(63,23,19,0.15)] bg-white">
              {ringSizes.map((row, i) => (
                <tr key={row.size} className={i % 2 === 0 ? 'bg-[#FCFAF7]' : 'bg-white'}>
                  <td className="p-2.5 font-bold text-[#8A6420]">Size {row.size}</td>
                  <td className="p-2.5">{row.diameter}</td>
                  <td className="p-2.5">{row.circumference}</td>
                  <td className="p-2.5 text-[#7B5B46] hidden sm:table-cell">
                    {row.size <= 10 ? 'Nữ tay nhỏ / ngón áp út' : row.size <= 14 ? 'Nữ ngón giữa / Nam tay nhỏ' : 'Nam ngón giữa / ngón cái'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Cách đo cổ tay */}
      <section className="space-y-4 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713] flex items-center gap-2">
          <span className="w-6 h-6 bg-[#5B2420] text-[#F4E9D2] text-xs flex items-center justify-center font-bold">2</span>
          Cách đo cỡ cổ tay cho vòng ngọc &amp; lắc tay
        </h2>

        <ul className="space-y-2 text-xs text-[#3A3830]">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span><strong>Đo sát cổ tay:</strong> Dùng thước dây mềm quấn quanh điểm nhỏ nhất của cổ tay (sát khớp xương cổ tay). Ghi lại số đo sát (ví dụ: 15.5 cm).</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span><strong>Vòng hạt đá phong thủy:</strong> Cộng thêm <strong>1.5 cm</strong> để có độ cử động êm ái, hạt ôm vừa cổ tay không tạo vết hằn.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span><strong>Lắc tay xích vàng / bạc:</strong> Cộng thêm <strong>1.5 – 2.0 cm</strong> tùy gu đeo ôm sát hay buông lơi duyên dáng. Mọi lắc tay của PTrangSuc đều đính kèm 2cm mắt xích điều chỉnh.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span><strong>Vòng ngọc phỉ thúy nguyên khối:</strong> Đo bề ngang lòng bàn tay tại vị trí rộng nhất khi chụm 4 ngón tay lại để chọn ni vòng (đường kính lọt lòng 52mm – 60mm).</span>
          </li>
        </ul>
      </section>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// NỘI DUNG 2: CHÍNH SÁCH BẢO HÀNH
// ─────────────────────────────────────────────────────────────────────────────
function WarrantyContent() {
  return (
    <>
      <div className="bg-[#F7EFDF] border-l-4 border-[#8A6420] p-4 text-xs text-[#5B3A28] leading-relaxed">
        PTrangSuc cam kết đồng hành cùng vẻ đẹp của món trang sức suốt vòng đời sử dụng với chính sách bảo hành <strong>12 tháng toàn diện</strong> và <strong>vệ sinh, làm mới trọn đời miễn phí</strong>.
      </div>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          1. Phạm vi bảo hành miễn phí 12 tháng
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-[#FCFAF7] border border-[rgba(63,23,19,0.15)]">
            <b className="text-[#8A6420] block mb-1">Gắn lại đá tấm tự nhiên</b>
            <p className="text-[#5A584D]">Miễn phí gắn lại các viên đá tấm (dưới 2mm) nếu rơi chấu do lỗi kỹ thuật chế tác.</p>
          </div>
          <div className="p-3 bg-[#FCFAF7] border border-[rgba(63,23,19,0.15)]">
            <b className="text-[#8A6420] block mb-1">Đánh bóng &amp; làm sáng</b>
            <p className="text-[#5A584D]">Miễn phí đánh bóng, siêu âm làm sạch bề mặt ngọc và xi mới vàng 18K / bạch kim.</p>
          </div>
          <div className="p-3 bg-[#FCFAF7] border border-[rgba(63,23,19,0.15)]">
            <b className="text-[#8A6420] block mb-1">Hàn nối mối nối &amp; chốt khóa</b>
            <p className="text-[#5A584D]">Chỉnh sửa khóa càng cua, thay lò xo chốt bông tai hoặc hàn nối mắt xích bị tuột mối hàn.</p>
          </div>
          <div className="p-3 bg-[#FCFAF7] border border-[rgba(63,23,19,0.15)]">
            <b className="text-[#8A6420] block mb-1">Thay dây tơ co giãn vòng tay</b>
            <p className="text-[#5A584D]">Miễn phí thay sợi dây co giãn 4 lớp nhập khẩu Nhật Bản trọn đời cho các vòng đá phong thủy.</p>
          </div>
        </div>
      </section>

      <section className="space-y-4 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          2. Điều kiện tiếp nhận bảo hành
        </h2>
        <ul className="space-y-2 text-xs text-[#3A3830]">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span>Sản phẩm có dấu khắc logo <strong>PTrangSuc</strong> hoặc mộc tuổi vàng (18K / 14K / 10K / 925).</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span>Khách hàng cung cấp số điện thoại đặt hàng hoặc mã hóa đơn điện tử lúc mua hàng.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span>Sản phẩm còn trong thời hạn 12 tháng tính từ ngày giao hàng thành công.</span>
          </li>
        </ul>
      </section>

      <section className="space-y-4 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          3. Trường hợp không thuộc phạm vi bảo hành miễn phí
        </h2>
        <ul className="space-y-2 text-xs text-[#3A3830]">
          <li className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#B3302F] shrink-0 mt-0.5" />
            <span>Sản phẩm bị biến dạng nặng, đứt gãy do ngoại lực đè nén hoặc va đập cơ học nghiêm trọng.</span>
          </li>
          <li className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#B3302F] shrink-0 mt-0.5" />
            <span>Rơi mất toàn bộ viên đá quý chủ (ruby, sapphire, ngọc bích khối lớn). Trường hợp này xưởng hỗ trợ tính giá đá gốc ưu đãi.</span>
          </li>
          <li className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#B3302F] shrink-0 mt-0.5" />
            <span>Sản phẩm đã từng qua sửa chữa hoặc hàn nối tại các cơ sở kim hoàn khác không thuộc hệ thống PTrangSuc.</span>
          </li>
        </ul>
      </section>

      <section className="space-y-3 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          4. Quy trình bảo hành 3 bước
        </h2>
        <div className="space-y-2 text-xs text-[#3A3830]">
          <p><strong>Bước 1:</strong> Gọi hotline 0865 586 210 hoặc gửi hình ảnh tình trạng trang sức qua Zalo tư vấn.</p>
          <p><strong>Bước 2:</strong> Bưu tá PTrangSuc đến nhận hàng bảo hành tại nhà hoặc quý khách gửi về xưởng chế tác.</p>
          <p><strong>Bước 3:</strong> Nghệ nhân kim hoàn hoàn thiện và gửi trả trang sức sáng bóng tận tay sau <strong>3 – 5 ngày làm việc</strong>.</p>
        </div>
      </section>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// NỘI DUNG 3: ĐỔI TRẢ MIỄN PHÍ TRONG 7 NGÀY
// ─────────────────────────────────────────────────────────────────────────────
function ReturnsContent() {
  return (
    <>
      <div className="bg-[#F7EFDF] border-l-4 border-[#8A6420] p-4 text-xs text-[#5B3A28] leading-relaxed">
        Để quý khách an tâm trọn vẹn khi mua trang sức hoặc quà tặng trực tuyến, PTrangSuc áp dụng chính sách <strong>đổi size, đổi mẫu miễn phí trong 07 ngày đầu tiên</strong> kể từ lúc nhận bưu phẩm.
      </div>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          1. Điều kiện áp dụng đổi trả
        </h2>
        <ul className="space-y-2 text-xs text-[#3A3830]">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span>Sản phẩm còn nguyên trạng, chưa qua sử dụng, không bị trầy xước hay móp méo.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span>Đầy đủ hộp lót nhung, túi quà, khăn lau, tem kiểm định đá quý và thư cảm ơn viết tay.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span>Thời gian thông báo đổi trả không quá <strong>07 ngày</strong> tính theo dấu bưu phát thành công.</span>
          </li>
        </ul>
      </section>

      <section className="space-y-4 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          2. Các trường hợp đổi trả
        </h2>
        <div className="space-y-3 text-xs">
          <div className="p-3 bg-[#FCFAF7] border border-[rgba(63,23,19,0.15)]">
            <b className="text-[#3F1713] block mb-1">Đổi kích thước (nhẫn, vòng, lắc)</b>
            <p className="text-[#5A584D]">Miễn phí 100% công chỉnh size lần đầu. PTrangSuc chịu toàn bộ phí bưu tá chuyển đổi 2 chiều.</p>
          </div>
          <div className="p-3 bg-[#FCFAF7] border border-[rgba(63,23,19,0.15)]">
            <b className="text-[#3F1713] block mb-1">Đổi sang mẫu trang sức khác</b>
            <p className="text-[#5A584D]">Quý khách có thể đổi sang sản phẩm có giá trị bằng hoặc cao hơn (bù thêm chênh lệch) hoặc giá trị thấp hơn (được hoàn lại phần dư).</p>
          </div>
          <div className="p-3 bg-[#FCFAF7] border border-[rgba(63,23,19,0.15)]">
            <b className="text-[#3F1713] block mb-1">Hoàn tiền 100% khi có lỗi chế tác</b>
            <p className="text-[#5A584D]">Nếu sản phẩm không đúng mô tả, sai chất liệu vàng ngọc hoặc phát sinh lỗi do nhà sản xuất, quý khách được hoàn tiền 100% ngay.</p>
          </div>
        </div>
      </section>

      <section className="space-y-3 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          3. Thời gian hoàn tiền
        </h2>
        <p className="text-xs text-[#3A3830] leading-relaxed">
          Sau khi chuyên viên nhận được kiện hàng và thẩm định tình trạng trang sức, số tiền hoàn trả sẽ được chuyển vào tài khoản ngân hàng của quý khách trong vòng <strong>24h – 48h làm việc</strong>.
        </p>
      </section>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// NỘI DUNG 4: CHÍNH SÁCH VẬN CHUYỂN
// ─────────────────────────────────────────────────────────────────────────────
function ShippingContent() {
  return (
    <>
      <div className="bg-[#F7EFDF] border-l-4 border-[#8A6420] p-4 text-xs text-[#5B3A28] leading-relaxed">
        Trang sức là tài sản quý giá và kỷ vật trân trọng. Mọi đơn hàng tại PTrangSuc đều được áp dụng chính sách <strong>miễn phí vận chuyển toàn quốc</strong> với quy chuẩn đóng gói bảo mật cao cấp nhất.
      </div>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          1. Thời gian giao hàng dự kiến
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-4 bg-[#FCFAF7] border border-[rgba(63,23,19,0.15)]">
            <b className="text-[#8A6420] text-sm block mb-1">Nội thành Hà Nội &amp; TP.HCM</b>
            <p className="text-[#3A3830] font-semibold text-base mb-1">24h – 48h</p>
            <p className="text-[#7B5B46]">Hỗ trợ giao hỏa tốc trong 4 giờ đối với quà tặng sinh nhật hoặc kỷ niệm khẩn cấp (vui lòng liên hệ hotline 0865 586 210).</p>
          </div>
          <div className="p-4 bg-[#FCFAF7] border border-[rgba(63,23,19,0.15)]">
            <b className="text-[#8A6420] text-sm block mb-1">Các tỉnh thành khác toàn quốc</b>
            <p className="text-[#3A3830] font-semibold text-base mb-1">2 – 4 ngày làm việc</p>
            <p className="text-[#7B5B46]">Vận chuyển qua dịch vụ phát hàng bảo đảm chuyển phát nhanh đến tận xã, phường.</p>
          </div>
        </div>
      </section>

      <section className="space-y-4 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          2. Tiêu chuẩn đóng gói quà tặng cao cấp
        </h2>
        <ul className="space-y-2 text-xs text-[#3A3830]">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span><strong>Hộp nhung lót lụa cao cấp:</strong> Mỗi món trang sức nằm êm ái trong hộp nhung đỏ trầm hoặc gỗ sơn mài chống sốc.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span><strong>Thiệp viết tay trang trọng:</strong> Kèm thiệp calligraphy ép kim mang lời chúc riêng do quý khách yêu cầu.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span><strong>Tem niêm phong bảo mật 2 lớp:</strong> Đảm bảo kiện hàng chưa từng bị cạy mở trước khi đến tay người nhận.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span><strong>Bảo hiểm 100% giá trị hàng hóa:</strong> PTrangSuc chịu trách nhiệm toàn bộ nếu xảy ra thất lạc hoặc hư hỏng trong quá trình vận chuyển.</span>
          </li>
        </ul>
      </section>

      <section className="space-y-4 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          3. Quyền lợi đồng kiểm hàng khi nhận
        </h2>
        <p className="text-xs text-[#3A3830] leading-relaxed">
          Quý khách hoàn toàn được quyền <strong>mở kiện hàng đồng kiểm cùng bưu tá</strong> trước khi ký nhận hoặc thanh toán tiền thu hộ (COD). Nếu phát hiện sai sót về chủng loại hay hư hỏng, quý khách có thể từ chối nhận mà không mất bất kỳ chi phí nào.
        </p>
      </section>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// NỘI DUNG 5: CÁCH BẢO QUẢN VÀNG & NGỌC QUÝ
// ─────────────────────────────────────────────────────────────────────────────
function JewelryCareContent() {
  return (
    <>
      <div className="bg-[#F7EFDF] border-l-4 border-[#8A6420] p-4 text-xs text-[#5B3A28] leading-relaxed">
        <em>"Ngọc dưỡng người, người dưỡng ngọc"</em> — Đá tự nhiên và kim loại quý càng đeo thường xuyên càng bóng đẹp, tuy nhiên việc chăm sóc đúng cách sẽ giữ vẹn nguyên linh khí và độ rực rỡ qua năm tháng.
      </div>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          1. Tránh tiếp xúc với hóa chất &amp; mỹ phẩm
        </h2>
        <ul className="space-y-2 text-xs text-[#3A3830]">
          <li className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span><strong>Nguyên tắc "Đeo sau cùng, tháo đầu tiên":</strong> Chỉ đeo trang sức sau khi đã trang điểm, xịt nước hoa và thoa kem dưỡng da ít nhất 10 phút.</span>
          </li>
          <li className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span><strong>Tháo trang sức khi làm việc nhà:</strong> Tránh các chất tẩy rửa chứa clo, thuốc tẩy, nước rửa chén vì có thể làm mờ mặt ngọc và xỉn màu bạc 925.</span>
          </li>
          <li className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#8A6420] shrink-0 mt-0.5" />
            <span><strong>Tránh nước hồ bơi &amp; suối khoáng:</strong> Nước clo bể bơi và lưu huỳnh suối khoáng nóng sẽ làm biến tính bề mặt vàng 10K/14K và làm xỉn bạc nhanh chóng.</span>
          </li>
        </ul>
      </section>

      <section className="space-y-4 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          2. Hướng dẫn vệ sinh định kỳ tại nhà
        </h2>
        <ol className="space-y-2.5 pl-4 list-decimal text-xs text-[#3A3830]">
          <li><strong>Pha nước ấm:</strong> Dùng một chén nước ấm (khoảng 35°C), pha vài giọt sữa tắm trẻ em dịu nhẹ hoặc xà phòng không cồn.</li>
          <li><strong>Lau rửa nhẹ:</strong> Ngâm trang sức trong 3 – 5 phút, dùng bàn chải lông siêu mềm chải nhẹ quanh kẽ chấu giữ đá.</li>
          <li><strong>Xả sạch:</strong> Rửa lại dưới vòi nước ấm nhẹ nhàng (nhớ chặn nắp bồn rửa để tránh tuột rơi).</li>
          <li><strong>Lau khô:</strong> Dùng khăn sợi nhỏ (microfiber) thấm khô hoàn toàn trước khi đeo lại hoặc cất vào hộp.</li>
        </ol>
      </section>

      <section className="space-y-4 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          3. Cất giữ riêng biệt trong hộp nhung
        </h2>
        <p className="text-xs text-[#3A3830] leading-relaxed">
          Mỗi loại đá quý có độ cứng Mohs khác nhau (Kim cương 10, Ruby/Sapphire 9, Ngọc Bích 6.5, Thạch anh 7, Ngọc trai 3.5). Nếu để lẫn vào nhau, viên đá cứng hơn sẽ gây trầy xước bề mặt viên đá mềm hơn. Luôn đặt từng món trong từng ngăn nhung riêng biệt đi kèm khi mua tại PTrangSuc.
        </p>
      </section>

      <section className="space-y-3 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          4. Chăm sóc chuyên sâu tại xưởng kim hoàn
        </h2>
        <p className="text-xs text-[#3A3830] leading-relaxed">
          Mỗi 6 tháng, quý khách hãy mang hoặc gửi trang sức về xưởng PTrangSuc để các nghệ nhân <strong>kiểm tra độ chắc chắn của chấu đá</strong>, <strong>siêu âm làm sạch bã bụi li ti</strong> và <strong>đánh bóng miễn phí trọn đời</strong>.
        </p>
      </section>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// NỘI DUNG 6: CHÍNH SÁCH BẢO MẬT THÔNG TIN
// ─────────────────────────────────────────────────────────────────────────────
function PrivacyContent() {
  return (
    <>
      <div className="bg-[#F7EFDF] border-l-4 border-[#8A6420] p-4 text-xs text-[#5B3A28] leading-relaxed">
        <strong>Cam kết bảo mật tối cao:</strong> PTrangSuc tuyệt đối tôn trọng và bảo vệ thông tin riêng tư của khách hàng. Mọi dữ liệu thu thập chỉ phục vụ việc xử lý đơn hàng, chế tác trang sức theo yêu cầu và chăm sóc hậu mãi, tuân thủ nghiêm ngặt theo <strong>Nghị định 13/2023/NĐ-CP về Bảo vệ Dữ liệu Cá nhân</strong>.
      </div>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          1. Mục đích thu thập thông tin cá nhân
        </h2>
        <p className="text-xs text-[#3A3830] leading-relaxed">
          Khi quý khách đặt hàng, tư vấn kích cỡ hoặc thiết kế vòng tay 3D, chúng tôi chỉ thu thập những thông tin thiết yếu nhất bao gồm:
        </p>
        <ul className="space-y-2 pl-4 list-disc text-xs text-[#3A3830]">
          <li><strong>Họ tên và số điện thoại liên hệ:</strong> Dùng để xác nhận đơn hàng, gửi mã vận đơn và liên hệ giao hàng.</li>
          <li><strong>Địa chỉ giao nhận hàng:</strong> Đảm bảo kiện trang sức được giao tận tay quý khách an toàn và bảo mật.</li>
          <li><strong>Địa chỉ Email:</strong> Gửi biên lai đơn hàng điện tử, thông báo tiến độ chế tác và mã ưu đãi dành riêng (nếu quý khách đồng ý nhận).</li>
          <li><strong>Thông tin năm sinh / bản mệnh (tùy chọn):</strong> Chỉ phục vụ việc tư vấn loại đá phong thủy tương sinh, kích thước hạt và charm tương hợp theo ngũ hành.</li>
        </ul>
      </section>

      <section className="space-y-4 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          2. Phạm vi sử dụng thông tin
        </h2>
        <p className="text-xs text-[#3A3830] leading-relaxed">
          PTrangSuc cam kết <strong>không bán, chia sẻ hoặc cho thuê dữ liệu cá nhân</strong> cho bất kỳ bên thứ ba nào vì mục đích thương mại. Thông tin chỉ được chia sẻ trong phạm vi cần thiết với:
        </p>
        <ul className="space-y-2 pl-4 list-disc text-xs text-[#3A3830]">
          <li><strong>Đơn vị vận chuyển uy tín (Viettel Post, GHTK, EMS):</strong> Chỉ cung cấp họ tên, SĐT và địa chỉ giao hàng để thực hiện vận chuyển phát tận nơi.</li>
          <li><strong>Cơ quan pháp luật:</strong> Chỉ khi có yêu cầu bằng văn bản chính thức từ cơ quan quản lý nhà nước có thẩm quyền theo quy định pháp luật.</li>
        </ul>
      </section>

      <section className="space-y-4 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          3. Bảo mật thanh toán & Giao dịch ngân hàng
        </h2>
        <p className="text-xs text-[#3A3830] leading-relaxed">
          Hệ thống thanh toán tự động của PTrangSuc tích hợp công nghệ mã hóa chuẩn ngân hàng VietQR qua cổng SePay:
        </p>
        <ul className="space-y-2 pl-4 list-disc text-xs text-[#3A3830]">
          <li><strong>Không lưu trữ thông tin tài khoản ngân hàng / thẻ của khách hàng:</strong> Quý khách quét mã QR trực tiếp trên ứng dụng Mobile Banking của mình, tiền được chuyển thẳng tới tài khoản định danh của cửa hàng mà không qua trung gian lưu trữ thẻ.</li>
          <li><strong>Mã hóa đường truyền an toàn (SSL/TLS 256-bit):</strong> Mọi dữ liệu trao đổi giữa thiết bị người dùng và máy chủ đều được mã hóa toàn vẹn.</li>
        </ul>
      </section>

      <section className="space-y-4 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          4. Quyền của khách hàng đối với thông tin cá nhân
        </h2>
        <p className="text-xs text-[#3A3830] leading-relaxed">
          Quý khách có toàn quyền kiểm soát thông tin cá nhân của mình bất kỳ lúc nào:
        </p>
        <ul className="space-y-2 pl-4 list-disc text-xs text-[#3A3830]">
          <li><strong>Quyền yêu cầu kiểm tra, chỉnh sửa hoặc xóa dữ liệu:</strong> Quý khách có thể liên hệ trực tiếp bộ phận CSKH để yêu cầu xóa toàn bộ lịch sử thông tin liên lạc khỏi hệ thống lưu trữ.</li>
          <li><strong>Quyền hủy nhận email tin tức / ưu đãi:</strong> Quý khách chỉ cần bấm vào đường liên kết <em>"Hủy đăng ký nhận tin" (Unsubscribe)</em> ở cuối bất kỳ email nào được gửi từ hệ thống PTrangSuc, hoặc nhắn tin cho ban quản trị để được hỗ trợ tức thì.</li>
        </ul>
      </section>

      <section className="space-y-3 pt-4 border-t border-[rgba(63,23,19,0.15)]">
        <h2 className="font-serif text-2xl font-semibold text-[#3F1713]">
          5. Thông tin liên hệ giải quyết khiếu nại bảo mật
        </h2>
        <p className="text-xs text-[#3A3830] leading-relaxed">
          Mọi thắc mắc, phản ánh hoặc yêu cầu liên quan đến chính sách bảo mật thông tin, quý khách vui lòng liên hệ:
        </p>
        <div className="bg-[#FFF8EC] border border-[#E8DAC2] rounded-lg p-4 text-xs text-[#5B3A28] space-y-1.5">
          <p><strong>Bộ phận Bảo vệ Dữ liệu Khách hàng — PTrangSuc</strong></p>
          <p>Hotline hỗ trợ: <strong className="text-[#8A6420]">0865 586 210</strong> (8:00 – 21:00 hàng ngày)</p>
          <p>Email tiếp nhận: <strong className="text-[#8A6420]">cskh@ptrangsuc.vn</strong></p>
          <p>Địa chỉ xưởng chế tác: Số 68 Đường Kim Hoàn, Quận Cầu Giấy, Hà Nội</p>
        </div>
      </section>
    </>
  );
}
