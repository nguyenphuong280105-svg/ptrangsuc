'use client';

import React from 'react';
import { X, Ruler, Check, ShieldCheck } from 'lucide-react';

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  category?: string;
}

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({ isOpen, onClose, category = 'nhan' }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-[#EFE4CE] text-[#3F1713] border border-[rgba(63,23,19,0.3)] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="p-6 border-b border-[rgba(63,23,19,0.22)] bg-[#3A1512] text-[#F1E6D0] flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Ruler className="w-5 h-5 text-[#D9B672]" />
            <h2 className="font-serif text-2xl font-semibold">Hướng Dẫn Đo Size Trang Sức</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:text-[#EBCB8B] transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 text-sm">
          {/* Section 1: Nhẫn */}
          <div className="space-y-3">
            <h3 className="font-serif text-xl font-bold text-[#3F1713]">1. Bảng Cỡ Nhẫn Chuẩn (mm)</h3>
            <p className="text-xs text-[#7B5B46]">
              Quấn một sợi chỉ mảnh hoặc mẩu giấy quanh gốc ngón tay, đánh dấu điểm giáp mí rồi đo chiều dài trên thước thẳng.
            </p>
            <div className="overflow-x-auto border border-[rgba(63,23,19,0.22)] bg-[#F7EFDF]">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-[#E7D8BA] text-[#3F1713] border-b border-[rgba(63,23,19,0.22)]">
                    <th className="p-2.5 font-semibold">Cỡ nhẫn</th>
                    <th className="p-2.5 font-semibold">Chu vi ngón tay (mm)</th>
                    <th className="p-2.5 font-semibold">Đường kính lòng trong (mm)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(63,23,19,0.15)]">
                  <tr><td className="p-2 font-bold">Cỡ 9</td><td className="p-2">49.0 mm</td><td className="p-2">15.6 mm</td></tr>
                  <tr><td className="p-2 font-bold">Cỡ 10</td><td className="p-2">50.3 mm</td><td className="p-2">16.0 mm</td></tr>
                  <tr><td className="p-2 font-bold">Cỡ 11</td><td className="p-2">51.6 mm</td><td className="p-2">16.4 mm</td></tr>
                  <tr><td className="p-2 font-bold">Cỡ 12</td><td className="p-2">52.8 mm</td><td className="p-2">16.8 mm</td></tr>
                  <tr><td className="p-2 font-bold">Cỡ 13</td><td className="p-2">54.1 mm</td><td className="p-2">17.2 mm</td></tr>
                  <tr><td className="p-2 font-bold">Cỡ 14</td><td className="p-2">55.3 mm</td><td className="p-2">17.6 mm</td></tr>
                  <tr><td className="p-2 font-bold">Cỡ 15</td><td className="p-2">56.6 mm</td><td className="p-2">18.0 mm</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 2: Vòng Tay */}
          <div className="space-y-3 pt-4 border-t border-[rgba(63,23,19,0.22)]">
            <h3 className="font-serif text-xl font-bold text-[#3F1713]">2. Bảng Size Vòng Tay & Vòng Ngọc Bích</h3>
            <p className="text-xs text-[#7B5B46]">
              Vòng ngọc cứng không giãn: chụm 5 ngón tay lại như khi xỏ vòng, đo chu vi chỗ to nhất của lòng bàn tay.
            </p>
            <div className="overflow-x-auto border border-[rgba(63,23,19,0.22)] bg-[#F7EFDF]">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-[#E7D8BA] text-[#3F1713] border-b border-[rgba(63,23,19,0.22)]">
                    <th className="p-2.5 font-semibold">Chu vi cổ tay</th>
                    <th className="p-2.5 font-semibold">Size đường kính vòng</th>
                    <th className="p-2.5 font-semibold">Đặc điểm dáng tay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(63,23,19,0.15)]">
                  <tr><td className="p-2">14 đến 15 cm</td><td className="p-2 font-bold text-[#8A6420]">Size 52 mm</td><td className="p-2">Tay nhỏ nhắn</td></tr>
                  <tr><td className="p-2">15 đến 16 cm</td><td className="p-2 font-bold text-[#8A6420]">Size 54 mm</td><td className="p-2">Cỡ tay thông dụng nữ</td></tr>
                  <tr><td className="p-2">16 đến 17 cm</td><td className="p-2 font-bold text-[#8A6420]">Size 56 mm</td><td className="p-2">Cỡ tay đầy đặn</td></tr>
                  <tr><td className="p-2">17 đến 18 cm</td><td className="p-2 font-bold text-[#8A6420]">Size 58 mm</td><td className="p-2">Cổ tay lớn hoặc nam</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Tips */}
          <div className="p-4 bg-[#F7EFDF] border-l-2 border-[#8A6420] text-xs space-y-1.5 text-[#7B5B46]">
            <b className="text-[#3F1713] block font-semibold">Mẹo đo chính xác:</b>
            <p>• Nên đo vào buổi chiều hoặc tối, lúc nhiệt độ cơ thể ổn định và ngón tay không bị co vì lạnh.</p>
            <p>• PTrangSuc hỗ trợ <b>đổi size miễn phí lần đầu tiên trong vòng 7 ngày</b> kể từ khi nhận hàng.</p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#E7D8BA] border-t border-[rgba(63,23,19,0.22)] flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-[#5B2420] text-[#F4E9D2] text-xs font-semibold hover:bg-[#431913] transition-colors cursor-pointer"
          >
            Đã Hiểu
          </button>
        </div>
      </div>
    </div>
  );
};
