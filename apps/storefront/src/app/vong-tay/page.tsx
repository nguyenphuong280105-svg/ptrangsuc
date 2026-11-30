import { CategoryPageLayout } from '@/components/CategoryPageLayout';
import { getProductsByCategoryData } from '@/lib/products';

export default async function VongTayAliasPage() {
  const vongTay = await getProductsByCategoryData('vongtay');
  const lacTay = await getProductsByCategoryData('lactay');
  const allWrist = [...vongTay, ...lacTay];

  return (
    <CategoryPageLayout
      title="Vòng Ngọc & Lắc Tay"
      subtitle="PTrangSuc · Đá phong thủy & kim hoàn thủ công"
      description="Khám phá các mẫu vòng ngọc bích, phỉ thúy, thạch anh tự nhiên và lắc tay vàng, bạc chạm khắc thủ công tinh xảo."
      products={allWrist}
    />
  );
}
