import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Package, FolderTree, ShoppingCart, Users, Ticket, FileText, ArrowLeft } from 'lucide-react';

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Coupons', icon: Ticket },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: FileText },
];

export const AdminLayout: React.FC = () => (
  <div className="flex min-h-screen bg-slate-100">
    <aside className="w-64 shrink-0 border-r border-slate-200 bg-slate-900 text-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <span className="text-lg font-bold text-white">TravelAndGift Admin</span>
      </div>
      <nav className="space-y-1 p-3">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive ? 'bg-brand-700 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
        <Link to="/" className="mt-6 flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-slate-800 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to Storefront
        </Link>
      </nav>
    </aside>
    <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
      <Outlet />
    </main>
  </div>
);
