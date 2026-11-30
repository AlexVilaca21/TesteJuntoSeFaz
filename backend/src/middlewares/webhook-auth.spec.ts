jest.mock('config/env', () => ({
  env: {
    webhookSecret: 'whsec-test',
  },
}));

import { NextFunction, Request, Response } from 'express';
import { AppError } from 'shared/http/app-error';
import { requireWebhookSecret } from './webhook-auth';

function mockReq(headers: Record<string, string | undefined> = {}): Request {
  return {
    header: (name: string) => headers[name.toLowerCase()],
  } as unknown as Request;
}

describe('requireWebhookSecret', () => {
  const res = {} as Response;
  let next: jest.MockedFunction<NextFunction>;

  beforeEach(() => {
    next = jest.fn();
  });

  it('aceita X-Webhook-Secret correto', () => {
    requireWebhookSecret(
      mockReq({ 'x-webhook-secret': 'whsec-test' }),
      res,
      next,
    );
    expect(next).toHaveBeenCalledWith();
  });

  it('aceita Authorization Bearer com o segredo', () => {
    requireWebhookSecret(
      mockReq({ authorization: 'Bearer whsec-test' }),
      res,
      next,
    );
    expect(next).toHaveBeenCalledWith();
  });

  it('rejeita segredo inválido', () => {
    requireWebhookSecret(
      mockReq({ 'x-webhook-secret': 'errado' }),
      res,
      next,
    );
    expect(next).toHaveBeenCalledWith(expect.any(AppError));
    expect((next.mock.calls[0][0] as unknown as AppError).status).toBe(401);
  });

  it('rejeita ausência de segredo', () => {
    requireWebhookSecret(mockReq(), res, next);
    expect(next).toHaveBeenCalledWith(expect.any(AppError));
  });
});
