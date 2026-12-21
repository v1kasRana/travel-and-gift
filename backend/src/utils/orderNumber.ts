import crypto from 'node:crypto';

export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomInt(100000, 999999);
  return `TAG-${y}${m}${d}-${rand}`;
}
