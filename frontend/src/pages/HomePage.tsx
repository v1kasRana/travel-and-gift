import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { Category, Product } from '../types';
import { ProductCard } from '../components/ProductCard';

export const HomePage: React.FC = () => {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    apiClient.get('/products?featured=true&limit=8').then((r) => setFeatured(r.data.data.items)).catch(() => {});
    apiClient.get('/categories').then((r) => setCategories(r.data.data)).catch(() => {});
  }, []);

  return (
    <div>
      <section className="bg-gradient-to-br from-brand-900 via-brand-800 to-teal-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-24">
          <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            Curated Travel &amp; Gifting
          </span>
          <h1 className="mt-4 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            Gear up for every journey. Gift memories that last.
          </h1>
          <p className="mt-4 max-w-xl text-base text-teal-100">
            Explore cabin-ready backpacks, RFID leather passport wallets, and handcrafted travel gift boxes delivered across India.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/products" className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-brand-900 shadow hover:bg-teal-50">
              Shop All Products
            </Link>
            <Link to="/products?category=curated-gifts" className="rounded-lg border border-white/30 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10">
              Explore Gift Boxes
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Shop by Category</h2>
          <Link to="/products" className="text-sm font-semibold text-brand-700 hover:underline">View all</Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.slice(0, 6).map((cat) => (
            <Link
              key={cat.id}
              to={`/products?category=${cat.slug}`}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-brand-600 hover:shadow"
            >
              <h3 className="text-lg font-bold text-slate-900">{cat.name}</h3>
              {cat.description && <p className="mt-1 text-sm text-slate-600 line-clamp-2">{cat.description}</p>}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Featured &amp; Best Sellers</h2>
          <Link to="/products?sort=popular" className="text-sm font-semibold text-brand-700 hover:underline">Explore more</Link>
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
};
