import { Controller, Get, Patch, Post, Delete, Param, Body, UseGuards, Req, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { OrderStatus } from '@ptrangsuc/shared-types';
import { AdminRoles } from '../admin-auth/admin-roles.decorator';
import { AdminRequest, AdminRolesGuard, AdminSessionGuard } from '../admin-auth/admin-session.guard';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(AdminSessionGuard, AdminRolesGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @AdminRoles('super_admin', 'admin')
  @ApiOperation({ summary: 'Lấy số liệu tổng quan quản trị' })
  async getDashboard() {
    const data = await this.adminService.getDashboardMetrics();
    return { data };
  }

  @Get('orders')
  @AdminRoles('super_admin', 'admin', 'staff')
  @ApiOperation({ summary: 'Lấy danh sách tất cả đơn hàng cho Admin' })
  async getOrders() {
    const data = await this.adminService.getOrders();
    return { data };
  }

  @Patch('orders/:id/status')
  @AdminRoles('super_admin', 'admin', 'staff')
  @ApiOperation({ summary: 'Cập nhật trạng thái đơn hàng (Duyệt, Đóng gói, Giao, Hủy)' })
  async updateOrderStatus(
    @Param('id') id: string,
    @Body('status') status: OrderStatus,
  ) {
    const data = await this.adminService.updateOrderStatus(id, status);
    return { data };
  }

  @Get('inventory')
  @AdminRoles('super_admin', 'admin')
  @ApiOperation({ summary: 'Kiểm tra tồn kho hạt đá & charm' })
  async getInventory() {
    const data = await this.adminService.getInventory();
    return { data };
  }

  @Get('products')
  @AdminRoles('super_admin', 'admin', 'staff')
  @ApiOperation({ summary: 'Lấy danh sách sản phẩm cho quản trị' })
  async getProducts() {
    const data = await this.adminService.getProducts();
    return { data };
  }

  @Get('products/:id/inventory-movements')
  @AdminRoles('super_admin', 'admin')
  @ApiOperation({ summary: 'Xem lịch sử biến động tồn kho sản phẩm' })
  async getProductInventoryMovements(
    @Param('id') id: string,
    @Query('variantId') variantId?: string,
  ) {
    const data = await this.adminService.getProductInventoryMovements(id, variantId);
    return { data };
  }

  @Patch('products/:id/inventory')
  @AdminRoles('super_admin', 'admin')
  @ApiOperation({ summary: 'Điều chỉnh tồn kho sản phẩm và ghi lý do' })
  async adjustProductStock(
    @Param('id') id: string,
    @Body() body: { variantId?: string; stockQuantity: number; reason: string },
    @Req() request: AdminRequest,
  ) {
    const data = await this.adminService.adjustProductStock(id, body, request.adminUser.fullName);
    return { data };
  }

  @Post('products')
  @AdminRoles('super_admin', 'admin', 'staff')
  @ApiOperation({ summary: 'Tạo sản phẩm mới trong catalog' })
  async createProduct(@Body() body: Record<string, any>) {
    const data = await this.adminService.createProduct(body);
    return { data };
  }

  @Patch('products/:id')
  @AdminRoles('super_admin', 'admin', 'staff')
  @ApiOperation({ summary: 'Cập nhật sản phẩm trong catalog' })
  async updateProduct(@Param('id') id: string, @Body() body: Record<string, any>) {
    const data = await this.adminService.updateProduct(id, body);
    return { data };
  }

  @Delete('products/:id')
  @AdminRoles('super_admin', 'admin', 'staff')
  @ApiOperation({ summary: 'Xóa sản phẩm khỏi catalog' })
  async deleteProduct(@Param('id') id: string) {
    const data = await this.adminService.deleteProduct(id);
    return { data };
  }
}
