import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { userRepository } from '../repositories/user.repository.js';
import { AppError } from '../middleware/error.middleware.js';
import { generateSecureToken, hashPassword, sha256, verifyPassword } from '../utils/crypto.js';
import { notificationService } from './notification.service.js';
import { NotificationChannel } from '@prisma/client';

function signAccessToken(payload: { id: string; email: string; roles: string[] }) {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'] });
}

function signRefreshToken(userId: string) {
  return jwt.sign({ id: userId }, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'] });
}

export const authService = {
  async register(input: { email: string; password: string; fullName: string; phone?: string; whatsappOptIn?: boolean }) {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await userRepository.createCustomer({
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      phone: input.phone,
      whatsappOptIn: input.whatsappOptIn,
    });

    const roles = user.roles.map((ur) => ur.role.name);
    const accessToken = signAccessToken({ id: user.id, email: user.email, roles });
    const refreshToken = signRefreshToken(user.id);
    await userRepository.updateRefreshTokenHash(user.id, sha256(refreshToken));

    return {
      user: { id: user.id, email: user.email, fullName: user.fullName, phone: user.phone, roles },
      accessToken,
      refreshToken,
    };
  },

  async login(input: { email: string; password: string }) {
    const user = await userRepository.findByEmail(input.email);
    if (!user || !user.isActive) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    const roles = user.roles.map((ur) => ur.role.name);
    const accessToken = signAccessToken({ id: user.id, email: user.email, roles });
    const refreshToken = signRefreshToken(user.id);
    await userRepository.updateRefreshTokenHash(user.id, sha256(refreshToken));

    return {
      user: { id: user.id, email: user.email, fullName: user.fullName, phone: user.phone, roles },
      accessToken,
      refreshToken,
    };
  },

  async refresh(refreshToken: string) {
    let decoded: { id: string };
    try {
      decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { id: string };
    } catch {
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Session expired. Please log in again.');
    }

    const user = await userRepository.findById(decoded.id);
    if (!user || !user.isActive || !user.refreshTokenHash || user.refreshTokenHash !== sha256(refreshToken)) {
      throw new AppError(401, 'REFRESH_REVOKED', 'Refresh token is invalid or has been rotated');
    }

    const roles = user.roles.map((ur) => ur.role.name);
    const newAccessToken = signAccessToken({ id: user.id, email: user.email, roles });
    const newRefreshToken = signRefreshToken(user.id);
    await userRepository.updateRefreshTokenHash(user.id, sha256(newRefreshToken));

    return {
      user: { id: user.id, email: user.email, fullName: user.fullName, phone: user.phone, roles },
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  },

  async logout(userId?: string) {
    if (userId) {
      await userRepository.updateRefreshTokenHash(userId, null);
    }
  },

  async forgotPassword(email: string) {
    const user = await userRepository.findByEmail(email);
    if (!user || !user.isActive) return;

    const rawToken = generateSecureToken(32);
    const tokenHash = sha256(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    await notificationService.enqueue({
      channel: NotificationChannel.email,
      recipient: user.email,
      templateName: 'password_reset',
      idempotencyKey: `pwdreset:${tokenHash}`,
      payload: {
        customerName: user.fullName,
        resetUrl: `${env.APP_URL}/reset-password?token=${rawToken}`,
      },
    });
  },

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = sha256(token);
    const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw new AppError(400, 'INVALID_RESET_TOKEN', 'Password reset link is invalid or expired');
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { passwordHash, refreshTokenHash: null } }),
      prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    ]);
  },
};
