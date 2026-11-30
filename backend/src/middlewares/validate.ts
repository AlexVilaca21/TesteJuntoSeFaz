import { ClassConstructor, plainToInstance } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';
import { NextFunction, Request, Response } from 'express';
import { AppError } from 'shared/http/app-error';

function formatValidationErrors(errors: ValidationError[]): string {
  const details = errors.flatMap((error) =>
    Object.values(error.constraints ?? {}),
  );

  return details.length
    ? `Confira os filtros: ${details.join('. ')}.`
    : 'Confira os dados enviados. Alguns valores estão inválidos.';
}

type ValidateSource = 'body' | 'query' | 'params';

export function validateDto<T extends object>(
  DtoClass: ClassConstructor<T>,
  source: ValidateSource = 'body',
) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const raw =
      source === 'query'
        ? req.query
        : source === 'params'
          ? req.params
          : req.body;

    const instance = plainToInstance(DtoClass, raw, {
      enableImplicitConversion: false,
    });
    const errors = await validate(instance, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (errors.length) {
      next(new AppError(400, formatValidationErrors(errors)));
      return;
    }

    // Express 5 expõe query/params como getter; não dá para atribuir direto.
    if (source === 'query') {
      Object.defineProperty(req, 'query', {
        value: instance,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    } else if (source === 'params') {
      Object.defineProperty(req, 'params', {
        value: instance,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    } else {
      req.body = instance;
    }

    next();
  };
}