'use client';

import React from 'react';
import { FengShuiElement } from '@ptrangsuc/shared-types';

interface ElementFilterProps {
  selectedElement: FengShuiElement | 'ALL';
  onSelect: (el: FengShuiElement | 'ALL') => void;
}

export const ElementFilter: React.FC<ElementFilterProps> = ({ selectedElement, onSelect }) => {
  const elements = [
    {
      id: 'ALL',
      name: 'Tất Cả Món',
      vietnamese: 'Toàn bộ trang sức',
      color: 'bg-[#F7EFDF]',
      borderColor: 'border-[rgba(63,23,19,0.22)]',
      stone: 'Vàng 18K, Bạc 925 & Ngọc',
    },
    {
      id: FengShuiElement.METAL,
      name: 'Mệnh Kim',
      vietnamese: 'Thanh Khiết & Quyết Đoán',
      color: 'bg-[#FAF3E0]',
      borderColor: 'border-[#C49E4B]',
      stone: 'Thạch anh tóc vàng, Bạc 925 xi bạch kim',
    },
    {
      id: FengShuiElement.WOOD,
      name: 'Mệnh Mộc',
      vietnamese: 'Sinh Sôi & Sáng Tạo',
      color: 'bg-[#EAF2EC]',
      borderColor: 'border-[#4A6B56]',
      stone: 'Ngọc bích tự nhiên, Thạch anh dâu tây xanh',
    },
    {
      id: FengShuiElement.WATER,
      name: 'Mệnh Thủy',
      vietnamese: 'Uyển Chuyển & An Định',
      color: 'bg-[#E9F0F4]',
      borderColor: 'border-[#4B7385]',
      stone: 'Hắc diệu thạch obsidian, Mã não vân ren',
    },
    {
      id: FengShuiElement.FIRE,
      name: 'Mệnh Hỏa',
      vietnamese: 'Nhiệt Huyết & Khát Vọng',
      color: 'bg-[#F9ECEB]',
      borderColor: 'border-[#9E2626]',
      stone: 'Hồng ngọc ruby tự nhiên, Thạch anh hồng',
    },
    {
      id: FengShuiElement.EARTH,
      name: 'Mệnh Thổ',
      vietnamese: 'Vững Chãi & Bao Dung',
      color: 'bg-[#F4EFE6]',
      borderColor: 'border-[#785A3E]',
      stone: 'Gỗ đàn hương già tuổi, Mắt hổ vàng nâu',
    },
  ];

  return (
    <div className="py-8" id="ngu-hanh">
      <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
        <span className="text-xs tracking-[0.2em] sm:tracking-[0.25em] text-[#8A6420] uppercase font-medium">
          Triết Lý Âm Dương Ngũ Hành
        </span>
        <h2 className="text-2xl sm:text-4xl font-serif text-[#3F1713] mt-1 font-semibold">
          Chọn Trang Sức Theo Bản Mệnh
        </h2>
        <p className="text-xs sm:text-sm text-[#7B5B46] mt-2 font-light">
          Mỗi hành tương ứng với những tần số năng lượng và sắc đá ngọc tự nhiên đặc trưng, hỗ trợ bồi đắp sinh khí.
        </p>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-3 lg:grid-cols-6 gap-0 border-t border-l border-[rgba(63,23,19,0.22)]">
        {elements.map((el) => {
          const isSelected = selectedElement === el.id;
          return (
            <button
              key={el.id}
              onClick={() => onSelect(el.id as any)}
              className={`p-2 sm:p-4 text-left transition-colors cursor-pointer border-r border-b border-[rgba(63,23,19,0.22)] ${
                isSelected
                  ? `bg-[#5B2420] text-[#F4E9D2]`
                  : `bg-[#F7EFDF] text-[#3F1713] hover:bg-[#E7D8BA]`
              }`}
            >
              <div className="flex items-center justify-between mb-1 sm:mb-2">
                <span className={`w-3 h-3 sm:w-3.5 sm:h-3.5 border ${el.borderColor} ${el.color}`} />
                {isSelected && (
                  <span className="text-[8.5px] sm:text-[10px] bg-[#D9B672] text-[#3A1512] px-1 sm:px-1.5 py-0.5 font-bold uppercase">
                    Đang xem
                  </span>
                )}
              </div>
              <h3 className={`font-serif font-bold text-sm sm:text-lg ${isSelected ? 'text-[#F4E9D2]' : 'text-[#3F1713]'}`}>
                {el.name}
              </h3>
              <p className={`text-[9.5px] sm:text-[11px] mt-0.5 line-clamp-1 ${isSelected ? 'text-[#D8C6A6]' : 'text-[#7B5B46]'}`}>
                {el.vietnamese}
              </p>
              <p className={`hidden sm:block text-[10px] font-medium mt-2 pt-2 border-t border-current/20 ${isSelected ? 'text-[#EBCB8B]' : 'text-[#8A6420]'}`}>
                {el.stone}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
