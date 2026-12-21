# REST API Documentation (`/api/v1`)

All responses use JSON. Errors follow a consistent envelope:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request payload",
    "details": []
  }
}
```

## Authentication (`/api/v1/auth`)
- `POST /auth/register` — Register customer account (`email`, `password`, `fullName`, optional `phone`, `whatsappOptIn`).
- `POST /auth/login` — Authenticate; returns short-lived JWT `accessToken` + sets HTTP-only `refreshToken` cookie and `csrfToken` cookie.
- `POST /auth/refresh` — Rotate refresh cookie and issue new access token.
- `POST /auth/logout` — Revoke refresh token and clear cookies.
- `POST /auth/forgot-password` — Queue password reset email (always returns generic 200 to prevent account enumeration).
- `POST /auth/reset-password` — Verify expiring token and update password hash.

## User Profile & Addresses (`/api/v1/users`) — Auth Required
- `GET /users/me` — Get current profile and roles.
- `PATCH /users/me` — Update name, phone, and WhatsApp opt-in consent.
- `GET /users/addresses` — List saved addresses for the authenticated user.
- `POST /users/addresses` — Create address.
- `PATCH /users/addresses/:id` — Update owned address.
- `DELETE /users/addresses/:id` — Delete owned address.

## Categories (`/api/v1/categories`)
- `GET /categories` — Public active category tree.
- `POST /categories` — Admin: create category/subcategory.
- `PATCH /categories/:id` — Admin: update category.
- `DELETE /categories/:id` — Admin: deactivate/delete category.

## Products (`/api/v1/products`)
- `GET /products` — Public catalog listing. Query params: `search`, `category`, `minPrice`, `maxPrice`, `inStock`, `featured`, `sort` (`newest|price_asc|price_desc|popular`), `page`, `limit`.
- `GET /products/:slugOrId` — Public product details + images + related products.
- `POST /products` — Admin: create product.
- `PATCH /products/:id` — Admin: update product, pricing, stock, or active status.
- `DELETE /products/:id` — Admin: soft-delete product (`deletedAt`).
- `POST /products/:id/images` — Admin: multipart image upload validated and stored via `ImageStorageProvider`.
- `DELETE /products/:id/images/:imageId` — Admin: remove product image.

## Cart (`/api/v1/cart`) — Auth Required
- `GET /cart` — Retrieve cart with live server-calculated prices, stock flags, and totals.
- `POST /cart/items` — Add product `{ productId, quantity }`.
- `PATCH /cart/items/:itemId` — Update quantity `{ quantity }`.
- `DELETE /cart/items/:itemId` — Remove item.

## Checkout & Orders (`/api/v1/checkout`, `/api/v1/orders`) — Auth Required
- `POST /checkout` — Validates live stock, recalculates prices/coupon/shipping/tax on server, reserves stock transactionally, creates `pending_payment` order + Razorpay order.
  - Sample request:
    ```json
    {
      "shippingAddressId": "addr_123",
      "couponCode": "TRAVEL10",
      "whatsappOptIn": true,
      "whatsappPhone": "+919876543210"
    }
    ```
  - Sample response:
    ```json
    {
      "success": true,
      "data": {
        "order": { "id": "...", "orderNumber": "TAG-20261221-849201", "grandTotal": "2499.00", "status": "pending_payment" },
        "payment": { "provider": "razorpay", "providerOrderId": "order_RzpTest123", "amountPaise": 249900, "currency": "INR", "keyId": "rzp_test_..." }
      }
    }
    ```
- `GET /orders` — Customer order history (strictly scoped to `req.user.id`).
- `GET /orders/:id` — Customer order details, items, payment status, and shipment tracking.

## Payments & Webhooks (`/api/v1/payments`, `/api/v1/webhooks`)
- `POST /payments/verify` — Verifies Razorpay HMAC-SHA256 signature server-side, marks order `paid`, and queues Email + WhatsApp confirmation notifications.
- `POST /webhooks/razorpay` — Raw-body signed webhook endpoint (`x-razorpay-signature`). Idempotently processes `payment.captured`, `payment.failed`, and `refund.processed` via `payment_events`.

## Admin Endpoints (`/api/v1/admin`) — Admin/SuperAdmin RBAC Required
- `GET /admin/dashboard` — KPIs (total orders, paid revenue, customers, products, low-stock items).
- `GET /admin/orders` — Filterable/paginated orders list.
- `PATCH /admin/orders/:id/status` — Validated order status transition + audit log + customer notification.
- `POST /admin/orders/:id/shipment` — Add/update courier name, tracking number, tracking URL.
- `GET /admin/customers` — Searchable customer directory.
- `GET /admin/coupons` / `POST /admin/coupons` / `PATCH /admin/coupons/:id` — Coupon management.
- `GET /admin/audit-logs` — Sensitive admin action trail.
- `GET /admin/notifications` / `POST /admin/notifications/:id/retry` — Inspect and retry failed notifications.
- `PATCH /admin/users/:id/roles` — SuperAdmin-only role management.
