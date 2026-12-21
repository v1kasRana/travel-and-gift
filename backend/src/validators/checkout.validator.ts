import { z } from 'zod';

export const cartItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(50),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(50),
});

export const checkoutSchema = z.object({
  shippingAddressId: z.string().min(1),
  billingAddressId: z.string().optional(),
  couponCode: z.string().max(50).trim().optional(),
  whatsappOptIn: z.boolean().optional().default(false),
  whatsappPhone: z.string().min(7).max(20).optional(),
  notes: z.string().max(500).optional(),
  buyNow: z.object({
    productId: z.string().min(1),
    quantity: z.coerce.number().int().min(1).max(50),
  }).optional(),
});

export const verifyPaymentSchema = z.object({
  orderId: z.string().min(1),
  providerOrderId: z.string().min(1),
  providerPaymentId: z.string().min(1),
  providerSignature: z.string().min(1),
});
