import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { catalogController } from '../controllers/catalog.controller.js';
import { commerceController } from '../controllers/commerce.controller.js';
import { adminController } from '../controllers/admin.controller.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { verifyCsrfToken } from '../middleware/csrf.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { authRateLimiter, checkoutRateLimiter, passwordResetRateLimiter } from '../middleware/rateLimit.middleware.js';
import { imageUpload } from '../middleware/upload.middleware.js';
import {
  addressSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/auth.validator.js';
import {
  createCategorySchema,
  createProductSchema,
  productQuerySchema,
  updateCategorySchema,
  updateProductSchema,
} from '../validators/product.validator.js';
import {
  cartItemSchema,
  checkoutSchema,
  updateCartItemSchema,
  verifyPaymentSchema,
} from '../validators/checkout.validator.js';
import {
  createCouponSchema,
  updateOrderStatusSchema,
  updateUserRolesSchema,
  upsertShipmentSchema,
} from '../validators/admin.validator.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', service: 'TravelAndGift API v1' } });
});

// Auth
apiRouter.post('/auth/register', authRateLimiter, validate(registerSchema), authController.register);
apiRouter.post('/auth/login', authRateLimiter, validate(loginSchema), authController.login);
apiRouter.post('/auth/refresh', verifyCsrfToken, authController.refresh);
apiRouter.post('/auth/logout', verifyCsrfToken, authController.logout);
apiRouter.post('/auth/forgot-password', passwordResetRateLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
apiRouter.post('/auth/reset-password', passwordResetRateLimiter, validate(resetPasswordSchema), authController.resetPassword);

// Users & Addresses
apiRouter.get('/users/me', authenticate, commerceController.getProfile);
apiRouter.patch('/users/me', authenticate, validate(updateProfileSchema), commerceController.updateProfile);
apiRouter.get('/users/addresses', authenticate, commerceController.listAddresses);
apiRouter.post('/users/addresses', authenticate, validate(addressSchema), commerceController.createAddress);
apiRouter.delete('/users/addresses/:id', authenticate, commerceController.deleteAddress);

// Categories
apiRouter.get('/categories', catalogController.listCategories);
apiRouter.post('/categories', authenticate, requireRole('admin', 'super_admin'), validate(createCategorySchema), catalogController.createCategory);
apiRouter.patch('/categories/:id', authenticate, requireRole('admin', 'super_admin'), validate(updateCategorySchema), catalogController.updateCategory);
apiRouter.delete('/categories/:id', authenticate, requireRole('admin', 'super_admin'), catalogController.deleteCategory);

// Products
apiRouter.get('/products', validate(productQuerySchema, 'query'), catalogController.listProducts);
apiRouter.get('/products/:slugOrId', catalogController.getProduct);
apiRouter.post('/products', authenticate, requireRole('admin', 'super_admin'), validate(createProductSchema), catalogController.createProduct);
apiRouter.patch('/products/:id', authenticate, requireRole('admin', 'super_admin'), validate(updateProductSchema), catalogController.updateProduct);
apiRouter.delete('/products/:id', authenticate, requireRole('admin', 'super_admin'), catalogController.softDeleteProduct);
apiRouter.post('/products/:id/images', authenticate, requireRole('admin', 'super_admin'), imageUpload.single('image'), catalogController.uploadProductImage);

// Cart
apiRouter.get('/cart', authenticate, commerceController.getCart);
apiRouter.post('/cart/items', authenticate, validate(cartItemSchema), commerceController.addCartItem);
apiRouter.patch('/cart/items/:itemId', authenticate, validate(updateCartItemSchema), commerceController.updateCartItem);
apiRouter.delete('/cart/items/:itemId', authenticate, commerceController.removeCartItem);

// Checkout & Customer Orders
apiRouter.post('/checkout', authenticate, checkoutRateLimiter, validate(checkoutSchema), commerceController.checkout);
apiRouter.get('/orders', authenticate, commerceController.listMyOrders);
apiRouter.get('/orders/:id', authenticate, commerceController.getMyOrder);

// Payments & Webhooks
apiRouter.post('/payments/verify', authenticate, validate(verifyPaymentSchema), commerceController.verifyPayment);
apiRouter.post('/webhooks/razorpay', commerceController.razorpayWebhook);

// Admin
apiRouter.get('/admin/dashboard', authenticate, requireRole('admin', 'super_admin'), adminController.dashboard);
apiRouter.get('/admin/orders', authenticate, requireRole('admin', 'super_admin'), adminController.listOrders);
apiRouter.patch('/admin/orders/:id/status', authenticate, requireRole('admin', 'super_admin'), validate(updateOrderStatusSchema), adminController.updateOrderStatus);
apiRouter.post('/admin/orders/:id/shipment', authenticate, requireRole('admin', 'super_admin'), validate(upsertShipmentSchema), adminController.upsertShipment);
apiRouter.get('/admin/customers', authenticate, requireRole('admin', 'super_admin'), adminController.listCustomers);
apiRouter.get('/admin/coupons', authenticate, requireRole('admin', 'super_admin'), adminController.listCoupons);
apiRouter.post('/admin/coupons', authenticate, requireRole('admin', 'super_admin'), validate(createCouponSchema), adminController.createCoupon);
apiRouter.get('/admin/audit-logs', authenticate, requireRole('admin', 'super_admin'), adminController.listAuditLogs);
apiRouter.get('/admin/notifications', authenticate, requireRole('admin', 'super_admin'), adminController.listNotifications);
apiRouter.post('/admin/notifications/:id/retry', authenticate, requireRole('admin', 'super_admin'), adminController.retryNotification);
apiRouter.patch('/admin/users/:id/roles', authenticate, requireRole('super_admin'), validate(updateUserRolesSchema), adminController.updateUserRoles);
