import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { GemstonesService } from './gemstones.service';
import { FengShuiElement } from '@ptrangsuc/shared-types';

@ApiTags('Gemstones')
@Controller('gemstones')
export class GemstonesController {
  constructor(private readonly gemstonesService: GemstonesService) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách các loại đá tự nhiên phong thủy' })
  @ApiQuery({ name: 'element', enum: FengShuiElement, required: false })
  async getGemstones(@Query('element') element?: FengShuiElement) {
    return this.gemstonesService.findAll(element);
  }

  @Get('charms')
  @ApiOperation({ summary: 'Lấy danh sách charm phong thủy kết hợp' })
  async getCharms() {
    return this.gemstonesService.findCharms();
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Chi tiết đặc tính và ý nghĩa đá theo slug' })
  async getGemstoneBySlug(@Param('slug') slug: string) {
    return this.gemstonesService.findBySlug(slug);
  }
}
