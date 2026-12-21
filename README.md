# TravelAndGift — Full-Stack E-Commerce Platform

A production-oriented, full-stack e-commerce platform for curated travel gear and thoughtful gifts, built with **React + TypeScript + Vite + Tailwind CSS**, **Node.js + Express + TypeScript**, **MySQL 8 + Prisma ORM**, **Razorpay** payments, **Nodemailer (SMTP)** email notifications, and official **WhatsApp Business Cloud API** integration.

## Key Architecture Decisions & Defaults
- **Launch Region & Currency**: India-first (`INR`, `₹`), storing all monetary values in MySQL `DECIMAL(12,2)`.
- **Payment Gateway**: Modular `PaymentProvider` interface with **Razorpay** (`test` and `live` modes), server-side order creation, HMAC-SHA256 signature verification, and idempotent signed webhook reconciliation (`payment_events`).
- **Notifications**: Asynchronous database-backed worker (`notifications` table) sending SMTP HTML emails and official Meta WhatsApp Cloud API template messages (with explicit opt-in tracking and retry backoff).
- **Image Storage**: Replaceable `ImageStorageProvider` interface with a temporary server-side GitHub adapter (URLs stored in MySQL `product_images`; never binary blobs, never exposing tokens to the frontend) and a documented migration path to Cloudinary or Amazon S3.
- **Security**: `bcrypt` password hashing, short-lived JWT access tokens + HTTP-only `SameSite=Lax` refresh cookies with token rotation, CSRF origin/token guard, server-side RBAC (`customer`, `admin`, `super_admin`), Zod request validation, Helmet, CORS allowlist, rate limiting, and audit logging.

## Project Structure
```text
TravelAndGift/
├── frontend/          # React 18 + Vite + TypeScript + Tailwind CSS
├── backend/           # Express + TypeScript + Prisma + MySQL 8
│   ├── prisma/        # Normalized schema (18 tables), SQL migration, seed script
│   └── src/           # Layered architecture: routes, controllers, services, repositories, jobs, tests
├── docs/              # Database schema, API docs, security guide, deployment guide
├── docker-compose.yml # Local MySQL 8 container
├── .env.example       # Environment variable placeholders
└── README.md
```

## Quick Start

### 1. Prerequisites
- Node.js 20 LTS (or Node 18+)
- MySQL 8.0+ (or Docker via `docker compose up -d`)

### 2. Environment Setup
```bash
cp .env.example backend/.env
cp .env.example frontend/.env
# Edit backend/.env with your MySQL DATABASE_URL, JWT secrets, Razorpay test keys, SMTP, and WhatsApp keys.
```

### 3. Database Migration & Seed
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy   # or: npx prisma migrate dev
npm run seed
```
> **Note**: `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` must be set in `backend/.env` before running `npm run seed`. No production password is hardcoded in source code.

### 4. Run Development Servers
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend Storefront & Admin (http://localhost:5173)
cd frontend
npm install
npm run dev
```

### 5. Run Tests & Production Builds
```bash
# Backend unit & integration tests
cd backend
npm test
npm run build

# Frontend type-check & production build
cd frontend
npm run build
```

## Documentation
- [Database Schema & ER Diagram](docs/DATABASE_SCHEMA.md)
- [REST API Documentation (`/api/v1`)](docs/API_DOCUMENTATION.md)
- [Security Architecture & OWASP Controls](docs/SECURITY.md)
- [Deployment, Razorpay Live Switch & CDN Migration](docs/DEPLOYMENT.md)
