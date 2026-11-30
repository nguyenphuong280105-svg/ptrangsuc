import type { Metadata } from 'next';
import { getCatalogProducts } from '@/lib/products';
import { NguyetQuangCollectionClient } from '@/components/NguyetQuangCollectionClient';

export const metadata: Metadata = {
  title: 'Bộ Sưu Tập Nguyệt Quang | PTrangSuc – Tinh Hoa Vàng 18K & Ngọc Bích',
  description:
    'Khám phá Bộ sưu tập Nguyệt Quang tại PTrangSuc. Lấy cảm hứng từ vầng trăng rằm thanh tịnh và bích ngọc tròn lỗ vuông. Dáng gọn, từng chi tiết vàng 18K được bo tròn mượt mà, sẵn sàng đồng hành từ công sở thường nhật đến tiệc tối trang trọng.',
  openGraph: {
    title: 'Bộ Sưu Tập Nguyệt Quang | PTrangSuc',
    description:
      'Lấy cảm hứng từ vầng trăng rằm thanh tịnh và bích ngọc tròn lỗ vuông. Tuyệt tác kim hoàn vàng 18K và ngọc phỉ thúy thiên nhiên.',
    type: 'website',
    locale: 'vi_VN',
  },
};

export default async function NguyetQuangCollectionPage() {
  const all = await getCatalogProducts();

  // Find all products tagged with collection 'nguyet-quang'
  const tagged = all.filter((p) => p.collection === 'nguyet-quang');

  // Keep the collection useful when products have not been tagged yet.
  let collectionProducts = tagged;
  if (collectionProducts.length === 0) {
    collectionProducts = all.filter(
      (p) =>
        p.collection === 'nguyet-quang' ||
        p.name.includes('Nguyệt Quang') ||
        p.slug.includes('nguyet-quang') ||
        p.slug.includes('phi-thuy') ||
        p.slug.includes('ngoc-bich') ||
        p.slug.includes('trang-non') ||
        p.slug.includes('mat-trang')
    );
  }

  return <NguyetQuangCollectionClient initialProducts={collectionProducts} />;
}
