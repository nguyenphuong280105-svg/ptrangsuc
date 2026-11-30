import { Controller, Post, Body, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { CustomizerService } from './customizer.service';
import { SaveDesignDto } from './dto/customizer.dto';

@ApiTags('Customizer 3D Studio')
@Controller('customizer')
export class CustomizerController {
  constructor(private readonly customizerService: CustomizerService) {}

  @Get('calculate-beads')
  @ApiOperation({ summary: 'Tính số lượng hạt đá cần thiết dựa trên chu vi cổ tay và cỡ hạt' })
  @ApiQuery({ name: 'wristSizeMm', example: 160 })
  @ApiQuery({ name: 'beadSizeMm', example: 8 })
  calculateBeads(
    @Query('wristSizeMm') wristSizeMm: string,
    @Query('beadSizeMm') beadSizeMm: string,
  ) {
    const wrist = parseInt(wristSizeMm || '160', 10);
    const bead = parseFloat(beadSizeMm || '8');
    const totalBeads = this.customizerService.calculateTotalBeads(wrist, bead);
    return {
      wristSizeMm: wrist,
      beadSizeMm: bead,
      requiredBeads: totalBeads,
    };
  }

  @Post('quote')
  @ApiOperation({ summary: 'Kiểm tra tính hợp lệ và tính giá chính xác server-side của bản vẽ thiết kế vòng tay' })
  async quoteDesign(@Body() dto: SaveDesignDto) {
    return this.customizerService.validateAndQuote(dto);
  }

  @Post('designs')
  @ApiOperation({ summary: 'Lưu bản thiết kế vòng tay 3D vào hệ thống' })
  async saveDesign(@Body() dto: SaveDesignDto) {
    return this.customizerService.saveDesign(null, dto);
  }
}
