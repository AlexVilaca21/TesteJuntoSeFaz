import { Role } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from 'config/env';
import { AuthUser } from 'modules/auth/types/auth-user';
import { usersService } from 'modules/users/users.service';
import { AppError } from 'shared/http/app-error';

type JwtPayload = {
  sub: string;
  email: string;
  role: AuthUser['role'];
};

/**
 * Exige `Authorization: Bearer <accessToken>` obtido em login/cadastro.
 * O token JWT identifica o usuário e o papel em todas as rotas protegidas.
 */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    next(
      new AppError(
        401,
        'Informe o token JWT no header Authorization: Bearer <token>.',
      ),
    );
    return;
  }

  const token = header.slice('Bearer '.length).trim();

  if (!token) {
    next(
      new AppError(
        401,
        'Informe o token JWT no header Authorization: Bearer <token>.',
      ),
    );
    return;
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret) as JwtPayload;
    const user = await usersService.findById(payload.sub);

    if (!user) {
      next(
        new AppError(401, 'Sessão expirada ou inválida. Entre novamente.'),
      );
      return;
    }

    if (payload.role && payload.role !== user.role) {
      next(
        new AppError(401, 'Sessão expirada ou inválida. Entre novamente.'),
      );
      return;
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    next();
  } catch {
    next(new AppError(401, 'Sessão expirada ou não autenticada. Entre novamente.'));
  }
}

export function requireRoles(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Sessão expirada ou não autenticada. Entre novamente.'));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new AppError(403, 'Você não tem permissão para esta ação.'));
      return;
    }

    next();
  };
}

export const requireClient = requireRoles(Role.CLIENT);
export const requireOrganizer = requireRoles(Role.ORGANIZER);
export const requireGate = requireRoles(Role.GATE);