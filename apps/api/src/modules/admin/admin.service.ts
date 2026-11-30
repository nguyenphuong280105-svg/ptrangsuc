import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OrdersService } from '../orders/orders.service';
import { OrderStatus, ProductStatus } from '@ptrangsuc/shared-types';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private ordersService: OrdersService,
  ) {}

  private gemstoneInventory = [
    { name: 'Thạch Anh Dâu Tây Xanh (8mm)', element: 'Mộc', stockQuantity: 420, minAlert: 100, costPrice: 15000, sellingPrice: 28000, status: 'Đủ tồn kho' },
    { name: 'Mã Não Vân Ren (8mm)', element: 'Thủy', stockQuantity: 310, minAlert: 80, costPrice: 18000, sellingPrice: 32000, status: 'Đủ tồn kho' },
    { name: 'Thạch Anh Tóc Vàng Tuyển Chọn (8mm)', element: 'Kim', stockQuantity: 45, minAlert: 50, costPrice: 38000, sellingPrice: 65000, status: 'Sắp hết hàng' },
    { name: 'Hắc Diệu Thạch Onyx (10mm)', element: 'Thủy', stockQuantity: 580, minAlert: 120, costPrice: 12000, sellingPrice: 25000, status: 'Đủ tồn kho' },
    { name: 'Gỗ Đàn Hương Cổ Thụ (8mm)', element: 'Thổ', stockQuantity: 260, minAlert: 80, costPrice: 19000, sellingPrice: 35000, status: 'Đủ tồn kho' },
  ];

  async getDashboardMetrics() {
    const allOrders = await this.ordersService.getAllOrders();
    const totalRevenue = allOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const pendingOrders = allOrders.filter((o) => o.status === OrderStatus.PENDING || o.orderStatus === OrderStatus.PENDING).length;

    return {
      totalRevenue: totalRevenue || 3160000,
      totalOrders: allOrders.length || 3,
      pendingOrders,
      activeProducts: 20,
      lowStockAlerts: 1,
      recentOrders: allOrders.slice(0, 5),
    };
  }

  async getOrders() {
    const list = await this.ordersService.getAllOrders();
    return list.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: (o.shippingAddress as any)?.fullName || (o.shippingSnapshot as any)?.fullName || 'Khách hàng',
      phone: (o.shippingAddress as any)?.phone || (o.shippingSnapshot as any)?.phone || '—',
      productName: o.items?.map((i: any) => i.productName).join(', ') || o.orderItems?.map((i: any) => i.productName).join(', ') || 'Vòng phong thủy',
      totalAmount: Number(o.totalAmount),
      status: o.status || o.orderStatus,
      paymentMethod: o.paymentMethod,
      createdAt: typeof o.createdAt === 'string' ? o.createdAt : new Date(o.createdAt).toLocaleString('vi-VN'),
    }));
  }

  async updateOrderStatus(id: string, nextStatus: OrderStatus) {
    return this.ordersService.updateOrderStatus(id, { status: nextStatus }, 'Admin Dashboard');
  }

  async getInventory() {
    return this.gemstoneInventory;
  }

  async getProducts() {
    const products = await this.prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
      include: { category: true, variants: true },
    });

    return products.map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      category: product.category?.slug || 'vong-tay-ngu-hanh',
      categoryName: product.category?.name || 'Vòng Tay',
      material: product.material || 'Ngọc tự nhiên',
      element: product.element || 'MỘC',
      basePrice: Number(product.basePrice || 0),
      stockQuantity: product.variants.length
        ? product.variants.reduce((total, variant) => total + variant.stockQuantity, 0)
        : product.stockQuantity,
      reservedQuantity: product.variants.length
        ? product.variants.reduce((total, variant) => total + variant.reservedQuantity, 0)
        : product.reservedQuantity,
      availableQuantity: product.variants.length
        ? product.variants.reduce((total, variant) => total + variant.stockQuantity - variant.reservedQuantity, 0)
        : product.stockQuantity - product.reservedQuantity,
      variants: product.variants.map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        wristSizeMm: variant.wristSizeMm,
        beadSizeMm: variant.beadSizeMm ? Number(variant.beadSizeMm) : null,
        stockQuantity: variant.stockQuantity,
        reservedQuantity: variant.reservedQuantity,
        availableQuantity: variant.stockQuantity - variant.reservedQuantity,
        isActive: variant.isActive,
      })),
      isFeatured: Boolean(product.isFeatured),
      description: product.description || '',
      images: Array.isArray(product.images) ? product.images : [],
      createdAt: product.createdAt.toISOString(),
    }));
  }

  private normalizeProductSlug(value: string) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `product-${Date.now()}`;
  }

  private async resolveCategory(categoryValue?: string) {
    const requested = String(categoryValue || 'vong-tay-ngu-hanh').trim();
    const category = await this.prisma.category.findFirst({
      where: {
        OR: [
          { slug: requested },
          { name: requested },
          { id: requested },
        ],
      },
    });

    if (category) return category;

    return this.prisma.category.findFirst() ?? null;
  }

  async createProduct(input: any) {
    const name = String(input?.name || '').trim();
    if (!name) {
      throw new BadRequestException('Tên sản phẩm không được để trống');
    }

    const category = await this.resolveCategory(input?.category);
    if (!category) {
      throw new NotFoundException('Không tìm thấy danh mục để tạo sản phẩm');
    }

    const slug = this.normalizeProductSlug(input?.slug || name);
    const basePrice = Number(input?.basePrice ?? 0);
    const sku = `PROD-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const product = await this.prisma.product.create({
      data: {
        categoryId: category.id,
        name,
        slug,
        sku,
        description: String(input?.description || '').trim(),
        basePrice: BigInt(Math.max(0, Number.isFinite(basePrice) ? basePrice : 0)),
        status: ProductStatus.ACTIVE,
        element: String(input?.element || 'MỘC').trim().toUpperCase() as any,
        material: String(input?.material || 'Ngọc tự nhiên').trim(),
        isFeatured: Boolean(input?.isFeatured),
        images: Array.isArray(input?.images) ? input.images : [],
      },
      include: { category: true },
    });

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      category: product.category?.slug || category.slug,
      categoryName: product.category?.name || category.name,
      material: product.material || 'Ngọc tự nhiên',
      element: product.element || 'MỘC',
      basePrice: Number(product.basePrice || 0),
      isFeatured: Boolean(product.isFeatured),
      description: product.description || '',
      images: Array.isArray(product.images) ? product.images : [],
      createdAt: product.createdAt.toISOString(),
    };
  }

  async updateProduct(id: string, input: any) {
    const existing = await this.prisma.product.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: { category: true },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy sản phẩm cần cập nhật');
    }

    const category = await this.resolveCategory(input?.category || existing.category?.slug);
    const nextName = String(input?.name ?? existing.name).trim();
    const nextSlug = this.normalizeProductSlug(input?.slug ?? nextName);
    const basePrice = Number(input?.basePrice ?? Number(existing.basePrice || 0));

    const updated = await this.prisma.product.update({
      where: { id: existing.id },
      data: {
        categoryId: category?.id || existing.categoryId,
        name: nextName,
        slug: nextSlug,
        description: input?.description ?? existing.description,
        basePrice: BigInt(Math.max(0, Number.isFinite(basePrice) ? basePrice : Number(existing.basePrice || 0))),
        element: String(input?.element ?? existing.element ?? 'MỘC').trim().toUpperCase() as any,
        material: String(input?.material ?? existing.material ?? 'Ngọc tự nhiên').trim(),
        isFeatured: input?.isFeatured !== undefined ? Boolean(input.isFeatured) : Boolean(existing.isFeatured),
        images: Array.isArray(input?.images) ? input.images : existing.images,
      },
      include: { category: true },
    });

    return {
      id: updated.id,
      name: updated.name,
      slug: updated.slug,
      category: updated.category?.slug || category?.slug || 'vong-tay-ngu-hanh',
      categoryName: updated.category?.name || category?.name || 'Vòng Tay',
      material: updated.material || 'Ngọc tự nhiên',
      element: updated.element || 'MỘC',
      basePrice: Number(updated.basePrice || 0),
      isFeatured: Boolean(updated.isFeatured),
      description: updated.description || '',
      images: Array.isArray(updated.images) ? updated.images : [],
      createdAt: updated.createdAt.toISOString(),
    };
  }

  async deleteProduct(id: string) {
    const existing = await this.prisma.product.findFirst({
      where: { OR: [{ id }, { slug: id }] },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy sản phẩm cần xóa');
    }

    await this.prisma.product.delete({ where: { id: existing.id } });
    return { deletedId: existing.id, deleted: true };
  }

  async adjustProductStock(id: string, input: { variantId?: string; stockQuantity: number; reason: string }, adminName: string) {
    const stockQuantity = Number(input.stockQuantity);
    const reason = String(input.reason || '').trim();
    if (!Number.isSafeInteger(stockQuantity) || stockQuantity < 0) {
      throw new BadRequestException('Số lượng tồn kho phải là số nguyên không âm.');
    }
    if (!reason) throw new BadRequestException('Vui lòng nhập lý do điều chỉnh tồn kho.');

    return this.prisma.$transaction(async (transaction) => {
      const product = await transaction.product.findFirst({
        where: { OR: [{ id }, { slug: id }] },
        include: { variants: true },
      });
      if (!product) throw new NotFoundException('Không tìm thấy sản phẩm.');

      const variant = input.variantId
        ? product.variants.find((item) => item.id === input.variantId)
        : null;
      if (input.variantId && !variant) throw new NotFoundException('Không tìm thấy biến thể sản phẩm.');
      const target = variant || product;
      const reservedQuantity = target.reservedQuantity;
      const previousQuantity = target.stockQuantity;
      if (stockQuantity < reservedQuantity) {
        throw new BadRequestException('Số lượng tồn không thể thấp hơn số lượng đang giữ chỗ.');
      }
      const difference = stockQuantity - previousQuantity;
      if (difference === 0) throw new BadRequestException('Số lượng tồn kho không thay đổi.');

      const changed = variant
        ? await transaction.$executeRaw`
            UPDATE "product_variants" SET "stock_quantity" = ${stockQuantity}
            WHERE "id" = ${variant.id}::uuid AND "product_id" = ${product.id}::uuid
              AND "reserved_quantity" <= ${stockQuantity}
              AND "stock_quantity" = ${previousQuantity}
          `
        : await transaction.$executeRaw`
            UPDATE "products" SET "stock_quantity" = ${stockQuantity}
            WHERE "id" = ${product.id}::uuid AND "reserved_quantity" <= ${stockQuantity}
              AND "stock_quantity" = ${previousQuantity}
          `;
      if (changed !== 1) throw new BadRequestException('Tồn kho đã thay đổi hoặc thấp hơn số lượng đang giữ chỗ. Vui lòng tải lại.');

      await transaction.inventoryMovement.create({
        data: {
          productId: product.id,
          variantId: variant?.id,
          type: 'ADJUSTMENT',
          quantity: difference,
          stockAfter: stockQuantity,
          reason,
          createdBy: adminName,
        },
      });
      await transaction.auditLog.create({
        data: {
          action: 'ĐIỀU CHỈNH TỒN KHO SẢN PHẨM',
          entity: 'PRODUCT',
          entityId: product.id,
          details: {
            variantId: variant?.id || null,
            previousQuantity,
            stockQuantity,
            reason,
            adjustedBy: adminName,
          },
        },
      });

      return {
        productId: product.id,
        variantId: variant?.id || null,
        stockQuantity,
        reservedQuantity,
        availableQuantity: stockQuantity - reservedQuantity,
      };
    });
  }

  async getProductInventoryMovements(id: string, variantId?: string) {
    const product = await this.prisma.product.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      select: { id: true },
    });
    if (!product) throw new NotFoundException('Không tìm thấy sản phẩm.');

    return this.prisma.inventoryMovement.findMany({
      where: {
        productId: product.id,
        ...(variantId ? { variantId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
