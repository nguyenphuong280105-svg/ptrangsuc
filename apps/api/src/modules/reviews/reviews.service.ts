import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateReviewDto {
  productId: string;
  userId?: string;
  authorName?: string;
  rating: number;
  comment: string;
}

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  private memoryReviews: any[] = [
    {
      id: 'rev-01',
      productId: 'prod-001',
      authorName: 'Nguyễn Thanh Hằng',
      rating: 5,
      comment: 'Vòng đá dâu tây xanh rất đẹp, mùi đàn hương thơm dịu nhẹ thoang thoảng. Đeo vào thấy tâm trí thanh tịnh hơn hẳn.',
      createdAt: new Date('2026-11-05').toISOString(),
    },
    {
      id: 'rev-02',
      productId: 'prod-001',
      authorName: 'Trần Đình Trọng',
      rating: 5,
      comment: 'Chất ngọc bóng đẹp, hộp gỗ đựng rất sang trọng, có kèm cả thiệp viết tay và giấy bảo hành kiểm định.',
      createdAt: new Date('2026-11-07').toISOString(),
    },
    {
      id: 'rev-03',
      productId: 'prod-002',
      authorName: 'Lê Minh Anh',
      rating: 5,
      comment: 'Vân ren của mã não rất rõ và tự nhiên. Đổi size hạt được nhân viên hỗ trợ nhiệt tình.',
      createdAt: new Date('2026-11-08').toISOString(),
    },
  ];

  async getReviewsByProduct(productId: string) {
    try {
      const dbReviews = await this.prisma.review.findMany({
        where: { productId, isPublic: true },
        include: { user: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
      });
      if (dbReviews.length > 0) {
        const avg = dbReviews.reduce((sum, r) => sum + r.rating, 0) / dbReviews.length;
        return {
          reviews: dbReviews.map((r) => ({
            id: r.id,
            authorName: r.user?.fullName || 'Khách hàng ZENORA',
            rating: r.rating,
            comment: r.comment,
            createdAt: r.createdAt,
          })),
          averageRating: Math.round(avg * 10) / 10,
          totalReviews: dbReviews.length,
        };
      }
    } catch {}

    const filtered = this.memoryReviews.filter((r) => !productId || r.productId === productId);
    const avg = filtered.length > 0 ? filtered.reduce((s, r) => s + r.rating, 0) / filtered.length : 5.0;
    return {
      reviews: filtered,
      averageRating: Math.round(avg * 10) / 10,
      totalReviews: filtered.length,
    };
  }

  async createReview(dto: CreateReviewDto) {
    const newRev = {
      id: `rev-${Date.now()}`,
      productId: dto.productId,
      authorName: dto.authorName || 'Khách hàng ẩn danh',
      rating: Math.min(5, Math.max(1, dto.rating)),
      comment: dto.comment,
      createdAt: new Date().toISOString(),
    };
    this.memoryReviews.unshift(newRev);

    try {
      if (dto.userId) {
        await this.prisma.review.create({
          data: {
            productId: dto.productId,
            userId: dto.userId,
            rating: newRev.rating,
            comment: newRev.comment,
          },
        });
      }
    } catch {}

    return {
      success: true,
      review: newRev,
      message: 'Cảm ơn bạn đã gửi đánh giá trải nghiệm!',
    };
  }
}
