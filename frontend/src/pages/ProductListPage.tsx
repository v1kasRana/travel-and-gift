import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiClient } from '../api/client';
import { Category, Product } from '../types';
import { ProductCard } from '../components/ProductCard';

export const ProductListPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const search = params.get('search') || '';
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const inStock = params.get('inStock') || '';
  const page = Number(params.get('page')) || 1;

  useEffect(() => {
    apiClient.get('/categories').then((r) => setCategories(r.data.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (category) qs.set('category', category);
    if (sort) qs.set('sort', sort);
    if (inStock) qs.set('inStock', inStock);
    qs.set('page', String(page));
    apiClient
      .get(`/products?${qs.toString()}`)
      .then((r) => {
        setProducts(r.data.data.items);
        setTotalPages(r.data.data.pagination.totalPages || 1);
      })
      .finally(() => setLoading(false));
  }, [search, category, sort, inStock, page]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setParams(next);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">All Products</h1>
          {search && <p className="mt-1 text-sm text-slate-500">Showing results for "{search}"</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select value={category} onChange={(e) => updateParam('category', e.target.value)} className="input-field w-auto">
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>
          <select value={sort} onChange={(e) => updateParam('sort', e.target.value)} className="input-field w-auto">
            <option value="newest">Newest</option>
            <option value="popular">Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={inStock === 'true'}
              onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
            />
            In stock only
          </label>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-500">Loading catalog...</div>
      ) : products.length === 0 ? (
        <div className="py-20 text-center text-slate-500">No products matched your filters.</div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-10 flex justify-center gap-2">
          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
            <button
              key={p}
              onClick={() => updateParam('page', String(p))}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium ${
                p === page ? 'bg-brand-700 text-white' : 'border border-slate-300 bg-white text-slate-700'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
