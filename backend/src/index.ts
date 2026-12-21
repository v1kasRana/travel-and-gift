import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { prisma } from './config/prisma.js';
import { startNotificationWorker, stopNotificationWorker } from './jobs/notification.worker.js';

const app = createApp();
const server = app.listen(env.PORT, () => {
  logger.info(`TravelAndGift API listening on port ${env.PORT}`, { env: env.NODE_ENV });
  startNotificationWorker(5000);
});

async function shutdown(signal: string) {
  logger.info(`Received ${signal}, shutting down gracefully...`);
  stopNotificationWorker();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
