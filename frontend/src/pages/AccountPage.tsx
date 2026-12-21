import React, { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { Address, Order } from '../types';
import { useAuth } from '../store/AuthContext';
import { formatDate, formatINR, statusBadgeClass } from '../utils/format';

export const AccountPage: React.FC = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    isDefault: true,
  });

  useEffect(() => {
    apiClient.get('/orders').then((r) => setOrders(r.data.data.items));
    apiClient.get('/users/addresses').then((r) => setAddresses(r.data.data));
  }, []);

  async function addAddress(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiClient.post('/users/addresses', newAddr);
    setAddresses((prev) => [res.data.data, ...prev]);
    setNewAddr({ ...newAddr, line1: '', city: '', state: '', postalCode: '' });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-10">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">My Account</h1>
        <p className="text-sm text-slate-600">{user?.fullName} &bull; {user?.email}</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-bold">Order History &amp; Tracking</h2>
        {orders.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">You have not placed any orders yet.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="rounded-lg border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900">#{order.orderNumber}</span>
                    <span className="ml-3 text-xs text-slate-500">{formatDate(order.createdAt)}</span>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(order.status)}`}>
                    {order.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="mt-2 text-sm text-slate-700">
                  {order.items.map((i) => `${i.productName} × ${i.quantity}`).join(', ')} — <strong>{formatINR(order.grandTotal)}</strong>
                </div>
                {order.shipments?.[0] && (
                  <p className="mt-2 text-xs text-brand-700">
                    Courier: {order.shipments[0].courierName} | Tracking: {order.shipments[0].trackingNumber}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-bold">Saved Delivery Addresses</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {addresses.map((a) => (
            <div key={a.id} className="rounded-lg border p-3 text-sm">
              <p className="font-semibold">{a.fullName} ({a.label})</p>
              <p className="text-slate-600">{a.line1}, {a.city}, {a.state} {a.postalCode}</p>
              <p className="text-slate-500">{a.phone}</p>
            </div>
          ))}
        </div>
        <form onSubmit={addAddress} className="mt-6 grid gap-3 sm:grid-cols-2 max-w-2xl">
          <input required value={newAddr.fullName} onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })} placeholder="Recipient full name" className="input-field" />
          <input required value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} placeholder="Phone" className="input-field" />
          <input required value={newAddr.line1} onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })} placeholder="Address line 1" className="input-field sm:col-span-2" />
          <input required value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} placeholder="City" className="input-field" />
          <input required value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} placeholder="State" className="input-field" />
          <input required value={newAddr.postalCode} onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })} placeholder="PIN / Postal code" className="input-field" />
          <button type="submit" className="btn-primary">Save Address</button>
        </form>
      </section>
    </div>
  );
};
