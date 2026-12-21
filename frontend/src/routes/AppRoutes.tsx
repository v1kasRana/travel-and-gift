import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { HomePage } from '../pages/HomePage';
import { ProductListPage } from '../pages/ProductListPage';
import { ProductDetailPage } from '../pages/ProductDetailPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { LoginPage, RegisterPage, ForgotPasswordPage } from '../pages/AuthPages';
import { AccountPage } from '../pages/AccountPage';
import { InfoPage } from '../pages/InfoPages';
import {
  AdminDashboardPage,
  AdminOrdersPage,
  AdminProductsPage,
  AdminGenericTablePage,
} from '../pages/admin/AdminPages';

export const AppRoutes: React.FC = () => (
  <Routes>
    <Route element={<MainLayout />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/products" element={<ProductListPage />} />
      <Route path="/products/:slug" element={<ProductDetailPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/checkout" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
      <Route path="/account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/about" element={<InfoPage pageKey="about" />} />
      <Route path="/contact" element={<InfoPage pageKey="contact" />} />
      <Route path="/faqs" element={<InfoPage pageKey="faqs" />} />
      <Route path="/shipping-policy" element={<InfoPage pageKey="shipping" />} />
      <Route path="/return-policy" element={<InfoPage pageKey="returns" />} />
      <Route path="/privacy-policy" element={<InfoPage pageKey="privacy" />} />
      <Route path="/terms" element={<InfoPage pageKey="terms" />} />
    </Route>

    <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminLayout /></ProtectedRoute>}>
      <Route index element={<AdminDashboardPage />} />
      <Route path="products" element={<AdminProductsPage />} />
      <Route
        path="categories"
        element={<AdminGenericTablePage title="Categories" endpoint="/categories" columns={[{ key: 'name', label: 'Name' }, { key: 'slug', label: 'Slug' }, { key: 'sortOrder', label: 'Sort' }]} />}
      />
      <Route path="orders" element={<AdminOrdersPage />} />
      <Route
        path="customers"
        element={<AdminGenericTablePage title="Customers" endpoint="/admin/customers" columns={[{ key: 'fullName', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone' }, { key: 'createdAt', label: 'Joined' }]} />}
      />
      <Route
        path="coupons"
        element={<AdminGenericTablePage title="Coupons" endpoint="/admin/coupons" columns={[{ key: 'code', label: 'Code' }, { key: 'type', label: 'Type' }, { key: 'value', label: 'Value' }, { key: 'usedCount', label: 'Used' }]} />}
      />
      <Route
        path="audit-logs"
        element={<AdminGenericTablePage title="Audit Logs" endpoint="/admin/audit-logs" columns={[{ key: 'action', label: 'Action' }, { key: 'entityType', label: 'Entity' }, { key: 'entityId', label: 'ID' }, { key: 'createdAt', label: 'Timestamp' }]} />}
      />
    </Route>
  </Routes>
);
