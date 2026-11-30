import { CategoryPageLayout } from '@/components/CategoryPageLayout';
import { getProductsByCategoryData } from '@/lib/products';

export default async function BongTaiAliasPage() {
  const products = await getProductsByCategoryData('bongtai');
  return (
    <CategoryPageLayout
      title="Bông Tai"
      subtitle="PTrangSuc · Nét duyên tinh tế"
      description="Bông tai vàng 14K, 18K và bạc 925 đính ngọc trai biển, ruby, thạch anh thiên nhiên. Thiết kế nhẹ nhàng, êm ái cho làn da nhạy cảm."
      products={products}
    />
  );
}
