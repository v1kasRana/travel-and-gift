import { notificationService } from '../services/notification.service.js';
import { logger } from '../config/logger.js';

let timer: NodeJS.Timeout | null = null;

export function startNotificationWorker(intervalMs = 5000) {
  if (timer) return;
  timer = setInterval(() => {
    notificationService.processPendingBatch().catch((err) => {
      logger.error('Notification worker tick error', { error: err instanceof Error ? err.message : String(err) });
    });
  }, intervalMs);
  logger.info('Notification worker started', { intervalMs });
}

export function stopNotificationWorker() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
