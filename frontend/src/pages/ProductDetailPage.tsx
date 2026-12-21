import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../api/client';
import { Product } from '../types';
import { formatINR } from '../utils/format';
import { useCart } from '../store/CartContext';
import { useAuth } from '../store/AuthContext';
import { ProductCard } from '../components/ProductCard';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart, addToCart, updateQuantity, removeItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!slug) return;
    apiClient.get(`/products/${slug}`).then((r) => {
      setProduct(r.data.data.product);
      setRelated(r.data.data.related || []);
      setSelectedImage(0);
    });
  }, [slug]);

  const cartItem = cart?.items.find((item) => item.productId === product?.id);

  useEffect(() => {
    if (cartItem) setQty(cartItem.quantity);
    else if (product) setQty(1);
  }, [cartItem?.id, cartItem?.quantity, product?.id]);

  if (!product) {
    return <div className="py-20 text-center text-slate-500">Loading product...</div>;
  }

  async function handleQuantityChange(nextQty: number) {
    if (!cartItem) {
      setQty(nextQty === 0 ? 1 : nextQty);
      return;
    }
    if (nextQty === 0) {
      await removeItem(cartItem.id);
      setQty(1);
      setMessage('Removed from cart');
      return;
    }
    await updateQuantity(cartItem.id, nextQty);
    setQty(nextQty);
  }

  const isInCart = Boolean(cartItem);

  async function handleAdd(buyNow = false) {
    if (!user) {
      navigate('/login');
      return;
    }
    if (buyNow) {
      navigate('/checkout', {
        state: {
          buyNow: {
            product,
            quantity: qty,
          },
        },
      });
      return;
    }
    try {
      await addToCart(product!.id, qty);
      if (buyNow) navigate('/checkout');
      else setMessage('Added to cart!');
    } catch (err: any) {
      setMessage(err?.response?.data?.error?.message || 'Could not add item');
    }
  }

  const activeImg = product.images?.[selectedImage]?.url;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            {activeImg && <img src={activeImg} alt={product.name} className="h-full w-full object-cover" />}
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 flex gap-3">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(i)}
                  className={`h-16 w-16 overflow-hidden rounded-lg border-2 ${i === selectedImage ? 'border-brand-700' : 'border-transparent'}`}
                >
                  <img src={img.url} alt={img.altText || product.name} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-700">{product.category?.name}</span>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">{product.name}</h1>
          <p className="mt-1 text-xs text-slate-500">SKU: {product.sku}</p>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-2xl font-extrabold text-slate-900">{formatINR(product.price)}</span>
            {product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price) && (
              <span className="text-base text-slate-400 line-through">{formatINR(product.compareAtPrice)}</span>
            )}
          </div>

          <p className="mt-2 text-sm font-medium">
            {product.stockQuantity > 0 ? (
              <span className="text-emerald-700">In Stock ({product.stockQuantity} available)</span>
            ) : (
              <span className="text-rose-600">Out of Stock</span>
            )}
          </p>

          <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-slate-700">{product.description}</p>

          <div className="mt-6 flex items-center gap-4">
            <label className="text-sm font-medium text-slate-700">Qty:</label>
            <select
              value={qty}
              onChange={(e) => handleQuantityChange(Number(e.target.value))}
              className="input-field w-24"
              disabled={product.stockQuantity === 0}
            >
              {Array.from({ length: product.stockQuantity + 1 }, (_, quantity) => (
                <option key={quantity} value={quantity}>
                  {quantity === 0 ? '0 - Remove' : quantity}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              disabled={product.stockQuantity === 0 || isInCart}
              onClick={() => handleAdd(false)}
              className="btn-primary flex-1 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isInCart ? 'Added to Cart' : 'Add to Cart'}
            </button>
            <button disabled={product.stockQuantity === 0} onClick={() => handleAdd(true)} className="btn-secondary flex-1">
              Buy Now
            </button>
          </div>
          {message && <p className="mt-3 text-sm font-medium text-brand-700">{message}</p>}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-xl font-bold text-slate-900">Related Products</h2>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
