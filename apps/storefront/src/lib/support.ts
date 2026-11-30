export interface SupportMenuItem {
  slug: string;
  href: string;
  title: string;
  shortTitle: string;
  iconName: 'ruler' | 'shield' | 'refresh' | 'truck' | 'sparkles';
  description: string;
}

export const SUPPORT_PAGES: SupportMenuItem[] = [
  {
    slug: 'huong-dan-do-size',
    href: '/ho-tro/huong-dan-do-size',
    title: 'Hướng dẫn đo cỡ nhẫn & cổ tay',
    shortTitle: 'Đo cỡ nhẫn & cổ tay',
    iconName: 'ruler',
    description: 'Cách đo chuẩn xác tại nhà bằng dây hoặc giấy và bảng quy đổi kích thước chuẩn.',
  },
  {
    slug: 'chinh-sach-bao-hanh',
    href: '/ho-tro/chinh-sach-bao-hanh',
    title: 'Chính sách bảo hành 12 tháng',
    shortTitle: 'Bảo hành 12 tháng',
    iconName: 'shield',
    description: 'Bảo hành chấu đá, đánh bóng, làm sáng trọn đời và điều kiện áp dụng.',
  },
  {
    slug: 'doi-tra',
    href: '/ho-tro/doi-tra',
    title: 'Đổi trả miễn phí trong 7 ngày',
    shortTitle: 'Đổi trả 7 ngày',
    iconName: 'refresh',
    description: 'Chính sách đổi size hạt hoặc đổi mẫu mới miễn phí trong tuần đầu nhận hàng.',
  },
  {
    slug: 'van-chuyen',
    href: '/ho-tro/van-chuyen',
    title: 'Chính sách vận chuyển toàn quốc',
    shortTitle: 'Vận chuyển toàn quốc',
    iconName: 'truck',
    description: 'Miễn phí giao hàng, đóng gói hộp nhung niêm phong và quy trình đồng kiểm.',
  },
  {
    slug: 'bao-quan',
    href: '/ho-tro/bao-quan',
    title: 'Cách bảo quản vàng & ngọc quý',
    shortTitle: 'Bảo quản vàng & ngọc',
    iconName: 'sparkles',
    description: 'Bí quyết giữ gìn độ bóng của vàng 18K và nguồn năng lượng thuần khiết của ngọc tự nhiên.',
  },
  {
    slug: 'chinh-sach-bao-mat',
    href: '/ho-tro/chinh-sach-bao-mat',
    title: 'Chính sách bảo mật thông tin',
    shortTitle: 'Chính sách bảo mật',
    iconName: 'shield',
    description: 'Cách PTrangSuc thu thập, sử dụng, bảo vệ dữ liệu cá nhân và quyền của quý khách.',
  },
];
