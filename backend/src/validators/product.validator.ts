import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().min(2).max(120).trim(),
  slug: z.string().min(2).max(140).regex(/^[a-z0-9-]+$/),
  description: z.string().max(2000).optional(),
  imageUrl: z.string().url().optional(),
  parentId: z.string().nullable().optional(),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().optional().default(0),
});

export const updateCategorySchema = createCategorySchema.partial();

export const createProductSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(2).max(200).trim(),
  slug: z.string().min(2).max(220).regex(/^[a-z0-9-]+$/),
  sku: z.string().min(2).max(80).trim(),
  shortDesc: z.string().max(400).optional(),
  description: z.string().min(10).max(10000),
  price: z.coerce.number().positive(),
  compareAtPrice: z.coerce.number().positive().nullable().optional(),
  stockQuantity: z.coerce.number().int().min(0),
  lowStockThresh: z.coerce.number().int().min(0).optional().default(5),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const updateProductSchema = createProductSchema.partial();

export const productQuerySchema = z.object({
  search: z.string().max(120).optional(),
  category: z.string().max(140).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().positive().optional(),
  inStock: z.enum(['true', 'false']).optional(),
  featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'popular']).optional().default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(60).optional().default(12),
});
