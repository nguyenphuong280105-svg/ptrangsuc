// Shared product catalog — imported by homepage, category pages, and feng shui quiz
import { FengShuiElement } from './lunar-fengshui';
import { formatVND } from '@ptrangsuc/shared-types';

export type { FengShuiElement };
export type FengShuiEl = FengShuiElement;

export interface Product {
  id: string;
  category: string; // 'nhan' | 'daychuyen' | 'vongtay' | 'bongtai' | 'lactay' | 'qua-tang'
  name: string;
  slug: string;
  basePrice: number;
  element: FengShuiElement;
  material: string;
  isFeatured: boolean;
  description: string;
  images: string[];
  collection?: string | null;
  beadSizeMm?: number | null;
  beadColors?: string[] | null;
  stoneType?: string | null;
  primaryColor?: string | null;
  isHypoallergenic?: boolean | null;
  needsPhoto?: boolean | null;
  wristSizeMm?: number | null;
  altText?: string | null;
  isIllustration?: boolean | null;
  [key: string]: any;
  targetGenders?: ('nu' | 'nam' | 'unisex')[];
  styles?: ('thanh-lich' | 'co-dien' | 'hien-dai' | 'nu-tinh' | 'truyen-thong')[];
  suitableOccasions?: ('hang-ngay' | 'cong-so' | 'du-tiec' | 'cuoi-hoi' | 'sinh-nhat' | 'binh-an')[];
}

const IMG1 = 'https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline';
const IMG2 = 'https://images.openai.com/static-rsc-4/QCm74KbrnKLd5JxqDAXhwNTgUowPkwhUe6yuhnAPGV1EQYz19bMx8EQn2IB9LuuYhjxSJwOZr3TtjwH7flLQfcx9BcYzq5pgubuWc1aK5TlfLKzYspq0C22UlWihoU8nkC5SVK0wb1aTGOMR98SK3IEK4pdEaTabOVbyU2fkCWhT6xYNdeD9WxKD0o0s09Jt?purpose=inline';
const IMG3 = 'https://images.openai.com/static-rsc-4/yAoFwoCETd8lh6tj6FiuCE5iQzwVA8zfwC17mr5rWoyluf-jUl8b4a-k1AgPWGPjzDBt0zIPrKCJThojwbStdOWjN_2MDlALxprX46C-3FogypdxONSgfJVGYUOH1L0FUWPeHqGaXtmBvHtBbx6diMnLnSdXDApgeK50Bmk59Ak?purpose=inline';
const IMG4 = 'https://images.openai.com/static-rsc-4/AFibXt1BdGiQIvLkO3i77FX6opCKjvy4ijWffhdJzXc9qN3NsudckoE379LJCeeE3I93PTJNVweRWD_b77LZSouvnfWFVmV2YJj4iCgnDbhPvGi3MrPn9BDDZtENWZOe7b37-3GvMN-UokHtECAlt7rdZyFARYi3azqmoPedQ_w?purpose=inline';

export const ALL_PRODUCTS: Product[] = [
  {
    "id": "prod-001",
    "slug": "nhan-nguyet-quang-vang-18k-ruby",
    "category": "nhan",
    "name": "Nhẫn Nguyệt Quang Vàng 18K Đính Ruby",
    "material": "Vàng 18K, đá hồng ngọc ruby tự nhiên",
    "element": "FIRE",
    "basePrice": 10000,
    "isFeatured": true,
    "description": "Vành nhẫn mài nhẵn bên trong, đính viên ruby giọt lệ đỏ tươi lửa mệnh. Đổi size miễn phí lần đầu.",
    "images": [
      "/images/products/nhan-nguyet-quang-vang-18k-ruby/main.webp",
      "/images/products/nhan-nguyet-quang-vang-18k-ruby/detail.webp",
      "/images/products/nhan-nguyet-quang-vang-18k-ruby/lifestyle.webp"
    ],
    "collection": "nguyet-quang",
    "altText": "Nhẫn Nguyệt Quang Vàng 18K Đính Ruby tự nhiên giác cắt giọt lệ trên nền lụa kem sang trọng",
    "needsPhoto": false,
    "isIllustration": false,
    "isHandmade": true,
    "madeToOrder": false,
    "leadTime": 2,
    "needs_photo": 0
  },
  {
    "id": "prod-002",
    "slug": "vong-tay-phi-thuy-ngoc-bich",
    "category": "vongtay",
    "name": "Vòng Tay Phỉ Thúy Bản Tròn Cổ Điển",
    "material": "Ngọc bích tự nhiên, mài bóng thủ công",
    "element": "WOOD",
    "basePrice": 6450000,
    "isFeatured": true,
    "description": "Mài bóng thủ công, chất ngọc trong mềm đều màu, cạnh trong bo tròn để đeo êm và không cọ cổ tay.",
    "images": [
      "/images/products/vong-tay-phi-thuy-ngoc-bich/main.webp",
      "/images/products/vong-tay-phi-thuy-ngoc-bich/detail.webp",
      "/images/products/vong-tay-phi-thuy-ngoc-bich/lifestyle.webp"
    ],
    "collection": "nguyet-quang",
    "altText": "Vòng Tay Phỉ Thúy Bản Tròn Cổ Điển ngọc cẩm thạch xanh ngọc bích mài bóng gương tự nhiên",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-003",
    "slug": "lac-tay-song-hac-vang-10k-ruby",
    "category": "lactay",
    "name": "Lắc Tay Song Hạc Vàng 10K & Ruby",
    "material": "Vàng 10K, điểm xuyết ruby may mắn",
    "element": "FIRE",
    "basePrice": 4780000,
    "isFeatured": true,
    "description": "Đôi hạc bay trong mây là biểu tượng của sự thủy chung và trường thọ. Khóa an toàn hai lớp kèm mặt xích chính 2cm.",
    "images": [
      "/images/products/lac-tay-song-hac-vang-10k-ruby/main.webp",
      "/images/products/lac-tay-song-hac-vang-10k-ruby/detail.webp",
      "/images/products/lac-tay-song-hac-vang-10k-ruby/lifestyle.webp"
    ],
    "collection": null,
    "altText": "Lắc Tay Song Hạc Vàng 10K & Ruby may mắn chạm khắc đôi hạc tiên trên nền lụa kem sang trọng",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-004",
    "slug": "bong-tai-ngoc-trai-bien-vang-14k",
    "category": "bongtai",
    "name": "Bông Tai Ngọc Trai Biển & Vàng 14K",
    "material": "Vàng 14K, ngọc trai biển ánh xà cừ",
    "element": "WATER",
    "basePrice": 2350000,
    "isFeatured": true,
    "description": "Chất bông làm từ vàng 14K không niken, êm ái với da nhạy cảm. Hạt ngọc trai tròn đều bật sáng rực ngời.",
    "images": [
      "/images/products/bong-tai-ngoc-trai-bien-vang-14k/main.webp",
      "/images/products/bong-tai-ngoc-trai-bien-vang-14k/detail.webp",
      "/images/products/bong-tai-ngoc-trai-bien-vang-14k/lifestyle.webp"
    ],
    "collection": "nguyet-quang",
    "altText": "Bông Tai Ngọc Trai Biển & Vàng 14K ngọc trai tròn ánh ngũ sắc xà cừ",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-005",
    "slug": "chuoi-hac-dieu-thach-obsidian",
    "category": "vongtay",
    "name": "Chuỗi Hắc Diệu Thạch & Thạch Anh Đen",
    "material": "Đá Obsidian tự nhiên, hạt bóng gương",
    "element": "WATER",
    "basePrice": 750000,
    "isFeatured": false,
    "description": "Sắc đen sâu thẫm bảo hộ thân chủ, tạo phong thái đĩnh đạc và quyết đoán cho người đeo.",
    "images": [
      "/images/products/chuoi-hac-dieu-thach-obsidian/main.webp",
      "/images/products/chuoi-hac-dieu-thach-obsidian/detail.webp",
      "/images/products/chuoi-hac-dieu-thach-obsidian/lifestyle.webp"
    ],
    "collection": null,
    "altText": "Chuỗi Hắc Diệu Thạch & Thạch Anh Đen đá Obsidian hạt bóng gương huyền bí",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-006",
    "slug": "nhan-ngoc-bich-mat-vuong-vang-14k",
    "category": "nhan",
    "name": "Nhẫn Ngọc Bích Mặt Vuông Vàng 14K",
    "material": "Vàng 14K, ngọc bích cắt giác vuông",
    "element": "WOOD",
    "basePrice": 7200000,
    "isFeatured": true,
    "description": "Tượng trưng cho đất trời vững chắc, viên ngọc bích xanh thẫm mang năng lượng bình an và sinh sôi.",
    "images": [
      "/images/products/nhan-ngoc-bich-mat-vuong-vang-14k/main.webp",
      "/images/products/nhan-ngoc-bich-mat-vuong-vang-14k/detail.webp",
      "/images/products/nhan-ngoc-bich-mat-vuong-vang-14k/lifestyle.webp"
    ],
    "collection": "nguyet-quang",
    "altText": "Nhẫn Ngọc Bích Mặt Vuông Vàng 14K viên ngọc bích chữ nhật viền vàng vương giả",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-007",
    "slug": "nhan-bac-925-dang-trang-non",
    "category": "nhan",
    "name": "Nhẫn Bạc 925 Dạng Trăng Non Khuyết",
    "material": "Bạc 925 xi bạch kim chống xỉn",
    "element": "METAL",
    "basePrice": 9000,
    "isFeatured": false,
    "description": "Dạng trăng mảnh khảnh nhẹ nhàng, mặt trong mài phẳng mịn, dễ dàng phối đeo nhiều tầng nhẫn.",
    "images": [
      "/images/products/nhan-bac-925-dang-trang-non/main.webp",
      "/images/products/nhan-bac-925-dang-trang-non/detail.webp",
      "/images/products/nhan-bac-925-dang-trang-non/lifestyle.webp"
    ],
    "collection": "nguyet-quang",
    "altText": "Nhẫn Bạc 925 Dạng Trăng Non Khuyết mạ bạch kim uốn lượn tinh tế",
    "needsPhoto": false,
    "isIllustration": false,
    "isHandmade": true,
    "madeToOrder": false,
    "leadTime": 2,
    "needs_photo": 0
  },
  {
    "id": "prod-008",
    "slug": "day-chuyen-nguyet-quang-vang-18k-ngoc-bich",
    "category": "daychuyen",
    "name": "Dây chuyền Nguyệt Quang Vàng 18K & Ngọc Bích",
    "material": "Vàng 18K, ngọc bích phỉ thúy tự nhiên",
    "element": "WOOD",
    "basePrice": 12800000,
    "isFeatured": true,
    "description": "Lấy cảm hứng từ vầng trăng rằm và bích ngọc trần lỗ vuông. Dáng gọn, đeo từ công sở đến tiệc tối sang trọng.",
    "images": [
      "/images/products/day-chuyen-nguyet-quang-vang-18k-ngoc-bich/main.webp",
      "/images/products/day-chuyen-nguyet-quang-vang-18k-ngoc-bich/detail.webp",
      "/images/products/day-chuyen-nguyet-quang-vang-18k-ngoc-bich/lifestyle.webp"
    ],
    "collection": "nguyet-quang",
    "altText": "Dây chuyền Nguyệt Quang Vàng 18K & Mặt Ngọc Bích phỉ thúy dáng trăng khuyết",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-009",
    "slug": "nhan-vang-18k-hinh-sao-dem-sapphire",
    "category": "nhan",
    "name": "Nhẫn Vàng 18K Hình Sao Đêm & Sapphire",
    "material": "Vàng 18K, sapphire thiên nhiên",
    "element": "METAL",
    "basePrice": 9600000,
    "isFeatured": false,
    "description": "Hình sao 5 cánh được cắt cách điệu, sapphire đen-xanh sâu tạo điểm nhìn sang trọng cho các buổi tiệc tối.",
    "images": [
      "/images/products/nhan-vang-18k-hinh-sao-dem-sapphire/main.webp",
      "/images/products/nhan-vang-18k-hinh-sao-dem-sapphire/detail.webp",
      "/images/products/nhan-vang-18k-hinh-sao-dem-sapphire/lifestyle.webp"
    ],
    "collection": null,
    "altText": "Nhẫn Vàng 18K Hình Sao Đêm & Viên Đá Sapphire xanh đậm huyền bí",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-010",
    "slug": "day-chuyen-ngoc-trai-nu-hoang-vang-14k",
    "category": "daychuyen",
    "name": "Dây Chuyền Ngọc Trai Nữ Hoàng & Vàng 14K",
    "material": "Ngọc trai, vàng 14K",
    "element": "WATER",
    "basePrice": 5600000,
    "isFeatured": false,
    "description": "Dạng dây chậm nhỉ, đầu mối tròn kết hợp ngọc trai 14–16mm, mang vẻ thanh lịch và dịu dàng.",
    "images": [
      "/images/products/day-chuyen-ngoc-trai-nu-hoang-vang-14k/main.webp",
      "/images/products/day-chuyen-ngoc-trai-nu-hoang-vang-14k/detail.webp",
      "/images/products/day-chuyen-ngoc-trai-nu-hoang-vang-14k/lifestyle.webp"
    ],
    "collection": null,
    "altText": "Dây Chuyền Ngọc Trai Nữ Hoàng & Vàng 14K chuỗi ngọc trai biển trắng tuyền",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-011",
    "slug": "vong-tay-luc-phi-thuy-phat-thu",
    "category": "vongtay",
    "name": "Vòng Tay Lục Phỉ Thúy Phật Thủ",
    "material": "Ngọc lục phỉ thúy A grade, bạc925",
    "element": "WOOD",
    "basePrice": 3200000,
    "isFeatured": false,
    "description": "Khắc hình Phật Thủ trên nền ngọc xanh lục mang điềm lành và bình an tâm hồn cho người đeo.",
    "images": [
      "/images/products/vong-tay-luc-phi-thuy-phat-thu/main.webp",
      "/images/products/vong-tay-luc-phi-thuy-phat-thu/detail.webp",
      "/images/products/vong-tay-luc-phi-thuy-phat-thu/lifestyle.webp"
    ],
    "collection": "nguyet-quang",
    "altText": "Vòng Tay Lục Phỉ Thúy Phật Thủ ngọc cẩm thạch hạt tròn kết hợp charm phật thủ tự nhiên",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-013",
    "slug": "nhan-vang-24k-khac-hoa-cuc-van-tho",
    "category": "nhan",
    "name": "Nhẫn Vàng 24K Khắc Hoa Cúc Vạn Thọ",
    "material": "Vàng nguyên chất 24K, khắc tay",
    "element": "EARTH",
    "basePrice": 15400000,
    "isFeatured": true,
    "description": "Khắc hoa cúc 12 cánh theo nghề thủ công truyền thống Hà Đông. Hoa cúc – biểu tượng trường thọ và thanh cao.",
    "images": [
      "/images/products/nhan-vang-24k-khac-hoa-cuc-van-tho/main.webp",
      "/images/products/nhan-vang-24k-khac-hoa-cuc-van-tho/detail.webp",
      "/images/products/nhan-vang-24k-khac-hoa-cuc-van-tho/lifestyle.webp"
    ],
    "collection": null,
    "altText": "Nhẫn Vàng 24K Khắc Hoa Cúc Vạn Thọ thủ công vàng ròng 99.9% vương giả",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-014",
    "slug": "day-chuyen-bac-925-mat-day-phung-hoang",
    "category": "daychuyen",
    "name": "Dây Chuyền Bạc 925 Mặt Dây Phụng Hoàng",
    "material": "Bạc 925, mạ vàng hồng",
    "element": "FIRE",
    "basePrice": 2100000,
    "isFeatured": false,
    "description": "Phụng hoàng – biểu tượng của sự tái sinh và phú quý. Mặt dây rỗng filigree thủ công từng sợi bạc 0.3mm.",
    "images": [
      "/images/products/day-chuyen-bac-925-mat-day-phung-hoang/main.webp",
      "/images/products/day-chuyen-bac-925-mat-day-phung-hoang/detail.webp",
      "/images/products/day-chuyen-bac-925-mat-day-phung-hoang/lifestyle.webp"
    ],
    "collection": null,
    "altText": "Dây Chuyền Bạc 925 Mặt Dây Phụng Hoàng mạ vàng hồng chạm khắc tinh xảo",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-015",
    "slug": "vong-tay-thach-anh-hong-mat-trang",
    "category": "vongtay",
    "name": "Vòng Tay Thạch Anh Hồng Hạt Mặt Trăng",
    "material": "Thạch anh hồng tự nhiên",
    "element": "FIRE",
    "basePrice": 480000,
    "isFeatured": false,
    "description": "Hạt thạch anh hồng mài bóng quy đồng 8mm, xen kẽ hạt mặt trăng moonstone ánh xanh dịu.",
    "images": [
      "/images/products/vong-tay-thach-anh-hong-mat-trang/main.webp",
      "/images/products/vong-tay-thach-anh-hong-mat-trang/detail.webp",
      "/images/products/vong-tay-thach-anh-hong-mat-trang/lifestyle.webp"
    ],
    "collection": "nguyet-quang",
    "altText": "Vòng Tay Thạch Anh Hồng Hạt Mặt Trăng đá tự nhiên dịu ngọt trợ duyên",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-016",
    "slug": "bong-tai-vang-18k-tha-dai-ngoc-bich",
    "category": "bongtai",
    "name": "Bông Tai Vàng 18K Thả Dài Ngọc Bích",
    "material": "Vàng 18K, ngọc bích cẩm thạch",
    "element": "WOOD",
    "basePrice": 4100000,
    "isFeatured": false,
    "description": "Thiết kế thả dài 4cm, ngọc bích cẩm thạch xanh lục sáng kết hợp vàng 18K tạo vẻ quý phái hoàng gia.",
    "images": [
      "/images/products/bong-tai-vang-18k-tha-dai-ngoc-bich/main.webp",
      "/images/products/bong-tai-vang-18k-tha-dai-ngoc-bich/detail.webp",
      "/images/products/bong-tai-vang-18k-tha-dai-ngoc-bich/lifestyle.webp"
    ],
    "collection": "nguyet-quang",
    "altText": "Bông Tai Vàng 18K Thả Dài Ngọc Bích phỉ thúy dáng giọt sương thanh thoát",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-017",
    "slug": "lac-tay-bac-925-charm-mat-trang-sao",
    "category": "lactay",
    "name": "Lắc Tay Bạc 925 Charm Mặt Trăng & Sao",
    "material": "Bạc 925, charm mặt trăng & ngôi sao",
    "element": "METAL",
    "basePrice": 1250000,
    "isFeatured": false,
    "description": "Lắc dây xích mảnh mai, 3 charm hoạt động được: mặt trăng khuyết, ngôi sao 6 cánh và thiên hà xoáy.",
    "images": [
      "/images/products/lac-tay-bac-925-charm-mat-trang-sao/main.webp",
      "/images/products/lac-tay-bac-925-charm-mat-trang-sao/detail.webp",
      "/images/products/lac-tay-bac-925-charm-mat-trang-sao/lifestyle.webp"
    ],
    "collection": "nguyet-quang",
    "altText": "Lắc Tay Bạc 925 Charm Mặt Trăng & Sao dây mì mảnh thanh tú",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-018",
    "slug": "set-qua-tang-vang-ngoc-bich-hy-lac",
    "category": "qua-tang",
    "name": "Set Quà Tặng Vàng & Ngọc Bích – Hỷ Lạc",
    "material": "Vàng 10K, ngọc bích, hộp gỗ sơn mài",
    "element": "EARTH",
    "basePrice": 3800000,
    "isFeatured": true,
    "description": "Set quà gồm 1 nhẫn & 1 vòng phỉ thúy trong hộp gỗ sơn mài đỏ-vàng, kèm thiệp calligraphy phong thủy.",
    "images": [
      "/images/products/set-qua-tang-vang-ngoc-bich-hy-lac/main.webp",
      "/images/products/set-qua-tang-vang-ngoc-bich-hy-lac/detail.webp",
      "/images/products/set-qua-tang-vang-ngoc-bich-hy-lac/lifestyle.webp"
    ],
    "collection": null,
    "altText": "Set Quà Tặng Vàng & Ngọc Bích – Hỷ Lạc trong hộp gỗ sơn mài lót nhung",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-019",
    "slug": "hop-qua-sinh-nhat-thach-anh-tim-7-hat",
    "category": "qua-tang",
    "name": "Hộp Quà Sinh Nhật Thạch Anh Tím 7 Hạt",
    "material": "Thạch anh tím amethyst, hộp nhung",
    "element": "FIRE",
    "basePrice": 950000,
    "isFeatured": false,
    "description": "Vòng tay 7 hạt thạch anh tím – con số may mắn của trí tuệ. Hộp nhung đen kèm tấm giải thích ý nghĩa phong thủy.",
    "images": [
      "/images/products/hop-qua-sinh-nhat-thach-anh-tim-7-hat/main.webp",
      "/images/products/hop-qua-sinh-nhat-thach-anh-tim-7-hat/detail.webp",
      "/images/products/hop-qua-sinh-nhat-thach-anh-tim-7-hat/lifestyle.webp"
    ],
    "collection": null,
    "altText": "Hộp Quà Sinh Nhật Thạch Anh Tím 7 Hạt đài hoa tím hộp nhung sang trọng",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-020",
    "slug": "set-cap-vong-tay-cap-doi-obsidian-ngoc-trai",
    "category": "qua-tang",
    "name": "Set Cặp Vòng Tay Cặp Đôi Obsidian & Ngọc Trai",
    "material": "Obsidian & Ngọc trai nuôi, dây đàn hồi",
    "element": "WATER",
    "basePrice": 1600000,
    "isFeatured": false,
    "description": "Cặp vòng tay cho hai người: đen obsidian mạnh mẽ cho nam, trắng ngọc trai dịu dàng cho nữ. Hộp đôi kèm thiệp.",
    "images": [
      "/images/products/set-cap-vong-tay-cap-doi-obsidian-ngoc-trai/main.webp",
      "/images/products/set-cap-vong-tay-cap-doi-obsidian-ngoc-trai/detail.webp",
      "/images/products/set-cap-vong-tay-cap-doi-obsidian-ngoc-trai/lifestyle.webp"
    ],
    "collection": null,
    "altText": "Set Cặp Vòng Tay Cặp Đôi Obsidian & Ngọc Trai hòa hợp âm dương",
    "needsPhoto": false,
    "isIllustration": false
  },
  {
    "id": "prod-024",
    "category": "nhan",
    "collection": "hoang-kim",
    "name": "Nhẫn Hoàng Kim Vàng 18K Khắc Họa Tiết Rồng Mây",
    "slug": "nhan-hoang-kim-vang-18k-rong-may",
    "basePrice": 11800000,
    "element": "METAL",
    "material": "Vàng 18K đúc nguyên khối, chạm khắc thủ công hoa văn rồng mây",
    "stoneType": "Bạch ngọc",
    "primaryColor": "Vàng kim",
    "isFeatured": true,
    "needsPhoto": false,
    "description": "Khắc tay hoa văn rồng cuộn mây biểu trưng cho quyền uy và công danh rực rỡ. Vành trong mài vát êm tay, hoàn thiện bóng gương sang trọng.",
    "images": [
      "/images/products/nhan-hoang-kim-vang-18k-rong-may/main.webp",
      "/images/products/nhan-hoang-kim-vang-18k-rong-may/detail.webp",
      "/images/products/nhan-hoang-kim-vang-18k-rong-may/lifestyle.webp"
    ],
    "targetGenders": [
      "nam",
      "unisex"
    ],
    "styles": [
      "co-dien",
      "truyen-thong",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "du-tiec",
      "cong-so"
    ],
    "isHypoallergenic": true,
    "altText": "Nhẫn Hoàng Kim Vàng 18K Khắc Họa Tiết Rồng Mây đúc nguyên khối vương giả",
    "isIllustration": false
  },
  {
    "id": "prod-025",
    "category": "nhan",
    "collection": "hoang-kim",
    "name": "Nhẫn Vàng 14K Đính Thạch Anh Vàng Citrine Chiêu Tài",
    "slug": "nhan-vang-14k-thach-anh-vang-citrine",
    "basePrice": 6900000,
    "element": "EARTH",
    "material": "Vàng 14K, đá thạch anh vàng Citrine giác cắt oval",
    "stoneType": "Citrine",
    "primaryColor": "Vàng mật ong",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Viên Citrine màu vàng mật ong hút tài lộc được bao bọc bởi 4 chấu vàng 14K chắc chắn. Thiết kế thanh thoát phù hợp đeo hàng ngày và dự tiệc.",
    "images": [
      "/images/products/nhan-vang-14k-thach-anh-vang-citrine/main.webp",
      "/images/products/nhan-vang-14k-thach-anh-vang-citrine/detail.webp",
      "/images/products/nhan-vang-14k-thach-anh-vang-citrine/lifestyle.webp"
    ],
    "targetGenders": [
      "nu",
      "unisex"
    ],
    "styles": [
      "hien-dai",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "cong-so",
      "du-tiec"
    ],
    "isHypoallergenic": true,
    "altText": "Nhẫn Vàng 14K Đính Thạch Anh Vàng Citrine Chiêu Tài viên oval vàng ấm",
    "isIllustration": false
  },
  {
    "id": "prod-026",
    "category": "nhan",
    "collection": "hoang-kim",
    "name": "Nhẫn Bạc 925 Mạ Vàng 18K Đính Ruby Giọt Sương",
    "slug": "nhan-bac-925-ma-vang-18k-ruby",
    "basePrice": 1450000,
    "element": "FIRE",
    "material": "Bạc 925 cao cấp mạ vàng 18K 3 lớp, đá ruby tự nhiên",
    "stoneType": "Ruby",
    "primaryColor": "Đỏ ruby",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Vành nhẫn thanh mảnh ôm trọn viên ruby đỏ thắm như giọt sương mai. Lớp mạ vàng 18K công nghệ điện phân giữ độ bóng bền màu theo thời gian.",
    "images": [
      "/images/products/nhan-bac-925-ma-vang-18k-ruby/main.webp",
      "/images/products/nhan-bac-925-ma-vang-18k-ruby/detail.webp",
      "/images/products/nhan-bac-925-ma-vang-18k-ruby/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "nu-tinh",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "sinh-nhat"
    ],
    "isHypoallergenic": true,
    "altText": "Nhẫn Bạc 925 Mạ Vàng 18K Đính Ruby Giọt Sương đỏ thắm lửa mệnh",
    "isIllustration": false
  },
  {
    "id": "prod-027",
    "category": "daychuyen",
    "collection": "hoang-kim",
    "name": "Dây Chuyền Hoàng Kim Vàng 24K Mặt Phượng Hoàng Lửa",
    "slug": "day-chuyen-hoang-kim-vang-24k-phuong-hoang",
    "basePrice": 16500000,
    "element": "FIRE",
    "material": "Vàng 24K nguyên chất 99.9%, chạm khắc phụng hoàng lửa",
    "stoneType": "Hồng ngọc",
    "primaryColor": "Vàng rực",
    "isFeatured": true,
    "needsPhoto": false,
    "description": "Tác phẩm đại diện cho vẻ đẹp vương giả và khí chất kiêu hãnh của phụ nữ thành đạt. Từng đường lông đuôi phượng được mài thủ công sắc sảo.",
    "images": [
      "/images/products/day-chuyen-hoang-kim-vang-24k-phuong-hoang/main.webp",
      "/images/products/day-chuyen-hoang-kim-vang-24k-phuong-hoang/detail.webp",
      "/images/products/day-chuyen-hoang-kim-vang-24k-phuong-hoang/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "co-dien",
      "truyen-thong"
    ],
    "suitableOccasions": [
      "cuoi-hoi",
      "du-tiec"
    ],
    "isHypoallergenic": true,
    "altText": "Dây Chuyền Hoàng Kim Vàng 24K Mặt Phượng Hoàng Lửa vàng nguyên chất 99.9%",
    "isIllustration": false
  },
  {
    "id": "prod-028",
    "category": "daychuyen",
    "collection": "hoang-kim",
    "name": "Dây Chuyền Bạc 925 Mạ Vàng Mặt Kim Tiền Chiêu Vận",
    "slug": "day-chuyen-bac-925-ma-vang-kim-tien",
    "basePrice": 1150000,
    "element": "METAL",
    "material": "Bạc 925 mạ vàng 18K, mặt dây đồng xu kim tiền cổ",
    "stoneType": "Kim tiền",
    "primaryColor": "Vàng kim",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Thiết kế đồng xu may mắn xâu chuỗi mang lại thuận lợi trong kinh doanh và buôn bán. Sợi dây mảnh khảnh tôn vinh xương quai xanh thanh tú.",
    "images": [
      "/images/products/day-chuyen-bac-925-ma-vang-kim-tien/main.webp",
      "/images/products/day-chuyen-bac-925-ma-vang-kim-tien/detail.webp",
      "/images/products/day-chuyen-bac-925-ma-vang-kim-tien/lifestyle.webp"
    ],
    "targetGenders": [
      "nu",
      "unisex"
    ],
    "styles": [
      "thanh-lich",
      "hien-dai"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "cong-so"
    ],
    "isHypoallergenic": true,
    "altText": "Dây Chuyền Bạc 925 Mạ Vàng Mặt Kim Tiền Chiêu Vận đồng tiền phong thủy",
    "isIllustration": false
  },
  {
    "id": "prod-029",
    "category": "vongtay",
    "collection": "hoang-kim",
    "name": "Vòng Tay Vàng 18K Đính Đá Mắt Hổ Hoàng Gia",
    "slug": "vong-tay-vang-18k-da-mat-ho-hoang-gia",
    "basePrice": 8800000,
    "element": "EARTH",
    "material": "Vàng 18K, đá mắt hổ vàng nâu thiên nhiên",
    "stoneType": "Mắt hổ",
    "primaryColor": "Vàng nâu",
    "isFeatured": true,
    "needsPhoto": false,
    "description": "Hạt đá mắt hổ ánh lụa tự nhiên kết hợp cùng các khoen charm vàng 18K chạm khắc tinh tế. Đem lại sự tự tin, quyết đoán và nguồn năng lượng bảo hộ bình an.",
    "images": [
      "/images/products/vong-tay-vang-18k-da-mat-ho-hoang-gia/main.webp",
      "/images/products/vong-tay-vang-18k-da-mat-ho-hoang-gia/detail.webp",
      "/images/products/vong-tay-vang-18k-da-mat-ho-hoang-gia/lifestyle.webp"
    ],
    "targetGenders": [
      "nam",
      "nu",
      "unisex"
    ],
    "styles": [
      "co-dien",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "cong-so",
      "binh-an"
    ],
    "isHypoallergenic": true,
    "wristSizeMm": 160,
    "beadSizeMm": 10,
    "altText": "Vòng Tay Vàng 18K Đính Đá Mắt Hổ Hoàng Gia ánh tơ vàng nâu quyền uy trên nền lụa kem sang trọng",
    "isIllustration": false
  },
  {
    "id": "prod-030",
    "category": "vongtay",
    "collection": "hoang-kim",
    "name": "Vòng Tay Thạch Anh Dâu Tây Xanh & Khoen Vàng 10K",
    "slug": "vong-tay-thach-anh-dau-tay-xanh-khoen-vang-10k",
    "basePrice": 3200000,
    "element": "WOOD",
    "material": "Vàng 10K, thạch anh dâu tây xanh thiên nhiên 8mm",
    "stoneType": "Thạch anh dâu tây",
    "primaryColor": "Xanh lục dịu",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Sắc xanh trong trẻo của thạch anh dâu tây phối hợp ăn ý với hạt charm vàng 10K. Mang lại sinh khí dồi dào, xua tan căng thẳng và bồi đắp nhiệt huyết làm việc.",
    "images": [
      "/images/products/vong-tay-thach-anh-dau-tay-xanh-khoen-vang-10k/main.webp",
      "/images/products/vong-tay-thach-anh-dau-tay-xanh-khoen-vang-10k/detail.webp",
      "/images/products/vong-tay-thach-anh-dau-tay-xanh-khoen-vang-10k/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "nu-tinh",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "binh-an"
    ],
    "isHypoallergenic": true,
    "wristSizeMm": 155,
    "beadSizeMm": 8,
    "altText": "Vòng Tay Thạch Anh Dâu Tây Xanh & Khoen Vàng 10K thiên nhiên tươi mát",
    "isIllustration": false
  },
  {
    "id": "prod-031",
    "category": "bongtai",
    "collection": "hoang-kim",
    "name": "Bông Tai Vàng 14K Thả Dài Sapphire Xanh Hoàng Gia",
    "slug": "bong-tai-vang-14k-tha-dai-sapphire",
    "basePrice": 5600000,
    "element": "WATER",
    "material": "Vàng 14K, đá sapphire xanh dương đậm thiên nhiên",
    "stoneType": "Sapphire",
    "primaryColor": "Xanh lam đậm",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Dáng thả dài thanh thoát giúp gương mặt thêm thon gọn và rạng rỡ dưới ánh đèn dạ tiệc. Sapphire xanh thăm thẳm mang năng lượng thông tuệ và sâu sắc.",
    "images": [
      "/images/products/bong-tai-vang-14k-tha-dai-sapphire/main.webp",
      "/images/products/bong-tai-vang-14k-tha-dai-sapphire/detail.webp",
      "/images/products/bong-tai-vang-14k-tha-dai-sapphire/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "thanh-lich",
      "nu-tinh"
    ],
    "suitableOccasions": [
      "du-tiec",
      "cong-so"
    ],
    "isHypoallergenic": true,
    "altText": "Bông Tai Vàng 14K Thả Dài Sapphire Xanh Hoàng Gia đá quý thiên nhiên",
    "isIllustration": false
  },
  {
    "id": "prod-032",
    "category": "bongtai",
    "collection": "hoang-kim",
    "name": "Bông Tai Bạc 925 Mạ Vàng Nụ Ngọc Trai Trắng",
    "slug": "bong-tai-bac-925-ma-vang-ngoc-trai",
    "basePrice": 980000,
    "element": "WATER",
    "material": "Bạc 925 mạ vàng 18K, ngọc trai nước ngọt 7mm",
    "stoneType": "Ngọc trai",
    "primaryColor": "Trắng ngà",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Thiết kế nụ hoa tối giản ôm sát dái tai, điểm xuyết viên ngọc trai ánh xà cừ trắng ngà. Thích hợp phối cùng trang phục công sở lẫn trang phục dạo phố cuối tuần.",
    "images": [
      "/images/products/bong-tai-bac-925-ma-vang-ngoc-trai/main.webp",
      "/images/products/bong-tai-bac-925-ma-vang-ngoc-trai/detail.webp",
      "/images/products/bong-tai-bac-925-ma-vang-ngoc-trai/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "thanh-lich",
      "nu-tinh"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "cong-so"
    ],
    "isHypoallergenic": true,
    "altText": "Bông Tai Bạc 925 Mạ Vàng Nụ Ngọc Trai Trắng nước ngọt tinh tế",
    "isIllustration": false
  },
  {
    "id": "prod-033",
    "category": "lactay",
    "collection": "hoang-kim",
    "name": "Lắc Tay Vàng 10K Dây Mì Charm Cỏ Bốn Lá Ngọc Bích",
    "slug": "lac-tay-vang-10k-charm-co-bon-la-ngoc-bich",
    "basePrice": 4350000,
    "element": "WOOD",
    "material": "Vàng 10K, ngọc bích tự nhiên chạm hình cỏ 4 lá",
    "stoneType": "Ngọc bích",
    "primaryColor": "Xanh lục",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Dây mì vàng 10K mềm mại ôm trọn cổ tay, nâng niu mặt cỏ bốn lá ngọc bích biểu trưng cho hy vọng, niềm tin, tình yêu và may mắn vẹn tròn.",
    "images": [
      "/images/products/lac-tay-vang-10k-charm-co-bon-la-ngoc-bich/main.webp",
      "/images/products/lac-tay-vang-10k-charm-co-bon-la-ngoc-bich/detail.webp",
      "/images/products/lac-tay-vang-10k-charm-co-bon-la-ngoc-bich/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "nu-tinh",
      "hien-dai"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "sinh-nhat"
    ],
    "isHypoallergenic": true,
    "wristSizeMm": 160,
    "altText": "Lắc Tay Vàng 10K Dây Mì Charm Cỏ Bốn Lá Ngọc Bích may mắn thuận lợi",
    "isIllustration": false
  },
  {
    "id": "prod-034",
    "category": "nhan",
    "collection": "bich-ngoc",
    "name": "Nhẫn Phỉ Thúy Bản Liền Mài Giác Tròn",
    "slug": "nhan-phi-thuy-ban-lien-mai-giac",
    "basePrice": 7800000,
    "element": "WOOD",
    "material": "Ngọc phỉ thúy tự nhiên nguyên khối loại A",
    "stoneType": "Phỉ thúy",
    "primaryColor": "Xanh ngọc",
    "isFeatured": true,
    "needsPhoto": false,
    "description": "Tiện từ khối phỉ thúy tự nhiên vân mây trong vắt, mài nhẵn hai mặt trong ngoài mang lại cảm giác mát lạnh và êm ái khi đeo. Màu xanh ngọc càng đeo càng lên nước bóng.",
    "images": [
      "/images/products/nhan-phi-thuy-ban-lien-mai-giac/main.webp",
      "/images/products/nhan-phi-thuy-ban-lien-mai-giac/detail.webp",
      "/images/products/nhan-phi-thuy-ban-lien-mai-giac/lifestyle.webp"
    ],
    "targetGenders": [
      "nu",
      "unisex"
    ],
    "styles": [
      "co-dien",
      "truyen-thong"
    ],
    "suitableOccasions": [
      "du-tiec",
      "binh-an"
    ],
    "isHypoallergenic": true,
    "altText": "Nhẫn Phỉ Thúy Bản Liền Mài Giác Tròn ngọc nguyên khối bóng mịn",
    "isIllustration": false
  },
  {
    "id": "prod-035",
    "category": "nhan",
    "collection": "bich-ngoc",
    "name": "Nhẫn Ngọc Bích Vàng 18K Khắc Chữ Phúc Cổ Truyền",
    "slug": "nhan-ngoc-bich-vang-18k-chu-phuc",
    "basePrice": 11200000,
    "element": "WOOD",
    "material": "Vàng 18K, ngọc bích xanh thẫm đài hoa sen",
    "stoneType": "Ngọc bích",
    "primaryColor": "Xanh thẫm",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Đế vàng 18K đúc hình cánh hoa sen nâng niu phiến ngọc bích khắc chữ Phúc mang ý nghĩa phúc trạch vô biên. Món quà đẳng cấp dành cho người trân quý chữ tâm chữ phúc.",
    "images": [
      "/images/products/nhan-ngoc-bich-vang-18k-chu-phuc/main.webp",
      "/images/products/nhan-ngoc-bich-vang-18k-chu-phuc/detail.webp",
      "/images/products/nhan-ngoc-bich-vang-18k-chu-phuc/lifestyle.webp"
    ],
    "targetGenders": [
      "nam",
      "unisex"
    ],
    "styles": [
      "co-dien",
      "truyen-thong"
    ],
    "suitableOccasions": [
      "du-tiec",
      "cong-so"
    ],
    "isHypoallergenic": true,
    "altText": "Nhẫn Ngọc Bích Vàng 18K Khắc Chữ Phúc Cổ Truyền đài hoa sen phúc lộc",
    "isIllustration": false
  },
  {
    "id": "prod-036",
    "category": "nhan",
    "collection": "bich-ngoc",
    "name": "Nhẫn Bạc 925 Đính Đá Thạch Anh Trắng Tinh Khiết",
    "slug": "nhan-bac-925-thach-anh-trang-tinh-khiet",
    "basePrice": 850000,
    "element": "METAL",
    "material": "Bạc 925 xi mạ bạch kim, thạch anh trắng mài tròn",
    "stoneType": "Thạch anh trắng",
    "primaryColor": "Trắng tinh khiết",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Viên thạch anh trắng trong suốt như pha lê phản chiếu ánh sáng lấp lánh trên vành nhẫn bạc sáng. Tượng trưng cho tâm hồn trong sáng và trực giác nhạy bén.",
    "images": [
      "/images/products/nhan-bac-925-thach-anh-trang-tinh-khiet/main.webp",
      "/images/products/nhan-bac-925-thach-anh-trang-tinh-khiet/detail.webp",
      "/images/products/nhan-bac-925-thach-anh-trang-tinh-khiet/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "thanh-lich",
      "hien-dai"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "sinh-nhat"
    ],
    "isHypoallergenic": true,
    "altText": "Nhẫn Bạc 925 Đính Đá Thạch Anh Trắng Tinh Khiết thuần tịnh",
    "isIllustration": false
  },
  {
    "id": "prod-037",
    "category": "daychuyen",
    "collection": "bich-ngoc",
    "name": "Dây Chuyền Ngọc Bích Phỉ Thúy Mặt Khóa Trường Thọ Vàng 18K",
    "slug": "day-chuyen-ngoc-bich-khoa-truong-tho-vang-18k",
    "basePrice": 14800000,
    "element": "WOOD",
    "material": "Vàng 18K, ngọc bích phỉ thúy chạm khắc khóa trường thọ",
    "stoneType": "Phỉ thúy",
    "primaryColor": "Xanh ngọc bích",
    "isFeatured": true,
    "needsPhoto": false,
    "description": "Mặt ngọc chạm khắc biểu tượng khóa như ý trường thọ cổ truyền mang lại bình an, trường thọ và hóa giải tà khí. Khuy cài vàng 18K đúc dập tinh xảo.",
    "images": [
      "/images/products/day-chuyen-ngoc-bich-khoa-truong-tho-vang-18k/main.webp",
      "/images/products/day-chuyen-ngoc-bich-khoa-truong-tho-vang-18k/detail.webp",
      "/images/products/day-chuyen-ngoc-bich-khoa-truong-tho-vang-18k/lifestyle.webp"
    ],
    "targetGenders": [
      "nu",
      "unisex"
    ],
    "styles": [
      "co-dien",
      "truyen-thong"
    ],
    "suitableOccasions": [
      "du-tiec",
      "cuoi-hoi"
    ],
    "isHypoallergenic": true,
    "altText": "Dây Chuyền Ngọc Bích Phỉ Thúy Mặt Khóa Trường Thọ Vàng 18K trường an",
    "isIllustration": false
  },
  {
    "id": "prod-038",
    "category": "daychuyen",
    "collection": "bich-ngoc",
    "name": "Dây Chuyền Bạc 925 Mặt Ngọc Bích Giọt Nước Thanh Nhã",
    "slug": "day-chuyen-bac-925-ngoc-bich-giot-nuoc",
    "basePrice": 1650000,
    "element": "WOOD",
    "material": "Bạc 925 xi rodium, ngọc bích tự nhiên hình giọt nước",
    "stoneType": "Ngọc bích",
    "primaryColor": "Xanh lục thẫm",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Giọt ngọc xanh lục thẫm đung đưa dịu dàng theo từng nhịp bước chân, tạo điểm nhấn tao nhã cho chiếc áo dài truyền thống hay đầm cổ chữ V.",
    "images": [
      "/images/products/day-chuyen-bac-925-ngoc-bich-giot-nuoc/main.webp",
      "/images/products/day-chuyen-bac-925-ngoc-bich-giot-nuoc/detail.webp",
      "/images/products/day-chuyen-bac-925-ngoc-bich-giot-nuoc/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "nu-tinh",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "cong-so"
    ],
    "isHypoallergenic": true,
    "altText": "Dây Chuyền Bạc 925 Mặt Ngọc Bích Giọt Nước Thanh Nhã thanh tao quý phái",
    "isIllustration": false
  },
  {
    "id": "prod-039",
    "category": "vongtay",
    "collection": "bich-ngoc",
    "name": "Vòng Tay Lục Phỉ Thúy Hoa Sen Vàng 14K",
    "slug": "vong-tay-luc-phi-thuy-hoa-sen-vang-14k",
    "basePrice": 8900000,
    "element": "WOOD",
    "material": "Ngọc phỉ thúy lục thiên nhiên 10mm, charm hoa sen vàng 14K",
    "stoneType": "Phỉ thúy",
    "primaryColor": "Xanh lục đế vương",
    "isFeatured": true,
    "needsPhoto": false,
    "description": "Chuỗi hạt ngọc phỉ thúy tuyển chọn đều màu, tâm điểm là đóa sen vàng 14K tỏa hương thanh khiết. Giúp dưỡng tâm an lạc, bảo hộ người đeo trước sóng gió cuộc đời.",
    "images": [
      "/images/products/vong-tay-luc-phi-thuy-hoa-sen-vang-14k/main.webp",
      "/images/products/vong-tay-luc-phi-thuy-hoa-sen-vang-14k/detail.webp",
      "/images/products/vong-tay-luc-phi-thuy-hoa-sen-vang-14k/lifestyle.webp"
    ],
    "targetGenders": [
      "nu",
      "unisex"
    ],
    "styles": [
      "co-dien",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "binh-an",
      "cong-so"
    ],
    "isHypoallergenic": true,
    "wristSizeMm": 160,
    "beadSizeMm": 10,
    "altText": "Vòng Tay Lục Phỉ Thúy Hoa Sen Vàng 14K hạt ngọc phỉ thúy và đóa sen vàng trên nền lụa kem sang trọng",
    "isIllustration": false
  },
  {
    "id": "prod-040",
    "category": "vongtay",
    "collection": "bich-ngoc",
    "name": "Chuỗi Vòng Tay Hắc Thạch Obsidian & Bi Bạc 925",
    "slug": "chuoi-vong-tay-hac-thach-obsidian-bi-bac-925",
    "basePrice": 1200000,
    "element": "WATER",
    "material": "Đá obsidian núi lửa đen tuyền 10mm, bi bạc 925",
    "stoneType": "Obsidian",
    "primaryColor": "Đen tuyền",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Đá thủy tinh núi lửa đen huyền bí hấp thụ năng lượng tiêu cực và xua tan âu lo phiền muộn. Thiết kế unisex mạnh mẽ phù hợp cho cả nam và nữ.",
    "images": [
      "/images/products/chuoi-vong-tay-hac-thach-obsidian-bi-bac-925/main.webp",
      "/images/products/chuoi-vong-tay-hac-thach-obsidian-bi-bac-925/detail.webp",
      "/images/products/chuoi-vong-tay-hac-thach-obsidian-bi-bac-925/lifestyle.webp"
    ],
    "targetGenders": [
      "nam",
      "unisex"
    ],
    "styles": [
      "hien-dai",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "binh-an"
    ],
    "isHypoallergenic": true,
    "wristSizeMm": 165,
    "beadSizeMm": 10,
    "altText": "Chuỗi Vòng Tay Hắc Thạch Obsidian & Bi Bạc 925 trừ tà tịch tà bình an",
    "isIllustration": false
  },
  {
    "id": "prod-041",
    "category": "bongtai",
    "collection": "bich-ngoc",
    "name": "Bông Tai Hoàng Phỉ Thúy Vàng 14K Giác Vuông Đón Tài",
    "slug": "bong-tai-ngoc-bich-chu-nhat-bac-925",
    "basePrice": 4200000,
    "element": "EARTH",
    "material": "Vàng 14K, ngọc hoàng phỉ thúy vàng mật ong thiên nhiên loại A",
    "stoneType": "Hoàng phỉ thúy",
    "primaryColor": "Vàng mật ong",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Sắc vàng mật ong quý hiếm của hoàng phỉ thúy thuộc hành Thổ mang năng lượng tích tài, được nâng đỡ bởi chấu vàng 14K thanh lịch.",
    "images": [
      "/images/products/bong-tai-ngoc-bich-chu-nhat-bac-925/main.webp",
      "/images/products/bong-tai-ngoc-bich-chu-nhat-bac-925/detail.webp",
      "/images/products/bong-tai-ngoc-bich-chu-nhat-bac-925/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "thanh-lich",
      "hien-dai"
    ],
    "suitableOccasions": [
      "cong-so",
      "du-tiec"
    ],
    "isHypoallergenic": true,
    "altText": "Bông Tai Hoàng Phỉ Thúy Vàng 14K Giác Vuông Đón Tài sắc vàng mật ong",
    "isIllustration": false
  },
  {
    "id": "prod-042",
    "category": "bongtai",
    "collection": "bich-ngoc",
    "name": "Bông Tai Vàng 14K Đính Đá Garnet Đỏ Mận",
    "slug": "bong-tai-vang-14k-da-garnet-do-man",
    "basePrice": 3850000,
    "element": "FIRE",
    "material": "Vàng 14K, đá ngọc hồng lựu Garnet đỏ thẫm thiên nhiên",
    "stoneType": "Garnet",
    "primaryColor": "Đỏ mận",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Sắc đỏ đằm thắm của Garnet tượng trưng cho tình yêu chung thủy và nguồn sinh lực dồi dào. Khóa chốt ôm sát dái tai chắc chắn và dễ tháo mở.",
    "images": [
      "/images/products/bong-tai-vang-14k-da-garnet-do-man/main.webp",
      "/images/products/bong-tai-vang-14k-da-garnet-do-man/detail.webp",
      "/images/products/bong-tai-vang-14k-da-garnet-do-man/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "nu-tinh",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "du-tiec",
      "hang-ngay"
    ],
    "isHypoallergenic": true,
    "altText": "Bông Tai Vàng 14K Đính Đá Garnet Đỏ Mận dáng giọt nước đỏ sẫm quý phái",
    "isIllustration": false
  },
  {
    "id": "prod-043",
    "category": "lactay",
    "collection": "bich-ngoc",
    "name": "Lắc Tay Bạc 925 Charm Ngọc Bích Bát Quái Bình An",
    "slug": "lac-tay-bac-925-charm-ngoc-bich-bat-quai",
    "basePrice": 2150000,
    "element": "METAL",
    "material": "Bạc 925 nguyên chất, ngọc bích phỉ thúy khắc bát quái",
    "stoneType": "Ngọc bích",
    "primaryColor": "Bạc sáng & Xanh ngọc",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Từng mắt xích bạc liên hoàn giữ vững mặt charm ngọc bích bát quái mini tinh xảo. Điểm tựa phong thủy bảo trợ bình an trên mọi nẻo đường di chuyển.",
    "images": [
      "/images/products/lac-tay-bac-925-charm-ngoc-bich-bat-quai/main.webp",
      "/images/products/lac-tay-bac-925-charm-ngoc-bich-bat-quai/detail.webp",
      "/images/products/lac-tay-bac-925-charm-ngoc-bich-bat-quai/lifestyle.webp"
    ],
    "targetGenders": [
      "nu",
      "unisex"
    ],
    "styles": [
      "co-dien",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "binh-an"
    ],
    "isHypoallergenic": true,
    "wristSizeMm": 160,
    "altText": "Lắc Tay Bạc 925 Charm Ngọc Bích Bát Quái Bình An hộ mệnh vạn an",
    "isIllustration": false
  },
  {
    "id": "prod-044",
    "category": "nhan",
    "collection": "hy-lac",
    "name": "Nhẫn Cặp Đôi Vàng 14K Khắc Lời Thề Nguyện Hỷ Lạc",
    "slug": "nhan-cap-doi-vang-14k-the-nguyen-hy-lac",
    "basePrice": 7900000,
    "element": "FIRE",
    "material": "Vàng 14K hai màu (vàng vàng & vàng hồng), đính kim cương tấm",
    "stoneType": "Kim cương tấm",
    "primaryColor": "Vàng hồng",
    "isFeatured": true,
    "needsPhoto": false,
    "description": "Thiết kế nhẫn đôi biểu trưng cho hai tâm hồn đồng điệu hòa quyện. Mặt trong vành nhẫn được mài phẳng mịn màng và hỗ trợ khắc tên miễn phí.",
    "images": [
      "/images/products/nhan-cap-doi-vang-14k-the-nguyen-hy-lac/main.webp",
      "/images/products/nhan-cap-doi-vang-14k-the-nguyen-hy-lac/detail.webp",
      "/images/products/nhan-cap-doi-vang-14k-the-nguyen-hy-lac/lifestyle.webp"
    ],
    "targetGenders": [
      "unisex",
      "nu",
      "nam"
    ],
    "styles": [
      "thanh-lich",
      "hien-dai"
    ],
    "suitableOccasions": [
      "cuoi-hoi",
      "du-tiec"
    ],
    "isHypoallergenic": true,
    "altText": "Nhẫn Cặp Đôi Vàng 14K Khắc Lời Thề Nguyện Hỷ Lạc nhẫn cưới đính kim cương tấm",
    "isIllustration": false
  },
  {
    "id": "prod-045",
    "category": "nhan",
    "collection": "hy-lac",
    "name": "Nhẫn Hoa Mai Vàng 18K Đính Đá Citrine Tươi Sáng",
    "slug": "nhan-hoa-mai-vang-18k-citrine-tuoi-sang",
    "basePrice": 9400000,
    "element": "EARTH",
    "material": "Vàng 18K, đá thạch anh vàng Citrine 5 cánh hoa mai",
    "stoneType": "Citrine",
    "primaryColor": "Vàng ấm",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Đóa hoa mai 5 cánh vàng ươm nở rộ đón mùa xuân sum vầy, mang lại thịnh vượng, tài khí và niềm vui bất tận cho chủ nhân.",
    "images": [
      "/images/products/nhan-hoa-mai-vang-18k-citrine-tuoi-sang/main.webp",
      "/images/products/nhan-hoa-mai-vang-18k-citrine-tuoi-sang/detail.webp",
      "/images/products/nhan-hoa-mai-vang-18k-citrine-tuoi-sang/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "nu-tinh",
      "co-dien"
    ],
    "suitableOccasions": [
      "du-tiec",
      "sinh-nhat"
    ],
    "isHypoallergenic": true,
    "altText": "Nhẫn Hoa Mai Vàng 18K Đính Đá Citrine Tươi Sáng 5 cánh hoa đón xuân trên nền lụa kem sang trọng",
    "isIllustration": false
  },
  {
    "id": "prod-046",
    "category": "nhan",
    "collection": "hy-lac",
    "name": "Nhẫn Bạc 925 Nút Thắt Vô Tận Tình Duyên",
    "slug": "nhan-bac-925-nut-that-vo-tan-tinh-duyen",
    "basePrice": 790000,
    "element": "WATER",
    "material": "Bạc 925 xi mạ bạch kim, hình nút thắt vô tận",
    "stoneType": "Bạc tinh khiết",
    "primaryColor": "Bạc sáng",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Biểu tượng nút thắt vô tận tượng trưng cho sự gắn bó keo sơn, tình duyên viên mãn và sự kết nối không bao giờ chia lìa.",
    "images": [
      "/images/products/nhan-bac-925-nut-that-vo-tan-tinh-duyen/main.webp",
      "/images/products/nhan-bac-925-nut-that-vo-tan-tinh-duyen/detail.webp",
      "/images/products/nhan-bac-925-nut-that-vo-tan-tinh-duyen/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "thanh-lich",
      "hien-dai"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "sinh-nhat"
    ],
    "isHypoallergenic": true,
    "altText": "Nhẫn Bạc 925 Nút Thắt Vô Tận Tình Duyên gắn kết bền chặt",
    "isIllustration": false
  },
  {
    "id": "prod-047",
    "category": "daychuyen",
    "collection": "hy-lac",
    "name": "Set Dây Chuyền Trái Tim Song Hỷ Vàng 18K & Ruby",
    "slug": "set-day-chuyen-trai-tim-song-hy-vang-18k-ruby",
    "basePrice": 13900000,
    "element": "FIRE",
    "material": "Vàng 18K, ruby thiên nhiên đỏ giọt lệ kèm hộp quà nhung",
    "stoneType": "Ruby",
    "primaryColor": "Đỏ thắm",
    "isFeatured": true,
    "needsPhoto": false,
    "description": "Món quà cầu hôn và kỷ niệm ngày cưới trọn vẹn nhất. Hai trái tim lồng vào nhau điểm viên ruby đỏ rực tựa lời thề non hẹn biển.",
    "images": [
      "/images/products/set-day-chuyen-trai-tim-song-hy-vang-18k-ruby/main.webp",
      "/images/products/set-day-chuyen-trai-tim-song-hy-vang-18k-ruby/detail.webp",
      "/images/products/set-day-chuyen-trai-tim-song-hy-vang-18k-ruby/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "nu-tinh",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "cuoi-hoi",
      "sinh-nhat"
    ],
    "isHypoallergenic": true,
    "altText": "Set Dây Chuyền Trái Tim Song Hỷ Vàng 18K & Ruby đỏ giọt lệ nồng nàn",
    "isIllustration": false
  },
  {
    "id": "prod-048",
    "category": "daychuyen",
    "collection": "hy-lac",
    "name": "Dây Chuyền Bạc 925 Mặt Tròn Khắc Chữ An Nhiên",
    "slug": "day-chuyen-bac-925-mat-tron-chu-an-nhien",
    "basePrice": 1350000,
    "element": "METAL",
    "material": "Bạc 925 nguyên chất xi bạch kim, khắc thư pháp chữ An",
    "stoneType": "Bạc 925",
    "primaryColor": "Bạc sáng",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Mặt tròn bạc mài bóng viền ngoài, tâm điểm là chữ \"An\" thư pháp mộc mạc. Lời chúc bình an, tâm trí an định dành tặng bản thân và người thân.",
    "images": [
      "/images/products/day-chuyen-bac-925-mat-tron-chu-an-nhien/main.webp",
      "/images/products/day-chuyen-bac-925-mat-tron-chu-an-nhien/detail.webp",
      "/images/products/day-chuyen-bac-925-mat-tron-chu-an-nhien/lifestyle.webp"
    ],
    "targetGenders": [
      "nu",
      "unisex"
    ],
    "styles": [
      "thanh-lich",
      "co-dien"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "binh-an"
    ],
    "isHypoallergenic": true,
    "altText": "Dây Chuyền Bạc 925 Mặt Tròn Khắc Chữ An Nhiên thư pháp bình an",
    "isIllustration": false
  },
  {
    "id": "prod-049",
    "category": "vongtay",
    "collection": "hy-lac",
    "name": "Hộp Quà Vòng Tay Thạch Anh Tóc Vàng & Dầu Gỗ Thơm",
    "slug": "hop-qua-vong-tay-thach-anh-toc-vang-tram-huong",
    "basePrice": 4800000,
    "element": "EARTH",
    "material": "Thạch anh tóc vàng tự nhiên 9mm, gỗ trầm hương tự nhiên",
    "stoneType": "Thạch anh tóc vàng",
    "primaryColor": "Vàng kim",
    "isFeatured": true,
    "needsPhoto": false,
    "description": "Set quà tặng cao cấp kết hợp sợi tóc vàng ánh kim quyền quý và hương trầm an yên. Đi kèm hộp gỗ sơn mài lót lụa và thiệp viết tay thiêng liêng.",
    "images": [
      "/images/products/hop-qua-vong-tay-thach-anh-toc-vang-tram-huong/main.webp",
      "/images/products/hop-qua-vong-tay-thach-anh-toc-vang-tram-huong/detail.webp",
      "/images/products/hop-qua-vong-tay-thach-anh-toc-vang-tram-huong/lifestyle.webp"
    ],
    "targetGenders": [
      "unisex",
      "nam",
      "nu"
    ],
    "styles": [
      "co-dien",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "binh-an",
      "sinh-nhat"
    ],
    "isHypoallergenic": true,
    "wristSizeMm": 160,
    "beadSizeMm": 9,
    "altText": "Hộp Quà Vòng Tay Thạch Anh Tóc Vàng & Dầu Gỗ Trầm Hương thơm ngát",
    "isIllustration": false
  },
  {
    "id": "prod-050",
    "category": "vongtay",
    "collection": "hy-lac",
    "name": "Vòng Tay Thạch Anh Tím Hạt Tròn & Charm Bạc 925",
    "slug": "vong-tay-thach-anh-tim-charm-bac-925",
    "basePrice": 2850000,
    "element": "FIRE",
    "material": "Đá thạch anh tím Amethyst tự nhiên 8mm, charm bạc 925",
    "stoneType": "Thạch anh tím",
    "primaryColor": "Tím oải hương",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Thạch anh tím đại diện cho sự trí tuệ, bình tĩnh và hóa giải mọi bất an lo nghĩ. Giúp giấc ngủ sâu hơn và tâm trí minh mẫn suốt ngày dài.",
    "images": [
      "/images/products/vong-tay-thach-anh-tim-charm-bac-925/main.webp",
      "/images/products/vong-tay-thach-anh-tim-charm-bac-925/detail.webp",
      "/images/products/vong-tay-thach-anh-tim-charm-bac-925/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "nu-tinh",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "binh-an"
    ],
    "isHypoallergenic": true,
    "wristSizeMm": 155,
    "beadSizeMm": 8,
    "altText": "Vòng Tay Thạch Anh Tím Hạt Tròn & Charm Bạc 925 Amethyst an định tâm trí",
    "isIllustration": false
  },
  {
    "id": "prod-051",
    "category": "bongtai",
    "collection": "hy-lac",
    "name": "Bông Tai Bạc 925 Mạ Vàng Đính Đá Aquamarine Biển Sâu",
    "slug": "bong-tai-bac-925-da-aquamarine-bien-sau",
    "basePrice": 1890000,
    "element": "WATER",
    "material": "Bạc 925 mạ vàng trắng, đá Aquamarine xanh nước biển 6mm",
    "stoneType": "Aquamarine",
    "primaryColor": "Xanh nước biển",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Ánh xanh trong vắt như làn nước đại dương xoa dịu cảm xúc và mang lại năng lượng tĩnh tại. Món quà tinh tế dành tặng người phụ nữ yêu nét đẹp thuần khiết.",
    "images": [
      "/images/products/bong-tai-bac-925-da-aquamarine-bien-sau/main.webp",
      "/images/products/bong-tai-bac-925-da-aquamarine-bien-sau/detail.webp",
      "/images/products/bong-tai-bac-925-da-aquamarine-bien-sau/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "nu-tinh",
      "thanh-lich"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "sinh-nhat"
    ],
    "isHypoallergenic": true,
    "altText": "Bông Tai Bạc 925 Mạ Vàng Đính Đá Aquamarine Biển Sâu xanh biếc thanh khiết",
    "isIllustration": false
  },
  {
    "id": "prod-052",
    "category": "bongtai",
    "collection": "hy-lac",
    "name": "Bông Tai Vàng 18K Đính Ngọc Trai Nuôi & Kim Cương Tấm",
    "slug": "bong-tai-vang-18k-ngoc-trai-kim-cuong-tam",
    "basePrice": 8500000,
    "element": "METAL",
    "material": "Vàng 18K, ngọc trai biển Akoya 8mm, kim cương tấm tự nhiên",
    "stoneType": "Ngọc trai Akoya",
    "primaryColor": "Trắng xà cừ",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Đôi bông tai sang trọng dành cho người mẹ, người vợ trong những dịp kỷ niệm trang trọng. Viên ngọc trai Akoya bóng bẩy cùng chấu vàng 18K sáng lấp lánh.",
    "images": [
      "/images/products/bong-tai-vang-18k-ngoc-trai-kim-cuong-tam/main.webp",
      "/images/products/bong-tai-vang-18k-ngoc-trai-kim-cuong-tam/detail.webp",
      "/images/products/bong-tai-vang-18k-ngoc-trai-kim-cuong-tam/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "thanh-lich",
      "co-dien"
    ],
    "suitableOccasions": [
      "du-tiec",
      "cuoi-hoi"
    ],
    "isHypoallergenic": true,
    "altText": "Bông Tai Vàng 18K Đính Ngọc Trai Nuôi & Kim Cương Tấm Akoya vương giả",
    "isIllustration": false
  },
  {
    "id": "prod-053",
    "category": "lactay",
    "collection": "hy-lac",
    "name": "Lắc Tay Bạc 925 Chuỗi Hạt Ngọc Bích & Khóa Trái Tim",
    "slug": "lac-tay-bac-925-ngoc-bich-khoa-trai-tim",
    "basePrice": 3450000,
    "element": "WOOD",
    "material": "Bạc 925 xi rodium, ngọc bích thiên nhiên 6mm, khóa tim",
    "stoneType": "Ngọc bích",
    "primaryColor": "Xanh ngọc",
    "isFeatured": false,
    "needsPhoto": false,
    "description": "Lắc tay xinh xắn kết từng viên ngọc bích nhỏ nhắn, điểm xuyết ổ khóa trái tim khắc hoa văn tinh xảo. Lời nguyện ước tình yêu bền chặt và bình yên mỗi ngày.",
    "images": [
      "/images/products/lac-tay-bac-925-ngoc-bich-khoa-trai-tim/main.webp",
      "/images/products/lac-tay-bac-925-ngoc-bich-khoa-trai-tim/detail.webp",
      "/images/products/lac-tay-bac-925-ngoc-bich-khoa-trai-tim/lifestyle.webp"
    ],
    "targetGenders": [
      "nu"
    ],
    "styles": [
      "nu-tinh",
      "hien-dai"
    ],
    "suitableOccasions": [
      "hang-ngay",
      "sinh-nhat"
    ],
    "isHypoallergenic": true,
    "wristSizeMm": 160,
    "altText": "Lắc Tay Bạc 925 Chuỗi Hạt Ngọc Bích & Khóa Trái Tim xinh xắn",
    "isIllustration": false
  },
  {
    "id": "prod-admin-1794413982480",
    "slug": "nhn-vng-18k-nh-ruby-ngc-bch-ph-thy---",
    "category": "nhan",
    "name": "Nhẫn Vàng 18K Đính Ruby Ngọc Bích Phỉ Thúy Ở Ỷ Ữ",
    "material": "Ngọc tự nhiên",
    "element": "WOOD",
    "basePrice": 125000000,
    "isFeatured": false,
    "description": "Mô tả sản phẩm mới",
    "images": [
      "/images/products/nhn-vng-18k-nh-ruby-ngc-bch-ph-thy---/main.webp",
      "/images/products/nhn-vng-18k-nh-ruby-ngc-bch-ph-thy---/detail.webp",
      "/images/products/nhn-vng-18k-nh-ruby-ngc-bch-ph-thy---/lifestyle.webp"
    ],
    "collection": null,
    "altText": "Nhẫn Vàng 18K Đính Ruby Ngọc Bích Phỉ Thúy Ở Ỷ Ữ sang trọng phong thủy",
    "needsPhoto": false,
    "isIllustration": false
  }
];

const DATA_SOURCE = process.env.NEXT_PUBLIC_DATA_SOURCE || 'api';
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4088/api/v1';

let catalogCache: Product[] | null = null;
let catalogPromise: Promise<Product[]> | null = null;

function normalizeApiProduct(p: any): Product | null {
  if (!p) return null;
  return {
    id: String(p.id),
    slug: String(p.slug || p.id),
    name: String(p.name || 'Sản phẩm'),
    category: String(p.category || 'nhan'),
    material: String(p.material || ''),
    element: (p.element || 'WOOD') as FengShuiElement,
    basePrice: Number(p.basePrice || p.price || 0),
    isFeatured: Boolean(p.isFeatured),
    description: String(p.description || ''),
    images: Array.isArray(p.images) ? p.images : [],
    collection: p.collection || undefined,
    stockQuantity: Number.isInteger(p.stockQuantity) ? p.stockQuantity : undefined,
    reservedQuantity: Number.isInteger(p.reservedQuantity) ? p.reservedQuantity : undefined,
    availableQuantity: Number.isInteger(p.availableQuantity) ? p.availableQuantity : undefined,
    variants: Array.isArray(p.variants) ? p.variants : [],
  };
}

async function loadJsonCatalog(): Promise<Product[]> {
  try {
    const res = await fetch('/data/products.json', { cache: 'no-store' });
    if (!res.ok) return ALL_PRODUCTS;
    const json = await res.json();
    const rows = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [];
    const normalized = rows.map(normalizeApiProduct).filter(Boolean) as Product[];
    return normalized.length > 0 ? normalized : ALL_PRODUCTS;
  } catch {
    return ALL_PRODUCTS;
  }
}

export async function getCatalogProducts(): Promise<Product[]> {
  if (DATA_SOURCE === 'api') {
    const products: any[] = [];
    let page = 1;
    let totalPages = 1;

    try {
      do {
        const response = await fetch(
          `${API_BASE_URL}/products?limit=24&page=${page}`,
          { cache: 'no-store' },
        );
        if (!response.ok) {
          throw new Error(`Tải danh mục thất bại (${response.status}).`);
        }

        const payload = await response.json();
        const pageData = payload?.data?.data ?? payload?.data ?? payload;
        const rows = Array.isArray(pageData)
          ? pageData
          : Array.isArray(pageData?.items)
            ? pageData.items
            : [];
        products.push(...rows);

        const reportedPages = Number(pageData?.totalPages);
        totalPages = Number.isFinite(reportedPages) && reportedPages > 0
          ? reportedPages
          : 1;
        page += 1;
      } while (page <= totalPages);

      return products.map(normalizeApiProduct).filter(Boolean) as Product[];
    } catch (error) {
      console.error('Không thể tải danh mục sản phẩm mới nhất từ máy chủ:', error);
      return ALL_PRODUCTS;
    }
  }

  if (catalogCache) return catalogCache;
  if (catalogPromise) return catalogPromise;

  catalogPromise = (async () => {
    catalogCache = await loadJsonCatalog();
    return catalogCache;
  })();

  return catalogPromise;
}

export const api = {
  getProducts: async (params: { categoryId?: string; collectionId?: string; q?: string; materials?: string[]; priceRange?: string; sort?: string; giftFor?: string } = {}) => {
    const allProducts = await getCatalogProducts();
    const q = (params.q || '').trim().toLowerCase();
    const materialList = (params.materials || []).map((m) => m.toLowerCase());

    let filtered = allProducts.filter((product) => {
      if (params.categoryId && product.category !== params.categoryId) return false;
      if (params.collectionId && product.id !== params.collectionId) return false;
      if (q && !product.name.toLowerCase().includes(q) && !product.material.toLowerCase().includes(q)) return false;
      if (materialList.length > 0 && !materialList.includes(product.material.toLowerCase())) return false;
      if (params.giftFor && !product.material.toLowerCase().includes(params.giftFor.toLowerCase())) return false;
      return true;
    });

    if (params.sort === 'price-asc') filtered = [...filtered].sort((a, b) => a.basePrice - b.basePrice);
    if (params.sort === 'price-desc') filtered = [...filtered].sort((a, b) => b.basePrice - a.basePrice);
    if (params.sort === 'featured') filtered = [...filtered].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));

    return filtered;
  },
  getProduct: async (idOrSlug: string | number) => {
    const allProducts = await getCatalogProducts();
    const key = String(idOrSlug).toLowerCase();
    return allProducts.find((product) => String(product.id).toLowerCase() === key || product.slug.toLowerCase() === key) || undefined;
  },
  getRelated: async (productId: number | string) => {
    const allProducts = await getCatalogProducts();
    const product = allProducts.find((entry) => String(entry.id) === String(productId));
    if (!product) return [];
    return allProducts.filter((entry) => entry.id !== product.id && (entry.category === product.category || entry.element === product.element)).slice(0, 4);
  },
  getCategories: async () => {
    const allProducts = await getCatalogProducts();
    const categories = new Map<string, { id: string; slug: string; name: string; description: string }>();
    for (const product of allProducts) {
      if (!categories.has(product.category)) {
        categories.set(product.category, {
          id: product.category,
          slug: product.category,
          name: product.category,
          description: product.material,
        });
      }
    }
    return Array.from(categories.values());
  },
  getCategory: async (id: string) => (await api.getCategories()).find((category) => category.id === id || category.slug === id),
  getCollections: async () => [],
  getCollection: async () => null,
  getGiftConfig: async () => ({ recipients: [], budgetRanges: [], steps: [], faq: [] }),
  getSupportTopics: async () => [],
  getSite: async () => ({ shopName: 'PTrangSuc', tagline: 'Kim hoàn thủ công', shippingRules: [], promoCodes: [], contact: { email: 'hello@sample.local', phone: '0900 000 000', address: 'Địa chỉ mẫu' } }),
};

export async function getProductsByCategoryData(category: string): Promise<Product[]> {
  const products = await getCatalogProducts();
  return products.filter((p) => p.category === category);
}

export async function getProductBySlugData(slug: string): Promise<Product | undefined> {
  const products = await getCatalogProducts();
  return products.find((p) => p.slug === slug)
    || (DATA_SOURCE === 'api' ? undefined : ALL_PRODUCTS.find((p) => p.slug === slug));
}

export function getProductsByCategory(category: string): Product[] {
  return ALL_PRODUCTS.filter((p) => p.category === category);
}

export function getFeaturedProducts(): Product[] {
  return ALL_PRODUCTS.filter((p) => p.isFeatured);
}

export function getProductBySlug(slug: string): Product | undefined {
  return ALL_PRODUCTS.find((p) => p.slug === slug);
}

export function formatPrice(price: number): string {
  return formatVND(price);
}
