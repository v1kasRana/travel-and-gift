# Security Architecture — TravelAndGift

This codebase implements defense-in-depth aligned with OWASP Top 10:

1. **Authentication & Session Hygiene**
   - Passwords hashed with `bcrypt` (configurable cost factor, default `12`).
   - Short-lived JWT access tokens (`15m`) kept in memory on the frontend.
   - Refresh tokens stored in `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookies and rotated on every `/auth/refresh`.
   - Password reset tokens are cryptographically random (32 bytes), stored only as SHA-256 hashes with a 30-minute expiry, and invalidated immediately upon use.

2. **CSRF Protection**
   - Cookie-authenticated endpoints (`/auth/refresh`, `/auth/logout`) enforce double-submit CSRF header (`x-csrf-token`) matching the non-HttpOnly `csrfToken` cookie, plus strict CORS origin allowlisting.

3. **Authorization & Data Isolation (RBAC + BOLA Prevention)**
   - Every `/admin/*` and catalog mutation route enforces `authenticate` + `requireRole(['admin', 'super_admin'])` on the backend.
   - Customer order and address queries always filter by `userId: req.user.id` so no customer can view or modify another user's records.
   - Role changes require `super_admin` and write an immutable `audit_logs` record.

4. **Server-Side Integrity for Commerce & Payments**
   - Client-submitted prices, discounts, totals, and stock counts are ignored; checkout re-queries live `products` and `coupons` inside a MySQL transaction.
   - Orders are never marked `paid` based on a frontend redirect alone; Razorpay signatures are verified with `crypto.timingSafeEqual` and reconciled via signed, idempotent webhooks (`payment_events`).
   - Card numbers and CVVs never touch TravelAndGift servers.

5. **Input Validation, Rate Limiting & Headers**
   - Zod schemas validate all request bodies, params, and query strings.
   - Prisma parameterized queries prevent SQL injection.
   - `helmet()` configures secure HTTP headers; `express-rate-limit` throttles login, password reset, and checkout endpoints.
   - File uploads enforce MIME type, extension allowlist (`jpeg`, `png`, `webp`), and `5 MB` size cap.
   - Structured logger redacts `password`, `token`, `authorization`, and payment secret fields.
