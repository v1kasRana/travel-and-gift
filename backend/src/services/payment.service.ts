import Razorpay from 'razorpay';
import { OrderStatus, PaymentStatus, Prisma } from '@prisma/client';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/error.middleware.js';
import { hmacSha256Hex, timingSafeCompareHex } from '../utils/crypto.js';
import { notificationService } from './notification.service.js';

export interface ProviderOrderResponse {
  provider: string;
  providerOrderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
}

export interface PaymentProvider {
  createOrder(params: { amountInr: number; currency: string; receipt: string }): Promise<ProviderOrderResponse>;
  verifyCheckoutSignature(params: { providerOrderId: string; providerPaymentId: string; signature: string }): boolean;
  verifyWebhookSignature(rawBody: Buffer | string, signature: string): boolean;
}

export class RazorpayProvider implements PaymentProvider {
  private client: Razorpay;

  constructor() {
    this.client = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }

  async createOrder(params: { amountInr: number; currency: string; receipt: string }): Promise<ProviderOrderResponse> {
    const amountPaise = Math.round(params.amountInr * 100);
    if (
      env.NODE_ENV === 'test' ||
      env.RAZORPAY_KEY_ID.includes('placeholder') ||
      env.RAZORPAY_KEY_ID.includes('CHANGE_ME')
    ) {
      return {
        provider: 'razorpay',
        providerOrderId: `order_test_${params.receipt}`,
        amountPaise,
        currency: params.currency,
        keyId: env.RAZORPAY_KEY_ID,
      };
    }

    const rzpOrder = await this.client.orders.create({
      amount: amountPaise,
      currency: params.currency,
      receipt: params.receipt,
    });

    return {
      provider: 'razorpay',
      providerOrderId: rzpOrder.id,
      amountPaise,
      currency: params.currency,
      keyId: env.RAZORPAY_KEY_ID,
    };
  }

  verifyCheckoutSignature(params: { providerOrderId: string; providerPaymentId: string; signature: string }): boolean {
    const expected = hmacSha256Hex(
      env.RAZORPAY_KEY_SECRET,
      `${params.providerOrderId}|${params.providerPaymentId}`,
    );
    return timingSafeCompareHex(expected, params.signature);
  }

  verifyWebhookSignature(rawBody: Buffer | string, signature: string): boolean {
    const expected = hmacSha256Hex(env.RAZORPAY_WEBHOOK_SECRET, rawBody);
    return timingSafeCompareHex(expected, signature);
  }
}

export const paymentProvider: PaymentProvider = new RazorpayProvider();

export const paymentService = {
  async verifyClientPayment(
    userId: string,
    input: { orderId: string; providerOrderId: string; providerPaymentId: string; providerSignature: string },
  ) {
    const payment = await prisma.payment.findFirst({
      where: {
        orderId: input.orderId,
        providerOrderId: input.providerOrderId,
        order: { userId },
      },
      include: { order: true },
    });

    if (!payment) {
      throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Matching payment record not found');
    }

    if (payment.status === PaymentStatus.captured) {
      return { order: payment.order, payment, alreadyVerified: true };
    }

    const isValid = paymentProvider.verifyCheckoutSignature({
      providerOrderId: input.providerOrderId,
      providerPaymentId: input.providerPaymentId,
      signature: input.providerSignature,
    });

    if (!isValid) {
      throw new AppError(400, 'INVALID_PAYMENT_SIGNATURE', 'Payment signature verification failed');
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          providerPaymentId: input.providerPaymentId,
          status: PaymentStatus.captured,
          verifiedAt: new Date(),
        },
      });
      const updatedOrder = await tx.order.update({
        where: { id: payment.orderId },
        data: { status: OrderStatus.paid },
      });
      return { payment: updatedPayment, order: updatedOrder };
    });

    await notificationService.enqueueOrderConfirmed(result.order.id);
    return { ...result, alreadyVerified: false };
  },

  async handleRazorpayWebhook(rawBody: Buffer, signature: string | undefined, eventIdHeader: string | undefined) {
    if (!signature || !paymentProvider.verifyWebhookSignature(rawBody, signature)) {
      throw new AppError(400, 'INVALID_WEBHOOK_SIGNATURE', 'Webhook signature verification failed');
    }

    const body = JSON.parse(rawBody.toString('utf8')) as {
      event: string;
      payload?: { payment?: { entity?: { id?: string; order_id?: string; method?: string; error_description?: string } } };
    };

    const eventType = body.event;
    const entity = body.payload?.payment?.entity;
    const eventId = eventIdHeader || `${eventType}:${entity?.id ?? 'unknown'}`;

    // Idempotency check
    const existingEvent = await prisma.paymentEvent.findUnique({
      where: { provider_eventId: { provider: 'razorpay', eventId } },
    });
    if (existingEvent) {
      return { idempotentDuplicate: true, eventId };
    }

    const payment = entity?.order_id
      ? await prisma.payment.findUnique({ where: { providerOrderId: entity.order_id } })
      : null;

    await prisma.$transaction(async (tx) => {
      await tx.paymentEvent.create({
        data: {
          paymentId: payment?.id ?? null,
          provider: 'razorpay',
          eventId,
          eventType,
          payload: body as unknown as Prisma.InputJsonValue,
        },
      });

      if (!payment) return;

      if (eventType === 'payment.captured' && payment.status !== PaymentStatus.captured) {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            providerPaymentId: entity?.id ?? payment.providerPaymentId,
            method: entity?.method ?? payment.method,
            status: PaymentStatus.captured,
            verifiedAt: new Date(),
          },
        });
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: OrderStatus.paid },
        });
      } else if (eventType === 'payment.failed' && payment.status !== PaymentStatus.captured) {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            providerPaymentId: entity?.id ?? payment.providerPaymentId,
            status: PaymentStatus.failed,
            failureReason: entity?.error_description ?? 'Payment failed',
          },
        });
      } else if (eventType === 'refund.processed') {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.refunded },
        });
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: OrderStatus.refunded },
        });
      }
    });

    if (eventType === 'payment.captured' && payment) {
      await notificationService.enqueueOrderConfirmed(payment.orderId);
    }

    return { idempotentDuplicate: false, eventId };
  },
};
