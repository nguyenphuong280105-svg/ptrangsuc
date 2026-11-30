import { CategoryPageLayout } from '@/components/CategoryPageLayout';
import { getProductsByCategoryData } from '@/lib/products';

export default async function NhanPage() {
  const products = await getProductsByCategoryData('nhan');
  return (
    <CategoryPageLayout
      title="Nhẫn"
      subtitle="PTrangSuc · Kim hoàn thủ công"
      description="Bộ sưu tập nhẫn vàng 18K, bạc 925 và nhẫn ngọc tự nhiên được chế tác thủ công. Mỗi chiếc nhẫn mang theo câu chuyện riêng và năng lượng của loại đá quý."
      products={products}
    />
  );
}
