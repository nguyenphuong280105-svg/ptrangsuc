import { CategoryPageLayout } from '@/components/CategoryPageLayout';
import { getProductsByCategoryData } from '@/lib/products';

export default async function DayChuyenPage() {
  const products = await getProductsByCategoryData('daychuyen');
  return (
    <CategoryPageLayout
      title="Dây Chuyền"
      subtitle="PTrangSuc · Kim hoàn thủ công"
      description="Dây chuyền vàng 18K, bạc 925 và mặt dây đá quý tự nhiên. Từ thiết kế tối giản đến cầu kỳ — tìm chiếc dây chuyền mang ý nghĩa riêng của bạn."
      products={products}
    />
  );
}
