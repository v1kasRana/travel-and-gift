import { prisma } from '../config/prisma.js';

export const userRepository = {
  findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { roles: { include: { role: true } } },
    });
  },
  findById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      include: { roles: { include: { role: true } } },
    });
  },
  createCustomer(data: { email: string; passwordHash: string; fullName: string; phone?: string; whatsappOptIn?: boolean }) {
    return prisma.$transaction(async (tx) => {
      const customerRole = await tx.role.upsert({
        where: { name: 'customer' },
        update: {},
        create: { name: 'customer', description: 'Standard storefront customer' },
      });
      return tx.user.create({
        data: {
          email: data.email.toLowerCase(),
          passwordHash: data.passwordHash,
          fullName: data.fullName,
          phone: data.phone,
          whatsappOptIn: Boolean(data.whatsappOptIn),
          whatsappOptInAt: data.whatsappOptIn ? new Date() : null,
          roles: { create: [{ roleId: customerRole.id }] },
        },
        include: { roles: { include: { role: true } } },
      });
    });
  },
  updateRefreshTokenHash(userId: string, refreshTokenHash: string | null) {
    return prisma.user.update({ where: { id: userId }, data: { refreshTokenHash } });
  },
  listCustomers(search?: string, page = 1, limit = 20) {
    const where = search
      ? {
          OR: [
            { email: { contains: search } },
            { fullName: { contains: search } },
            { phone: { contains: search } },
          ],
        }
      : {};
    return Promise.all([
      prisma.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          whatsappOptIn: true,
          isActive: true,
          createdAt: true,
          roles: { include: { role: true } },
          _count: { select: { orders: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);
  },
};
