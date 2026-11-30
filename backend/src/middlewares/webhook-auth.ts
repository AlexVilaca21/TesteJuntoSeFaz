import { NextFunction, Request, Response } from 'express';
import { env } from 'config/env';
import { AppError } from 'shared/http/app-error';

/**
 * Autentica webhooks do gateway via header compartilhado.
 * Aceita `X-Webhook-Secret` ou `Authorization: Bearer <secret>`.
 */
export function requireWebhookSecret(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const secret = env.webhookSecret;

  if (!secret) {
    next(
      new AppError(
        503,
        'Webhook indisponível: configure WEBHOOK_SECRET no backend/.env',
      ),
    );
    return;
  }

  const headerSecret = req.header('x-webhook-secret')?.trim();
  const auth = req.header('authorization')?.trim();
  const bearer =
    auth?.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';

  const provided = headerSecret || bearer;

  if (!provided || provided !== secret) {
    next(new AppError(401, 'Segredo do webhook inválido ou ausente'));
    return;
  }

  next();
}
