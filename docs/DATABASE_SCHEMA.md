# Database Schema — TravelAndGift (MySQL 8 + Prisma)

All monetary columns use `DECIMAL(12,2)` (never floating point). All timestamps are stored in UTC (`DATETIME(3)`). Historical orders preserve immutable item and address snapshots so later product or profile edits never corrupt past order records.

## Entity Relationship Overview

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : assigned
    users ||--o{ addresses : owns
    users ||--o| carts : has
    users ||--o{ orders : places
    users ||--o{ password_reset_tokens : requests
    users ||--o{ audit_logs : performs

    categories ||--o{ categories : parent_of
    categories ||--o{ products : contains
    products ||--o{ product_images : has
    products ||--o{ cart_items : in
    products ||--o{ order_items : snapshot_of

    carts ||--o{ cart_items : contains
    orders ||--o{ order_items : includes
    orders ||--o{ payments : settled_by
    orders ||--o{ shipments : fulfilled_by
    orders ||--o{ notifications : triggers
    coupons ||--o{ orders : applied_to
    payments ||--o{ payment_events : receives
```

## Tables (18 Normalized Tables)

| Table | Purpose | Key Constraints & Indexes |
| --- | --- | --- |
| `users` | Customer & admin accounts, WhatsApp opt-in timestamp | Unique `email`, soft-active flag |
| `roles` | Role definitions (`customer`, `admin`, `super_admin`) | Unique `name` |
| `user_roles` | Many-to-many user-to-role mapping | Composite PK `(user_id, role_id)` |
| `addresses` | Saved customer shipping/billing addresses | Indexed `user_id`, default flags |
| `categories` | Hierarchical categories & subcategories (`parent_id`) | Unique `slug`, indexed `parent_id` |
| `products` | SKU, price, compare-at/discount price, stock, soft delete | Unique `sku`, unique `slug`, indexed `category_id`, `is_active` |
| `product_images` | External image URL, alt text, sort order, primary flag | Indexed `product_id` (no binary blobs) |
| `carts` | Persistent customer cart | Unique `user_id` |
| `cart_items` | Line items in cart | Unique `(cart_id, product_id)` |
| `orders` | Order header, totals, JSON address snapshots, status | Unique `order_number`, indexed `user_id`, `status` |
| `order_items` | Immutable snapshot of product name, SKU, unit price, qty | Indexed `order_id` |
| `payments` | Provider, provider order/payment IDs, amount, status | Unique `provider_order_id`, indexed `order_id` |
| `payment_events` | Signed webhook event log for idempotency & audit | Unique `(provider, event_id)` |
| `shipments` | Courier name, tracking number, URL, dispatch/delivery timestamps | Indexed `order_id`, `tracking_number` |
| `coupons` | Promo codes, percentage/fixed discount, validity window, usage limit | Unique `code` |
| `notifications` | Email & WhatsApp job queue, status, retries, provider ref | Unique `idempotency_key`, indexed `(status, next_retry_at)` |
| `password_reset_tokens` | SHA-256 hashed, expiring one-time reset tokens | Unique `token_hash`, indexed `user_id` |
| `audit_logs` | Sensitive admin & system actions with actor and metadata | Indexed `actor_id`, `entity_type`, `created_at` |

## Valid Order Status Transitions
`pending_payment` -> `paid` | `cancelled`
`paid` -> `processing` | `cancelled` | `refunded`
`processing` -> `packed` | `cancelled` | `refunded`
`packed` -> `shipped` | `cancelled`
`shipped` -> `out_for_delivery` | `delivered`
`out_for_delivery` -> `delivered`
`delivered` -> `refunded`
