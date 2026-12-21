import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/error.middleware.js';
import { computeCheckoutTotals } from './checkout.service.js';

export const cartService = {
  async getOrCreateCart(userId: string) {
    let cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: { images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 } },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
        include: {
          items: {
            include: {
              product: {
                include: { images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 } },
              },
            },
          },
        },
      });
    }

    const totals = computeCheckoutTotals(
      cart.items.map((item) => ({
        unitPrice: Number(item.product.price),
        quantity: item.quantity,
      })),
    );

    return { ...cart, totals };
  },

  async addItem(userId: string, productId: string, quantity: number) {
    const product = await prisma.product.findFirst({
      where: { id: productId, isActive: true, deletedAt: null },
    });
    if (!product) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');

    const cart = await prisma.cart.upsert({ where: { userId }, update: {}, create: { userId } });
    const existing = await prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
    });
    if (existing) {
      return this.getOrCreateCart(userId);
    }
    if (product.stockQuantity < quantity) {
      throw new AppError(409, 'INSUFFICIENT_STOCK', `Only ${product.stockQuantity} unit(s) left in stock`);
    }

    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      update: { quantity },
      create: { cartId: cart.id, productId, quantity },
    });

    return this.getOrCreateCart(userId);
  },

  async updateItem(userId: string, itemId: string, quantity: number) {
    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cart: { userId } },
      include: { product: true },
    });
    if (!item) throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found');
    if (quantity === 0) {
      await prisma.cartItem.delete({ where: { id: item.id } });
      return this.getOrCreateCart(userId);
    }
    if (quantity > item.product.stockQuantity) {
      throw new AppError(409, 'INSUFFICIENT_STOCK', `Only ${item.product.stockQuantity} unit(s) available`);
    }
    await prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });
    return this.getOrCreateCart(userId);
  },

  async removeItem(userId: string, itemId: string) {
    await prisma.cartItem.deleteMany({ where: { id: itemId, cart: { userId } } });
    return this.getOrCreateCart(userId);
  },
};
