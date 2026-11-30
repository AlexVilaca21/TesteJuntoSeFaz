import 'reflect-metadata';
import { join } from 'path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from 'config/env';
import { setupSwagger } from 'docs/swagger';
import { errorHandler } from 'middlewares/error-handler';
import { apiRateLimiter } from 'middlewares/rate-limit';
import { AppError } from 'shared/http/app-error';
import { apiRouter } from 'routes/index';

function isAllowedOrigin(origin: string): boolean {
  const extra = env.frontendOrigin;

  try {
    const { hostname } = new URL(origin);
    return (
      hostname === 'localhost' ||
      hostname.endsWith('.onrender.com') ||
      origin === extra
    );
  } catch {
    return false;
  }
}

export function createApp(): express.Application {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'validator.swagger.io'],
        },
      },
    }),
  );

  app.use(express.json({ limit: '32kb' }));

  app.use(
    cors({
      origin(origin, callback) {
        callback(null, !origin || isAllowedOrigin(origin));
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Webhook-Secret'],
    }),
  );

  app.use('/uploads', express.static(join(process.cwd(), 'uploads')));

  setupSwagger(app);

  app.use('/api', apiRateLimiter, apiRouter);

  app.use((_req, _res, next) => {
    next(new AppError(404, 'Não encontramos o que você procurou.'));
  });

  app.use(errorHandler);

  return app;
}
