import { CategoryPageLayout } from '@/components/CategoryPageLayout';
import { getProductsByCategoryData } from '@/lib/products';

export default async function BongTaiPage() {
  const products = await getProductsByCategoryData('bongtai');
  return (
    <CategoryPageLayout
      title="Bông Tai"
      subtitle="PTrangSuc · Kim hoàn thủ công"
      description="Bông tai vàng 14K–18K và bạc 925, từ dáng khuyên tối giản đến thả dài sang trọng. Chất liệu không gây dị ứng, an toàn cho da nhạy cảm."
      products={products}
    />
  );
}
