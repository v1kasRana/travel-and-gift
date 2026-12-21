export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  whatsappOptIn?: boolean;
  roles: string[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
  children?: Category[];
  _count?: { products: number };
}

export interface ProductImage {
  id: string;
  url: string;
  altText?: string | null;
  isPrimary: boolean;
  sortOrder: number;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  sku: string;
  shortDesc?: string | null;
  description: string;
  price: string;
  compareAtPrice?: string | null;
  stockQuantity: number;
  isFeatured: boolean;
  isActive: boolean;
  category?: { id: string; name: string; slug: string };
  images: ProductImage[];
}

export interface CartTotals {
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  taxTotal: number;
  grandTotal: number;
}

export interface CartItem {
  id: string;
  productId: string;
  quantity: number;
  product: Product;
}

export interface Cart {
  id: string;
  items: CartItem[];
  totals: CartTotals;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface OrderItem {
  id: string;
  productName: string;
  productSku: string;
  productImageUrl?: string | null;
  unitPrice: string;
  quantity: number;
  lineTotal: string;
}

export interface Shipment {
  id: string;
  courierName: string;
  trackingNumber: string;
  trackingUrl?: string | null;
  status: string;
  dispatchedAt?: string | null;
  deliveredAt?: string | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: string;
  currency: string;
  subtotal: string;
  discountTotal: string;
  shippingTotal: string;
  taxTotal: string;
  grandTotal: string;
  customerEmailSnapshot: string;
  shippingAddressSnapshot: Address;
  items: OrderItem[];
  payments?: Array<{ id: string; provider: string; providerPaymentId?: string | null; status: string }>;
  shipments?: Shipment[];
  createdAt: string;
}
