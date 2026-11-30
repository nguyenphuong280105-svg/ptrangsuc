import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { BlogService } from './blog.service';

@ApiTags('Blog & Knowledge')
@Controller('blog')
export class BlogController {
  constructor(private readonly blogService: BlogService) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách bài viết kiến thức đá quý & phong thủy' })
  async getArticles() {
    const data = await this.blogService.getArticles();
    return { data };
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Lấy chi tiết bài viết theo slug' })
  async getArticleBySlug(@Param('slug') slug: string) {
    const data = await this.blogService.getArticleBySlug(slug);
    return { data };
  }
}
