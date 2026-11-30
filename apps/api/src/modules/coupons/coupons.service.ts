import { Injectable, BadRequestException } from '@nestjs/common';
import { formatVND } from '@ptrangsuc/shared-types';
import { PrismaService } from '../prisma/prisma.service';

export interface ValidateCouponDto {
  code: string;
  subtotal: number;
}

@Injectable()
export class CouponsService {
  constructor(private prisma: PrismaService) {}

  private validCoupons: Record<string, { type: 'PERCENT' | 'FIXED' | 'SHIPPING'; value: number; minOrder: number; desc: string }> = {
    ZENORA10: { type: 'PERCENT', value: 10, minOrder: 0, desc: 'Giảm 10% cho đơn hàng đầu tiên' },
    PTS10: { type: 'PERCENT', value: 10, minOrder: 0, desc: 'Ưu đãi tri ân thành viên 10%' },
    ZEN50K: { type: 'FIXED', value: 50000, minOrder: 500000, desc: `Giảm ${formatVND(50_000)} cho đơn từ ${formatVND(500_000)}` },
    ZENWELCOME: { type: 'PERCENT', value: 15, minOrder: 1000000, desc: `Giảm 15% cho đơn từ ${formatVND(1_000_000)}` },
    FREESHIP: { type: 'SHIPPING', value: 30000, minOrder: 0, desc: 'Miễn phí vận chuyển cho đơn từ 0đ (giảm 30.000đ)' },
    FREESHIP0: { type: 'SHIPPING', value: 30000, minOrder: 0, desc: 'Miễn phí vận chuyển cho đơn từ 0đ' },
    FREESHIP0D: { type: 'SHIPPING', value: 30000, minOrder: 0, desc: 'Miễn phí vận chuyển cho đơn từ 0đ' },
  };

  async validateCoupon(dto: ValidateCouponDto) {
    const code = (dto.code || '').trim().toUpperCase();
    const coupon = this.validCoupons[code];

    if (!coupon) {
      throw new BadRequestException('Mã giảm giá không hợp lệ hoặc đã hết hạn');
    }

    if (dto.subtotal < coupon.minOrder) {
      throw new BadRequestException(
        `Mã này áp dụng cho đơn hàng tối thiểu ${formatVND(coupon.minOrder)}`
      );
    }

    let discountAmount = 0;
    if (coupon.type === 'PERCENT') {
      discountAmount = Math.round((dto.subtotal * coupon.value) / 100);
    } else {
      discountAmount = Math.min(coupon.value, dto.subtotal);
    }

    return {
      code,
      discountAmount,
      discountType: coupon.type,
      discountValue: coupon.value,
      description: coupon.desc,
      valid: true,
    };
  }
}
