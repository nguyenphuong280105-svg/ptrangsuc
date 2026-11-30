import { Controller, Get, Post, Delete, Body, Param, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { CartService } from './cart.service';

@ApiTags('Cart')
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  private resolveCartId(headerSession?: string): string {
    return headerSession || 'guest-session-zenora';
  }

  @Get()
  @ApiOperation({ summary: 'Xem giỏ hàng' })
  async getCart(@Headers('x-session-id') sessionId?: string) {
    return this.cartService.getCart(this.resolveCartId(sessionId));
  }

  @Post('items')
  @ApiOperation({ summary: 'Thêm sản phẩm hoặc vòng tự thiết kế vào giỏ hàng' })
  async addItem(@Headers('x-session-id') sessionId: string, @Body() body: any) {
    return this.cartService.addItem(this.resolveCartId(sessionId), body);
  }

  @Delete('items/:id')
  @ApiOperation({ summary: 'Xóa sản phẩm khỏi giỏ hàng' })
  async removeItem(@Headers('x-session-id') sessionId: string, @Param('id') id: string) {
    return this.cartService.removeItem(this.resolveCartId(sessionId), id);
  }
}
