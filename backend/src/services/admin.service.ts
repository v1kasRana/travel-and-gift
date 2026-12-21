import { NotificationChannel, OrderStatus, PaymentStatus, ShipmentStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/error.middleware.js';
import { canTransitionOrderStatus } from '../utils/statusTransitions.js';
import { auditRepository } from '../repositories/audit.repository.js';
import { notificationService } from './notification.service.js';

export const adminService = {
  async getDashboardSummary() {
    const [totalOrders, paidRevenueAgg, totalCustomers, totalProducts, lowStockProducts, recentOrders] =
      await Promise.all([
        prisma.order.count(),
        prisma.payment.aggregate({
          where: { status: PaymentStatus.captured },
          _sum: { amount: true },
        }),
        prisma.user.count(),
        prisma.product.count({ where: { deletedAt: null } }),
        prisma.product.findMany({
          where: { deletedAt: null, isActive: true, stockQuantity: { lte: 5 } },
          select: { id: true, name: true, sku: true, stockQuantity: true, lowStockThresh: true },
          orderBy: { stockQuantity: 'asc' },
          take: 10,
        }),
        prisma.order.findMany({
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: { id: true, orderNumber: true, status: true, grandTotal: true, createdAt: true, customerEmailSnapshot: true },
        }),
      ]);

    return {
      totalOrders,
      totalRevenue: Number(paidRevenueAgg._sum.amount ?? 0).toFixed(2),
      totalCustomers,
      totalProducts,
      lowStockProducts,
      recentOrders,
    };
  },

  async updateOrderStatus(orderId: string, nextStatus: OrderStatus, actorId: string, ipAddress?: string, note?: string) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');

    if (!canTransitionOrderStatus(order.status, nextStatus)) {
      throw new AppError(400, 'INVALID_STATUS_TRANSITION', `Cannot change order from ${order.status} to ${nextStatus}`);
    }

    const updated = await prisma.order.update({ where: { id: orderId }, data: { status: nextStatus } });

    await auditRepository.record({
      actorId,
      action: 'ORDER_STATUS_UPDATED',
      entityType: 'Order',
      entityId: orderId,
      metadata: { from: order.status, to: nextStatus, note },
      ipAddress,
    });

    await notificationService.enqueue({
      orderId: order.id,
      channel: NotificationChannel.email,
      recipient: order.customerEmailSnapshot,
      templateName: 'order_status_update',
      idempotencyKey: `order:${order.id}:status:${nextStatus}:${Date.now()}`,
      payload: { orderNumber: order.orderNumber, orderStatus: nextStatus },
    });

    return updated;
  },

  async upsertShipment(
    orderId: string,
    input: { courierName: string; trackingNumber: string; trackingUrl?: string; status: ShipmentStatus },
    actorId: string,
    ipAddress?: string,
  ) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');

    const existing = await prisma.shipment.findFirst({ where: { orderId } });
    const now = new Date();
    const shipment = existing
      ? await prisma.shipment.update({
          where: { id: existing.id },
          data: {
            ...input,
            dispatchedAt: input.status === ShipmentStatus.dispatched ? now : existing.dispatchedAt,
            deliveredAt: input.status === ShipmentStatus.delivered ? now : existing.deliveredAt,
          },
        })
      : await prisma.shipment.create({
          data: {
            orderId,
            ...input,
            dispatchedAt: input.status === ShipmentStatus.dispatched ? now : null,
            deliveredAt: input.status === ShipmentStatus.delivered ? now : null,
          },
        });

    await auditRepository.record({
      actorId,
      action: 'SHIPMENT_UPDATED',
      entityType: 'Shipment',
      entityId: shipment.id,
      metadata: { orderId, courierName: input.courierName, trackingNumber: input.trackingNumber, status: input.status },
      ipAddress,
    });

    return shipment;
  },
};
