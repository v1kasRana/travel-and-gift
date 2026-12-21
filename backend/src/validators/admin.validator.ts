import { z } from 'zod';
import { CouponType, OrderStatus, ShipmentStatus } from '@prisma/client';

export const updateOrderStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  note: z.string().max(300).optional(),
});

export const upsertShipmentSchema = z.object({
  courierName: z.string().min(2).max(120).trim(),
  trackingNumber: z.string().min(3).max(120).trim(),
  trackingUrl: z.string().url().optional(),
  status: z.nativeEnum(ShipmentStatus).default(ShipmentStatus.dispatched),
});

export const createCouponSchema = z.object({
  code: z.string().min(3).max(50).trim().transform((v) => v.toUpperCase()),
  type: z.nativeEnum(CouponType),
  value: z.coerce.number().positive(),
  minOrderAmount: z.coerce.number().min(0).default(0),
  maxDiscount: z.coerce.number().positive().nullable().optional(),
  usageLimit: z.coerce.number().int().positive().nullable().optional(),
  startsAt: z.coerce.date().nullable().optional(),
  expiresAt: z.coerce.date().nullable().optional(),
  isActive: z.boolean().default(true),
});

export const updateUserRolesSchema = z.object({
  roles: z.array(z.enum(['customer', 'admin', 'super_admin'])).min(1),
});
