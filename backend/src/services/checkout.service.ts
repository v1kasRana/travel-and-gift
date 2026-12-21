import { CouponType, OrderStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/error.middleware.js';
import { generateOrderNumber } from '../utils/orderNumber.js';
import { paymentProvider } from './payment.service.js';

const FREE_SHIPPING_THRESHOLD = 999;
const STANDARD_SHIPPING_FEE = 99;
const GST_RATE = 0.12; // 12% standard GST on travel accessories/gifts

export function computeCheckoutTotals(
  items: Array<{ unitPrice: number; quantity: number }>,
  coupon?: { type: CouponType; value: number; minOrderAmount: number; maxDiscount?: number | null } | null,
) {
  const subtotal = Number(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0).toFixed(2));
  let discountTotal = 0;

  if (coupon) {
    if (subtotal < coupon.minOrderAmount) {
      throw new AppError(400, 'COUPON_MIN_NOT_MET', `Minimum order of INR ${coupon.minOrderAmount} required for this coupon`);
    }
    if (coupon.type === CouponType.percentage) {
      discountTotal = (subtotal * coupon.value) / 100;
      if (coupon.maxDiscount != null) {
        discountTotal = Math.min(discountTotal, coupon.maxDiscount);
      }
    } else {
      discountTotal = Math.min(subtotal, coupon.value);
    }
    discountTotal = Number(discountTotal.toFixed(2));
  }

  const discountedSubtotal = Math.max(0, subtotal - discountTotal);
  const shippingTotal = discountedSubtotal >= FREE_SHIPPING_THRESHOLD || discountedSubtotal === 0 ? 0 : STANDARD_SHIPPING_FEE;
  const taxTotal = Number((discountedSubtotal * GST_RATE).toFixed(2));
  const grandTotal = Number((discountedSubtotal + shippingTotal + taxTotal).toFixed(2));

  return { subtotal, discountTotal, shippingTotal, taxTotal, grandTotal };
}

export const checkoutService = {
  async createCheckoutOrder(
    userId: string,
    input: {
      shippingAddressId: string;
      billingAddressId?: string;
      couponCode?: string;
      whatsappOptIn?: boolean;
      whatsappPhone?: string;
      notes?: string;
      buyNow?: {
        productId: string;
        quantity: number;
      };
    },
  ) {
    const [user, shippingAddress, billingAddress, cart] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.address.findFirst({ where: { id: input.shippingAddressId, userId } }),
      input.billingAddressId
        ? prisma.address.findFirst({ where: { id: input.billingAddressId, userId } })
        : Promise.resolve(null),
      prisma.cart.findUnique({
        where: { userId },
        include: {
          items: {
            include: {
              product: { include: { images: { where: { isPrimary: true }, take: 1 } } },
            },
          },
        },
      }),
    ]);

    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    if (!shippingAddress) throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Selected shipping address not found');
    if (!input.buyNow && (!cart || cart.items.length === 0)) {
      throw new AppError(400, 'EMPTY_CART', 'Your shopping cart is empty');
    }

    // Revalidate coupon on server
    let couponRecord = null;
    if (input.couponCode) {
      couponRecord = await prisma.coupon.findUnique({ where: { code: input.couponCode.toUpperCase() } });
      const now = new Date();
      if (
        !couponRecord ||
        !couponRecord.isActive ||
        (couponRecord.startsAt && couponRecord.startsAt > now) ||
        (couponRecord.expiresAt && couponRecord.expiresAt < now) ||
        (couponRecord.usageLimit !== null && couponRecord.usedCount >= couponRecord.usageLimit)
      ) {
        throw new AppError(400, 'INVALID_COUPON', 'Coupon code is invalid or expired');
      }
    }

    // Transactional stock verification & reservation + order snapshot creation
    const createdOrder = await prisma.$transaction(async (tx) => {
      const orderItemsInput: Array<{
        productId: string;
        productName: string;
        productSku: string;
        productImageUrl: string | null;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
      }> = [];

      const checkoutItems = input.buyNow
        ? [{
            productId: input.buyNow.productId,
            quantity: input.buyNow.quantity,
            product: await tx.product.findFirst({
              where: { id: input.buyNow.productId, isActive: true, deletedAt: null },
              include: { images: { where: { isPrimary: true }, take: 1 } },
            }),
          }]
        : cart!.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            product: item.product,
          }));

      if (checkoutItems.some((item) => !item.product)) {
        throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Selected product is no longer available');
      }

      for (const item of checkoutItems) {
        if (!item.product) continue;
        const liveProduct = await tx.product.findFirst({
          where: { id: item.productId, isActive: true, deletedAt: null },
        });
        if (!liveProduct) {
          throw new AppError(400, 'PRODUCT_UNAVAILABLE', `Product "${item.product.name}" is no longer available`);
        }

        // Atomic conditional stock decrement prevents overselling under concurrency
        const updated = await tx.product.updateMany({
          where: { id: liveProduct.id, stockQuantity: { gte: item.quantity } },
          data: {
            stockQuantity: { decrement: item.quantity },
            salesCount: { increment: item.quantity },
          },
        });

        if (updated.count === 0) {
          throw new AppError(
            409,
            'INSUFFICIENT_STOCK',
            `Insufficient stock for "${liveProduct.name}" (available: ${liveProduct.stockQuantity})`,
          );
        }

        const unitPrice = Number(liveProduct.price);
        const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
        orderItemsInput.push({
          productId: liveProduct.id,
          productName: liveProduct.name,
          productSku: liveProduct.sku,
          productImageUrl: item.product.images[0]?.url ?? null,
          unitPrice,
          quantity: item.quantity,
          lineTotal,
        });
      }

      const totals = computeCheckoutTotals(
        orderItemsInput.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity })),
        couponRecord
          ? {
              type: couponRecord.type,
              value: Number(couponRecord.value),
              minOrderAmount: Number(couponRecord.minOrderAmount),
              maxDiscount: couponRecord.maxDiscount ? Number(couponRecord.maxDiscount) : null,
            }
          : null,
      );

      if (couponRecord) {
        await tx.coupon.update({ where: { id: couponRecord.id }, data: { usedCount: { increment: 1 } } });
      }

      const whatsappOptIn = Boolean(input.whatsappOptIn || user.whatsappOptIn);
      const whatsappPhone = input.whatsappPhone || shippingAddress.phone || user.phone || null;

      if (input.whatsappOptIn && !user.whatsappOptIn) {
        await tx.user.update({
          where: { id: userId },
          data: { whatsappOptIn: true, whatsappOptInAt: new Date(), phone: whatsappPhone ?? user.phone },
        });
      }

      const order = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId,
          couponId: couponRecord?.id ?? null,
          couponCodeSnapshot: couponRecord?.code ?? null,
          status: OrderStatus.pending_payment,
          currency: 'INR',
          subtotal: totals.subtotal,
          discountTotal: totals.discountTotal,
          shippingTotal: totals.shippingTotal,
          taxTotal: totals.taxTotal,
          grandTotal: totals.grandTotal,
          shippingAddressSnapshot: shippingAddress as unknown as Prisma.InputJsonValue,
          billingAddressSnapshot: (billingAddress ?? shippingAddress) as unknown as Prisma.InputJsonValue,
          customerEmailSnapshot: user.email,
          whatsappPhoneSnapshot: whatsappPhone,
          whatsappOptInSnapshot: whatsappOptIn,
          notes: input.notes,
          items: { create: orderItemsInput },
        },
        include: { items: true },
      });

      if (!input.buyNow) {
        await tx.cartItem.deleteMany({ where: { cartId: cart!.id } });
      }
      return order;
    });

    const providerOrder = await paymentProvider.createOrder({
      amountInr: Number(createdOrder.grandTotal),
      currency: createdOrder.currency,
      receipt: createdOrder.orderNumber,
    });

    await prisma.payment.create({
      data: {
        orderId: createdOrder.id,
        provider: providerOrder.provider,
        providerOrderId: providerOrder.providerOrderId,
        amount: createdOrder.grandTotal,
        currency: createdOrder.currency,
      },
    });

    return { order: createdOrder, payment: providerOrder };
  },
};
