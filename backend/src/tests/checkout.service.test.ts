import { describe, it, expect } from 'vitest';
import { CouponType } from '@prisma/client';
import { computeCheckoutTotals } from '../services/checkout.service.js';

describe('computeCheckoutTotals (server-side pricing & coupons)', () => {
  it('computes subtotal, free shipping over INR 999, 12% GST, and grand total', () => {
    const totals = computeCheckoutTotals([{ unitPrice: 1500, quantity: 2 }]);
    expect(totals.subtotal).toBe(3000);
    expect(totals.discountTotal).toBe(0);
    expect(totals.shippingTotal).toBe(0);
    expect(totals.taxTotal).toBe(360);
    expect(totals.grandTotal).toBe(3360);
  });

  it('applies percentage coupon with maxDiscount cap and shipping fee when below threshold', () => {
    const totals = computeCheckoutTotals(
      [{ unitPrice: 800, quantity: 1 }],
      { type: CouponType.percentage, value: 20, minOrderAmount: 500, maxDiscount: 100 },
    );
    expect(totals.subtotal).toBe(800);
    expect(totals.discountTotal).toBe(100);
    expect(totals.shippingTotal).toBe(99);
    expect(totals.taxTotal).toBe(84);
    expect(totals.grandTotal).toBe(883);
  });

  it('rejects coupon when minimum order amount is not met', () => {
    expect(() =>
      computeCheckoutTotals(
        [{ unitPrice: 400, quantity: 1 }],
        { type: CouponType.fixed, value: 100, minOrderAmount: 999 },
      ),
    ).toThrow(/Minimum order/);
  });
});
