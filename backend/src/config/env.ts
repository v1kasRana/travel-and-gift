import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  APP_URL: z.string().url().default('http://localhost:5173'),
  API_BASE_URL: z.string().url().default('http://localhost:5000/api/v1'),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be at least 16 chars'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 chars'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECURE: z.string().transform((v) => v === 'true').default('false'),
  COOKIE_DOMAIN: z.string().optional(),
  CSRF_SECRET: z.string().min(16).default('dev-csrf-secret-change-in-production'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),

  PAYMENT_PROVIDER: z.enum(['razorpay']).default('razorpay'),
  RAZORPAY_KEY_ID: z.string().default('rzp_test_placeholder'),
  RAZORPAY_KEY_SECRET: z.string().default('placeholder_secret'),
  RAZORPAY_WEBHOOK_SECRET: z.string().default('placeholder_webhook_secret'),

  IMAGE_STORAGE_PROVIDER: z.enum(['github']).default('github'),
  GITHUB_IMAGE_REPO_OWNER: z.string().default(''),
  GITHUB_IMAGE_REPO_NAME: z.string().default(''),
  GITHUB_IMAGE_REPO_BRANCH: z.string().default('main'),
  GITHUB_IMAGE_TOKEN: z.string().default(''),
  MAX_IMAGE_UPLOAD_BYTES: z.coerce.number().int().positive().default(5 * 1024 * 1024),

  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_SECURE: z.string().transform((v) => v === 'true').default('false'),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  EMAIL_FROM: z.string().default('TravelAndGift <noreply@travelandgift.example>'),
  SUPPORT_EMAIL: z.string().default('support@travelandgift.example'),

  WHATSAPP_ENABLED: z.string().transform((v) => v === 'true').default('false'),
  WHATSAPP_API_VERSION: z.string().default('v20.0'),
  WHATSAPP_PHONE_NUMBER_ID: z.string().default(''),
  WHATSAPP_ACCESS_TOKEN: z.string().default(''),
  WHATSAPP_ORDER_TEMPLATE_NAME: z.string().default('order_confirmation'),
  WHATSAPP_TEMPLATE_LANG: z.string().default('en'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success && process.env.NODE_ENV !== 'test') {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.success
  ? parsed.data
  : envSchema.parse({
      DATABASE_URL: 'mysql://test:test@localhost:3306/test',
      JWT_ACCESS_SECRET: 'test-access-secret-key-min-32-chars',
      JWT_REFRESH_SECRET: 'test-refresh-secret-key-min-32-chars',
      ...process.env,
    });
