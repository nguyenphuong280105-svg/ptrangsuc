import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class CustomizerItemDto {
  @ApiProperty({ example: 'gemstone', enum: ['gemstone', 'charm'] })
  @IsString()
  @IsNotEmpty()
  type: 'gemstone' | 'charm';

  @ApiProperty({ example: 'gem-001' })
  @IsString()
  @IsNotEmpty()
  componentId: string;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
  position: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  quantity: number;
}

export class BraceletConfigDto {
  @ApiProperty({ example: 160, description: 'Chu vi cổ tay tính bằng mm (140 - 200mm)' })
  @IsNumber()
  @Min(130)
  @Max(220)
  wristSizeMm: number;

  @ApiProperty({ example: 8, description: 'Đường kính hạt đá mm (6, 8, 10, 12)' })
  @IsNumber()
  beadSizeMm: number;

  @ApiProperty({ example: 'circular' })
  @IsString()
  @IsOptional()
  layout?: string;
}

export class SaveDesignDto {
  @ApiProperty({ example: 'Vòng Bình An Thạch Anh Dâu Tây & Đàn Hương' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ type: BraceletConfigDto })
  bracelet: BraceletConfigDto;

  @ApiProperty({ type: [CustomizerItemDto] })
  @IsArray()
  items: CustomizerItemDto[];

  @ApiProperty({ required: false })
  @IsOptional()
  settings?: any;
}
