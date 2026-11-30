import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CartService {
  constructor(private prisma: PrismaService) {}

  // In-memory fallback session cart store for quick dev or guest carts
  private memoryCarts: Map<string, any[]> = new Map();

  async getCart(cartIdOrSession: string) {
    const items = this.memoryCarts.get(cartIdOrSession) || [];
    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    return {
      id: cartIdOrSession,
      items,
      subtotal,
      totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
    };
  }

  async addItem(cartIdOrSession: string, item: {
    productId?: string;
    variantId?: string;
    customDesignId?: string;
    productName: string;
    unitPrice: number;
    quantity: number;
    wristSizeMm?: number;
    beadSizeMm?: number;
    customSnapshot?: any;
    imageUrl?: string;
  }) {
    let items = this.memoryCarts.get(cartIdOrSession) || [];
    const existingIndex = items.findIndex(
      (i) => i.variantId === item.variantId && i.customDesignId === item.customDesignId,
    );

    if (existingIndex > -1) {
      items[existingIndex].quantity += item.quantity;
    } else {
      items.push({
        id: `cart-item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        ...item,
      });
    }

    this.memoryCarts.set(cartIdOrSession, items);
    return this.getCart(cartIdOrSession);
  }

  async removeItem(cartIdOrSession: string, itemId: string) {
    let items = this.memoryCarts.get(cartIdOrSession) || [];
    items = items.filter((i) => i.id !== itemId);
    this.memoryCarts.set(cartIdOrSession, items);
    return this.getCart(cartIdOrSession);
  }

  async clearCart(cartIdOrSession: string) {
    this.memoryCarts.delete(cartIdOrSession);
    return { id: cartIdOrSession, items: [], subtotal: 0, totalQuantity: 0 };
  }
}
