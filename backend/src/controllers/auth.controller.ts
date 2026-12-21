import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service.js';
import { env } from '../config/env.js';
import { generateSecureToken } from '../utils/crypto.js';
import { AppError } from '../middleware/error.middleware.js';

function setAuthCookies(res: Response, refreshToken: string) {
  const csrfToken = generateSecureToken(24);
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.cookie('csrfToken', csrfToken, {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export const authController = {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.register(req.body);
      setAuthCookies(res, result.refreshToken);
      res.status(201).json({ success: true, data: { user: result.user, accessToken: result.accessToken } });
    } catch (err) {
      next(err);
    }
  },
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.login(req.body);
      setAuthCookies(res, result.refreshToken);
      res.json({ success: true, data: { user: result.user, accessToken: result.accessToken } });
    } catch (err) {
      next(err);
    }
  },
  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.refreshToken;
      if (!token) throw new AppError(401, 'NO_REFRESH_TOKEN', 'Refresh token missing');
      const result = await authService.refresh(token);
      setAuthCookies(res, result.refreshToken);
      res.json({ success: true, data: { user: result.user, accessToken: result.accessToken } });
    } catch (err) {
      next(err);
    }
  },
  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.logout(req.user?.id);
      res.clearCookie('refreshToken', { path: '/api/v1/auth' });
      res.clearCookie('csrfToken', { path: '/' });
      res.json({ success: true, data: { loggedOut: true } });
    } catch (err) {
      next(err);
    }
  },
  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.forgotPassword(req.body.email);
      res.json({ success: true, data: { message: 'If an account exists for that email, a reset link has been sent.' } });
    } catch (err) {
      next(err);
    }
  },
  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.resetPassword(req.body.token, req.body.newPassword);
      res.json({ success: true, data: { message: 'Password updated successfully.' } });
    } catch (err) {
      next(err);
    }
  },
};
