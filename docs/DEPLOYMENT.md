# Deployment & Operations Guide — TravelAndGift

## 1. Switching Razorpay from Test Mode to Live Mode
1. Complete Razorpay KYC and activate Live Mode in the Razorpay Dashboard.
2. Generate Live API Keys (`rzp_live_...`) and configure a Live Webhook pointing to `https://api.yourdomain.com/api/v1/webhooks/razorpay` subscribed to `payment.captured`, `payment.failed`, and `refund.processed`.
3. Update your secrets manager / production environment variables:
   - `RAZORPAY_KEY_ID` (backend) and `VITE_RAZORPAY_KEY_ID` (frontend build env)
   - `RAZORPAY_KEY_SECRET` (backend only)
   - `RAZORPAY_WEBHOOK_SECRET` (backend only)
4. Verify with a ₹1 live transaction and confirm `payment_events` records the signed webhook cleanly.

## 2. Migrating Image Storage from GitHub to Cloudinary or Amazon S3
The temporary GitHub adapter (`GitHubImageStorageProvider`) is intended **only for initial development**. Do not use a public GitHub repo as a production CDN.

Because all product logic depends exclusively on the `ImageStorageProvider` interface (`backend/src/services/imageStorage.service.ts`), migrating to production storage requires zero changes to controllers or product tables:
1. Implement `S3ImageStorageProvider` (using `@aws-sdk/client-s3` + CloudFront CDN URL) or `CloudinaryImageStorageProvider` (using `cloudinary` v2) conforming to `ImageStorageProvider`.
2. Register the new provider in `getImageStorageProvider()` when `IMAGE_STORAGE_PROVIDER=s3` or `cloudinary`.
3. Backfill existing `product_images.url` rows via a one-time migration script that copies images from GitHub to S3/Cloudinary and updates the URLs in MySQL.

## 3. Enabling Official WhatsApp Business Cloud API
1. Create a Meta Business App with the WhatsApp product enabled and generate a permanent System User access token.
2. Submit and get approval for the `order_confirmation` template (variables: `{{1}}` orderNumber, `{{2}}` orderTotal, `{{3}}` purchased product names and quantities, `{{4}}` trackingLink).
3. Set `WHATSAPP_ENABLED=true`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, and `WHATSAPP_ORDER_TEMPLATE_NAME` in backend environment variables.
4. Customers receive WhatsApp updates only when they have opted in and supplied a phone number. Email confirmation is queued for every captured order.

## 4. Enabling Order Confirmation Email
Configure a transactional email provider that supports SMTP, then set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` in `backend/.env`. The order-confirmation email and opted-in WhatsApp template are queued after Razorpay payment is verified or a valid `payment.captured` webhook is received. Missing provider configuration is recorded as a failed notification instead of being treated as a successful delivery.

## 5. Production Deployment Checklist
- Enforce HTTPS via reverse proxy (Nginx / Cloudflare / AWS ALB) and set `COOKIE_SECURE=true`, `NODE_ENV=production`.
- Run `npx prisma migrate deploy` as a release step before starting the new backend container.
- Use a managed MySQL 8 instance with automated daily backups and TLS connections.
- Store all secrets in AWS Secrets Manager / GCP Secret Manager / Vault (never `.env` files in Git).
- Run `npm run build` for `frontend/` and deploy `frontend/dist` to a CDN (Cloudflare Pages, Vercel, or S3 + CloudFront).
