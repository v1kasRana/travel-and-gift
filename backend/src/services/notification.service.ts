import { NotificationChannel, NotificationStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { emailService, EmailTemplateData } from './email.service.js';
import { whatsappService, WhatsAppOrderPayload } from './whatsapp.service.js';
import { logger } from '../config/logger.js';

export const notificationService = {
  async enqueue(params: {
    orderId?: string;
    channel: NotificationChannel;
    recipient: string;
    templateName: string;
    payload: Prisma.InputJsonValue;
    idempotencyKey: string;
  }) {
    return prisma.notification.upsert({
      where: { idempotencyKey: params.idempotencyKey },
      update: {},
      create: {
        orderId: params.orderId,
        channel: params.channel,
        recipient: params.recipient,
        templateName: params.templateName,
        payload: params.payload,
        idempotencyKey: params.idempotencyKey,
        status: NotificationStatus.pending,
      },
    });
  },

  async enqueueOrderConfirmed(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) return;

    const trackingLink = `${env.APP_URL}/account/orders/${order.id}`;

    await this.enqueue({
      orderId: order.id,
      channel: NotificationChannel.email,
      recipient: order.customerEmailSnapshot,
      templateName: 'order_confirmation',
      idempotencyKey: `order:${order.id}:email:confirmed`,
      payload: {
        orderNumber: order.orderNumber,
        orderTotal: order.grandTotal.toString(),
        paymentStatus: 'Captured',
        items: order.items.map((i) => ({
          productName: i.productName,
          quantity: i.quantity,
          lineTotal: i.lineTotal.toString(),
        })),
      },
    });

    if (order.whatsappOptInSnapshot && order.whatsappPhoneSnapshot) {
      await this.enqueue({
        orderId: order.id,
        channel: NotificationChannel.whatsapp,
        recipient: order.whatsappPhoneSnapshot,
        templateName: 'order_confirmation',
        idempotencyKey: `order:${order.id}:whatsapp:confirmed`,
        payload: {
          orderNumber: order.orderNumber,
          orderTotal: order.grandTotal.toString(),
          itemsSummary: order.items.map((item) => `${item.productName} x${item.quantity}`).join(', '),
          trackingLink,
        },
      });
    }
  },

  async processPendingBatch(batchSize = 10) {
    const dueJobs = await prisma.notification.findMany({
      where: {
        status: NotificationStatus.pending,
        nextRetryAt: { lte: new Date() },
      },
      orderBy: { createdAt: 'asc' },
      take: batchSize,
    });

    for (const job of dueJobs) {
      try {
        let providerMsgId = '';
        if (job.channel === NotificationChannel.email) {
          providerMsgId = await emailService.sendTemplate(
            job.recipient,
            job.templateName,
            job.payload as unknown as EmailTemplateData,
          );
        } else if (job.channel === NotificationChannel.whatsapp) {
          providerMsgId = await whatsappService.sendOrderConfirmation(
            job.recipient,
            job.payload as unknown as WhatsAppOrderPayload,
          );
        }

        await prisma.notification.update({
          where: { id: job.id },
          data: {
            status: NotificationStatus.sent,
            providerMsgId,
            attempts: { increment: 1 },
            sentAt: new Date(),
            lastError: null,
          },
        });
      } catch (err) {
        const nextAttempts = job.attempts + 1;
        const exhausted = nextAttempts >= job.maxAttempts;
        const backoffMs = Math.pow(2, nextAttempts) * 30_000;

        await prisma.notification.update({
          where: { id: job.id },
          data: {
            attempts: nextAttempts,
            status: exhausted ? NotificationStatus.failed : NotificationStatus.pending,
            nextRetryAt: new Date(Date.now() + backoffMs),
            lastError: err instanceof Error ? err.message : String(err),
          },
        });
        logger.warn('Notification dispatch failed', { jobId: job.id, channel: job.channel, nextAttempts });
      }
    }
  },
};
