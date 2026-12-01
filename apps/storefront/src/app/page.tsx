'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Hero } from '@/components/Hero';
import { ElementFilter } from '@/components/ElementFilter';
import { ProductCard } from '@/components/ProductCard';
import { BraceletBuilder3D } from '@/components/BraceletBuilder3D';
import { CartDrawer } from '@/components/CartDrawer';
import { Footer } from '@/components/Footer';
import { ProductDetailModal } from '@/components/ProductDetailModal';
import { SizeGuideModal } from '@/components/SizeGuideModal';
import { AuthModal } from '@/components/AuthModal';
import { getCatalogProducts } from '@/lib/products';
import { FengShuiElement, formatVND } from '@ptrangsuc/shared-types';

function readJsonStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export default function HomePage() {
  const [selectedElement, setSelectedElement] = useState<FengShuiElement | 'ALL'>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCollection, setSelectedCollection] = useState<'all' | 'elegant' | 'warm' | 'cool' | 'earthy'>('all');
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [selectedProductForModal, setSelectedProductForModal] = useState<any | null>(null);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [collectionConfig, setCollectionConfig] = useState({
    tagline: 'Chủ Đề Tiêu Biểu',
    title: 'Bộ sưu tập Nguyệt Quang',
    description:
      'Lấy cảm hứng từ vầng trăng rằm thanh tịnh và bích ngọc tròn lỗ vuông. Dáng gọn, từng chi tiết vàng 18K được bo tròn mượt mà, sẵn sàng đồng hành từ công sở thường nhật đến tiệc tối trang trọng.',
    buttonLabel: 'Xem Toàn Bộ Bộ Sưu Tập',
    buttonLink: '/bo-suu-tap/nguyet-quang',
    products: [
      {
        name: 'Dây chuyền Nguyệt Quang',
        subtitle: 'Vàng 18K, mặt ngọc bích',
        price: 12800000,
        slug: 'day-chuyen-nguyet-quang-vang-18k-ngoc-bich',
      },
      {
        name: 'Nhẫn Vàng 18K Đính Ruby',
        subtitle: 'Hồng ngọc ruby thiên nhiên',
        price: 8900000,
        slug: 'nhan-nguyet-quang-vang-18k-ruby',
      },
      {
        name: 'Vòng Ngọc Phỉ Thúy',
        subtitle: 'Ngọc bích nguyên khối',
        price: 6450000,
        slug: 'vong-tay-phi-thuy-ngoc-bich',
      },
    ],
  });

  React.useEffect(() => {
    fetch('/api/cms/featured-collection')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.title) {
          setCollectionConfig(data);
        }
      })
      .catch(() => {});
  }, []);


  // Load user session from localStorage
  React.useEffect(() => {
    const savedUser = readJsonStorage<any>('pts_user');
    if (savedUser) setCurrentUser(savedUser);
  }, []);

  const handleAuthSuccess = (user: any) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('pts_user', JSON.stringify(user));
    } catch (e) {}
  };

  const handleLogout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('pts_user');
    } catch (e) {}
  };
  const [cartItems, setCartItems] = useState<any[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('pts_cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCartItems(
            parsed.map((item: any) => {
              const matched = allProducts.find((p) => p.id === item.productId);
              const rawPrice = Number(item.unitPrice ?? item.basePrice ?? item.price ?? matched?.basePrice ?? 0);
              const rawQty = Number(item.quantity);
              return {
                ...item,
                unitPrice: Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : Number(matched?.basePrice || 0),
                quantity: Number.isFinite(rawQty) && rawQty >= 1 ? Math.floor(rawQty) : 1,
              };
            }),
          );
        }
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('pts_cart', JSON.stringify(cartItems));
    } catch (e) {}
  }, [cartItems]);

  // Product Catalog of PTrangSuc
  const [allProducts, setAllProducts] = useState<any[]>([
    {
      id: 'prod-001',
      category: 'nhan',
      name: 'Nhẫn Nguyệt Quang Vàng 18K Đính Ruby',
      slug: 'nhan-nguyet-quang-vang-18k-ruby',
      basePrice: 8900000,
      element: FengShuiElement.FIRE,
      material: 'Vàng 18K, đá hồng ngọc ruby tự nhiên',
      isFeatured: true,
      description: 'Vành nhẫn mài nhẵn bên trong, đính viên ruby giọt lệ đỏ tươi lửa mạnh. Đổi size miễn phí lần đầu.',
      images: [
        'https://images.openai.com/static-rsc-4/yAoFwoCETd8lh6tj6FiuCE5iQzwVA8zfwC17mr5rWoyluf-jUl8b4a-k1AgPWGPjzDBt0zIPrKCJThojwbStdOWjN_2MDlALxprX46C-3FogypdxONSgfJVGYUOH1L0FUWPeHqGaXtmBvHtBbx6diMnLnSdXDApgeK50Bmk59Ak?purpose=inline',
      ],
    },
    {
      id: 'prod-008',
      category: 'daychuyen',
      name: 'Dây chuyền Nguyệt Quang Vàng 18K & Ngọc Bích',
      slug: 'day-chuyen-nguyet-quang-vang-18k-ngoc-bich',
      basePrice: 12800000,
      element: FengShuiElement.WOOD,
      material: 'Vàng 18K, ngọc bích phỉ thúy tự nhiên',
      isFeatured: true,
      description: 'Lấy cảm hứng từ vầng trăng rằm và bích ngọc tròn lỗ vuông. Dáng gọn, đeo từ công sở đến tiệc tối sang trọng.',
      images: [
        'https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline',
      ],
    },
    {
      id: 'prod-002',
      category: 'vongtay',
      name: 'Vòng Tay Phỉ Thúy Bản Tròn Cổ Điển',
      slug: 'vong-tay-phi-thuy-ngoc-bich',
      basePrice: 6450000,
      element: FengShuiElement.WOOD,
      material: 'Ngọc bích tự nhiên, mài bóng thủ công',
      isFeatured: true,
      description: 'Mài bóng thủ công, chất ngọc trong mịn đều màu, cạnh trong bo tròn để đeo êm và không cấn cổ tay.',
      images: [
        'https://images.openai.com/static-rsc-4/QCm74KbrnKLd5JxqDAXhwNTgUowPkwhUe6yuhnAPGV1EQYz19bMx8EQn2IB9LuuYhjxSJwOZr3TtjwH7flLQfcx9BcYzq5pgubuWc1aK5TlfLKzYspq0C22UlWihoU8nkC5SVK0wb1aTGOMR98SK3IEK4pdEaTabOVbyU2fkCWhT6xYNdeD9WxKD0o0s09Jt?purpose=inline',
      ],
    },
    {
      id: 'prod-004',
      category: 'bongtai',
      name: 'Bông Tai Ngọc Trai Biển & Vàng 14K',
      slug: 'bong-tai-ngoc-trai-bien-vang-14k',
      basePrice: 2350000,
      element: FengShuiElement.WATER,
      material: 'Vàng 14K, ngọc trai biển ánh xà cừ',
      isFeatured: true,
      description: 'Chốt bông làm từ vàng 14K không niken, êm ái với da nhạy cảm. Hạt ngọc trai tròn đều bắt sáng rạng ngời.',
      images: [
        'https://images.openai.com/static-rsc-4/AFibXt1BdGiQIvLkO3i77FX6opCKjvy4ijWffhdJzXc9qN3NsudckoE379LJCeeE3I93PTJNVweRWD_b77LZSouvnfWFVmV2YJj4iCgnDbhPvGi3MrPn9BDDZtENWZOe7b37-3GvMN-UokHtECAlt7rdZyFARYi3azqmoPedQ_w?purpose=inline',
      ],
    },
    {
      id: 'prod-003',
      category: 'lactay',
      name: 'Lắc Tay Song Hạc Vàng 10K & Ruby',
      slug: 'lac-tay-song-hac-vang-10k-ruby',
      basePrice: 4780000,
      element: FengShuiElement.FIRE,
      material: 'Vàng 10K, điểm xuyết ruby may mắn',
      isFeatured: true,
      description: 'Đôi hạc bay trong mây là biểu tượng của sự thủy chung và trường thọ. Khóa an toàn hai lớp kèm mắt xích chỉnh 2cm.',
      images: [
        'https://images.openai.com/static-rsc-4/yAoFwoCETd8lh6tj6FiuCE5iQzwVA8zfwC17mr5rWoyluf-jUl8b4a-k1AgPWGPjzDBt0zIPrKCJThojwbStdOWjN_2MDlALxprX46C-3FogypdxONSgfJVGYUOH1L0FUWPeHqGaXtmBvHtBbx6diMnLnSdXDApgeK50Bmk59Ak?purpose=inline',
      ],
    },
    {
      id: 'prod-007',
      category: 'nhan',
      name: 'Nhẫn Bạc 925 Dáng Trăng Non Khuyết',
      slug: 'nhan-bac-925-dang-trang-non',
      basePrice: 890000,
      element: FengShuiElement.METAL,
      material: 'Bạc 925 xi bạch kim chống xỉn',
      isFeatured: false,
      description: 'Dáng trăng mảnh khảnh nhẹ nhàng, mặt trong mài phẳng mịn, dễ dàng phối đeo nhiều tầng nhẫn.',
      images: [
        'https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline',
      ],
    },
    {
      id: 'prod-005',
      category: 'vongtay',
      name: 'Chuỗi Hắc Diệu Thạch & Thạch Anh Đen',
      slug: 'chuoi-hac-dieu-thach-obsidian',
      basePrice: 750000,
      element: FengShuiElement.WATER,
      material: 'Đá Obsidian tự nhiên, hạt bóng gương',
      isFeatured: false,
      description: 'Sắc đen sâu thẳm bảo hộ thân chủ, tạo phong thái đĩnh đạc và quyết đoán cho người đeo.',
      images: [
        'https://images.openai.com/static-rsc-4/yAoFwoCETd8lh6tj6FiuCE5iQzwVA8zfwC17mr5rWoyluf-jUl8b4a-k1AgPWGPjzDBt0zIPrKCJThojwbStdOWjN_2MDlALxprX46C-3FogypdxONSgfJVGYUOH1L0FUWPeHqGaXtmBvHtBbx6diMnLnSdXDApgeK50Bmk59Ak?purpose=inline',
      ],
    },
    {
      id: 'prod-006',
      category: 'nhan',
      name: 'Nhẫn Ngọc Bích Mặt Vuông Vàng 14K',
      slug: 'nhan-ngoc-bich-mat-vuong-vang-14k',
      basePrice: 7200000,
      element: FengShuiElement.WOOD,
      material: 'Vàng 14K, ngọc bích cắt giác vuông',
      isFeatured: true,
      description: 'Tượng trưng cho đất trời vững chãi, viên ngọc bích xanh thẫm mang năng lượng bình an và sinh sôi.',
      images: [
        'https://images.openai.com/static-rsc-4/QCm74KbrnKLd5JxqDAXhwNTgUowPkwhUe6yuhnAPGV1EQYz19bMx8EQn2IB9LuuYhjxSJwOZr3TtjwH7flLQfcx9BcYzq5pgubuWc1aK5TlfLKzYspq0C22UlWihoU8nkC5SVK0wb1aTGOMR98SK3IEK4pdEaTabOVbyU2fkCWhT6xYNdeD9WxKD0o0s09Jt?purpose=inline',
      ],
    },
    {
      id: 'prod-009',
      category: 'nhan',
      name: 'Nhẫn Vàng 18K Hình Sao Đêm & Sapphire',
      slug: 'nhan-vang-18k-hinh-sao-dem-sapphire',
      basePrice: 9600000,
      element: FengShuiElement.METAL,
      material: 'Vàng 18K, sapphire thiên nhiên',
      isFeatured: false,
      description: 'Hình sao 5 cánh được cắt cách điệu, sapphire đen-xanh sâu tạo điểm nhấn sang trọng cho các buổi tiệc tối.',
      images: ['https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline'],
    },
    {
      id: 'prod-010',
      category: 'daychuyen',
      name: 'Dây Chuyền Ngọc Trai Nữ Hoàng & Vàng 14K',
      slug: 'day-chuyen-ngoc-trai-nu-hoang-vang-14k',
      basePrice: 5600000,
      element: FengShuiElement.WATER,
      material: 'Ngọc trai, vàng 14K',
      isFeatured: false,
      description: 'Dáng dây chạm nhẹ, đầu mồi tròn kết hợp ngọc trai 14-16mm, mang vẻ thanh lịch và dịu dàng.',
      images: ['https://images.openai.com/static-rsc-4/AFibXt1BdGiQIvLkO3i77FX6opCKjvy4ijWffhdJzXc9qN3NsudckoE379LJCeeE3I93PTJNVweRWD_b77LZSouvnfWFVmV2YJj4iCgnDbhPvGi3MrPn9BDDZtENWZOe7b37-3GvMN-UokHtECAlt7rdZyFARYi3azqmoPedQ_w?purpose=inline'],
    },
    {
      id: 'prod-011',
      category: 'vongtay',
      name: 'Vòng Tay Bích Ngọc Rạn Nước',
      slug: 'vong-tay-bich-ngoc-ran-nuoc',
      basePrice: 5200000,
      element: FengShuiElement.WOOD,
      material: 'Ngọc bích tự nhiên, bạc 925',
      isFeatured: false,
      description: 'Màu xanh lục ngọc dịu, mô phỏng nét sóng nước. Thiết kế dễ đeo, vừa ý cả người mới tập đeo trang sức.',
      images: ['https://images.openai.com/static-rsc-4/QCm74KbrnKLd5JxqDAXhwNTgUowPkwhUe6yuhnAPGV1EQYz19bMx8EQn2IB9LuuYhjxSJwOZr3TtjwH7flLQfcx9BcYzq5pgubuWc1aK5TlfLKzYspq0C22UlWihoU8nkC5SVK0wb1aTGOMR98SK3IEK4pdEaTabOVbyU2fkCWhT6xYNdeD9WxKD0o0s09Jt?purpose=inline'],
    },
    {
      id: 'prod-012',
      category: 'bongtai',
      name: 'Bông Tai Thanh Mảnh Hữu Tình',
      slug: 'bong-tai-thanh-manh-huu-tinh',
      basePrice: 3100000,
      element: FengShuiElement.FIRE,
      material: 'Vàng 14K, thạch anh hồng',
      isFeatured: false,
      description: 'Thiết kế mảnh, trong sáng và mềm mại, phù hợp với phong cách đi làm hoặc đi tiệc nhẹ.',
      images: ['https://images.openai.com/static-rsc-4/AFibXt1BdGiQIvLkO3i77FX6opCKjvy4ijWffhdJzXc9qN3NsudckoE379LJCeeE3I93PTJNVweRWD_b77LZSouvnfWFVmV2YJj4iCgnDbhPvGi3MrPn9BDDZtENWZOe7b37-3GvMN-UokHtECAlt7rdZyFARYi3azqmoPedQ_w?purpose=inline'],
    },
    {
      id: 'prod-013',
      category: 'nhan',
      name: 'Nhẫn Bạc 925 Mặt Trăng Cưới',
      slug: 'nhan-bac-925-mat-trang-cuoi',
      basePrice: 1290000,
      element: FengShuiElement.METAL,
      material: 'Bạc 925, viền vàng 18K',
      isFeatured: false,
      description: 'Mặt trăng khuyết ôm lấy vòng tay đập nhẹ, mang sắc thanh lịch cho phong cách tối giản.',
      images: ['https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline'],
    },
    {
      id: 'prod-014',
      category: 'daychuyen',
      name: 'Dây Chuyền Đá Mật Ngọc Hỏa',
      slug: 'day-chuyen-da-mat-ngoc-hoa',
      basePrice: 6750000,
      element: FengShuiElement.FIRE,
      material: 'Đá hồng ngọc, vàng 18K',
      isFeatured: false,
      description: 'Đá đỏ ấm sắc lửa, được chạm khung tròn nhẹ giúp chiếc dây chuyền nổi bật nhưng vẫn dịu.',
      images: ['https://images.openai.com/static-rsc-4/yAoFwoCETd8lh6tj6FiuCE5iQzwVA8zfwC17mr5rWoyluf-jUl8b4a-k1AgPWGPjzDBt0zIPrKCJThojwbStdOWjN_2MDlALxprX46C-3FogypdxONSgfJVGYUOH1L0FUWPeHqGaXtmBvHtBbx6diMnLnSdXDApgeK50Bmk59Ak?purpose=inline'],
    },
    {
      id: 'prod-015',
      category: 'vongtay',
      name: 'Vòng Tay Thạch Anh Sủi Bọt',
      slug: 'vong-tay-thach-anh-sui-bot',
      basePrice: 3700000,
      element: FengShuiElement.EARTH,
      material: 'Thạch anh hồng, được gia công thủ công',
      isFeatured: false,
      description: 'Hạt đá mịn, có độ phản quang nhẹ, tạo cảm giác êm tay và rạng rõ với ánh sáng tự nhiên.',
      images: ['https://images.openai.com/static-rsc-4/QCm74KbrnKLd5JxqDAXhwNTgUowPkwhUe6yuhnAPGV1EQYz19bMx8EQn2IB9LuuYhjxSJwOZr3TtjwH7flLQfcx9BcYzq5pgubuWc1aK5TlfLKzYspq0C22UlWihoU8nkC5SVK0wb1aTGOMR98SK3IEK4pdEaTabOVbyU2fkCWhT6xYNdeD9WxKD0o0s09Jt?purpose=inline'],
    },
    {
      id: 'prod-016',
      category: 'bongtai',
      name: 'Bông Tai Hình Nụ Trăng Vàng',
      slug: 'bong-tai-hinh-nu-trang-vang',
      basePrice: 4800000,
      element: FengShuiElement.WOOD,
      material: 'Vàng 18K, đá pha lê nhũ',
      isFeatured: false,
      description: 'Mỗi nụ trăng được chạm nhẹ gọn tạo thành đường cong mềm, rất thích hợp với trẻ trung hiện đại.',
      images: ['https://images.openai.com/static-rsc-4/AFibXt1BdGiQIvLkO3i77FX6opCKjvy4ijWffhdJzXc9qN3NsudckoE379LJCeeE3I93PTJNVweRWD_b77LZSouvnfWFVmV2YJj4iCgnDbhPvGi3MrPn9BDDZtENWZOe7b37-3GvMN-UokHtECAlt7rdZyFARYi3azqmoPedQ_w?purpose=inline'],
    },
    {
      id: 'prod-017',
      category: 'nhan',
      name: 'Nhẫn Vàng 10K Dáng Cổ Điển Cát',
      slug: 'nhan-vang-10k-dang-co-dien-cat',
      basePrice: 4300000,
      element: FengShuiElement.EARTH,
      material: 'Vàng 10K, chạm mặt trơn',
      isFeatured: false,
      description: 'Gọn, thanh lịch và dễ phối với nhiều phong cách, tạo cảm giác ổn định và giàu sang cho người đeo.',
      images: ['https://images.openai.com/static-rsc-4/yAoFwoCETd8lh6tj6FiuCE5iQzwVA8zfwC17mr5rWoyluf-jUl8b4a-k1AgPWGPjzDBt0zIPrKCJThojwbStdOWjN_2MDlALxprX46C-3FogypdxONSgfJVGYUOH1L0FUWPeHqGaXtmBvHtBbx6diMnLnSdXDApgeK50Bmk59Ak?purpose=inline'],
    },
    {
      id: 'prod-018',
      category: 'daychuyen',
      name: 'Dây Chuyền Tứ Tinh & Đá Màu',
      slug: 'day-chuyen-tu-tinh-da-mau',
      basePrice: 6100000,
      element: FengShuiElement.WATER,
      material: 'Vàng 18K, đá quý đa sắc',
      isFeatured: false,
      description: 'Đa sắc và năng động, phù hợp cho người thích sự tươi sáng nhưng vẫn muốn vẻ sang trọng đầy chiều sâu.',
      images: ['https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline'],
    },
    {
      id: 'prod-019',
      category: 'vongtay',
      name: 'Vòng Tay Thạch Anh Bầu Trời',
      slug: 'vong-tay-thach-anh-bau-troi',
      basePrice: 2800000,
      element: FengShuiElement.WATER,
      material: 'Thạch anh trong suốt, bạc 925',
      isFeatured: false,
      description: 'Những hạt đá trong suốt như bầu trời thu, tạo cảm giác mát mắt và thoải mái khi đeo hàng ngày.',
      images: ['https://images.openai.com/static-rsc-4/AFibXt1BdGiQIvLkO3i77FX6opCKjvy4ijWffhdJzXc9qN3NsudckoE379LJCeeE3I93PTJNVweRWD_b77LZSouvnfWFVmV2YJj4iCgnDbhPvGi3MrPn9BDDZtENWZOe7b37-3GvMN-UokHtECAlt7rdZyFARYi3azqmoPedQ_w?purpose=inline'],
    },
    {
      id: 'prod-020',
      category: 'bongtai',
      name: 'Bông Tai Ngọc Bích & Phỉ Thúy',
      slug: 'bong-tai-ngoc-bich-phi-thuy',
      basePrice: 5200000,
      element: FengShuiElement.WOOD,
      material: 'Ngọc bích, đá phỉ thúy',
      isFeatured: false,
      description: 'Sự kết hợp giữa ngọc bích và phỉ thúy tạo hiệu ứng xanh-rêu dịu dịu, rất phù hợp với style thanh lịch.',
      images: ['https://images.openai.com/static-rsc-4/QCm74KbrnKLd5JxqDAXhwNTgUowPkwhUe6yuhnAPGV1EQYz19bMx8EQn2IB9LuuYhjxSJwOZr3TtjwH7flLQfcx9BcYzq5pgubuWc1aK5TlfLKzYspq0C22UlWihoU8nkC5SVK0wb1aTGOMR98SK3IEK4pdEaTabOVbyU2fkCWhT6xYNdeD9WxKD0o0s09Jt?purpose=inline'],
    },
  ]);

  React.useEffect(() => {
    let active = true;
    getCatalogProducts()
      .then((products) => {
        if (active) setAllProducts(products);
      })
      .catch((error) => {
        console.error('Không thể cập nhật danh mục sản phẩm trên trang chủ:', error);
        if (active) setAllProducts([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const collectionPresets = {
    all: () => true,
    elegant: (p: any) =>
      [FengShuiElement.METAL, FengShuiElement.WOOD].includes(p.element) || p.basePrice >= 5000000,
    warm: (p: any) =>
      [FengShuiElement.FIRE, FengShuiElement.EARTH].includes(p.element) || p.material?.includes('Vàng') || p.material?.includes('Ruby') || p.material?.includes('Hồng'),
    cool: (p: any) =>
      [FengShuiElement.WATER, FengShuiElement.METAL].includes(p.element) || p.material?.includes('Bạc') || p.material?.includes('Ngọc') || p.material?.includes('Thạch anh'),
    earthy: (p: any) => p.element === FengShuiElement.EARTH || p.material?.includes('Đàn hương') || p.material?.includes('Gỗ'),
  } as const;

  // Filter products by Category, Feng Shui Element and curated collection styles
  const filteredProducts = allProducts.filter((p) => {
    const matchCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchElement = selectedElement === 'ALL' || p.element === selectedElement;
    const matchCollection = collectionPresets[selectedCollection](p);
    return matchCategory && matchElement && matchCollection;
  });

  // Cart operations
  const handleAddToCart = (newItem: any) => {
    const resolvedPrice = Number(newItem.unitPrice ?? newItem.basePrice ?? newItem.price ?? 0);
    const safePrice = Number.isFinite(resolvedPrice) && resolvedPrice >= 0 ? resolvedPrice : 0;
    const safeQty = Math.max(1, Number(newItem.quantity) || 1);
    const maxStock = Number(newItem.availableQuantity);
    setCartItems((prev) => {
      const existing = prev.find(
        (i) =>
          i.productId === newItem.productId &&
          i.wristSizeMm === newItem.wristSizeMm &&
          i.beadSizeMm === newItem.beadSizeMm,
      );
      if (existing) {
        const nextQty = (Number(existing.quantity) || 0) + safeQty;
        if (Number.isFinite(maxStock) && maxStock >= 0 && nextQty > maxStock) {
          alert(`Số lượng vượt quá tồn kho hiện có! Sản phẩm "${newItem.productName}" chỉ còn ${maxStock} sản phẩm.`);
          return prev;
        }
        return prev.map((i) =>
          i.id === existing.id
            ? {
                ...i,
                availableQuantity: Number.isFinite(maxStock) ? maxStock : i.availableQuantity,
                unitPrice: safePrice > 0 ? safePrice : (Number(i.unitPrice) || 0),
                quantity: nextQty,
              }
            : i,
        );
      }
      if (Number.isFinite(maxStock) && maxStock >= 0 && safeQty > maxStock) {
        alert(`Số lượng vượt quá tồn kho hiện có! Sản phẩm "${newItem.productName}" chỉ còn ${maxStock} sản phẩm.`);
        return prev;
      }
      return [
        {
          id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          ...newItem,
          unitPrice: safePrice,
          quantity: safeQty,
        },
        ...prev,
      ];
    });
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((i) => {
          if (i.id === id) {
            const nextQty = i.quantity + delta;
            const maxStock = Number(i.availableQuantity);
            if (delta > 0 && Number.isFinite(maxStock) && maxStock >= 0 && nextQty > maxStock) {
              return i;
            }
            return nextQty > 0 ? { ...i, quantity: nextQty } : null;
          }
          return i;
        })
        .filter(Boolean),
    );
  };

  const handleRemoveItem = (id: string) => {
    setCartItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F0E8] text-[#292820] overflow-x-clip">
      {/* Header */}
      <Header
        cartCount={cartItems.reduce((sum, item) => sum + item.quantity, 0)}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {/* Hero Section */}
        <Hero
          onExplore={() => scrollToSection('san-pham')}
          onOpenCustomizer={() => scrollToSection('studio-3d')}
        />

        {/* Categories Bar: 8 groups including 3D Builder & Feng Shui */}
        <section className="pt-10 sm:pt-16 pb-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" id="danh-muc">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-8">
            <div>
              <h2 className="font-serif text-[clamp(1.5rem,2.5vw+1rem,2.5rem)] font-semibold text-[#3F1713]">
                Khám phá theo danh mục & trải nghiệm
              </h2>
              <p className="text-xs sm:text-sm text-[#7B5B46] mt-2 font-light">
                Trang sức vàng, bạc, ngọc truyền thống kết hợp trải nghiệm thiết kế 3D và tư vấn bản mệnh phong thủy.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-0 border border-[rgba(63,23,19,0.22)]">
            {[
              { id: 'nhan', name: 'Nhẫn', desc: 'Vàng, bạc, ngọc', count: '14 món', href: '/nhan' },
              { id: 'daychuyen', name: 'Dây chuyền', desc: 'Mặt ngọc & trăng', count: '9 món', href: '/daychuyen' },
              { id: 'vongtay', name: 'Vòng tay', desc: 'Phỉ thúy, cẩm thạch', count: '10 món', href: '/vongtay' },
              { id: 'bongtai', name: 'Bông tai', desc: 'Ngọc trai, hoa mai', count: '8 món', href: '/bongtai' },
              { id: 'lactay', name: 'Lắc tay', desc: 'Song hạc, xích mảnh', count: '5 món', href: '/lactay' },
              { id: 'qua-tang', name: 'Quà tặng', desc: 'Đóng hộp kèm thiệp', count: '10 bộ quà', href: '/qua-tang' },
              { id: 'studio-3d', name: 'Thiết Kế 3D', desc: 'Tự phối vòng & charm', count: 'Trực quan 3D', highlight: true, href: '/thiet-ke-3d' },
              { id: 'ai-tu-van', name: 'Theo Mệnh', desc: 'Ngũ hành tương sinh', count: 'Tư vấn bản mệnh', highlight: true, href: '/tu-van-ngu-hanh' },
            ].map((cat) => (
              <Link
                key={cat.id}
                href={cat.href}
                className={`p-1.5 sm:p-4 text-center border-l border-b first:border-l-0 border-[rgba(63,23,19,0.22)] transition-colors cursor-pointer group block ${
                  cat.highlight
                    ? 'bg-[#FAF3E0] hover:bg-[#F3E6C4] ring-1 ring-inset ring-[#D9B672]/40'
                    : 'hover:bg-[#F7EFDF]'
                }`}
              >
                <b className={`font-serif text-[11px] sm:text-2xl font-semibold block truncate ${cat.highlight ? 'text-[#8A6420]' : 'text-[#3F1713] group-hover:text-[#8A6420]'}`}>
                  {cat.name}
                </b>
                <span className="hidden sm:block text-[16px] text-[#7B5B46] mt-1.5">{cat.desc}</span>
                <span className={`text-[9px] sm:text-[15px] font-semibold mt-0.5 sm:mt-2.5 block truncate ${cat.highlight ? 'text-[#5B2420] underline underline-offset-2' : 'text-[#8A6420]'}`}>
                  {cat.count}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 5 Elements Explorer */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ElementFilter
            selectedElement={selectedElement}
            onSelect={(el) => setSelectedElement(el)}
          />
        </div>

        {/* Product Catalog Section */}
        <section className="py-8 sm:py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" id="san-pham">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 pb-4 border-b border-[rgba(63,23,19,0.22)] gap-4">
            <div>
              <h2 className="font-serif text-[clamp(1.875rem,2.5vw+1rem,2.5rem)] font-semibold text-[#3F1713]">
                Sản phẩm mới về
              </h2>
              <p className="text-sm text-[#7B5B46] mt-1 font-light">
                Mỗi món đều ghi rõ chất liệu, trọng lượng và có giấy chứng nhận kiểm định đi kèm.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-0 border border-[rgba(63,23,19,0.22)] text-xs">
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'nhan', label: 'Nhẫn' },
                { id: 'daychuyen', label: 'Dây chuyền' },
                { id: 'vongtay', label: 'Vòng tay' },
                { id: 'bongtai', label: 'Bông tai' },
                { id: 'lactay', label: 'Lắc tay' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setSelectedCategory(tab.id)}
                  className={`px-4 py-2 border-l first:border-l-0 border-[rgba(63,23,19,0.22)] cursor-pointer transition-colors ${
                    selectedCategory === tab.id
                      ? 'bg-[#5B2420] text-[#F4E9D2] font-semibold'
                      : 'bg-transparent text-[#7B5B46] hover:text-[#3F1713]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4 sm:mb-8 grid grid-cols-3 gap-1.5 sm:gap-4">
            {[
              { id: 'all', label: 'Khuynh hướng', title: 'Tất cả sưu tập', desc: 'Lựa chọn từ mọi phong cách, phù hợp cả nữ giới và nam giới.' },
              { id: 'warm', label: 'Theo sắc màu', title: 'Nhiệt sắc', desc: 'Đỏ, hồng, vàng ấm – mang cảm giác năng lượng và sáng tạo.' },
              { id: 'cool', label: 'Theo phong thủy', title: 'Lạnh và thanh thoát', desc: 'Bạc, ngọc bích, thạch anh – tạo vẻ an định và tinh tế.' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedCollection(item.id as any)}
                className={`p-2 sm:p-4 border text-left transition-colors cursor-pointer ${
                  selectedCollection === item.id
                    ? 'border-[#5B2420] bg-[#5B2420] text-[#F4E9D2]'
                    : 'border-[rgba(63,23,19,0.22)] bg-[#F7EFDF] text-[#3F1713] hover:border-[#8A6420]'
                }`}
              >
                <span className={`text-[8.5px] sm:text-[14px] uppercase tracking-[0.06em] sm:tracking-[0.08em] block truncate ${selectedCollection === item.id ? 'text-[#EBCB8B]' : 'text-[#8A6420]'}`}>
                  {item.label}
                </span>
                <h3 className="font-serif text-[11px] sm:text-2xl mt-0.5 sm:mt-2 leading-tight">{item.title}</h3>
                <p className={`hidden sm:block mt-2 text-sm ${selectedCollection === item.id ? 'text-[#F1E6D0]' : 'text-[#7B5B46]'}`}>
                  {item.desc}
                </p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-6">
            {filteredProducts.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                onAddToCart={handleAddToCart}
                onSelectProduct={(p) => setSelectedProductForModal(p)}
              />
            ))}
          </div>
        </section>

        {/* Flagship Collection Story: Nguyệt Quang */}
        <section className="py-10 sm:py-16 bg-[#E7D8BA]" id="bo-suu-tap">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 border border-[rgba(63,23,19,0.22)] bg-[#EFE4CE]">
              {/* Art Column (Links to collection page, stacks first on mobile) */}
              <Link
                href={collectionConfig.buttonLink || '/bo-suu-tap/nguyet-quang'}
                className="group p-8 sm:p-12 flex items-center justify-center relative overflow-hidden transition-all duration-300 hover:brightness-105 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#D9B672]"
                style={{
                  background: 'linear-gradient(160deg, #3F1714, #5A231F)',
                }}
                title="Khám phá Bộ sưu tập Nguyệt Quang"
              >
                <div className="relative z-10 w-full max-w-sm text-center">
                  <svg viewBox="0 0 400 400" className="w-full h-auto transition-transform duration-500 group-hover:scale-105" aria-hidden="true">
                    <defs>
                      <radialGradient id="moon2" cx=".38" cy=".32" r=".85">
                        <stop offset="0%" stopColor="#F6E9C6" />
                        <stop offset="60%" stopColor="#E6C98A" />
                        <stop offset="100%" stopColor="#CFA85F" />
                      </radialGradient>
                      <linearGradient id="jadeCol" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#A5D0B2" />
                        <stop offset="55%" stopColor="#4F8F6E" />
                        <stop offset="100%" stopColor="#2C6350" />
                      </linearGradient>
                    </defs>
                    <circle cx="200" cy="210" r="150" fill="url(#moon2)" />
                    <circle cx="200" cy="210" r="172" fill="none" stroke="#D9B672" strokeOpacity=".45" strokeDasharray="2 8" strokeLinecap="round" strokeWidth="2" />
                    <circle cx="200" cy="222" r="34" fill="none" stroke="#C9A04F" strokeWidth="5" />
                    <path fillRule="evenodd" fill="url(#jadeCol)" d="M169 222a31 31 0 1 0 62 0a31 31 0 1 0-62 0ZM190 212h20v20h-20Z" />
                    <rect x="190" y="212" width="20" height="20" fill="none" stroke="#C9A04F" strokeWidth="2" />
                    <path d="M200 256v10M200 266v36M195 268l-7 30M205 268l7 30" stroke="#B3302F" strokeWidth="3" strokeLinecap="round" fill="none" />
                  </svg>
                  <span className="font-serif text-xl sm:text-2xl text-[#F1E6D0] group-hover:text-[#D9B672] mt-4 block transition-colors">
                    {collectionConfig.title}
                  </span>
                </div>
              </Link>

              {/* Text Column */}
              <div className="p-8 sm:p-12 flex flex-col justify-center">
                <span className="text-xs tracking-[0.2em] text-[#8A6420] uppercase font-semibold">
                  {collectionConfig.tagline || 'Chủ Đề Tiêu Biểu'}
                </span>
                <Link
                  href={collectionConfig.buttonLink || '/bo-suu-tap/nguyet-quang'}
                  className="group block mt-2 focus:outline-none focus:ring-1 focus:ring-[#8A6420]"
                >
                  <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#3F1713] group-hover:text-[#8A6420] transition-colors">
                    {collectionConfig.title}
                  </h2>
                </Link>
                <p className="text-sm sm:text-base text-[#7B5B46] mt-4 font-light leading-relaxed">
                  {collectionConfig.description}
                </p>

                {/* 3 Featured Products Rows (Each links to product detail page) */}
                <div className="mt-8 border-t border-[rgba(63,23,19,0.22)] divide-y divide-[rgba(63,23,19,0.22)]">
                  {collectionConfig.products.map((item, idx) => {
                    const product = allProducts.find((entry) => entry.slug === item.slug);
                    return (
                      <Link
                        key={idx}
                        href={`/san-pham/${item.slug}`}
                        className="group py-3 px-3 -mx-3 flex justify-between items-center text-sm rounded transition-all duration-200 hover:bg-[rgba(63,23,19,0.06)] hover:pl-4 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#8A6420]"
                      >
                        <div>
                          <b className="font-serif text-lg font-semibold text-[#3F1713] group-hover:text-[#8A6420] transition-colors">
                            {product?.name || item.name}
                          </b>
                          <span className="text-xs text-[#7B5B46] block">{item.subtitle}</span>
                        </div>
                        <span className="whitespace-nowrap font-semibold text-[#8A6420] ml-4">
                          {formatVND(product?.basePrice ?? item.price)}
                        </span>
                      </Link>
                    );
                  })}
                </div>

                {/* Button Navigation to Dedicated Collection Page */}
                <div className="mt-8">
                  <Link
                    href={collectionConfig.buttonLink || '/bo-suu-tap/nguyet-quang'}
                    className="group inline-flex items-center gap-2 px-5 sm:px-8 py-3 sm:py-3.5 bg-[#5B2420] hover:bg-[#702F2A] text-[#F4E9D2] hover:text-[#D9B672] text-[14px] sm:text-[17px] font-semibold tracking-wide transition-all duration-200 border border-[#D9B672]/30 hover:border-[#D9B672] shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#D9B672] focus:ring-offset-2 focus:ring-offset-[#EFE4CE]"
                  >
                    <span>{collectionConfig.buttonLabel || 'Xem Toàn Bộ Bộ Sưu Tập'}</span>
                    <span className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Flagship Feature 1: Interactive 3D Bracelet / Jewelry Builder */}
        <section id="studio-3d" className="py-12 max-w-[1020px] mx-auto w-full px-4 sm:px-6">
          <BraceletBuilder3D onAddToCart={handleAddToCart} />
        </section>

        <section className="times-new-roman mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8" aria-labelledby="feng-shui-experiences">
          <div className="mb-6">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#8A6420]">Khám phá thêm</p>
            <h2 id="feng-shui-experiences" className="mt-1 font-serif text-3xl font-semibold text-[#3F1713]">
              Hai cách tìm món trang sức dành cho bạn
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <article className="border border-[#D9B672]/50 bg-[#FAF3E0] p-6 sm:p-8">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#8A6420]">Tư vấn bản mệnh</p>
              <h3 className="mt-2 font-serif text-2xl font-bold text-[#3F1713]">Xem mệnh theo năm sinh</h3>
              <p className="mt-3 text-lg leading-relaxed text-[#5B473B]">Tra cứu can chi, nạp âm và tham khảo màu sắc, chất liệu phù hợp với bản mệnh.</p>
              <Link href="/tu-van-ngu-hanh" className="mt-5 inline-flex min-h-11 items-center border border-[#5B2420] bg-[#3A1512] px-5 font-semibold text-[#F3E5AB] hover:bg-[#5B2420]">
                Xem bản mệnh của tôi →
              </Link>
            </article>
            <article className="border border-[#D9B672]/50 bg-[#FAF8F3] p-6 sm:p-8">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#8A6420]">Khám phá phong cách</p>
              <h3 className="mt-2 font-serif text-2xl font-bold text-[#3F1713]">Trắc nghiệm theo nhịp sống</h3>
              <p className="mt-3 text-lg leading-relaxed text-[#5B473B]">Chọn câu trả lời về sở thích và hoàn cảnh để nhận gợi ý phong cách trang sức cá nhân.</p>
              <Link href="/trac-nghiem-phong-thuy" className="mt-5 inline-flex min-h-11 items-center border border-[#5B2420] px-5 font-semibold text-[#3F1713] hover:bg-[#F3E6C4]">
                Làm trắc nghiệm phong thủy →
              </Link>
            </article>
          </div>
        </section>

        {/* Budget Gift Section */}
        <section className="py-10 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" id="qua-tang">
          <div className="mb-8">
            <h2 className="font-serif text-[clamp(1.875rem,2.5vw+1rem,2.5rem)] font-semibold text-[#3F1713]">
              Quà tặng theo ngân sách
            </h2>
            <p className="text-sm text-[#7B5B46] mt-2 font-light">
              Mọi món quà đều được đóng hộp lót nhung kèm thiệp viết tay trang trọng, miễn phí vận chuyển toàn quốc.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[rgba(63,23,19,0.22)]">
            {[
              { label: 'Dưới 2 triệu', note: 'Bạc 925, quà gọn nhẹ tinh tế', slug: 'duoi-2-trieu' },
              { label: '2 đến 5 triệu', note: 'Ngọc trai, vàng 10K và 14K', slug: '2-5-trieu' },
              { label: '5 đến 10 triệu', note: 'Vàng 18K, ngọc bích phỉ thúy', slug: '5-10-trieu' },
              { label: 'Trên 10 triệu', note: 'Trang sức chế tác độc bản để đời', slug: 'tren-10-trieu' },
            ].map((bud, i) => (
              <Link
                key={i}
                href={`/qua-tang?ngan-sach=${bud.slug}`}
                className="relative block p-5 sm:p-8 border-l first:border-l-0 border-t sm:border-t-0 first:border-t-0 border-[rgba(63,23,19,0.22)] transition-all duration-200 group cursor-pointer hover:bg-[#F7EFDF] hover:border-[#8A6420] hover:-translate-y-0.5 hover:shadow-md hover:shadow-[rgba(63,23,19,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8A6420] focus-visible:ring-inset focus-visible:bg-[#F7EFDF]"
              >
                <b className="font-serif text-2xl sm:text-3xl font-semibold text-[#3F1713] block">
                  {bud.label}
                </b>
                <span className="text-[15px] sm:text-[16px] text-[#7B5B46] mt-2 block font-light">
                  {bud.note}
                </span>
                <span className="mt-6 text-[15px] sm:text-[16px] font-semibold text-[#8A6420] underline underline-offset-4 block group-hover:text-[#5B2420] transition-colors">
                  Xem gợi ý quà tặng{' '}
                  <span className="inline-block transition-transform duration-150 group-hover:translate-x-1">→</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />

      {/* Product Quick View Detail Modal */}
      <ProductDetailModal
        product={selectedProductForModal}
        isOpen={!!selectedProductForModal}
        onClose={() => setSelectedProductForModal(null)}
        onAddToCart={handleAddToCart}
        onOpenSizeGuide={() => setIsSizeGuideOpen(true)}
      />

      {/* Size Guide Modal */}
      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
      />

      {/* User Authentication Modal (Login / Register / Element Calculation) */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      {/* Footer */}
      <Footer />
    </div>
  );
}
