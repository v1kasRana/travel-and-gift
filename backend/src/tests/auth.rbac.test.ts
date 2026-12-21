import { describe, it, expect } from 'vitest';
import { OrderStatus } from '@prisma/client';
import { canTransitionOrderStatus } from '../utils/statusTransitions.js';
import { hashPassword, verifyPassword } from '../utils/crypto.js';

describe('Security & Order State Machine', () => {
  it('hashes and verifies passwords without storing plaintext', async () => {
    const hash = await hashPassword('TravelGift@2026');
    expect(hash).not.toBe('TravelGift@2026');
    expect(await verifyPassword('TravelGift@2026', hash)).toBe(true);
    expect(await verifyPassword('WrongPass123', hash)).toBe(false);
  });

  it('enforces valid order status transitions', () => {
    expect(canTransitionOrderStatus(OrderStatus.pending_payment, OrderStatus.paid)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.paid, OrderStatus.processing)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.cancelled, OrderStatus.shipped)).toBe(false);
    expect(canTransitionOrderStatus(OrderStatus.delivered, OrderStatus.pending_payment)).toBe(false);
  });
});
