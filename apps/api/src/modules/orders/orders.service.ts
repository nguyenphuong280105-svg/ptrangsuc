import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OrderStatus, PaymentStatus } from '@ptrangsuc/shared-types';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/order.dto';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  // State machine transition map according to Section 4.1 Order Lifecycle
  private readonly allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
    [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
    [OrderStatus.CONFIRMED]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
    [OrderStatus.PROCESSING]: [OrderStatus.SHIPPING, OrderStatus.CANCELLED],
    [OrderStatus.SHIPPING]: [OrderStatus.DELIVERED, OrderStatus.RETURN_REQUESTED],
    [OrderStatus.DELIVERED]: [OrderStatus.COMPLETED, OrderStatus.RETURN_REQUESTED],
    [OrderStatus.RETURN_REQUESTED]: [OrderStatus.REFUNDED],
    [OrderStatus.COMPLETED]: [],
    [OrderStatus.CANCELLED]: [],
    [OrderStatus.REFUNDED]: [],
  };

  private memoryOrders: any[] = [];

  private generateOrderNumber(): string {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `ZEN-${dateStr}-${rand}`;
  }

  async createOrder(userId: string | null, dto: CreateOrderDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Đơn hàng phải có ít nhất 1 sản phẩm');
    }

    const subtotal = dto.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

    // Coupon calculation
    let discountAmount = 0;
    if (dto.couponCode === 'ZENORA10') {
      discountAmount = Math.round(subtotal * 0.1);
    }

    // Free shipping for orders >= 1,000,000 VND
    const shippingFee = subtotal >= 1000000 ? 0 : 30000;
    const totalAmount = subtotal - discountAmount + shippingFee;
    const orderNumber = this.generateOrderNumber();

    try {
      const order = await this.prisma.$transaction(async (transaction) => {
        const createdOrder = await transaction.order.create({
          data: {
            orderNumber,
            userId: userId || undefined,
            subtotal: BigInt(subtotal),
            discountAmount: BigInt(discountAmount),
            shippingFee: BigInt(shippingFee),
            totalAmount: BigInt(totalAmount),
            paymentStatus: PaymentStatus.UNPAID,
            orderStatus: OrderStatus.PENDING,
            paymentMethod: dto.paymentMethod as any,
            shippingSnapshot: dto.shippingAddress as any,
            note: dto.note,
            orderItems: {
              create: dto.items.map((i) => ({
                productId: i.productId,
                variantId: i.variantId,
                productName: i.productName,
                sku: i.sku,
                unitPrice: BigInt(i.unitPrice),
                quantity: i.quantity,
                customDesignSnapshot: i.customDesignSnapshot,
              })),
            },
          },
          include: { orderItems: true },
        });

        for (const item of createdOrder.orderItems) {
          if (!item.productId) continue;
          if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) {
            throw new BadRequestException('Số lượng sản phẩm không hợp lệ.');
          }

          let changed: number;
          let stockQuantity: number;
          if (item.variantId) {
            changed = await transaction.$executeRaw`
              UPDATE "product_variants"
              SET "reserved_quantity" = "reserved_quantity" + ${item.quantity}
              WHERE "id" = ${item.variantId}::uuid
                AND "product_id" = ${item.productId}::uuid
                AND "stock_quantity" - "reserved_quantity" >= ${item.quantity}
            `;
            const variant = await transaction.productVariant.findUnique({
              where: { id: item.variantId },
              select: { stockQuantity: true },
            });
            stockQuantity = variant?.stockQuantity ?? 0;
          } else {
            changed = await transaction.$executeRaw`
              UPDATE "products"
              SET "reserved_quantity" = "reserved_quantity" + ${item.quantity}
              WHERE "id" = ${item.productId}::uuid
                AND "stock_quantity" - "reserved_quantity" >= ${item.quantity}
            `;
            const product = await transaction.product.findUnique({
              where: { id: item.productId },
              select: { stockQuantity: true },
            });
            stockQuantity = product?.stockQuantity ?? 0;
          }

          if (changed !== 1) {
            throw new BadRequestException('Sản phẩm không đủ số lượng tồn.');
          }
          await transaction.inventoryMovement.create({
            data: {
              productId: item.productId,
              variantId: item.variantId,
              orderId: createdOrder.id,
              type: 'RESERVE',
              quantity: -item.quantity,
              stockAfter: stockQuantity,
              reason: `Giữ chỗ ${item.quantity} sản phẩm cho đơn hàng ${orderNumber}.`,
              createdBy: 'SYSTEM',
            },
          });
        }
        return createdOrder;
      });

      return {
        id: order.id,
        orderNumber: order.orderNumber,
        subtotal,
        discountAmount,
        shippingFee,
        totalAmount,
        status: order.orderStatus,
        paymentMethod: order.paymentMethod,
        items: dto.items,
        shippingAddress: dto.shippingAddress,
      };
    } catch (error) {
      throw error;
    }
  }

  async getOrder(idOrNumber: string) {
    try {
      const order = await this.prisma.order.findFirst({
        where: {
          OR: [{ id: idOrNumber }, { orderNumber: idOrNumber }],
        },
        include: {
          orderItems: true,
          statusHistory: { orderBy: { createdAt: 'desc' } },
        },
      });
      if (order) {
        return {
          ...order,
          status: order.orderStatus,
          subtotal: Number(order.subtotal),
          discountAmount: Number(order.discountAmount),
          shippingFee: Number(order.shippingFee),
          totalAmount: Number(order.totalAmount),
          orderItems: order.orderItems.map((i) => ({
            ...i,
            unitPrice: Number(i.unitPrice),
          })),
        };
      }
    } catch (e) {}

    const found = this.memoryOrders.find(
      (o) => o.id === idOrNumber || o.orderNumber === idOrNumber,
    );
    if (!found) {
      throw new NotFoundException(`Không tìm thấy đơn hàng: ${idOrNumber}`);
    }
    return found;
  }

  async updateOrderStatus(id: string, dto: UpdateOrderStatusDto, changedBy: string = 'Staff') {
    const current = await this.getOrder(id);
    const validNextStates = this.allowedTransitions[current.status as OrderStatus] || [];

    if (!validNextStates.includes(dto.status)) {
      throw new BadRequestException(
        `Không thể chuyển trạng thái từ ${current.status} sang ${dto.status}. Các trạng thái hợp lệ: ${validNextStates.join(', ') || 'Không có (đã kết thúc)'}`,
      );
    }

    try {
      const updated = await this.prisma.$transaction(async (transaction) => {
        const paid = current.paymentStatus === PaymentStatus.PAID;
        const shouldRestore = paid && (
          dto.status === OrderStatus.CANCELLED || dto.status === OrderStatus.REFUNDED
        );
        const shouldRelease = !paid && dto.status === OrderStatus.CANCELLED;
        if (shouldRestore || shouldRelease) {
          for (const item of current.orderItems || []) {
            if (!item.productId) continue;
            const quantity = Number(item.quantity);
            let stockQuantity: number;
            if (item.variantId) {
              if (shouldRestore) {
                const variant = await transaction.productVariant.update({
                  where: { id: item.variantId },
                  data: { stockQuantity: { increment: quantity } },
                  select: { stockQuantity: true },
                });
                stockQuantity = variant.stockQuantity;
                } else {
                  const changed = await transaction.$executeRaw`
                    UPDATE "product_variants"
                    SET "reserved_quantity" = "reserved_quantity" - ${quantity}
                    WHERE "id" = ${item.variantId}::uuid
                      AND "reserved_quantity" >= ${quantity}
                  `;
                  if (changed !== 1) throw new BadRequestException('Không tìm thấy đủ số lượng đang giữ chỗ để trả kho.');
                  const variant = await transaction.productVariant.findUnique({
                    where: { id: item.variantId },
                    select: { stockQuantity: true },
                  });
                  stockQuantity = variant?.stockQuantity ?? 0;
                }
            } else if (shouldRestore) {
              const product = await transaction.product.update({
                where: { id: item.productId },
                data: { stockQuantity: { increment: quantity } },
                select: { stockQuantity: true },
              });
              stockQuantity = product.stockQuantity;
            } else {
              const changed = await transaction.$executeRaw`
                UPDATE "products"
                SET "reserved_quantity" = "reserved_quantity" - ${quantity}
                WHERE "id" = ${item.productId}::uuid
                  AND "reserved_quantity" >= ${quantity}
              `;
              if (changed !== 1) throw new BadRequestException('Không tìm thấy đủ số lượng đang giữ chỗ để trả kho.');
              const product = await transaction.product.findUnique({
                where: { id: item.productId },
                select: { stockQuantity: true },
              });
              stockQuantity = product?.stockQuantity ?? 0;
            }

            await transaction.inventoryMovement.create({
              data: {
                productId: item.productId,
                variantId: item.variantId,
                orderId: current.id,
                type: shouldRestore ? 'CANCEL_RESTORE' : 'RELEASE',
                quantity: shouldRestore ? quantity : quantity,
                stockAfter: stockQuantity,
                reason: dto.note || (shouldRestore ? 'Hoàn kho khi hủy hoặc hoàn tiền đơn hàng.' : 'Trả giữ chỗ khi hủy đơn hàng.'),
                createdBy: changedBy,
              },
            });
          }
        }

        await transaction.orderStatusHistory.create({
          data: {
            orderId: current.id,
            fromState: current.status as any,
            toState: dto.status as any,
            note: dto.note,
            changedBy,
          },
        });
        const changed = await transaction.order.updateMany({
          where: { id: current.id, orderStatus: current.status as any },
          data: {
            orderStatus: dto.status as any,
            paymentStatus: dto.status === OrderStatus.REFUNDED ? PaymentStatus.REFUNDED : undefined,
          },
        });
        if (changed.count !== 1) {
          throw new BadRequestException('Trạng thái đơn hàng đã thay đổi. Vui lòng tải lại.');
        }
        return transaction.order.findUniqueOrThrow({ where: { id: current.id } });
      });

      return {
        id: updated.id,
        orderNumber: updated.orderNumber,
        previousStatus: current.status,
        newStatus: updated.orderStatus,
        message: `Chuyển trạng thái đơn sang ${updated.orderStatus} thành công`,
      };
    } catch (error) {
      throw error;
    }
  }

  async getAllOrders() {
    try {
      const list = await this.prisma.order.findMany({
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: { orderItems: true },
      });
      if (list.length > 0) {
        return list.map((o) => ({
          ...o,
          subtotal: Number(o.subtotal),
          totalAmount: Number(o.totalAmount),
          discountAmount: Number(o.discountAmount),
          shippingFee: Number(o.shippingFee),
        }));
      }
    } catch (e) {}
    return this.memoryOrders;
  }
}
