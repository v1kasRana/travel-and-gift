import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { Address, Product } from '../types';
import { useCart } from '../store/CartContext';
import { useAuth } from '../store/AuthContext';
import { formatINR } from '../utils/format';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export const CheckoutPage: React.FC = () => {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const buyNowState = location.state as { buyNow?: { product: Product; quantity: number } } | null;
  const buyNow = buyNowState?.buyNow;
  const buyNowSubtotal = buyNow ? Number(buyNow.product.price) * buyNow.quantity : 0;
  const buyNowDiscountedSubtotal = buyNowSubtotal;
  const buyNowShipping = buyNowDiscountedSubtotal >= 999 || buyNowDiscountedSubtotal === 0 ? 0 : 99;
  const buyNowTax = Number((buyNowDiscountedSubtotal * 0.12).toFixed(2));
  const buyNowGrandTotal = Number((buyNowDiscountedSubtotal + buyNowShipping + buyNowTax).toFixed(2));

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [whatsappPhone, setWhatsappPhone] = useState(user?.phone || '');
  const [statusMsg, setStatusMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiClient.get('/users/addresses').then((r) => {
      const list: Address[] = r.data.data;
      setAddresses(list);
      const def = list.find((a) => a.isDefault) || list[0];
      if (def) setSelectedAddressId(def.id);
    });
  }, []);

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAddressId) {
      setStatusMsg('Please add and select a delivery address in your Account first.');
      return;
    }
    setSubmitting(true);
    setStatusMsg('');
    try {
      const res = await apiClient.post('/checkout', {
        shippingAddressId: selectedAddressId,
        couponCode: couponCode.trim() || undefined,
        whatsappOptIn,
        whatsappPhone: whatsappPhone.trim() || undefined,
        buyNow: buyNow ? { productId: buyNow.product.id, quantity: buyNow.quantity } : undefined,
      });

      const { order, payment } = res.data.data;

      if (window.Razorpay && !payment.keyId.includes('placeholder')) {
        const rzp = new window.Razorpay({
          key: payment.keyId,
          amount: payment.amountPaise,
          currency: payment.currency,
          name: 'TravelAndGift',
          description: `Order #${order.orderNumber}`,
          order_id: payment.providerOrderId,
          prefill: { name: user?.fullName, email: user?.email, contact: whatsappPhone },
          handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
            await apiClient.post('/payments/verify', {
              orderId: order.id,
              providerOrderId: response.razorpay_order_id,
              providerPaymentId: response.razorpay_payment_id,
              providerSignature: response.razorpay_signature,
            });
            await refreshCart();
            navigate('/account');
          },
        });
        rzp.open();
      } else {
        setStatusMsg(
          `Order #${order.orderNumber} created (status: pending_payment). Configure Razorpay test keys in .env to launch live checkout modal.`,
        );
        await refreshCart();
      }
    } catch (err: any) {
      setStatusMsg(err?.response?.data?.error?.message || 'Checkout failed. Please review your cart.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">Secure Checkout</h1>
      <form onSubmit={handleCheckout} className="mt-8 space-y-6">
        {buyNow && (
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold">Selected Product</h2>
            <div className="mt-4 flex items-center gap-4">
              {buyNow.product.images?.[0]?.url && (
                <img
                  src={buyNow.product.images[0].url}
                  alt={buyNow.product.name}
                  className="h-20 w-20 rounded-lg border object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">{buyNow.product.name}</p>
                <p className="mt-1 text-sm text-slate-500">Quantity: {buyNow.quantity}</p>
                <p className="mt-1 font-bold text-slate-900">{formatINR(Number(buyNow.product.price) * buyNow.quantity)}</p>
              </div>
            </div>
          </div>
        )}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold">1. Delivery Address</h2>
          {addresses.length === 0 ? (
            <p className="mt-2 text-sm text-amber-700">No saved addresses yet. Add one in your Account page before checkout.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {addresses.map((addr) => (
                <label key={addr.id} className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:border-brand-600">
                  <input
                    type="radio"
                    name="shippingAddress"
                    checked={selectedAddressId === addr.id}
                    onChange={() => setSelectedAddressId(addr.id)}
                    className="mt-1"
                  />
                  <div className="text-sm">
                    <p className="font-semibold">{addr.fullName} ({addr.label}) — {addr.phone}</p>
                    <p className="text-slate-600">{addr.line1}, {addr.city}, {addr.state} {addr.postalCode}</p>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-bold">2. Coupon &amp; Notifications</h2>
          <div>
            <label className="block text-sm font-medium text-slate-700">Promo / Coupon Code</label>
            <input value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="e.g. WELCOME10" className="input-field mt-1 max-w-xs" />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={whatsappOptIn} onChange={(e) => setWhatsappOptIn(e.target.checked)} />
            Send order confirmation &amp; delivery updates on WhatsApp (official Business API)
          </label>
          {whatsappOptIn && (
            <input
              value={whatsappPhone}
              onChange={(e) => setWhatsappPhone(e.target.value)}
              placeholder="+91 9876543210"
              className="input-field max-w-xs"
            />
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Estimated Grand Total (reverified on server)</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {formatINR(buyNow ? buyNowGrandTotal : cart?.totals.grandTotal ?? 0)}
            </p>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary px-8 py-3">
            {submitting ? 'Creating Secure Order...' : 'Pay with Razorpay'}
          </button>
        </div>

        {statusMsg && <div className="rounded-lg bg-brand-50 p-4 text-sm text-brand-900">{statusMsg}</div>}
      </form>
    </div>
  );
};
