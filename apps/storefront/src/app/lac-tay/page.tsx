import { CategoryPageLayout } from '@/components/CategoryPageLayout';
import { getProductsByCategoryData } from '@/lib/products';

export default async function LacTayAliasPage() {
  const products = await getProductsByCategoryData('lactay');
  return (
    <CategoryPageLayout
      title="Lắc Tay"
      subtitle="PTrangSuc · Kim hoàn thủ công"
      description="Lắc tay vàng và bạc với charm thủ công tinh xảo. Khóa an toàn hai lớp, dây xích bền bỉ, thiết kế phù hợp đeo hàng ngày và các dịp đặc biệt."
      products={products}
    />
  );
}
