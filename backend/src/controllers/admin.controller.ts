import { Request, Response, NextFunction } from 'express';
import { NotificationStatus, OrderStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { adminService } from '../services/admin.service.js';
import { orderRepository } from '../repositories/order.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { auditRepository } from '../repositories/audit.repository.js';
import { getStringParam, getStringQuery } from '../utils/request.js';

export const adminController = {
  async dashboard(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await adminService.getDashboardSummary();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
  async listOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page) || 1;
      const status = getStringQuery(req, 'status') as OrderStatus | undefined;
      const search = getStringQuery(req, 'search');
      const [items, total] = await orderRepository.findAdminOrders(status, search, page, 20);
      res.json({ success: true, data: { items, pagination: { page, total } } });
    } catch (err) {
      next(err);
    }
  },
  async updateOrderStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await adminService.updateOrderStatus(
        getStringParam(req, 'id'),
        req.body.status,
        req.user!.id,
        req.ip,
        req.body.note,
      );
      res.json({ success: true, data: order });
    } catch (err) {
      next(err);
    }
  },
  async upsertShipment(req: Request, res: Response, next: NextFunction) {
    try {
      const shipment = await adminService.upsertShipment(getStringParam(req, 'id'), req.body, req.user!.id, req.ip);
      res.json({ success: true, data: shipment });
    } catch (err) {
      next(err);
    }
  },
  async listCustomers(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page) || 1;
      const search = getStringQuery(req, 'search');
      const [items, total] = await userRepository.listCustomers(search, page, 20);
      res.json({ success: true, data: { items, pagination: { page, total } } });
    } catch (err) {
      next(err);
    }
  },
  async listCoupons(_req: Request, res: Response, next: NextFunction) {
    try {
      const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
      res.json({ success: true, data: coupons });
    } catch (err) {
      next(err);
    }
  },
  async createCoupon(req: Request, res: Response, next: NextFunction) {
    try {
      const coupon = await prisma.coupon.create({ data: req.body });
      await auditRepository.record({
        actorId: req.user!.id,
        action: 'COUPON_CREATED',
        entityType: 'Coupon',
        entityId: coupon.id,
        metadata: { code: coupon.code },
        ipAddress: req.ip,
      });
      res.status(201).json({ success: true, data: coupon });
    } catch (err) {
      next(err);
    }
  },
  async listAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page) || 1;
      const [items, total] = await auditRepository.list(page, 30);
      res.json({ success: true, data: { items, pagination: { page, total } } });
    } catch (err) {
      next(err);
    }
  },
  async listNotifications(_req: Request, res: Response, next: NextFunction) {
    try {
      const items = await prisma.notification.findMany({ orderBy: { createdAt: 'desc' }, take: 50 });
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  },
  async retryNotification(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await prisma.notification.update({
        where: { id: getStringParam(req, 'id') },
        data: { status: NotificationStatus.pending, attempts: 0, nextRetryAt: new Date() },
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  },
  async updateUserRoles(req: Request, res: Response, next: NextFunction) {
    try {
      const roleRecords = await prisma.role.findMany({ where: { name: { in: req.body.roles } } });
      await prisma.$transaction([
        prisma.userRole.deleteMany({ where: { userId: getStringParam(req, 'id') } }),
        prisma.userRole.createMany({
          data: roleRecords.map((r) => ({ userId: getStringParam(req, 'id'), roleId: r.id })),
        }),
      ]);
      await auditRepository.record({
        actorId: req.user!.id,
        action: 'USER_ROLES_UPDATED',
        entityType: 'User',
        entityId: getStringParam(req, 'id'),
        metadata: { roles: req.body.roles },
        ipAddress: req.ip,
      });
      res.json({ success: true, data: { userId: getStringParam(req, 'id'), roles: req.body.roles } });
    } catch (err) {
      next(err);
    }
  },
};
