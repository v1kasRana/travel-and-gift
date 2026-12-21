import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { productRepository } from '../repositories/product.repository.js';
import { auditRepository } from '../repositories/audit.repository.js';
import { getImageStorageProvider } from '../services/imageStorage.service.js';
import { AppError } from '../middleware/error.middleware.js';
import { getStringParam } from '../utils/request.js';

export const catalogController = {
  async listCategories(_req: Request, res: Response, next: NextFunction) {
    try {
      const categories = await prisma.category.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: { children: { where: { isActive: true } }, _count: { select: { products: true } } },
      });
      res.json({ success: true, data: categories });
    } catch (err) {
      next(err);
    }
  },

  async createCategory(req: Request, res: Response, next: NextFunction) {
    try {
      const category = await prisma.category.create({ data: req.body });
      await auditRepository.record({
        actorId: req.user?.id,
        action: 'CATEGORY_CREATED',
        entityType: 'Category',
        entityId: category.id,
        metadata: { name: category.name, slug: category.slug },
        ipAddress: req.ip,
      });
      res.status(201).json({ success: true, data: category });
    } catch (err) {
      next(err);
    }
  },

  async updateCategory(req: Request, res: Response, next: NextFunction) {
    try {
      const category = await prisma.category.update({ where: { id: getStringParam(req, 'id') }, data: req.body });
      res.json({ success: true, data: category });
    } catch (err) {
      next(err);
    }
  },

  async deleteCategory(req: Request, res: Response, next: NextFunction) {
    try {
      await prisma.category.update({ where: { id: getStringParam(req, 'id') }, data: { isActive: false } });
      res.json({ success: true, data: { deactivated: true } });
    } catch (err) {
      next(err);
    }
  },

  async listProducts(req: Request, res: Response, next: NextFunction) {
    try {
      const { search, category, minPrice, maxPrice, inStock, featured, sort, page, limit } = req.query as unknown as {
        search?: string;
        category?: string;
        minPrice?: number;
        maxPrice?: number;
        inStock?: string;
        featured?: string;
        sort: 'newest' | 'price_asc' | 'price_desc' | 'popular';
        page: number;
        limit: number;
      };

      const where: Prisma.ProductWhereInput = {
        isActive: true,
        deletedAt: null,
        ...(search ? { OR: [{ name: { contains: search } }, { description: { contains: search } }, { sku: { contains: search } }] } : {}),
        ...(category ? { category: { OR: [{ slug: category }, { id: category }] } } : {}),
        ...(minPrice !== undefined || maxPrice !== undefined
          ? { price: { ...(minPrice !== undefined ? { gte: minPrice } : {}), ...(maxPrice !== undefined ? { lte: maxPrice } : {}) } }
          : {}),
        ...(inStock === 'true' ? { stockQuantity: { gt: 0 } } : {}),
        ...(featured === 'true' ? { isFeatured: true } : {}),
      };

      const orderByMap: Record<string, Prisma.ProductOrderByWithRelationInput> = {
        newest: { createdAt: 'desc' },
        price_asc: { price: 'asc' },
        price_desc: { price: 'desc' },
        popular: { salesCount: 'desc' },
      };

      const [items, total] = await productRepository.findMany({
        where,
        orderBy: orderByMap[sort] ?? { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      });

      res.json({
        success: true,
        data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
      });
    } catch (err) {
      next(err);
    }
  },

  async getProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await productRepository.findBySlugOrId(getStringParam(req, 'slugOrId'));
      if (!product || !product.isActive) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');

      const related = await prisma.product.findMany({
        where: { categoryId: product.categoryId, id: { not: product.id }, isActive: true, deletedAt: null },
        take: 4,
        include: { images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 } },
      });

      res.json({ success: true, data: { product, related } });
    } catch (err) {
      next(err);
    }
  },

  async createProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await prisma.product.create({ data: req.body });
      await auditRepository.record({
        actorId: req.user?.id,
        action: 'PRODUCT_CREATED',
        entityType: 'Product',
        entityId: product.id,
        metadata: { sku: product.sku, name: product.name, price: product.price.toString() },
        ipAddress: req.ip,
      });
      res.status(201).json({ success: true, data: product });
    } catch (err) {
      next(err);
    }
  },

  async updateProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await prisma.product.update({ where: { id: getStringParam(req, 'id') }, data: req.body });
      await auditRepository.record({
        actorId: req.user?.id,
        action: 'PRODUCT_UPDATED',
        entityType: 'Product',
        entityId: product.id,
        metadata: req.body,
        ipAddress: req.ip,
      });
      res.json({ success: true, data: product });
    } catch (err) {
      next(err);
    }
  },

  async softDeleteProduct(req: Request, res: Response, next: NextFunction) {
    try {
      await prisma.product.update({ where: { id: getStringParam(req, 'id') }, data: { isActive: false, deletedAt: new Date() } });
      await auditRepository.record({
        actorId: req.user?.id,
        action: 'PRODUCT_DELETED',
        entityType: 'Product',
        entityId: getStringParam(req, 'id'),
        ipAddress: req.ip,
      });
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  },

  async uploadProductImage(req: Request, res: Response, next: NextFunction) {
    try {
      const file = req.file;
      if (!file) throw new AppError(400, 'NO_FILE', 'Image file is required');
      const product = await prisma.product.findUnique({ where: { id: getStringParam(req, 'id') } });
      if (!product) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');

      const storage = getImageStorageProvider();
      const uploaded = await storage.uploadImage(file, `products/${product.slug}`);
      const existingCount = await prisma.productImage.count({ where: { productId: product.id } });

      const image = await prisma.productImage.create({
        data: {
          productId: product.id,
          url: uploaded.url,
          storageKey: uploaded.storageKey,
          altText: req.body.altText || product.name,
          sortOrder: existingCount,
          isPrimary: existingCount === 0,
        },
      });
      res.status(201).json({ success: true, data: image });
    } catch (err) {
      next(err);
    }
  },
};
