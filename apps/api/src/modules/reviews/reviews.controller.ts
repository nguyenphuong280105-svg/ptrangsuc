import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ReviewsService, CreateReviewDto } from './reviews.service';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách đánh giá theo sản phẩm' })
  async getReviews(@Query('productId') productId: string) {
    const data = await this.reviewsService.getReviewsByProduct(productId);
    return { data };
  }

  @Post()
  @ApiOperation({ summary: 'Gửi đánh giá sản phẩm mới' })
  async createReview(@Body() dto: CreateReviewDto) {
    const data = await this.reviewsService.createReview(dto);
    return { data };
  }
}
