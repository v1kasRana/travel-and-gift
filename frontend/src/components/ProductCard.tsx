import React from 'react';
import { Link } from 'react-router-dom';
import { Product } from '../types';
import { formatINR } from '../utils/format';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const img = product.images?.[0]?.url;
  const inStock = product.stockQuantity > 0;

  return (
    <Link
      to={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {img ? (
          <img
            src={img}
            alt={product.images?.[0]?.altText || product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">TravelAndGift</div>
        )}
        {!inStock && (
          <span className="absolute right-2 top-2 rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-semibold text-white">
            Out of stock
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <span className="text-xs font-medium uppercase tracking-wide text-brand-700">
          {product.category?.name ?? 'Collection'}
        </span>
        <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-brand-700">
          {product.name}
        </h3>
        <div className="mt-auto flex items-baseline gap-2 pt-3">
          <span className="text-base font-bold text-slate-900">{formatINR(product.price)}</span>
          {product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price) && (
            <span className="text-xs text-slate-400 line-through">{formatINR(product.compareAtPrice)}</span>
          )}
        </div>
      </div>
    </Link>
  );
};
