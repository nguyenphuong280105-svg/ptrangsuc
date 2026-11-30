import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { RecommendationsService } from './recommendations.service';
import { FengShuiRecommendationDto } from './dto/recommendations.dto';

@ApiTags('AI Recommendations')
@Controller('recommendations')
export class RecommendationsController {
  constructor(private readonly recommendationsService: RecommendationsService) {}

  @Post('feng-shui')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Thuật toán tư vấn vòng phong thủy theo ngũ hành, cung mệnh, mục tiêu và sở thích' })
  async recommend(@Body() dto: FengShuiRecommendationDto) {
    return this.recommendationsService.recommend(dto);
  }
}
