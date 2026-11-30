import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PTrangSuc Quản Trị – Quản Lý Đơn Hàng & Xưởng Kim Hoàn',
  description: 'Trang quản trị tập trung của PTrangSuc: Đơn hàng, Tồn kho vàng bạc ngọc, Quản lý vật liệu & Vòng đời chế tác.',
  robots: { index: false, follow: false, noarchive: true },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-[#F7F5EF] text-[#302F29]">
        {children}
      </body>
    </html>
  );
}
