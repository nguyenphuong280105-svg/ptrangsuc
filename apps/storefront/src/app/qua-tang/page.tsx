'use client';

import React, { useState, useEffect, useMemo, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShoppingBag, Check, ChevronRight, Package, Gift, ArrowLeft } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { AuthModal } from '@/components/AuthModal';
import { getCatalogProducts } from '@/lib/products';
import { FengShuiElement, formatVND } from '@ptrangsuc/shared-types';

// ─── Kiểu dữ liệu ─────────────────────────────────────────────────────────────
interface Product {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
  element: string;
  material?: string;
  isFeatured?: boolean;
  description: string;
  images?: string[];
  category: string;
}

// ─── Danh sách khoảng ngân sách ───────────────────────────────────────────────
const BUDGET_TABS = [
  {
    slug: 'tat-ca',
    label: 'Tất cả',
    shortLabel: 'Tất cả',
    minPrice: 0,
    maxPrice: Infinity,
    intro: 'Khám phá toàn bộ bộ sưu tập quà tặng trang sức thủ công của PTrangSuc.',
  },
  {
    slug: 'duoi-2-trieu',
    label: 'Dưới 2 triệu',
    shortLabel: '< 2 triệu',
    minPrice: 0,
    maxPrice: 2_000_000,
    intro: 'Những món quà tinh tế bằng bạc 925 và đá tự nhiên — gọn nhẹ, ý nghĩa, dễ gói tặng.',
  },
  {
    slug: '2-5-trieu',
    label: '2 đến 5 triệu',
    shortLabel: '2 – 5 triệu',
    minPrice: 2_000_000,
    maxPrice: 5_000_000,
    intro: 'Ngọc trai, vàng 10K và 14K — sự lựa chọn hoàn hảo cho sinh nhật, kỷ niệm ngày cưới.',
  },
  {
    slug: '5-10-trieu',
    label: '5 đến 10 triệu',
    shortLabel: '5 – 10 triệu',
    minPrice: 5_000_000,
    maxPrice: 10_000_000,
    intro: 'Vàng 18K và ngọc bích phỉ thúy — món quà cao cấp dành cho những người thật đặc biệt.',
  },
  {
    slug: 'tren-10-trieu',
    label: 'Trên 10 triệu',
    shortLabel: '> 10 triệu',
    minPrice: 10_000_000,
    maxPrice: Infinity,
    intro: 'Trang sức chế tác độc bản để đời — quà tặng mang ký ức trọn vẹn suốt bao năm.',
  },
] as const;

type BudgetSlug = (typeof BUDGET_TABS)[number]['slug'];

// ─── Tuỳ chọn sắp xếp ─────────────────────────────────────────────────────────
const SORT_OPTIONS = [
  { value: 'relevance', label: 'Phù hợp nhất' },
  { value: 'price_asc', label: 'Giá thấp đến cao' },
  { value: 'price_desc', label: 'Giá cao đến thấp' },
  { value: 'newest', label: 'Mới nhất' },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]['value'];

// ─── Toàn bộ sản phẩm (trích từ trang chủ, có thể thay bằng API sau) ─────────
const ALL_PRODUCTS: Product[] = [
  {
    id: 'prod-001', category: 'nhan',
    name: 'Nhẫn Nguyệt Quang Vàng 18K Đính Ruby',
    slug: 'nhan-nguyet-quang-vang-18k-ruby', basePrice: 8_900_000,
    element: FengShuiElement.FIRE, material: 'Vàng 18K, đá hồng ngọc ruby tự nhiên',
    isFeatured: true,
    description: 'Vành nhẫn mài nhẵn bên trong, đính viên ruby giọt lệ đỏ tươi lửa mạnh. Đổi size miễn phí lần đầu.',
    images: ['https://images.openai.com/static-rsc-4/yAoFwoCETd8lh6tj6FiuCE5iQzwVA8zfwC17mr5rWoyluf-jUl8b4a-k1AgPWGPjzDBt0zIPrKCJThojwbStdOWjN_2MDlALxprX46C-3FogypdxONSgfJVGYUOH1L0FUWPeHqGaXtmBvHtBbx6diMnLnSdXDApgeK50Bmk59Ak?purpose=inline'],
  },
  {
    id: 'prod-008', category: 'daychuyen',
    name: 'Dây chuyền Nguyệt Quang Vàng 18K & Ngọc Bích',
    slug: 'day-chuyen-nguyet-quang-vang-18k-ngoc-bich', basePrice: 12_800_000,
    element: FengShuiElement.WOOD, material: 'Vàng 18K, ngọc bích phỉ thúy tự nhiên',
    isFeatured: true,
    description: 'Lấy cảm hứng từ vầng trăng rằm và bích ngọc tròn lỗ vuông. Dáng gọn, đeo từ công sở đến tiệc tối sang trọng.',
    images: ['https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline'],
  },
  {
    id: 'prod-002', category: 'vongtay',
    name: 'Vòng Tay Phỉ Thúy Bản Tròn Cổ Điển',
    slug: 'vong-tay-phi-thuy-ngoc-bich', basePrice: 6_450_000,
    element: FengShuiElement.WOOD, material: 'Ngọc bích tự nhiên, mài bóng thủ công',
    isFeatured: true,
    description: 'Mài bóng thủ công, chất ngọc trong mịn đều màu, cạnh trong bo tròn để đeo êm và không cấn cổ tay.',
    images: ['https://images.openai.com/static-rsc-4/QCm74KbrnKLd5JxqDAXhwNTgUowPkwhUe6yuhnAPGV1EQYz19bMx8EQn2IB9LuuYhjxSJwOZr3TtjwH7flLQfcx9BcYzq5pgubuWc1aK5TlfLKzYspq0C22UlWihoU8nkC5SVK0wb1aTGOMR98SK3IEK4pdEaTabOVbyU2fkCWhT6xYNdeD9WxKD0o0s09Jt?purpose=inline'],
  },
  {
    id: 'prod-004', category: 'bongtai',
    name: 'Bông Tai Ngọc Trai Biển & Vàng 14K',
    slug: 'bong-tai-ngoc-trai-bien-vang-14k', basePrice: 2_350_000,
    element: FengShuiElement.WATER, material: 'Vàng 14K, ngọc trai biển ánh xà cừ',
    isFeatured: true,
    description: 'Chốt bông làm từ vàng 14K không niken, êm ái với da nhạy cảm. Hạt ngọc trai tròn đều bắt sáng rạng ngời.',
    images: ['https://images.openai.com/static-rsc-4/AFibXt1BdGiQIvLkO3i77FX6opCKjvy4ijWffhdJzXc9qN3NsudckoE379LJCeeE3I93PTJNVweRWD_b77LZSouvnfWFVmV2YJj4iCgnDbhPvGi3MrPn9BDDZtENWZOe7b37-3GvMN-UokHtECAlt7rdZyFARYi3azqmoPedQ_w?purpose=inline'],
  },
  {
    id: 'prod-003', category: 'lactay',
    name: 'Lắc Tay Song Hạc Vàng 10K & Ruby',
    slug: 'lac-tay-song-hac-vang-10k-ruby', basePrice: 4_780_000,
    element: FengShuiElement.FIRE, material: 'Vàng 10K, điểm xuyết ruby may mắn',
    isFeatured: true,
    description: 'Đôi hạc bay trong mây là biểu tượng của sự thủy chung và trường thọ. Khóa an toàn hai lớp kèm mắt xích chỉnh 2cm.',
    images: ['https://images.openai.com/static-rsc-4/yAoFwoCETd8lh6tj6FiuCE5iQzwVA8zfwC17mr5rWoyluf-jUl8b4a-k1AgPWGPjzDBt0zIPrKCJThojwbStdOWjN_2MDlALxprX46C-3FogypdxONSgfJVGYUOH1L0FUWPeHqGaXtmBvHtBbx6diMnLnSdXDApgeK50Bmk59Ak?purpose=inline'],
  },
  {
    id: 'prod-007', category: 'nhan',
    name: 'Nhẫn Bạc 925 Dáng Trăng Non Khuyết',
    slug: 'nhan-bac-925-dang-trang-non', basePrice: 890_000,
    element: FengShuiElement.METAL, material: 'Bạc 925 xi bạch kim chống xỉn',
    isFeatured: false,
    description: 'Dáng trăng mảnh khảnh nhẹ nhàng, mặt trong mài phẳng mịn, dễ dàng phối đeo nhiều tầng nhẫn.',
    images: ['https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline'],
  },
  {
    id: 'prod-005', category: 'vongtay',
    name: 'Chuỗi Hắc Diệu Thạch & Thạch Anh Đen',
    slug: 'chuoi-hac-dieu-thach-obsidian', basePrice: 750_000,
    element: FengShuiElement.WATER, material: 'Đá Obsidian tự nhiên, hạt bóng gương',
    isFeatured: false,
    description: 'Sắc đen sâu thẳm bảo hộ thân chủ, tạo phong thái đĩnh đạc và quyết đoán cho người đeo.',
    images: ['https://images.openai.com/static-rsc-4/yAoFwoCETd8lh6tj6FiuCE5iQzwVA8zfwC17mr5rWoyluf-jUl8b4a-k1AgPWGPjzDBt0zIPrKCJThojwbStdOWjN_2MDlALxprX46C-3FogypdxONSgfJVGYUOH1L0FUWPeHqGaXtmBvHtBbx6diMnLnSdXDApgeK50Bmk59Ak?purpose=inline'],
  },
  {
    id: 'prod-006', category: 'nhan',
    name: 'Nhẫn Ngọc Bích Mặt Vuông Vàng 14K',
    slug: 'nhan-ngoc-bich-mat-vuong-vang-14k', basePrice: 7_200_000,
    element: FengShuiElement.WOOD, material: 'Vàng 14K, ngọc bích cắt giác vuông',
    isFeatured: true,
    description: 'Tượng trưng cho đất trời vững chãi, viên ngọc bích xanh thẫm mang năng lượng bình an và sinh sôi.',
    images: ['https://images.openai.com/static-rsc-4/QCm74KbrnKLd5JxqDAXhwNTgUowPkwhUe6yuhnAPGV1EQYz19bMx8EQn2IB9LuuYhjxSJwOZr3TtjwH7flLQfcx9BcYzq5pgubuWc1aK5TlfLKzYspq0C22UlWihoU8nkC5SVK0wb1aTGOMR98SK3IEK4pdEaTabOVbyU2fkCWhT6xYNdeD9WxKD0o0s09Jt?purpose=inline'],
  },
  {
    id: 'prod-009', category: 'nhan',
    name: 'Nhẫn Vàng 18K Hình Sao Đêm & Sapphire',
    slug: 'nhan-vang-18k-hinh-sao-dem-sapphire', basePrice: 9_600_000,
    element: FengShuiElement.METAL, material: 'Vàng 18K, sapphire thiên nhiên',
    isFeatured: false,
    description: 'Hình sao 5 cánh được cắt cách điệu, sapphire đen-xanh sâu tạo điểm nhấn sang trọng cho các buổi tiệc tối.',
    images: ['https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline'],
  },
  {
    id: 'prod-010', category: 'daychuyen',
    name: 'Dây Chuyền Ngọc Trai Nữ Hoàng & Vàng 14K',
    slug: 'day-chuyen-ngoc-trai-nu-hoang-vang-14k', basePrice: 5_600_000,
    element: FengShuiElement.WATER, material: 'Ngọc trai, vàng 14K',
    isFeatured: false,
    description: 'Dáng dây chạm nhẹ, đầu mồi tròn kết hợp ngọc trai 14-16mm, mang vẻ thanh lịch và dịu dàng.',
    images: ['https://images.openai.com/static-rsc-4/AFibXt1BdGiQIvLkO3i77FX6opCKjvy4ijWffhdJzXc9qN3NsudckoE379LJCeeE3I93PTJNVweRWD_b77LZSouvnfWFVmV2YJj4iCgnDbhPvGi3MrPn9BDDZtENWZOe7b37-3GvMN-UokHtECAlt7rdZyFARYi3azqmoPedQ_w?purpose=inline'],
  },
  {
    id: 'prod-011', category: 'vongtay',
    name: 'Vòng Tay Bích Ngọc Rạn Nước',
    slug: 'vong-tay-bich-ngoc-ran-nuoc', basePrice: 5_200_000,
    element: FengShuiElement.WOOD, material: 'Ngọc bích tự nhiên, bạc 925',
    isFeatured: false,
    description: 'Màu xanh lục ngọc dịu, mô phỏng nét sóng nước. Thiết kế dễ đeo, vừa ý cả người mới tập đeo trang sức.',
    images: ['https://images.openai.com/static-rsc-4/QCm74KbrnKLd5JxqDAXhwNTgUowPkwhUe6yuhnAPGV1EQYz19bMx8EQn2IB9LuuYhjxSJwOZr3TtjwH7flLQfcx9BcYzq5pgubuWc1aK5TlfLKzYspq0C22UlWihoU8nkC5SVK0wb1aTGOMR98SK3IEK4pdEaTabOVbyU2fkCWhT6xYNdeD9WxKD0o0s09Jt?purpose=inline'],
  },
  {
    id: 'prod-012', category: 'bongtai',
    name: 'Bông Tai Thanh Mảnh Hữu Tình',
    slug: 'bong-tai-thanh-manh-huu-tinh', basePrice: 3_100_000,
    element: FengShuiElement.FIRE, material: 'Vàng 14K, thạch anh hồng',
    isFeatured: false,
    description: 'Thiết kế mảnh, trong sáng và mềm mại, phù hợp với phong cách đi làm hoặc đi tiệc nhẹ.',
    images: ['https://images.openai.com/static-rsc-4/AFibXt1BdGiQIvLkO3i77FX6opCKjvy4ijWffhdJzXc9qN3NsudckoE379LJCeeE3I93PTJNVweRWD_b77LZSouvnfWFVmV2YJj4iCgnDbhPvGi3MrPn9BDDZtENWZOe7b37-3GvMN-UokHtECAlt7rdZyFARYi3azqmoPedQ_w?purpose=inline'],
  },
  {
    id: 'prod-013', category: 'nhan',
    name: 'Nhẫn Bạc 925 Mặt Trăng Cưới',
    slug: 'nhan-bac-925-mat-trang-cuoi', basePrice: 1_290_000,
    element: FengShuiElement.METAL, material: 'Bạc 925, viền vàng 18K',
    isFeatured: false,
    description: 'Mặt trăng khuyết ôm lấy vòng tay đập nhẹ, mang sắc thanh lịch cho phong cách tối giản.',
    images: ['https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline'],
  },
  {
    id: 'prod-014', category: 'daychuyen',
    name: 'Dây Chuyền Đá Mật Ngọc Hỏa',
    slug: 'day-chuyen-da-mat-ngoc-hoa', basePrice: 6_750_000,
    element: FengShuiElement.FIRE, material: 'Đá hồng ngọc, vàng 18K',
    isFeatured: false,
    description: 'Đá đỏ ấm sắc lửa, được chạm khung tròn nhẹ giúp chiếc dây chuyền nổi bật nhưng vẫn dịu.',
    images: ['https://images.openai.com/static-rsc-4/yAoFwoCETd8lh6tj6FiuCE5iQzwVA8zfwC17mr5rWoyluf-jUl8b4a-k1AgPWGPjzDBt0zIPrKCJThojwbStdOWjN_2MDlALxprX46C-3FogypdxONSgfJVGYUOH1L0FUWPeHqGaXtmBvHtBbx6diMnLnSdXDApgeK50Bmk59Ak?purpose=inline'],
  },
  {
    id: 'prod-015', category: 'vongtay',
    name: 'Vòng Tay Thạch Anh Sủi Bọt',
    slug: 'vong-tay-thach-anh-sui-bot', basePrice: 3_700_000,
    element: FengShuiElement.EARTH, material: 'Thạch anh hồng, được gia công thủ công',
    isFeatured: false,
    description: 'Hạt đá mịn, có độ phản quang nhẹ, tạo cảm giác êm tay và rạng rõ với ánh sáng tự nhiên.',
    images: ['https://images.openai.com/static-rsc-4/QCm74KbrnKLd5JxqDAXhwNTgUowPkwhUe6yuhnAPGV1EQYz19bMx8EQn2IB9LuuYhjxSJwOZr3TtjwH7flLQfcx9BcYzq5pgubuWc1aK5TlfLKzYspq0C22UlWihoU8nkC5SVK0wb1aTGOMR98SK3IEK4pdEaTabOVbyU2fkCWhT6xYNdeD9WxKD0o0s09Jt?purpose=inline'],
  },
  {
    id: 'prod-016', category: 'bongtai',
    name: 'Bông Tai Hình Nụ Trăng Vàng',
    slug: 'bong-tai-hinh-nu-trang-vang', basePrice: 4_800_000,
    element: FengShuiElement.WOOD, material: 'Vàng 18K, đá pha lê nhũ',
    isFeatured: false,
    description: 'Mỗi nụ trăng được chạm nhẹ gọn tạo thành đường cong mềm, rất thích hợp với trẻ trung hiện đại.',
    images: ['https://images.openai.com/static-rsc-4/AFibXt1BdGiQIvLkO3i77FX6opCKjvy4ijWffhdJzXc9qN3NsudckoE379LJCeeE3I93PTJNVweRWD_b77LZSouvnfWFVmV2YJj4iCgnDbhPvGi3MrPn9BDDZtENWZOe7b37-3GvMN-UokHtECAlt7rdZyFARYi3azqmoPedQ_w?purpose=inline'],
  },
  {
    id: 'prod-017', category: 'nhan',
    name: 'Nhẫn Vàng 10K Dáng Cổ Điển Cát',
    slug: 'nhan-vang-10k-dang-co-dien-cat', basePrice: 4_300_000,
    element: FengShuiElement.EARTH, material: 'Vàng 10K, chạm mặt trơn',
    isFeatured: false,
    description: 'Gọn, thanh lịch và dễ phối với nhiều phong cách, tạo cảm giác ổn định và giàu sang cho người đeo.',
    images: ['https://images.openai.com/static-rsc-4/yAoFwoCETd8lh6tj6FiuCE5iQzwVA8zfwC17mr5rWoyluf-jUl8b4a-k1AgPWGPjzDBt0zIPrKCJThojwbStdOWjN_2MDlALxprX46C-3FogypdxONSgfJVGYUOH1L0FUWPeHqGaXtmBvHtBbx6diMnLnSdXDApgeK50Bmk59Ak?purpose=inline'],
  },
  {
    id: 'prod-018', category: 'daychuyen',
    name: 'Dây Chuyền Tứ Tinh & Đá Màu',
    slug: 'day-chuyen-tu-tinh-da-mau', basePrice: 6_100_000,
    element: FengShuiElement.WATER, material: 'Vàng 18K, đá quý đa sắc',
    isFeatured: false,
    description: 'Đa sắc và năng động, phù hợp cho người thích sự tươi sáng nhưng vẫn muốn vẻ sang trọng đầy chiều sâu.',
    images: ['https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline'],
  },
  {
    id: 'prod-019', category: 'vongtay',
    name: 'Vòng Tay Thạch Anh Bầu Trời',
    slug: 'vong-tay-thach-anh-bau-troi', basePrice: 2_800_000,
    element: FengShuiElement.WATER, material: 'Thạch anh trong suốt, bạc 925',
    isFeatured: false,
    description: 'Những hạt đá trong suốt như bầu trời thu, tạo cảm giác mát mắt và thoải mái khi đeo hàng ngày.',
    images: ['https://images.openai.com/static-rsc-4/AFibXt1BdGiQIvLkO3i77FX6opCKjvy4ijWffhdJzXc9qN3NsudckoE379LJCeeE3I93PTJNVweRWD_b77LZSouvnfWFVmV2YJj4iCgnDbhPvGi3MrPn9BDDZtENWZOe7b37-3GvMN-UokHtECAlt7rdZyFARYi3azqmoPedQ_w?purpose=inline'],
  },
  {
    id: 'prod-020', category: 'bongtai',
    name: 'Bông Tai Ngọc Bích & Phỉ Thúy',
    slug: 'bong-tai-ngoc-bich-phi-thuy', basePrice: 5_200_000,
    element: FengShuiElement.WOOD, material: 'Ngọc bích, đá phỉ thúy',
    isFeatured: false,
    description: 'Sự kết hợp giữa ngọc bích và phỉ thúy tạo hiệu ứng xanh-rêu dịu dịu, rất phù hợp với style thanh lịch.',
    images: ['https://images.openai.com/static-rsc-4/QCm74KbrnKLd5JxqDAXhwNTgUowPkwhUe6yuhnAPGV1EQYz19bMx8EQn2IB9LuuYhjxSJwOZr3TtjwH7flLQfcx9BcYzq5pgubuWc1aK5TlfLKzYspq0C22UlWihoU8nkC5SVK0wb1aTGOMR98SK3IEK4pdEaTabOVbyU2fkCWhT6xYNdeD9WxKD0o0s09Jt?purpose=inline'],
  },
];

// ─── Component: Thẻ sản phẩm cho trang quà tặng ───────────────────────────────
function GiftProductCard({
  product,
  onAddToCart,
}: {
  product: Product;
  onAddToCart: (item: any) => void;
}) {
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    onAddToCart({
      productId: product.id,
      productName: product.name,
      unitPrice: product.basePrice,
      quantity: 1,
      wristSizeMm: 160,
      beadSizeMm: 8,
      imageUrl: product.images?.[0],
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  const elementBadge: Record<string, { label: string; cls: string }> = {
    WOOD:  { label: 'Mệnh Mộc', cls: 'bg-[#2C6350] text-[#F1E6D0]' },
    WATER: { label: 'Mệnh Thủy', cls: 'bg-[#1F4A63] text-[#F1E6D0]' },
    METAL: { label: 'Mệnh Kim', cls: 'bg-[#8A6420] text-[#F1E6D0]' },
    FIRE:  { label: 'Mệnh Hỏa', cls: 'bg-[#9E2626] text-[#F1E6D0]' },
    EARTH: { label: 'Mệnh Thổ', cls: 'bg-[#785A3E] text-[#F1E6D0]' },
  };
  const badge = elementBadge[product.element] ?? { label: 'Trang sức', cls: 'bg-[#5B2420] text-[#F4E9D2]' };

  return (
    <article className="flex h-full flex-col bg-[#F7EFDF] border border-[rgba(63,23,19,0.22)] group hover:border-[#8A6420] transition-colors">
      <div>
        {/* Hình ảnh */}
        <Link href={`/san-pham/${product.slug}`} className="relative aspect-square block m-2.5 overflow-hidden bg-[#EADBBE]">
          <img
            src={product.images?.[0] ?? 'https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline'}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute top-0 left-0 flex flex-col items-start">
            <span className={`px-2.5 py-1 text-[11px] font-medium tracking-wide ${badge.cls}`}>
              {badge.label}
            </span>
            {product.isFeatured && (
              <span className="px-2 py-0.5 bg-[#8E2A24] text-white text-[10px] font-medium">Nổi bật</span>
            )}
          </div>
        </Link>

        {/* Thông tin */}
        <div className="p-4 pt-1 space-y-1.5">
          <Link
            href={`/san-pham/${product.slug}`}
            className="font-serif text-xl text-[#292820] leading-snug hover:text-[#56624A] transition-colors line-clamp-2 block"
          >
            {product.name}
          </Link>
          <p className="text-xs text-[#7B5B46] line-clamp-2 leading-relaxed">
            {product.material ?? product.description}
          </p>
        </div>
      </div>

      {/* Giá & nút thêm giỏ */}
      <div className="mt-auto flex flex-col items-stretch gap-2 border-t border-[rgba(63,23,19,0.15)] p-3 pt-2 sm:p-4">
        <div>
          <span className="text-[10px] text-[#7B5B46] block uppercase tracking-wider">Giá niêm yết</span>
          <span className="whitespace-nowrap font-serif text-xl font-semibold text-[#3F1713] tracking-tight">
            {formatVND(product.basePrice)}
          </span>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className={`flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border border-[#5B2420] px-3 text-xs font-medium transition-colors cursor-pointer ${
            added
              ? 'bg-[#5B2420] text-[#F4E9D2]'
              : 'bg-transparent text-[#3F1713] hover:bg-[#5B2420] hover:text-[#F4E9D2]'
          }`}
        >
          {added ? (
            <><Check className="w-3.5 h-3.5" /><span>Đã thêm</span></>
          ) : (
            <><ShoppingBag className="w-3.5 h-3.5" /><span>Thêm giỏ</span></>
          )}
        </button>
      </div>
    </article>
  );
}

// ─── Component chính (cần Suspense vì dùng useSearchParams) ───────────────────
function QuaTangContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Đọc tham số ngân sách từ URL
  const rawSlug = searchParams.get('ngan-sach') ?? 'tat-ca';
  const activeBudget = BUDGET_TABS.find((t) => t.slug === rawSlug) ?? BUDGET_TABS[0];

  const [sort, setSort] = useState<SortValue>('relevance');
  const [catalogProducts, setCatalogProducts] = useState<Product[]>(ALL_PRODUCTS);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Nạp user session & cập nhật tiêu đề trang
  useEffect(() => {
    try {
      const saved = localStorage.getItem('pts_user');
      if (saved) setCurrentUser(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    let active = true;
    getCatalogProducts()
      .then((products) => {
        if (active) setCatalogProducts(products);
      })
      .catch((error) => {
        console.error('Không thể cập nhật danh mục quà tặng:', error);
        if (active) setCatalogProducts([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const titleText = activeBudget.slug !== 'tat-ca'
      ? `Quà tặng ${activeBudget.label} | PTrangSuc – Trang Sức Thủ Công`
      : 'Quà tặng theo ngân sách | PTrangSuc – Trang Sức Thủ Công';
    document.title = titleText;
  }, [activeBudget]);

  // Scroll lên đầu khi đổi ngân sách
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [rawSlug]);

  // Chuyển tab → cập nhật URL không reload
  const handleTabChange = useCallback(
    (slug: BudgetSlug) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set('ngan-sach', slug);
      router.push(`/qua-tang?${params.toString()}`, { scroll: false });
    },
    [router, searchParams],
  );

  // Lọc theo ngân sách
  const filteredByBudget = useMemo(
    () =>
      catalogProducts.filter(
        (p) => p.basePrice >= activeBudget.minPrice && p.basePrice < activeBudget.maxPrice,
      ),
    [activeBudget, catalogProducts],
  );

  // Sắp xếp
  const sortedProducts = useMemo(() => {
    const copy = [...filteredByBudget];
    if (sort === 'price_asc') copy.sort((a, b) => a.basePrice - b.basePrice);
    else if (sort === 'price_desc') copy.sort((a, b) => b.basePrice - a.basePrice);
    else if (sort === 'newest') copy.sort((a, b) => Number(b.id.split('-')[1]) - Number(a.id.split('-')[1]));
    else copy.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0)); // phù hợp nhất
    return copy;
  }, [filteredByBudget, sort]);

  // Thêm vào giỏ
  const handleAddToCart = useCallback((newItem: any) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.productId === newItem.productId && i.wristSizeMm === newItem.wristSizeMm);
      if (existing) return prev.map((i) => i.id === existing.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [{ id: `item-${Date.now()}`, ...newItem }, ...prev];
    });
    setIsCartOpen(true);
  }, []);

  const handleLogout = () => {
    setCurrentUser(null);
    try { localStorage.removeItem('pts_user'); } catch {}
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F0E8] text-[#292820]">
      <Header
        cartCount={cartItems.reduce((s, i) => s + i.quantity, 0)}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {/* ── Breadcrumb ── */}
        <div className="border-b border-[rgba(63,23,19,0.12)] bg-[#EFE9DA]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-2 text-xs text-[#7B5B46]">
            <Link href="/" className="hover:text-[#3F1713] transition-colors">Trang chủ</Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-50" />
            <Link href="/qua-tang" className="hover:text-[#3F1713] transition-colors">Quà tặng</Link>
            {activeBudget.slug !== 'tat-ca' && (
              <>
                <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                <span className="text-[#3F1713] font-medium">{activeBudget.label}</span>
              </>
            )}
          </div>
        </div>

        {/* ── Tiêu đề trang ── */}
        <section className="pt-12 pb-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3 mb-2">
            <Gift className="w-6 h-6 text-[#8A6420] mt-1 shrink-0" aria-hidden="true" />
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#3F1713] leading-tight">
                Quà tặng theo ngân sách
                {activeBudget.slug !== 'tat-ca' && (
                  <span className="text-[#8A6420]"> · {activeBudget.label}</span>
                )}
              </h1>
              <p className="text-sm text-[#7B5B46] mt-2 font-light max-w-2xl leading-relaxed">
                {activeBudget.intro}
              </p>
            </div>
          </div>
        </section>

        {/* ── Tabs ngân sách ── */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Lọc theo ngân sách"
          >
            {BUDGET_TABS.map((tab) => {
              const isActive = tab.slug === activeBudget.slug;
              return (
                <button
                  key={tab.slug}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => handleTabChange(tab.slug as BudgetSlug)}
                  className={[
                    'px-4 py-2 text-xs font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8A6420]',
                    isActive
                      ? 'bg-[#5B2420] text-[#F4E9D2] border-[#5B2420]'
                      : 'bg-transparent text-[#3F1713] border-[rgba(63,23,19,0.3)] hover:border-[#8A6420] hover:text-[#8A6420]',
                  ].join(' ')}
                >
                  {tab.shortLabel}
                </button>
              );
            })}
          </div>
        </section>

        {/* ── Thanh lọc & sắp xếp ── */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
          <div className="flex items-center justify-between border-t border-b border-[rgba(63,23,19,0.12)] py-3">
            <span className="text-sm text-[#7B5B46]">
              <span className="font-medium text-[#3F1713]">{sortedProducts.length}</span> sản phẩm
            </span>
            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs text-[#7B5B46] hidden sm:block">
                Sắp xếp:
              </label>
              <select
                id="sort-select"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortValue)}
                className="text-xs border border-[rgba(63,23,19,0.25)] bg-white text-[#3F1713] px-3 py-1.5 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#8A6420]"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* ── Lưới sản phẩm ── */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          {sortedProducts.length === 0 ? (
            /* Trạng thái rỗng */
            <div className="border border-[rgba(63,23,19,0.18)] bg-[#F7EFDF] py-20 flex flex-col items-center text-center px-6">
              <Package className="w-12 h-12 text-[#C4A77D] mb-4" aria-hidden="true" />
              <h2 className="font-serif text-2xl text-[#3F1713] mb-2">Chưa có sản phẩm phù hợp</h2>
              <p className="text-sm text-[#7B5B46] font-light mb-6 max-w-sm">
                Hiện chưa có trang sức nào trong khoảng ngân sách này. Hãy thử chọn khoảng giá khác hoặc xem tất cả quà tặng.
              </p>
              <button
                type="button"
                onClick={() => handleTabChange('tat-ca')}
                className="px-6 py-2.5 bg-[#5B2420] text-[#F4E9D2] text-xs font-medium hover:bg-[#431913] transition-colors flex items-center gap-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Xem tất cả quà tặng
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {sortedProducts.map((product) => (
                <GiftProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={handleAddToCart}
                />
              ))}
            </div>
          )}
        </section>

        {/* ── Thông báo gói quà miễn phí ── */}
        <section className="bg-[#EFE4CE] border-t border-[rgba(63,23,19,0.18)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
            <Gift className="w-8 h-8 text-[#8A6420] shrink-0" aria-hidden="true" />
            <p className="text-sm text-[#5B3A28] leading-relaxed font-light">
              <strong className="font-semibold text-[#3F1713]">Mọi món quà đều được đóng hộp lót nhung</strong>{' '}
              kèm thiệp viết tay trang trọng, miễn phí vận chuyển toàn quốc. Bạn có thể yêu cầu thiệp calligraphy cá nhân hoá khi đặt hàng.
            </p>
          </div>
        </section>
      </main>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={(id, delta) =>
          setCartItems((prev) =>
            prev.map((i) => i.id === id ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i)
              .filter((i) => i.quantity > 0),
          )
        }
        onRemoveItem={(id) => setCartItems((prev) => prev.filter((i) => i.id !== id))}
        onClearCart={() => setCartItems([])}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={(user) => {
          setCurrentUser(user);
          try { localStorage.setItem('pts_user', JSON.stringify(user)); } catch {}
        }}
      />

      <Footer />
    </div>
  );
}

// ─── Export mặc định — bọc Suspense vì dùng useSearchParams ───────────────────
export default function QuaTangPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F3F0E8]">
          <span className="font-serif text-2xl text-[#8A6420]">Đang tải…</span>
        </div>
      }
    >
      <QuaTangContent />
    </Suspense>
  );
}
