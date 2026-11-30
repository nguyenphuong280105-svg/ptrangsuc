import { Controller, Get, Post, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/order.dto';
import { AdminRoles } from '../admin-auth/admin-roles.decorator';
import { AdminRolesGuard, AdminSessionGuard } from '../admin-auth/admin-session.guard';

@ApiTags('Orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({ summary: 'Tạo đơn đặt hàng mới' })
  async createOrder(@Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder(null, dto);
  }

  @Get()
  @UseGuards(AdminSessionGuard, AdminRolesGuard)
  @AdminRoles('super_admin', 'admin', 'staff')
  @ApiOperation({ summary: 'Lấy danh sách đơn hàng (Admin/Staff)' })
  async getAllOrders() {
    return this.ordersService.getAllOrders();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết đơn hàng theo ID hoặc Mã Đơn (ZEN-xxxx)' })
  async getOrder(@Param('id') id: string) {
    return this.ordersService.getOrder(id);
  }

  @Patch(':id/status')
  @UseGuards(AdminSessionGuard, AdminRolesGuard)
  @AdminRoles('super_admin', 'admin', 'staff')
  @ApiOperation({ summary: 'Cập nhật trạng thái đơn hàng (Có kiểm tra state machine transitions BR07)' })
  async updateStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.ordersService.updateOrderStatus(id, dto);
  }
}
