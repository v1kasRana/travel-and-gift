import { describe, it, expect } from 'vitest';
import { RazorpayProvider } from '../services/payment.service.js';
import { hmacSha256Hex } from '../utils/crypto.js';
import { env } from '../config/env.js';

describe('RazorpayProvider signature verification', () => {
  const provider = new RazorpayProvider();

  it('accepts valid checkout signature and rejects tampered signature', () => {
    const orderId = 'order_test_12345';
    const paymentId = 'pay_test_67890';
    const validSig = hmacSha256Hex(env.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`);

    expect(
      provider.verifyCheckoutSignature({
        providerOrderId: orderId,
        providerPaymentId: paymentId,
        signature: validSig,
      }),
    ).toBe(true);

    expect(
      provider.verifyCheckoutSignature({
        providerOrderId: orderId,
        providerPaymentId: paymentId,
        signature: 'tampered_signature_0000',
      }),
    ).toBe(false);
  });

  it('verifies webhook HMAC signature against raw payload', () => {
    const raw = Buffer.from(JSON.stringify({ event: 'payment.captured' }));
    const validWebhookSig = hmacSha256Hex(env.RAZORPAY_WEBHOOK_SECRET, raw);

    expect(provider.verifyWebhookSignature(raw, validWebhookSig)).toBe(true);
    expect(provider.verifyWebhookSignature(raw, 'invalid_sig')).toBe(false);
  });
});
