import React, { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { ShoppingBag, User as UserIcon, Search, ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '../store/AuthContext';
import { useCart } from '../store/CartContext';

export const MainLayout: React.FC = () => {
  const { user, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}`);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-brand-800">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-sm font-extrabold text-white">
              TG
            </span>
            TravelAndGift
          </Link>

          <form onSubmit={handleSearch} className="hidden flex-1 max-w-md md:flex">
            <div className="relative w-full">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search luggage, passport wallets, gift hampers..."
                aria-label="Search products"
                className="input-field pr-10"
              />
              <button type="submit" aria-label="Submit search" className="absolute right-2.5 top-2.5 text-slate-400 hover:text-brand-700">
                <Search className="h-4 w-4" />
              </button>
            </div>
          </form>

          <nav className="flex items-center gap-4 text-sm font-medium text-slate-700">
            <Link to="/products" className="hover:text-brand-700">Shop</Link>
            {isAdmin && (
              <Link to="/admin" className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2.5 py-1 text-brand-800 hover:bg-brand-100">
                <ShieldCheck className="h-4 w-4" /> Admin
              </Link>
            )}
            <Link to="/cart" className="relative inline-flex items-center hover:text-brand-700" aria-label="Shopping cart">
              <ShoppingBag className="h-5 w-5" />
              {itemCount > 0 && (
                <span className="absolute -right-2 -top-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-700 px-1 text-xs font-bold text-white">
                  {itemCount}
                </span>
              )}
            </Link>
            {user ? (
              <div className="flex items-center gap-3">
                <Link to="/account" className="inline-flex items-center gap-1 hover:text-brand-700">
                  <UserIcon className="h-5 w-5" />
                  <span className="hidden sm:inline">{user.fullName.split(' ')[0]}</span>
                </Link>
                <button onClick={logout} title="Log out" className="text-slate-500 hover:text-rose-600">
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link to="/login" className="btn-primary py-1.5 px-3 text-xs">Sign In</Link>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-slate-200 bg-slate-900 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
          <div>
            <h4 className="text-base font-bold text-white">TravelAndGift</h4>
            <p className="mt-2 text-sm text-slate-400">
              Thoughtful travel essentials and curated gift hampers built for modern journeys.
            </p>
          </div>
          <div>
            <h5 className="text-sm font-semibold text-white">Company</h5>
            <ul className="mt-2 space-y-1.5 text-sm">
              <li><Link to="/about" className="hover:text-white">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact Us</Link></li>
              <li><Link to="/faqs" className="hover:text-white">FAQs</Link></li>
            </ul>
          </div>
          <div>
            <h5 className="text-sm font-semibold text-white">Policies</h5>
            <ul className="mt-2 space-y-1.5 text-sm">
              <li><Link to="/shipping-policy" className="hover:text-white">Shipping Policy</Link></li>
              <li><Link to="/return-policy" className="hover:text-white">Return &amp; Refund Policy</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white">Terms &amp; Conditions</Link></li>
            </ul>
          </div>
          <div>
            <h5 className="text-sm font-semibold text-white">Secure Payments</h5>
            <p className="mt-2 text-sm text-slate-400">
              Protected by Razorpay Checkout with server-side signature verification and instant Email &amp; WhatsApp updates.
            </p>
          </div>
        </div>
        <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} TravelAndGift. All rights reserved.
        </div>
      </footer>
    </div>
  );
};
