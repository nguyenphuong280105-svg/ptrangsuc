import type { Metadata } from 'next';
import { TuVanNguHanhClient } from '@/components/TuVanNguHanhClient';

export const metadata: Metadata = {
  title: 'Tư vấn bản mệnh | PTrangSuc',
  description:
    'Tra cứu can chi, nạp âm, bản mệnh, màu sắc và đá phù hợp theo năm sinh; nhận gợi ý trang sức theo điều bạn đang hướng đến.',
  openGraph: {
    title: 'Tư vấn bản mệnh | PTrangSuc',
    description:
      'Tư vấn bản mệnh theo năm sinh và gợi ý trang sức phù hợp.',
    type: 'website',
    locale: 'vi_VN',
  },
};

export default function TuVanNguHanhPage() {
  return <TuVanNguHanhClient />;
}
