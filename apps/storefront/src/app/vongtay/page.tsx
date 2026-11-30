import { CategoryPageLayout } from '@/components/CategoryPageLayout';
import { getProductsByCategoryData } from '@/lib/products';

export default async function VongTayPage() {
  const products = await getProductsByCategoryData('vongtay');
  return (
    <CategoryPageLayout
      title="Vòng Tay"
      subtitle="PTrangSuc · Đá phong thủy thủ công"
      description="Vòng tay đá tự nhiên: thạch anh, ngọc bích, obsidian, ngọc trai và hơn 20 loại đá quý khác. Mỗi viên đá được chọn lọc kỹ và phối theo ngũ hành."
      products={products}
    />
  );
}
