import React, { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import { formatDate, formatINR, statusBadgeClass } from '../../utils/format';

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    apiClient.get('/admin/dashboard').then((r) => setData(r.data.data));
  }, []);
  if (!data) return <div className="text-slate-500">Loading dashboard...</div>;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Revenue (Captured)', value: formatINR(data.totalRevenue) },
          { label: 'Total Orders', value: data.totalOrders },
          { label: 'Customers', value: data.totalCustomers },
          { label: 'Active Products', value: data.totalProducts },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium uppercase text-slate-500">{kpi.label}</p>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">Low Stock Alerts (&le; 5 units)</h2>
        {data.lowStockProducts.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">All products have healthy stock levels.</p>
        ) : (
          <ul className="mt-3 divide-y text-sm">
            {data.lowStockProducts.map((p: any) => (
              <li key={p.id} className="flex justify-between py-2">
                <span>{p.name} ({p.sku})</span>
                <span className="font-bold text-rose-600">{p.stockQuantity} left</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export const AdminOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const load = () => apiClient.get('/admin/orders').then((r) => setOrders(r.data.data.items));
  useEffect(() => { load(); }, []);

  async function changeStatus(orderId: string, status: string) {
    await apiClient.patch(`/admin/orders/${orderId}/status`, { status });
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Order Management</h1>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Order #</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Total</th>
              <th className="p-3">Status</th>
              <th className="p-3">Update Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="p-3 font-semibold">{o.orderNumber}</td>
                <td className="p-3">{o.customerEmailSnapshot}</td>
                <td className="p-3">{formatINR(o.grandTotal)}</td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusBadgeClass(o.status)}`}>{o.status}</span>
                </td>
                <td className="p-3">
                  <select
                    defaultValue={o.status}
                    onChange={(e) => changeStatus(o.id, e.target.value)}
                    className="input-field py-1 text-xs w-44"
                  >
                    {['pending_payment', 'paid', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'refunded'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminProductsPage: React.FC = () => {
  const [products, setProducts] = useState<any[]>([]);
  const load = () => apiClient.get('/products?limit=50').then((r) => setProducts(r.data.data.items));
  useEffect(() => { load(); }, []);

  async function softDelete(id: string) {
    if (!window.confirm('Soft-delete this product? It will be hidden from the storefront.')) return;
    await apiClient.delete(`/products/${id}`);
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Products &amp; Inventory</h1>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">SKU</th>
              <th className="p-3">Name</th>
              <th className="p-3">Price</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-mono text-xs">{p.sku}</td>
                <td className="p-3 font-medium">{p.name}</td>
                <td className="p-3">{formatINR(p.price)}</td>
                <td className="p-3">{p.stockQuantity}</td>
                <td className="p-3">
                  <button onClick={() => softDelete(p.id)} className="text-xs font-semibold text-rose-600 hover:underline">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminGenericTablePage: React.FC<{ title: string; endpoint: string; columns: Array<{ key: string; label: string }> }> = ({
  title,
  endpoint,
  columns,
}) => {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => {
    apiClient.get(endpoint).then((r) => {
      const payload = r.data.data;
      setRows(Array.isArray(payload) ? payload : payload.items || []);
    });
  }, [endpoint]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>{columns.map((c) => <th key={c.key} className="p-3">{c.label}</th>)}</tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row, idx) => (
              <tr key={row.id ?? idx}>
                {columns.map((c) => (
                  <td key={c.key} className="p-3">
                    {c.key === 'createdAt' && row[c.key] ? formatDate(row[c.key]) : String(row[c.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
