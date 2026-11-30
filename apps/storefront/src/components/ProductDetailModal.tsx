'use client';

import React, { useState } from 'react';
import { X, Check, ShoppingBag, ShieldCheck, Heart, Sparkles, Ruler } from 'lucide-react';
import { formatVND } from '@ptrangsuc/shared-types';

interface ProductDetailModalProps {
  product: any | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (item: any) => void;
  onOpenSizeGuide: () => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  isOpen,
  onClose,
  onAddToCart,
  onOpenSizeGuide,
}) => {
  const [selectedSize, setSelectedSize] = useState<number>(160);
  const [selectedBead, setSelectedBead] = useState<number>(8);
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'desc' | 'specs' | 'warranty'>('desc');
  const [added, setAdded] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0);

  if (!isOpen || !product) return null;

  const selectedVariant = product.variants?.find((variant: any) =>
    Number(variant.wristSizeMm) === selectedSize && Number(variant.beadSizeMm) === selectedBead
  ) || (product.variants?.length === 1 ? product.variants[0] : null);
  const availableQuantity = Number(selectedVariant?.availableQuantity ?? product.availableQuantity ?? 50);
  const isOutOfStock = (Boolean(product.variants?.length) && !selectedVariant) ||
    availableQuantity <= 0;
  const isLowStock = availableQuantity > 0 && availableQuantity <= 3;

  const handleAdd = () => {
    if (isOutOfStock) return;
    onAddToCart({
      productId: product.id,
      variantId: selectedVariant?.id,
      variantSku: selectedVariant?.sku,
      productName: product.name,
      unitPrice: product.basePrice,
      quantity,
      wristSizeMm: selectedSize,
      beadSizeMm: selectedBead,
      imageUrl: product.images?.[0],
    });
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-[#EFE4CE] text-[#3F1713] border border-[rgba(63,23,19,0.3)] max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col md:flex-row">
        
        {/* Left: Image / Visual Area */}
        <div className="md:w-1/2 p-6 bg-[#EADBBE] border-b md:border-b-0 md:border-r border-[rgba(63,23,19,0.22)] flex flex-col justify-between items-center relative">
          <button
            onClick={onClose}
            className="md:hidden absolute top-4 right-4 p-1 text-[#3F1713] hover:text-[#8A6420] transition-colors"
            aria-label="Đóng"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="w-full aspect-square relative overflow-hidden my-auto flex items-center justify-center bg-white/40 border border-[rgba(63,23,19,0.15)] shadow-xs">
            <img
              src={product.images?.[selectedImageIndex || 0] || product.images?.[0] || '/images/products/placeholder-jewelry.svg'}
              width={1200}
              height={1200}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/images/products/placeholder-jewelry.svg';
              }}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {product.images && product.images.length > 1 && (
            <div className="flex gap-2 mt-3 overflow-x-auto w-full pb-1">
              {product.images.map((img: string, idx: number) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative w-12 h-12 flex-shrink-0 border-2 overflow-hidden transition-all ${
                    (selectedImageIndex || 0) === idx
                      ? 'border-[#8A6420] ring-1 ring-[#8A6420]'
                      : 'border-[rgba(63,23,19,0.2)] opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="w-full mt-4 p-3 bg-[#F7EFDF] border border-[rgba(63,23,19,0.22)] text-xs text-[#7B5B46] flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium text-[#3F1713]">
              <ShieldCheck className="w-4 h-4 text-[#8A6420]" /> Giấy kiểm định tuổi vàng & ngọc
            </span>
            <span className="text-[#8A6420] font-semibold">Kèm hộp lót nhung</span>
          </div>
        </div>

        {/* Right: Info & Ordering Area */}
        <div className="md:w-1/2 p-6 sm:p-8 flex flex-col justify-between relative bg-[#EFE4CE]">
          <button
            onClick={onClose}
            className="hidden md:block absolute top-6 right-6 p-1 text-[#3F1713] hover:text-[#8A6420] transition-colors"
            aria-label="Đóng"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="space-y-4">
            <div className="inline-block px-2.5 py-0.5 text-[11px] font-semibold bg-[#5B2420] text-[#F4E9D2]">
              {product.material ? product.material : 'Trang sức thủ công cao cấp'}
            </div>

            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3F1713] leading-snug">
              {product.name}
            </h2>

            <div className="whitespace-nowrap text-2xl sm:text-3xl font-serif font-bold text-[#8A6420]">
              {formatVND(product.basePrice)}
            </div>

            {/* Size selection */}
            <div className="pt-3 border-t border-[rgba(63,23,19,0.18)] space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-[#3F1713]">Chọn kích cỡ:</span>
                <button
                  type="button"
                  onClick={onOpenSizeGuide}
                  className="text-[#8A6420] underline hover:text-[#5B2420] flex items-center gap-1 cursor-pointer font-medium"
                >
                  <Ruler className="w-3.5 h-3.5" /> Bảng hướng dẫn đo size
                </button>
              </div>
              <div className="flex gap-2">
                {[150, 160, 170, 180].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`px-3 py-1.5 text-xs border cursor-pointer ${
                      selectedSize === sz
                        ? 'border-[#5B2420] bg-[#5B2420] text-[#F4E9D2] font-semibold'
                        : 'border-[rgba(63,23,19,0.22)] bg-[#F7EFDF] text-[#3F1713] hover:border-[#8A6420]'
                    }`}
                  >
                    {sz / 10} cm
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity */}
            <div className="flex items-center gap-3 pt-2">
              <span className="text-xs font-semibold text-[#3F1713]">Số lượng:</span>
              <div className="inline-flex border border-[rgba(63,23,19,0.22)] bg-[#F7EFDF]">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-8 h-8 flex items-center justify-center hover:bg-[#E7D8BA]"
                >
                  -
                </button>
                <span className="w-10 h-8 flex items-center justify-center font-semibold text-xs">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-8 h-8 flex items-center justify-center hover:bg-[#E7D8BA]"
                >
                  +
                </button>
              </div>
            </div>

            {/* Tabs for Details */}
            <div className="pt-4 border-t border-[rgba(63,23,19,0.18)]">
              <div className="flex border-b border-[rgba(63,23,19,0.22)] text-xs font-semibold">
                <button
                  onClick={() => setActiveTab('desc')}
                  className={`pb-2 px-3 border-b-2 cursor-pointer ${
                    activeTab === 'desc'
                      ? 'border-[#5B2420] text-[#5B2420]'
                      : 'border-transparent text-[#7B5B46] hover:text-[#3F1713]'
                  }`}
                >
                  Mô Tả
                </button>
                <button
                  onClick={() => setActiveTab('specs')}
                  className={`pb-2 px-3 border-b-2 cursor-pointer ${
                    activeTab === 'specs'
                      ? 'border-[#5B2420] text-[#5B2420]'
                      : 'border-transparent text-[#7B5B46] hover:text-[#3F1713]'
                  }`}
                >
                  Thông Số
                </button>
                <button
                  onClick={() => setActiveTab('warranty')}
                  className={`pb-2 px-3 border-b-2 cursor-pointer ${
                    activeTab === 'warranty'
                      ? 'border-[#5B2420] text-[#5B2420]'
                      : 'border-transparent text-[#7B5B46] hover:text-[#3F1713]'
                  }`}
                >
                  Bảo Hành & Đổi Trả
                </button>
              </div>

              <div className="pt-3 text-xs leading-relaxed text-[#7B5B46]">
                {activeTab === 'desc' && (
                  <p>{product.description}</p>
                )}
                {activeTab === 'specs' && (
                  <ul className="space-y-1 text-xs">
                    <li>• <b>Chất liệu:</b> {product.material || 'Vàng 18K / Bạc 925 / Ngọc tự nhiên'}</li>
                    <li>• <b>Kiểm định:</b> Có chứng nhận giám định đá quý</li>
                    <li>• <b>Phụ kiện:</b> Hộp quà lót nhung, khăn lau bạc & thẻ bảo hành</li>
                    <li>• <b>Nơi chế tác:</b> Xưởng kim hoàn thủ công PTrangSuc</li>
                  </ul>
                )}
                {activeTab === 'warranty' && (
                  <ul className="space-y-1 text-xs">
                    <li>• Đổi cỡ size miễn phí trong <b>7 ngày</b> đầu tiên.</li>
                    <li>• Bảo hành rơi rớt đá, đứt khóa trong <b>12 tháng</b>.</li>
                    <li>• Đánh bóng và làm sạch trọn đời tại showroom.</li>
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* Action button */}
          <div className="pt-6 mt-6 border-t border-[rgba(63,23,19,0.22)]">
            {isOutOfStock && <p className="mb-3 text-center text-base font-semibold text-red-800" role="status">Hết hàng</p>}
            {isLowStock && <p className="mb-3 text-center text-base font-semibold text-amber-800" role="status">Chỉ còn {availableQuantity} sản phẩm</p>}
            <button
              onClick={handleAdd}
              disabled={isOutOfStock}
              className={`w-full py-3.5 text-xs sm:text-sm font-semibold tracking-wide uppercase transition-colors flex items-center justify-center gap-2 ${
                isOutOfStock ? 'cursor-not-allowed bg-gray-200 text-gray-600' :
                added
                  ? 'cursor-pointer bg-[#2C6350] text-[#F1E6D0]'
                  : 'cursor-pointer bg-[#5B2420] hover:bg-[#431913] text-[#F4E9D2]'
              }`}
            >
              {isOutOfStock ? <span>Hết hàng</span> : added ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Đã Thêm Vào Giỏ Hàng</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span className="whitespace-nowrap">Thêm Vào Giỏ Hàng ({formatVND(product.basePrice * quantity)})</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
