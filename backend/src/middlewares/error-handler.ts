import { NextFunction, Request, Response } from 'express';
import { AppError } from 'shared/http/app-error';

const STATUS_FALLBACK: Record<number, string> = {
  400: 'Confira os dados enviados. Alguns valores estão inválidos.',
  401: 'Sessão expirada ou não autenticada. Entre novamente.',
  403: 'Você não tem permissão para esta ação.',
  404: 'Não encontramos o que você procurou.',
  409: 'Não foi possível concluir porque há um conflito.',
  429: 'Muitas tentativas agora. Aguarde um instante e tente de novo.',
  500: 'Algo deu errado no servidor. Tente novamente em instantes.',
  502: 'O catálogo externo falhou. Tente novamente em instantes.',
  503: 'O serviço está temporariamente indisponível. Tente novamente.',
};

function statusCodeName(status: number): string {
  const names: Record<number, string> = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    409: 'CONFLICT',
    429: 'TOO_MANY_REQUESTS',
    500: 'INTERNAL_ERROR',
    502: 'BAD_GATEWAY',
    503: 'SERVICE_UNAVAILABLE',
  };

  return names[status] ?? 'ERROR';
}

function asMessage(value: unknown, status: number): string {
  if (typeof value === 'string' && value.trim()) {
    return value;
  }

  if (Array.isArray(value) && value.length) {
    return value.filter((item) => typeof item === 'string').join(' ');
  }

  return STATUS_FALLBACK[status] ?? STATUS_FALLBACK[500];
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.status).json({
      statusCode: err.status,
      code: statusCodeName(err.status),
      message: asMessage(err.message, err.status),
    });
    return;
  }

  console.error(
    err instanceof Error ? err.message : 'Unhandled error',
    err instanceof Error ? err.stack : undefined,
  );

  res.status(500).json({
    statusCode: 500,
    code: 'INTERNAL_ERROR',
    message: STATUS_FALLBACK[500],
  });
}