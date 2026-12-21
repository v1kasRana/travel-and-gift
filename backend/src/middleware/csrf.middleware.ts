import { NextFunction, Request, Response } from 'express';
import { AppError } from './error.middleware.js';
import { timingSafeCompareHex } from '../utils/crypto.js';

/**
 * Double-submit CSRF guard for cookie-authenticated endpoints (e.g., /auth/refresh, /auth/logout).
 */
export function verifyCsrfToken(req: Request, _res: Response, next: NextFunction) {
  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.headers['x-csrf-token'];

  if (typeof cookieToken !== 'string' || typeof headerToken !== 'string' || !cookieToken || !headerToken) {
    return next(new AppError(403, 'CSRF_INVALID', 'Missing or invalid CSRF token'));
  }

  if (!timingSafeCompareHex(cookieToken, headerToken)) {
    return next(new AppError(403, 'CSRF_INVALID', 'CSRF token mismatch'));
  }

  return next();
}
