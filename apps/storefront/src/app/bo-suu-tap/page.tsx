import type { Metadata } from 'next';
import { getCatalogProducts } from '@/lib/products';
import { CollectionsListingClient } from '@/components/CollectionsListingClient';

export const metadata: Metadata = {
  title: 'Bộ Sưu Tập Trang Sức Cao Cấp | PTrangSuc – Vàng, Bạc & Ngọc',
  description:
    'Khám phá các bộ sưu tập trang sức độc bản tại PTrangSuc: Bộ sưu tập Nguyệt Quang, Hoàng Kim, Bích Ngọc Phỉ Thúy và Hỷ Lạc. Chế tác thủ công từ vàng 18K và ngọc tự nhiên.',
};

export default async function BoSuuTapPage() {
  const all = await getCatalogProducts();
  const featured = all.filter((p) => p.isFeatured || p.collection === 'nguyet-quang');
  const products = featured.length > 0 ? featured : all.slice(0, 8);

  return <CollectionsListingClient featuredProducts={products} />;
}
