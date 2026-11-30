import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BlogService {
  constructor(private prisma: PrismaService) {}

  private fallbackArticles = [
    {
      id: 'art-01',
      title: 'Cách Nhận Biết Đá Tự Nhiên Thật Và Phương Pháp Tẩy Năng Lượng Định Kỳ',
      slug: 'cach-nhan-biet-da-tu-nhien-tay-nang-luong',
      excerpt: 'Hướng dẫn chi tiết từ nghệ nhân kim hoàn ZENORA về cách phân biệt đá thật, độ mát, vân đá và 3 cách thanh tẩy năng lượng đá quý hiệu quả nhất tại nhà.',
      category: 'Kiến Thức Đá Tự Nhiên',
      authorName: 'Nghệ Nhân Bảo Trâm',
      coverImage: 'https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline',
      content: `Đá tự nhiên sinh ra từ lòng đất hàng triệu năm, mang trường năng lượng dao động tinh khiết. 
      Để đá luôn giữ được độ bóng sáng và năng lượng an lành, bạn có thể áp dụng các cách sau:
      1. Thanh tẩy dưới ánh trăng rằm: Đặt vòng trên đĩa gốm sạch ngoài ban công qua đêm trăng tròn.
      2. Rửa nhẹ dưới vòi nước chảy tự nhiên: Nước suối hoặc nước khoáng sạch 2-3 phút, lau khô bằng khăn mềm.
      3. Xông trầm hương hoặc đàn hương: Khói trầm sạch giúp thanh lọc từ trường lưu giữ trên chuỗi hạt.`,
      tags: ['Đá Tự Nhiên', 'Bảo Quản', 'Tẩy Uế', 'Zenora Tips'],
      publishedAt: '2026-11-01T08:00:00.000Z',
    },
    {
      id: 'art-02',
      title: 'Ngũ Hành Tương Sinh Trong Trang Sức: Đeo Đúng Để Thân Tâm Bình An',
      slug: 'ngu-hanh-tuong-sinh-trong-trang-suc',
      excerpt: 'Phong thủy ngũ hành không phải là mê tín, mà là triết lý cân bằng màu sắc và năng lượng khoáng vật đối với tâm lý học hành vi.',
      category: 'Văn Hóa Phong Thủy',
      authorName: 'Thầy Phong Thủy Minh An',
      coverImage: 'https://images.openai.com/static-rsc-4/QCm74KbrnKLd5JxqDAXhwNTgUowPkwhUe6yuhnAPGV1EQYz19bMx8EQn2IB9LuuYhjxSJwOZr3TtjwH7flLQfcx9BcYzq5pgubuWc1aK5TlfLKzYspq0C22UlWihoU8nkC5SVK0wb1aTGOMR98SK3IEK4pdEaTabOVbyU2fkCWhT6xYNdeD9WxKD0o0s09Jt?purpose=inline',
      content: `Mỗi bản mệnh ứng với các nhóm khoáng vật tự nhiên:
      - Mệnh Kim: Thạch anh trắng, moonstone ánh trăng, bạch ngọc.
      - Mệnh Mộc: Thạch anh dâu tây xanh, phỉ thúy, ngọc bích tự nhiên.
      - Mệnh Thủy: Obsidian hắc diệu thạch, ngọc trai biển, thạch anh đen.
      - Mệnh Hỏa: Ruby thiên nhiên, thạch anh hồng, ngọc mã não đỏ.
      - Mệnh Thổ: Hổ phách mật lạp, thạch anh vàng hoàng kim, gỗ đàn hương cổ thụ.`,
      tags: ['Ngũ Hành', 'Bản Mệnh', 'Phong Thủy', 'Đá Quý'],
      publishedAt: '2026-11-05T09:30:00.000Z',
    },
  ];

  async getArticles() {
    try {
      const posts = await this.prisma.blogPost.findMany({
        where: { isPublished: true },
        orderBy: { publishedAt: 'desc' },
      });
      if (posts.length > 0) return posts;
    } catch {}
    return this.fallbackArticles;
  }

  async getArticleBySlug(slug: string) {
    try {
      const post = await this.prisma.blogPost.findUnique({
        where: { slug },
      });
      if (post) return post;
    } catch {}

    const found = this.fallbackArticles.find((a) => a.slug === slug);
    if (!found) throw new NotFoundException('Không tìm thấy bài viết này');
    return found;
  }
}
