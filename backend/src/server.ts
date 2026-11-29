import 'reflect-metadata';
import { env } from 'config/env';
import { connectPrisma } from 'modules/prisma/prisma';
import { createApp } from './app';

async function bootstrap(): Promise<void> {
  await connectPrisma();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`API listening on port ${env.port}`);
  });
}

void bootstrap();