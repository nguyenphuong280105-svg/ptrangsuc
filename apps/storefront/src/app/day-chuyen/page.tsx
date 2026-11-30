import { CategoryPageLayout } from '@/components/CategoryPageLayout';
import { getProductsByCategoryData } from '@/lib/products';

export default async function DayChuyenAliasPage() {
  const products = await getProductsByCategoryData('daychuyen');
  return (
    <CategoryPageLayout
      title="Dây Chuyền & Vòng Cổ"
      subtitle="PTrangSuc · Kim hoàn thủ công"
      description="Dây chuyền vàng 18K, bạc 925 và mặt dây đá quý tự nhiên. Từ thiết kế tối giản đến cầu kỳ — tìm chiếc dây chuyền mang ý nghĩa riêng của bạn."
      products={products}
    />
  );
}
