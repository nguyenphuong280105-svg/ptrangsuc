import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { CatalogService } from './catalog.service';
import { FengShuiElement } from '@ptrangsuc/shared-types';

@ApiTags('Catalog')
@Controller()
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('categories')
  @ApiOperation({ summary: 'Lấy danh mục sản phẩm' })
  async getCategories() {
    return this.catalogService.getCategories();
  }

  @Get('categories/:id')
  @ApiOperation({ summary: 'Xem chi tiết danh mục theo id hoặc slug' })
  async getCategoryById(@Param('id') id: string) {
    return this.catalogService.getCategoryById(id);
  }

  @Get('collections')
  @ApiOperation({ summary: 'Lấy bộ sưu tập' })
  async getCollections() {
    return this.catalogService.getCollections();
  }

  @Get('collections/:id')
  @ApiOperation({ summary: 'Xem chi tiết bộ sưu tập theo id hoặc slug' })
  async getCollectionById(@Param('id') id: string) {
    return this.catalogService.getCollectionById(id);
  }

  @Get('gifts')
  @ApiOperation({ summary: 'Lấy cấu hình quà tặng' })
  async getGiftConfig() {
    return this.catalogService.getGiftConfig();
  }

  @Get('support')
  @ApiOperation({ summary: 'Lấy các chủ đề hỗ trợ khách hàng' })
  async getSupportTopics() {
    return this.catalogService.getSupportTopics();
  }

  @Get('site')
  @ApiOperation({ summary: 'Lấy metadata site chung' })
  async getSite() {
    return this.catalogService.getSite();
  }

  @Get('products')
  @ApiOperation({ summary: 'Lấy danh sách sản phẩm có phân trang và lọc theo ngũ hành' })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'categoryId', required: false })
  @ApiQuery({ name: 'collectionId', required: false })
  @ApiQuery({ name: 'element', enum: FengShuiElement, required: false })
  @ApiQuery({ name: 'featured', type: Boolean, required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'material', required: false })
  @ApiQuery({ name: 'priceRange', required: false })
  @ApiQuery({ name: 'sort', required: false })
  @ApiQuery({ name: 'giftFor', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getProducts(
    @Query('category') category?: string,
    @Query('categoryId') categoryId?: string,
    @Query('collectionId') collectionId?: string,
    @Query('element') element?: FengShuiElement,
    @Query('featured') featured?: string,
    @Query('search') search?: string,
    @Query('q') q?: string,
    @Query('material') material?: string,
    @Query('priceRange') priceRange?: string,
    @Query('sort') sort?: string,
    @Query('giftFor') giftFor?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.catalogService.getProducts({
      category,
      categoryId,
      collectionId,
      element,
      featured: featured !== undefined ? featured === 'true' : undefined,
      search,
      q,
      material,
      priceRange,
      sort,
      giftFor,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 12,
    });
  }

  @Get('products/:idOrSlug')
  @ApiOperation({ summary: 'Xem chi tiết sản phẩm theo id hoặc slug' })
  async getProductByIdOrSlug(@Param('idOrSlug') idOrSlug: string) {
    return this.catalogService.getProductByIdOrSlug(idOrSlug);
  }

  @Get('products/:idOrSlug/related')
  @ApiOperation({ summary: 'Lấy sản phẩm liên quan theo id hoặc slug' })
  async getRelatedProducts(@Param('idOrSlug') idOrSlug: string) {
    return this.catalogService.getRelatedProducts(idOrSlug);
  }
}
