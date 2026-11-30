import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { CouponsService, ValidateCouponDto } from './coupons.service';

@ApiTags('Coupons')
@Controller('coupons')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @Post('validate')
  @ApiOperation({ summary: 'Kiểm tra và áp dụng mã giảm giá' })
  async validate(@Body() dto: ValidateCouponDto) {
    const data = await this.couponsService.validateCoupon(dto);
    return { data };
  }
}
