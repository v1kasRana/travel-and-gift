import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';

export const productRepository = {
  findMany(params: {
    where: Prisma.ProductWhereInput;
    orderBy: Prisma.ProductOrderByWithRelationInput;
    skip: number;
    take: number;
  }) {
    return Promise.all([
      prisma.product.findMany({
        where: params.where,
        orderBy: params.orderBy,
        skip: params.skip,
        take: params.take,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        },
      }),
      prisma.product.count({ where: params.where }),
    ]);
  },
  findBySlugOrId(slugOrId: string) {
    return prisma.product.findFirst({
      where: {
        deletedAt: null,
        OR: [{ id: slugOrId }, { slug: slugOrId }],
      },
      include: {
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
      },
    });
  },
};
