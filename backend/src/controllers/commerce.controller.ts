import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma.js';
import { cartService } from '../services/cart.service.js';
import { checkoutService } from '../services/checkout.service.js';
import { paymentService } from '../services/payment.service.js';
import { orderRepository } from '../repositories/order.repository.js';
import { AppError } from '../middleware/error.middleware.js';
import { getStringParam } from '../utils/request.js';

export const commerceController = {
  // User profile & addresses
  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          whatsappOptIn: true,
          whatsappOptInAt: true,
          createdAt: true,
          roles: { include: { role: true } },
        },
      });
      res.json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const data = {
        ...req.body,
        ...(req.body.whatsappOptIn === true ? { whatsappOptInAt: new Date() } : {}),
      };
      const user = await prisma.user.update({
        where: { id: req.user!.id },
        data,
        select: { id: true, email: true, fullName: true, phone: true, whatsappOptIn: true },
      });
      res.json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  },

  async listAddresses(req: Request, res: Response, next: NextFunction) {
    try {
      const addresses = await prisma.address.findMany({
        where: { userId: req.user!.id },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
      });
      res.json({ success: true, data: addresses });
    } catch (err) {
      next(err);
    }
  },

  async createAddress(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.body.isDefault) {
        await prisma.address.updateMany({ where: { userId: req.user!.id }, data: { isDefault: false } });
      }
      const address = await prisma.address.create({ data: { ...req.body, userId: req.user!.id } });
      res.status(201).json({ success: true, data: address });
    } catch (err) {
      next(err);
    }
  },

  async deleteAddress(req: Request, res: Response, next: NextFunction) {
    try {
      const deleted = await prisma.address.deleteMany({ where: { id: getStringParam(req, 'id'), userId: req.user!.id } });
      if (deleted.count === 0) throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Address not found');
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  },

  // Cart
  async getCart(req: Request, res: Response, next: NextFunction) {
    try {
      const cart = await cartService.getOrCreateCart(req.user!.id);
      res.json({ success: true, data: cart });
    } catch (err) {
      next(err);
    }
  },
  async addCartItem(req: Request, res: Response, next: NextFunction) {
    try {
      const cart = await cartService.addItem(req.user!.id, req.body.productId, req.body.quantity);
      res.status(201).json({ success: true, data: cart });
    } catch (err) {
      next(err);
    }
  },
  async updateCartItem(req: Request, res: Response, next: NextFunction) {
    try {
      const cart = await cartService.updateItem(req.user!.id, getStringParam(req, 'itemId'), req.body.quantity);
      res.json({ success: true, data: cart });
    } catch (err) {
      next(err);
    }
  },
  async removeCartItem(req: Request, res: Response, next: NextFunction) {
    try {
      const cart = await cartService.removeItem(req.user!.id, getStringParam(req, 'itemId'));
      res.json({ success: true, data: cart });
    } catch (err) {
      next(err);
    }
  },

  // Checkout & Orders
  async checkout(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await checkoutService.createCheckoutOrder(req.user!.id, req.body);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },
  async listMyOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page) || 1;
      const [items, total] = await orderRepository.findUserOrders(req.user!.id, page, 15);
      res.json({ success: true, data: { items, pagination: { page, total } } });
    } catch (err) {
      next(err);
    }
  },
  async getMyOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await orderRepository.findUserOrderById(getStringParam(req, 'id'), req.user!.id);
      if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
      res.json({ success: true, data: order });
    } catch (err) {
      next(err);
    }
  },

  // Payments & Webhooks
  async verifyPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await paymentService.verifyClientPayment(req.user!.id, req.body);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },
  async razorpayWebhook(req: Request, res: Response, next: NextFunction) {
    try {
      const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body));
      const signature = req.headers['x-razorpay-signature'] as string | undefined;
      const eventId = req.headers['x-razorpay-event-id'] as string | undefined;
      const result = await paymentService.handleRazorpayWebhook(rawBody, signature, eventId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },
};
