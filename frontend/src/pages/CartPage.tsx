import React from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useCart } from '../store/CartContext';
import { useAuth } from '../store/AuthContext';
import { formatINR } from '../utils/format';

export const CartPage: React.FC = () => {
  const { user } = useAuth();
  const { cart, updateQuantity, removeItem } = useCart();

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Your Shopping Cart</h1>
        <p className="mt-2 text-slate-600">Please sign in to view and manage your cart.</p>
        <Link to="/login" className="btn-primary mt-6">Sign In</Link>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <Link to="/products" className="btn-primary mt-6">Browse Products</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">Shopping Cart</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {cart.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <Link to={`/products/${item.product.slug}`} className="font-semibold text-slate-900 hover:text-brand-700">
                  {item.product.name}
                </Link>
                <p className="text-sm text-slate-500">{formatINR(item.product.price)} each</p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={0}
                  max={item.product.stockQuantity}
                  value={item.quantity}
                  onChange={(e) => {
                    const nextQty = Math.min(item.product.stockQuantity, Math.max(0, Number(e.target.value)));
                    if (nextQty === 0) removeItem(item.id);
                    else updateQuantity(item.id, nextQty);
                  }}
                  className="input-field w-20"
                />
                <button onClick={() => removeItem(item.id)} aria-label="Remove item" className="text-slate-400 hover:text-rose-600">
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 h-fit">
          <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatINR(cart.totals.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Shipping</dt><dd>{cart.totals.shippingTotal === 0 ? 'Free' : formatINR(cart.totals.shippingTotal)}</dd></div>
            <div className="flex justify-between"><dt>Estimated GST (12%)</dt><dd>{formatINR(cart.totals.taxTotal)}</dd></div>
            <div className="flex justify-between border-t pt-2 text-base font-bold"><dt>Grand Total</dt><dd>{formatINR(cart.totals.grandTotal)}</dd></div>
          </dl>
          <Link to="/checkout" className="btn-primary mt-6 w-full">Proceed to Checkout</Link>
        </div>
      </div>
    </div>
  );
};
