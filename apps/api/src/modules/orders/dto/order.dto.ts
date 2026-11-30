import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { PaymentProvider, OrderStatus } from '@ptrangsuc/shared-types';

export class ShippingAddressDto {
  @ApiProperty({ example: 'Nguyễn An Nhiên' })
  @IsString()
  @IsNotEmpty()
  recipient: string;

  @ApiProperty({ example: '0988776655' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ example: 'Hà Nội' })
  @IsString()
  @IsNotEmpty()
  province: string;

  @ApiProperty({ example: 'Hoàn Kiếm' })
  @IsString()
  @IsNotEmpty()
  district: string;

  @ApiProperty({ example: 'Hàng Trống' })
  @IsString()
  @IsNotEmpty()
  ward: string;

  @ApiProperty({ example: '12 Nhà Thờ' })
  @IsString()
  @IsNotEmpty()
  addressLine: string;
}

export class OrderItemDto {
  @ApiProperty({ required: false })
  @IsOptional()
  productId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  variantId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  customDesignId?: string;

  @ApiProperty({ example: 'Vòng Thạch Anh Dâu Tây Xanh & Đàn Hương' })
  @IsString()
  productName: string;

  @ApiProperty({ example: 'ZEN-WOOD-001' })
  @IsString()
  sku: string;

  @ApiProperty({ example: 680000 })
  @IsNumber()
  unitPrice: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  quantity: number;

  @ApiProperty({ required: false })
  @IsOptional()
  customDesignSnapshot?: any;
}

export class CreateOrderDto {
  @ApiProperty({ type: ShippingAddressDto })
  shippingAddress: ShippingAddressDto;

  @ApiProperty({ type: [OrderItemDto] })
  @IsArray()
  items: OrderItemDto[];

  @ApiProperty({ enum: PaymentProvider, default: PaymentProvider.COD })
  @IsEnum(PaymentProvider)
  paymentMethod: PaymentProvider;

  @ApiProperty({ example: 'ZENORA10', required: false })
  @IsOptional()
  @IsString()
  couponCode?: string;

  @ApiProperty({ example: 'Vui lòng gói hộp quà và viết thiệp chúc mừng sinh nhật', required: false })
  @IsOptional()
  @IsString()
  note?: string;
}

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: OrderStatus })
  @IsEnum(OrderStatus)
  status: OrderStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  note?: string;
}
