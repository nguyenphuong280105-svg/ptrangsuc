import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FengShuiElement } from '@ptrangsuc/shared-types';

@Injectable()
export class GemstonesService {
  constructor(private prisma: PrismaService) {}

  // Fallback gemstone list if DB is unseeded
  private readonly fallbackGemstones = [
    {
      id: 'gem-001',
      name: 'Thạch Anh Dâu Tây Xanh',
      slug: 'thach-anh-dau-tay-xanh',
      color: 'Xanh lục dâu tây',
      hexColor: '#4A6B56',
      element: FengShuiElement.WOOD,
      origin: 'Madagascar',
      hardness: 7.0,
      meaning: 'Vượng công danh sự nghiệp, xoa dịu tâm trí, thu hút năng lượng tài lộc ôn hòa và bình yên.',
      description: 'Đá Thạch Anh Dâu Tây Xanh tự nhiên với các chấm vân lấp lánh như trái dâu rừng, kết nối với luân xa tim.',
      pricePerBead: 28000,
      availableSizes: [6, 8, 10],
      texturePattern: 'strawberry',
      isActive: true,
    },
    {
      id: 'gem-002',
      name: 'Đá Mã Não Vân Ren (Lace Agate)',
      slug: 'da-ma-nao-van-ren',
      color: 'Xanh lam vân mây',
      hexColor: '#7895A2',
      element: FengShuiElement.WATER,
      origin: 'Namibia',
      hardness: 6.5,
      meaning: 'Trật tự trong tâm hồn, an định cảm xúc, xua tan âu lo và áp lực cuộc sống thường nhật.',
      description: 'Mã não vân ren mang các dải sóng mềm mại như làn mây, mang đến năng lượng nhẹ nhàng và hòa nhã.',
      pricePerBead: 32000,
      availableSizes: [6, 8, 10, 12],
      texturePattern: 'banded',
      isActive: true,
    },
    {
      id: 'gem-003',
      name: 'Hắc Diệu Thạch & Thạch Anh Đen (Dark Onyx)',
      slug: 'hac-dieu-thach-onyx',
      color: 'Đen huyền bóng',
      hexColor: '#1F1E24',
      element: FengShuiElement.WATER,
      origin: 'Mexico',
      hardness: 7.0,
      meaning: 'Trừ tà khí, bảo vệ thân chủ khỏi năng lượng tiêu cực, tăng cường sự quyết đoán và uy quyền.',
      description: 'Đá Onyx đen bóng thuần khiết, mang năng lượng bảo hộ mạnh mẽ và tạo phong thái vững chãi.',
      pricePerBead: 25000,
      availableSizes: [8, 10, 12],
      texturePattern: 'smooth',
      isActive: true,
    },
    {
      id: 'gem-004',
      name: 'Thạch Anh Tóc Vàng (Rutilated Quartz)',
      slug: 'thach-anh-toc-vang',
      color: 'Vàng ánh kim',
      hexColor: '#C49E4B',
      element: FengShuiElement.METAL,
      origin: 'Brazil',
      hardness: 7.0,
      meaning: 'Chiêu tài tấn bảo, kích hoạt vận may kinh doanh, thu hút quý nhân và sự sáng suốt.',
      description: 'Những sợi tóc rutin vàng rực lấp lánh ánh kim bên trong lòng thạch anh trong suốt, biểu tượng của phú quý.',
      pricePerBead: 65000,
      availableSizes: [8, 10, 12],
      texturePattern: 'rutilated',
      isActive: true,
    },
    {
      id: 'gem-005',
      name: 'Ngọc Bích Phỉ Thúy (Nephrite Jade)',
      slug: 'ngoc-bich-phi-thuy',
      color: 'Xanh ngọc cẩm thạch',
      hexColor: '#2C6350',
      element: FengShuiElement.WOOD,
      origin: 'Myanmar',
      hardness: 6.5,
      meaning: 'Quý phái, dưỡng sinh, trường thọ và bình an viên mãn cho gia đạo.',
      description: 'Ngọc bích tự nhiên mài bóng thủ công, xanh sâu thẳm, càng đeo lâu càng lên nước bóng mịn.',
      pricePerBead: 75000,
      availableSizes: [8, 10],
      texturePattern: 'smooth',
      isActive: true,
    },
    {
      id: 'gem-006',
      name: 'Hồng Ngọc Ruby Tự Nhiên',
      slug: 'hong-ngoc-ruby',
      color: 'Đỏ hồng ngọc',
      hexColor: '#9E2626',
      element: FengShuiElement.FIRE,
      origin: 'Lục Yên, Việt Nam',
      hardness: 9.0,
      meaning: 'Tình duyên nồng thắm, nhiệt huyết sáng tạo, may mắn rực rỡ và lòng dũng cảm.',
      description: 'Ruby thiên nhiên Việt Nam mang sắc đỏ thắm đầy năng lượng tích cực của ngọn lửa đam mê.',
      pricePerBead: 120000,
      availableSizes: [6, 8],
      texturePattern: 'smooth',
      isActive: true,
    },
    {
      id: 'gem-007',
      name: 'Gỗ Đàn Hương Tự Nhiên (Sandalwood)',
      slug: 'go-dan-huong',
      color: 'Nâu mộc trầm ấm',
      hexColor: '#785A3E',
      element: FengShuiElement.EARTH,
      origin: 'Ấn Độ',
      hardness: 4.5,
      meaning: 'Hương thơm tự nhiên thanh tẩy trược khí, định tâm an thần, hỗ trợ thiền định.',
      description: 'Gỗ đàn hương già tuổi tỏa hương thơm dịu nhẹ thoang thoảng mỗi khi ma sát với thân nhiệt cổ tay.',
      pricePerBead: 35000,
      availableSizes: [8, 10, 12],
      texturePattern: 'matte',
      isActive: true,
    },
  ];

  async findAll(element?: FengShuiElement) {
    try {
      const where: any = { isActive: true };
      if (element) {
        where.element = element;
      }
      const list = await this.prisma.gemstone.findMany({
        where,
        orderBy: { name: 'asc' },
      });
      if (list && list.length > 0) {
        return list.map((g) => ({
          ...g,
          pricePerBead: Number(g.pricePerBead),
          hardness: g.hardness ? Number(g.hardness) : null,
        }));
      }
    } catch (e) {
      // fallback
    }

    if (element) {
      return this.fallbackGemstones.filter((g) => g.element === element);
    }
    return this.fallbackGemstones;
  }

  async findBySlug(slug: string) {
    try {
      const g = await this.prisma.gemstone.findUnique({
        where: { slug },
      });
      if (g) {
        return {
          ...g,
          pricePerBead: Number(g.pricePerBead),
          hardness: g.hardness ? Number(g.hardness) : null,
        };
      }
    } catch (e) {}

    return this.fallbackGemstones.find((g) => g.slug === slug) || null;
  }

  async findCharms() {
    try {
      const charms = await this.prisma.charm.findMany({
        where: { isActive: true },
      });
      if (charms.length > 0) {
        return charms.map((c) => ({
          ...c,
          price: Number(c.price),
        }));
      }
    } catch (e) {}

    return [
      {
        id: 'charm-001',
        name: 'Charm Đồng Điếu Bạc 925 Mạ Vàng',
        slug: 'charm-dong-dieu-bac-ma-vang',
        metal: 'Bạc 925 Mạ Vàng 18K',
        price: 180000,
        symbolMeaning: 'Đồng điếu biểu trưng cho trời đất giao hòa, cầu tài lộc hanh thông và giữ gìn vượng khí.',
      },
      {
        id: 'charm-002',
        name: 'Charm Hoa Sen Tịnh Tâm Bạc 925',
        slug: 'charm-hoa-sen-bac-925',
        metal: 'Bạc 925',
        price: 150000,
        symbolMeaning: 'Hoa sen tượng trưng cho sự thuần khiết, thanh lọc tâm hồn và an nhiên tự tại.',
      },
      {
        id: 'charm-003',
        name: 'Charm Tỳ Hưu Chiêu Tài Vàng 14K',
        slug: 'charm-ty-huu-vang-14k',
        metal: 'Vàng 14K',
        price: 650000,
        symbolMeaning: 'Linh vật Tỳ Hưu thu hút tài bảo bốn phương, hộ mệnh tài chính vững vàng.',
      },
    ];
  }
}
