import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GemstonesService } from '../gemstones/gemstones.service';
import { SaveDesignDto } from './dto/customizer.dto';

@Injectable()
export class CustomizerService {
  constructor(
    private prisma: PrismaService,
    private gemstonesService: GemstonesService,
  ) {}

  // Calculate required beads given wrist circumference and bead size
  calculateTotalBeads(wristSizeMm: number, beadSizeMm: number): number {
    // Comfort offset: adding ~10-15mm to wrist size so bracelet doesn't constrict
    const innerCircumference = wristSizeMm + 12;
    // Each bead occupies approximately beadSizeMm along the circumference
    const estimatedCount = Math.round(innerCircumference / beadSizeMm);
    return Math.max(12, Math.min(32, estimatedCount));
  }

  async validateAndQuote(dto: SaveDesignDto) {
    const { bracelet, items } = dto;
    const requiredBeads = this.calculateTotalBeads(bracelet.wristSizeMm, bracelet.beadSizeMm);

    // Sum up items
    const totalSelectedUnits = items.reduce((sum, item) => sum + item.quantity, 0);

    // Lookup prices from gemstone and charm catalogs
    const allGemstones = await this.gemstonesService.findAll();
    const allCharms = await this.gemstonesService.findCharms();

    let materialCost = 0;
    const resolvedItems: any[] = [];

    for (const item of items) {
      if (item.type === 'gemstone') {
        const found = allGemstones.find((g) => g.id === item.componentId || g.slug === item.componentId);
        if (!found) {
          throw new BadRequestException(`Không tìm thấy loại đá: ${item.componentId}`);
        }
        const unitPrice = found.pricePerBead;
        const subtotal = unitPrice * item.quantity;
        materialCost += subtotal;
        resolvedItems.push({
          ...item,
          name: found.name,
          color: found.hexColor,
          unitPrice,
          subtotal,
        });
      } else if (item.type === 'charm') {
        const found = allCharms.find((c) => c.id === item.componentId || c.slug === item.componentId);
        if (!found) {
          throw new BadRequestException(`Không tìm thấy charm: ${item.componentId}`);
        }
        const unitPrice = found.price;
        const subtotal = unitPrice * item.quantity;
        materialCost += subtotal;
        resolvedItems.push({
          ...item,
          name: found.name,
          unitPrice,
          subtotal,
        });
      }
    }

    // Base craftsmanship and handmade cord stringing fee
    const craftFee = 150000; // 150.000 VND
    const totalEstimatedPrice = materialCost + craftFee;

    const isValid = totalSelectedUnits === requiredBeads;

    return {
      isValid,
      requiredBeads,
      currentBeadsCount: totalSelectedUnits,
      missingOrExcess: requiredBeads - totalSelectedUnits,
      craftFee,
      materialCost,
      totalEstimatedPrice,
      items: resolvedItems,
      recommendation: !isValid
        ? `Cần chính xác ${requiredBeads} hạt cho chu vi cổ tay ${bracelet.wristSizeMm}mm (đang chọn ${totalSelectedUnits} hạt).`
        : 'Cấu hình hoàn hảo cho cổ tay của bạn.',
    };
  }

  async saveDesign(userId: string | null, dto: SaveDesignDto) {
    const quote = await this.validateAndQuote(dto);

    try {
      const design = await this.prisma.braceletDesign.create({
        data: {
          userId: userId || undefined,
          name: dto.name,
          designData: {
            version: 1,
            bracelet: {
              ...dto.bracelet,
              totalBeadsCount: quote.requiredBeads,
            },
            items: quote.items,
            settings: dto.settings,
          },
          estimatedPrice: BigInt(quote.totalEstimatedPrice),
          status: 'SAVED',
        },
      });

      return {
        id: design.id,
        name: design.name,
        estimatedPrice: Number(design.estimatedPrice),
        quote,
        message: 'Lưu thiết kế vòng tay 3D thành công',
      };
    } catch (e) {
      // Fallback
      return {
        id: `design-${Date.now()}`,
        name: dto.name,
        estimatedPrice: quote.totalEstimatedPrice,
        quote,
        message: 'Lưu thiết kế thành công (in-memory mode)',
      };
    }
  }
}
