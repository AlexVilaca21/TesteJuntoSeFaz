jest.mock('config/env', () => ({
  env: {
    jwtSecret: 'test-jwt-secret',
  },
}));

jest.mock('modules/users/users.service', () => ({
  usersService: {
    findById: jest.fn(),
  },
}));

import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { usersService } from 'modules/users/users.service';
import { AppError } from 'shared/http/app-error';
import { authenticate, requireRoles } from './auth';

const mockUsers = usersService as unknown as { findById: jest.Mock };

describe('auth middlewares', () => {
  const res = {} as Response;
  let next: jest.MockedFunction<NextFunction>;

  beforeEach(() => {
    next = jest.fn();
    jest.clearAllMocks();
  });

  describe('authenticate', () => {
    it('exige Bearer token', async () => {
      const req = { headers: {} } as Request;
      await authenticate(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(AppError));
      expect((next.mock.calls[0][0] as unknown as AppError).status).toBe(401);
    });

    it('anexa usuário válido ao request', async () => {
      const token = jwt.sign(
        { sub: 'u1', email: 'a@b.com', role: 'CLIENT' },
        'test-jwt-secret',
      );
      mockUsers.findById.mockResolvedValue({
        id: 'u1',
        name: 'Ana',
        email: 'a@b.com',
        role: Role.CLIENT,
      });

      const req = {
        headers: { authorization: `Bearer ${token}` },
      } as Request;

      await authenticate(req, res, next);

      expect(req.user).toEqual({
        id: 'u1',
        name: 'Ana',
        email: 'a@b.com',
        role: Role.CLIENT,
      });
      expect(next).toHaveBeenCalledWith();
    });

    it('rejeita papel do JWT diferente do banco', async () => {
      const token = jwt.sign(
        { sub: 'u1', email: 'a@b.com', role: 'ORGANIZER' },
        'test-jwt-secret',
      );
      mockUsers.findById.mockResolvedValue({
        id: 'u1',
        name: 'Ana',
        email: 'a@b.com',
        role: Role.CLIENT,
      });

      const req = {
        headers: { authorization: `Bearer ${token}` },
      } as Request;

      await authenticate(req, res, next);
      expect((next.mock.calls[0][0] as unknown as AppError).status).toBe(401);
    });
  });

  describe('requireRoles', () => {
    it('bloqueia papel inadequado com 403', () => {
      const guard = requireRoles(Role.ORGANIZER);
      const req = {
        user: { id: '1', name: 'C', email: 'c@c.com', role: Role.CLIENT },
      } as Request;

      guard(req, res, next);
      expect((next.mock.calls[0][0] as unknown as AppError).status).toBe(403);
    });

    it('permite papel esperado', () => {
      const guard = requireRoles(Role.GATE);
      const req = {
        user: { id: '1', name: 'P', email: 'p@p.com', role: Role.GATE },
      } as Request;

      guard(req, res, next);
      expect(next).toHaveBeenCalledWith();
    });
  });
});
