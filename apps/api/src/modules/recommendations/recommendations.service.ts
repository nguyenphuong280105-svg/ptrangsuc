import { Injectable } from '@nestjs/common';
import { FengShuiElement } from '@ptrangsuc/shared-types';
import { CatalogService } from '../catalog/catalog.service';
import { GemstonesService } from '../gemstones/gemstones.service';
import { FengShuiRecommendationDto, IntentGoal } from './dto/recommendations.dto';

@Injectable()
export class RecommendationsService {
  constructor(
    private catalogService: CatalogService,
    private gemstonesService: GemstonesService,
  ) {}

  // Ngũ hành tương sinh: Kim sinh Thủy -> Thủy sinh Mộc -> Mộc sinh Hỏa -> Hỏa sinh Thổ -> Thổ sinh Kim
  private readonly generatingCycle: Record<FengShuiElement, FengShuiElement> = {
    [FengShuiElement.METAL]: FengShuiElement.WATER,
    [FengShuiElement.WATER]: FengShuiElement.WOOD,
    [FengShuiElement.WOOD]: FengShuiElement.FIRE,
    [FengShuiElement.FIRE]: FengShuiElement.EARTH,
    [FengShuiElement.EARTH]: FengShuiElement.METAL,
  };

  // Mệnh sinh ra ta (Tương sinh bồi đắp năng lượng)
  private readonly supportingCycle: Record<FengShuiElement, FengShuiElement> = {
    [FengShuiElement.WATER]: FengShuiElement.METAL,
    [FengShuiElement.WOOD]: FengShuiElement.WATER,
    [FengShuiElement.FIRE]: FengShuiElement.WOOD,
    [FengShuiElement.EARTH]: FengShuiElement.FIRE,
    [FengShuiElement.METAL]: FengShuiElement.EARTH,
  };

  // Tương khắc (Nên hạn chế)
  private readonly overcomingCycle: Record<FengShuiElement, FengShuiElement> = {
    [FengShuiElement.METAL]: FengShuiElement.WOOD,
    [FengShuiElement.WOOD]: FengShuiElement.EARTH,
    [FengShuiElement.EARTH]: FengShuiElement.WATER,
    [FengShuiElement.WATER]: FengShuiElement.FIRE,
    [FengShuiElement.FIRE]: FengShuiElement.METAL,
  };

  private calculateElementFromYear(year: number): FengShuiElement {
    const canValue = [4, 5, 1, 2, 3, 4, 5, 1, 2, 3];
    const chiValue = [0, 0, 1, 1, 2, 2, 0, 0, 1, 1, 2, 2];
    const canIndex = (year + 6) % 10;
    const chiIndex = (year + 8) % 12;

    let total = (canValue[canIndex] || 1) + (chiValue[chiIndex] || 0);
    if (total > 5) total -= 5;

    switch (total) {
      case 1:
        return FengShuiElement.METAL;
      case 2:
        return FengShuiElement.WATER;
      case 3:
        return FengShuiElement.FIRE;
      case 4:
        return FengShuiElement.EARTH;
      default:
        return FengShuiElement.WOOD;
    }
  }

  async recommend(dto: FengShuiRecommendationDto) {
    // 1. Determine user element
    let primaryElement = dto.element;
    if (!primaryElement && dto.birthYear) {
      primaryElement = this.calculateElementFromYear(dto.birthYear);
    }
    if (!primaryElement) {
      primaryElement = FengShuiElement.WOOD; // Default graceful fallback
    }

    const supportingElement = this.supportingCycle[primaryElement];
    const avoidElement = this.overcomingCycle[primaryElement];

    // 2. Fetch products and gemstones
    const productsRes = await this.catalogService.getProducts({ limit: 50 });
    const allProducts = productsRes.data;
    const allGemstones = await this.gemstonesService.findAll();

    // 3. Scoring algorithm:
    // Score = 0.35 * ElementMatch + 0.25 * GoalMatch + 0.25 * BudgetMatch + 0.15 * ColorMatch
    const scoredProducts = allProducts.map((p) => {
      let score = 0;
      let reasons: string[] = [];

      // Element score
      if (p.element === primaryElement) {
        score += 0.35;
        reasons.push(`Cùng hành bản mệnh (${primaryElement}) tương hợp vững chãi`);
      } else if (p.element === supportingElement) {
        score += 0.35;
        reasons.push(`Hành tương sinh (${supportingElement} sinh ${primaryElement}) bồi đắp vượng khí`);
      } else if (p.element === avoidElement) {
        score -= 0.15;
      } else {
        score += 0.15;
      }

      // Goal match
      if (dto.intentGoal === IntentGoal.WEALTH && (p.sku.includes('METAL') || p.name.includes('Tóc Vàng') || p.name.includes('Chiêu Tài'))) {
        score += 0.25;
        reasons.push('Đặc tính chiêu tài tấn bảo phù hợp mục tiêu kinh doanh');
      } else if (dto.intentGoal === IntentGoal.CAREER && (p.name.includes('Sự Nghiệp') || p.element === FengShuiElement.WOOD)) {
        score += 0.25;
        reasons.push('Vượng sinh khí thăng tiến sự nghiệp và sáng suốt tư duy');
      } else if (dto.intentGoal === IntentGoal.HEALTH_CALM && (p.name.includes('An Nhiên') || p.name.includes('Đàn Hương'))) {
        score += 0.25;
        reasons.push('Hương đàn hương và vân đá xoa dịu âu lo, định tâm an thần');
      } else if (dto.intentGoal === IntentGoal.PROTECTION && (p.name.includes('Onyx') || p.name.includes('Hắc Diệu'))) {
        score += 0.25;
        reasons.push('Khả năng che chắn trường năng lượng tiêu cực, tăng bản lĩnh');
      } else {
        score += 0.15;
      }

      // Budget match
      if (dto.budget) {
        if (p.basePrice >= dto.budget.min && p.basePrice <= dto.budget.max) {
          score += 0.25;
          reasons.push('Vừa vặn trong ngân sách dự kiến của bạn');
        } else {
          score += 0.1;
        }
      } else {
        score += 0.2;
      }

      // Match score normalized (0.60 to 0.98)
      const matchScore = Math.min(0.98, Math.max(0.65, Number(score.toFixed(2))));

      return {
        productId: p.id,
        name: p.name,
        slug: p.slug,
        price: p.basePrice,
        element: p.element,
        reason: reasons.join(' · '),
        matchScore,
        imageUrl: p.images?.[0] || '',
      };
    });

    // Sort descending by match score
    scoredProducts.sort((a, b) => b.matchScore - a.matchScore);

    // Recommended gemstones
    const recommendedGems = allGemstones.filter(
      (g) => g.element === primaryElement || g.element === supportingElement,
    );

    // Element description translation
    const elementNames: Record<FengShuiElement, string> = {
      [FengShuiElement.METAL]: 'Mệnh Kim (Thanh khiết, quả quyết, sắc bén)',
      [FengShuiElement.WOOD]: 'Mệnh Mộc (Sinh sôi, sáng tạo, ôn hòa)',
      [FengShuiElement.WATER]: 'Mệnh Thủy (Linh hoạt, uyển chuyển, sâu sắc)',
      [FengShuiElement.FIRE]: 'Mệnh Hỏa (Nhiệt huyết, tự tin, rực rỡ)',
      [FengShuiElement.EARTH]: 'Mệnh Thổ (Vững chãi, bao dung, an định)',
    };

    return {
      recommendedElement: primaryElement,
      elementAnalysis: {
        primaryElement,
        supportingElement,
        avoidElement,
        description: `Bản mệnh ${elementNames[primaryElement]}. Theo thuyết ngũ hành âm dương phương Đông, năng lượng từ hành ${supportingElement} mang tính tương sinh, bổ trợ sinh khí cho bạn tốt nhất.`,
      },
      gemstones: recommendedGems,
      readyMadeProducts: scoredProducts.slice(0, 4),
      disclaimer: 'Gợi ý phối vòng và ngũ hành mang ý nghĩa triết lý văn hóa truyền thống Á Đông và gu thẩm mỹ cá nhân, không có mục đích cam kết chữa bệnh hay thay đổi vận mệnh siêu nhiên.',
    };
  }
}
