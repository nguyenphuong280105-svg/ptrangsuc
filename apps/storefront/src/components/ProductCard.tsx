'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShoppingBag, Check } from 'lucide-react';
import { formatVND } from '@ptrangsuc/shared-types';

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    slug: string;
    basePrice: number;
    element: string;
    material?: string;
    isFeatured?: boolean;
    description: string;
    images?: string[];
    variants?: any[];
    stockQuantity?: number;
    reservedQuantity?: number;
    availableQuantity?: number;
  };
  reason?: string;
  onAddToCart: (item: any) => void;
  onSelectProduct?: (product: any) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, reason, onAddToCart, onSelectProduct }) => {
  const [selectedSize, setSelectedSize] = useState<number>(160);
  const [selectedBead, setSelectedBead] = useState<number>(8);
  const [added, setAdded] = useState(false);
  const selectedVariant = product.variants?.find((variant) =>
    Number(variant.wristSizeMm) === selectedSize && Number(variant.beadSizeMm) === selectedBead
  ) || (product.variants?.length === 1 ? product.variants[0] : null);
  const availableQuantity = Number(selectedVariant?.availableQuantity ?? product.availableQuantity ?? 50);
  const isOutOfStock = (Boolean(product.variants?.length) && !selectedVariant) || availableQuantity <= 0;
  const isLowStock = availableQuantity > 0 && availableQuantity <= 3;

  const handleAdd = () => {
    if (isOutOfStock) return;
    onAddToCart({
      productId: product.id,
      variantId: selectedVariant?.id,
      variantSku: selectedVariant?.sku,
      productName: product.name,
      unitPrice: product.basePrice,
      quantity: 1,
      availableQuantity,
      wristSizeMm: selectedSize,
      beadSizeMm: selectedBead,
      imageUrl: product.images?.[0],
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  const elementLabelMap: Record<string, { label: string; badgeClass: string }> = {
    WOOD: { label: 'Mệnh Mộc · Ngọc Bích', badgeClass: 'bg-[#2C6350] text-[#F1E6D0]' },
    WATER: { label: 'Mệnh Thủy · Hắc Diệu', badgeClass: 'bg-[#1F4A63] text-[#F1E6D0]' },
    METAL: { label: 'Mệnh Kim · Thạch Anh', badgeClass: 'bg-[#8A6420] text-[#F1E6D0]' },
    FIRE: { label: 'Mệnh Hỏa · Ruby Đỏ', badgeClass: 'bg-[#9E2626] text-[#F1E6D0]' },
    EARTH: { label: 'Mệnh Thổ · Đàn Hương', badgeClass: 'bg-[#785A3E] text-[#F1E6D0]' },
  };

  const elementInfo = elementLabelMap[product.element] || {
    label: 'Vàng 18K & Ngọc',
    badgeClass: 'bg-[#5B2420] text-[#F4E9D2]',
  };

  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden bg-[#F7EFDF] border border-[rgba(63,23,19,0.22)] group hover:border-[#8A6420] transition-colors">
      <div>
        {/* Visual shot */}
        <div
          onClick={() => onSelectProduct && onSelectProduct(product)}
          className="relative aspect-[4/3] sm:aspect-square m-1 sm:m-2.5 overflow-hidden bg-[#EADBBE] cursor-pointer"
        >
          <img
            src={product.images?.[0] || '/images/products/placeholder-jewelry.svg'}
            width={1200}
            height={1200}
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/images/products/placeholder-jewelry.svg';
            }}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          {/* Badges */}
          <div className="absolute top-0 left-0 right-0 flex flex-col items-start">
            <span className={`max-w-full truncate px-1 sm:px-2.5 py-0.5 sm:py-1 text-[8.5px] sm:text-[15px] font-medium tracking-wide ${elementInfo.badgeClass}`}>
              {elementInfo.label}
            </span>
            {product.isFeatured && (
              <span className="px-1 sm:px-2 py-0.5 bg-[#8E2A24] text-white text-[8.5px] sm:text-[14px] font-medium">
                Mới
              </span>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="p-1.5 pt-0.5 sm:p-4 sm:pt-1 space-y-1 sm:space-y-2">
          <Link
            href={`/san-pham/${product.slug}`}
            className="font-serif text-[11.5px] sm:text-[23px] lg:text-[25px] text-[#292820] leading-tight sm:leading-snug hover:text-[#56624A] transition-colors line-clamp-2 min-h-[2.3em] block cursor-pointer"
          >
            {product.name}
          </Link>

          <p className="text-[9.5px] sm:text-[16px] text-[#7B5B46] line-clamp-1 sm:line-clamp-2 leading-snug sm:leading-[1.6]">
            {product.material ? product.material : product.description}
          </p>
          {isOutOfStock && <p className="text-[10px] sm:text-[17px] font-semibold text-red-800" role="status">Hết hàng</p>}
          {isLowStock && <p className="text-[10px] sm:text-[17px] font-semibold text-amber-800" role="status">Chỉ còn {availableQuantity} sản phẩm</p>}
          {reason && (
            <p className="border-l-2 border-[#D9B672] bg-[#FAF3E0] px-1.5 sm:px-3 py-1 sm:py-2 text-[9.5px] sm:text-[17px] leading-relaxed text-[#5B473B]">
              <strong>Lý do gợi ý:</strong> {reason}
            </p>
          )}

          {/* Size / Bead Controls */}
          <div className="space-y-0.5 sm:space-y-1.5 pt-1 sm:pt-2 border-t border-[rgba(63,23,19,0.15)] text-[9.5px] sm:text-[16px]">
            <span className="block text-[#7B5B46]">Cỡ cổ tay:</span>
            <div className="flex gap-0.5 sm:gap-1">
              {[150, 160, 170].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`min-w-0 flex-1 whitespace-nowrap px-0.5 sm:px-1.5 py-0.5 text-[9px] sm:text-[15px] border cursor-pointer ${
                    selectedSize === sz
                      ? 'border-[#5B2420] bg-[#5B2420] text-[#F4E9D2]'
                      : 'border-[rgba(63,23,19,0.22)] text-[#3F1713] hover:border-[#8A6420]'
                  }`}
                >
                  {sz / 10}cm
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-1 sm:block sm:space-y-1.5 text-[9.5px] sm:text-[16px]">
            <span className="block text-[#7B5B46] shrink-0">Cỡ hạt:</span>
            <div className="flex gap-0.5 sm:gap-1">
              {[8, 10].map((bd) => (
                <button
                  key={bd}
                  type="button"
                  onClick={() => setSelectedBead(bd)}
                  className={`whitespace-nowrap px-1 sm:px-2 py-0.5 text-[9px] sm:text-[15px] border cursor-pointer ${
                    selectedBead === bd
                      ? 'border-[#5B2420] bg-[#5B2420] text-[#F4E9D2]'
                      : 'border-[rgba(63,23,19,0.22)] text-[#3F1713] hover:border-[#8A6420]'
                  }`}
                >
                  {bd}mm
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Price & Add button */}
      <div className="mt-auto flex flex-col items-stretch gap-1 sm:gap-2 border-t border-[rgba(63,23,19,0.15)] p-1.5 pt-1 sm:p-4">
        <div>
          <span className="hidden sm:block text-[15px] text-[#7B5B46] uppercase tracking-[0.08em]">Giá niêm yết</span>
          <span className="whitespace-nowrap font-serif text-[12px] sm:text-[23px] lg:text-[25px] font-semibold text-[#3F1713] tracking-tight">
            {formatVND(product.basePrice)}
          </span>
        </div>

        <button
          onClick={handleAdd}
          disabled={isOutOfStock}
          className={`flex min-h-[28px] sm:min-h-[44px] w-full shrink-0 items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap border border-[#5B2420] px-1.5 sm:px-3 text-[10.5px] sm:text-[17px] font-medium transition-colors ${
            isOutOfStock ? 'cursor-not-allowed bg-gray-200 text-gray-600' :
            added
              ? 'cursor-pointer bg-[#5B2420] text-[#F4E9D2]'
              : 'cursor-pointer bg-transparent text-[#3F1713] hover:bg-[#5B2420] hover:text-[#F4E9D2]'
          }`}
        >
          {isOutOfStock ? <span>Hết hàng</span> : added ? (
            <>
              <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Đã thêm</span>
            </>
          ) : (
            <>
              <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Thêm giỏ</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
};
