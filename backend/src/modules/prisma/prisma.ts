import { PrismaClient } from '@prisma/client';
import { env } from 'config/env';
import { connectWithRetry } from './connect-with-retry';

export const prisma = new PrismaClient({
  datasources: {
    db: { url: env.databaseUrl },
  },
});

export async function connectPrisma(): Promise<void> {
  try {
    await connectWithRetry(() => prisma.$connect());
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.warn(
      `Postgres ainda não respondeu (${detail}). A API sobe e reconecta na primeira consulta.`,
    );
  }
}