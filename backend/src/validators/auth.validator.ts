import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email().max(255).transform((v) => v.toLowerCase().trim()),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[a-z]/, 'Password must include a lowercase letter')
    .regex(/[0-9]/, 'Password must include a number'),
  fullName: z.string().min(2).max(150).trim(),
  phone: z.string().min(7).max(20).optional(),
  whatsappOptIn: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(20),
  newPassword: z.string().min(8).max(128),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(150).trim().optional(),
  phone: z.string().min(7).max(20).optional(),
  whatsappOptIn: z.boolean().optional(),
});

export const addressSchema = z.object({
  label: z.string().min(1).max(60).default('Home'),
  fullName: z.string().min(2).max(150).trim(),
  phone: z.string().min(7).max(20).trim(),
  line1: z.string().min(3).max(255).trim(),
  line2: z.string().max(255).trim().optional(),
  city: z.string().min(2).max(100).trim(),
  state: z.string().min(2).max(100).trim(),
  postalCode: z.string().min(4).max(20).trim(),
  country: z.string().min(2).max(100).default('India'),
  isDefault: z.boolean().optional().default(false),
});
