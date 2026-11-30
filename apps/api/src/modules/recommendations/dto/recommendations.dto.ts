import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { FengShuiElement } from '@ptrangsuc/shared-types';

export enum IntentGoal {
  WEALTH = 'WEALTH',           // Chiêu tài, kinh doanh
  CAREER = 'CAREER',           // Thăng tiến, học tập, sáng suốt
  LOVE_PEACE = 'LOVE_PEACE',   // Tình duyên, an hòa gia đạo
  HEALTH_CALM = 'HEALTH_CALM', // Định tâm, giảm căng thẳng
  PROTECTION = 'PROTECTION',   // Trừ tà, bảo hộ
}

export class FengShuiRecommendationDto {
  @ApiProperty({ example: 1996, required: false, description: 'Năm sinh dương lịch' })
  @IsNumber()
  @IsOptional()
  birthYear?: number;

  @ApiProperty({ enum: FengShuiElement, required: false, description: 'Mệnh ngũ hành nếu đã biết' })
  @IsEnum(FengShuiElement)
  @IsOptional()
  element?: FengShuiElement;

  @ApiProperty({ enum: IntentGoal, example: IntentGoal.CAREER, required: false })
  @IsEnum(IntentGoal)
  @IsOptional()
  intentGoal?: IntentGoal;

  @ApiProperty({ example: ['green', 'black'], required: false })
  @IsArray()
  @IsOptional()
  preferredColors?: string[];

  @ApiProperty({ example: { min: 400000, max: 1500000 }, required: false })
  @IsOptional()
  budget?: { min: number; max: number };

  @ApiProperty({ example: 160, required: false, description: 'Kích thước cổ tay mm' })
  @IsNumber()
  @IsOptional()
  wristSizeMm?: number;
}
