'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { CategoryPageLayout } from '@/components/CategoryPageLayout';
import { getCatalogProducts, Product } from '@/lib/products';

const ELEMENTS: Record<string, { label: string; key: Product['element'] }> = {
  kim: { label: 'Kim', key: 'METAL' },
  moc: { label: 'Mộc', key: 'WOOD' },
  thuy: { label: 'Thủy', key: 'WATER' },
  hoa: { label: 'Hỏa', key: 'FIRE' },
  tho: { label: 'Thổ', key: 'EARTH' },
};

export default function ElementProductsPage() {
  const params = useParams<{ element: string }>();
  const element = ELEMENTS[String(params.element || '').toLowerCase()];
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    let active = true;
    getCatalogProducts().then((catalog) => {
      if (active && element) {
        setProducts(catalog.filter((product) => product.element === element.key));
      }
    });

    return () => {
      active = false;
    };
  }, [element]);

  return (
    <CategoryPageLayout
      title={element ? `Trang Sức Mệnh ${element.label}` : 'Không tìm thấy bản mệnh'}
      subtitle="Gợi ý theo ngũ hành"
      description={element
        ? `Khám phá trang sức có màu sắc và chất liệu thuộc hành ${element.label}. Gợi ý mang tính tham khảo văn hóa và sở thích cá nhân.`
        : 'Bản mệnh này hiện chưa có trong danh sách.'}
      products={products}
      accentColor="#D9B672"
    />
  );
}
