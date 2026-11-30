jest.mock('config/env', () => ({
  env: {
    jwtSecret: 'test-jwt-secret',
    jwtExpiresIn: '1h',
  },
}));

jest.mock('modules/users/users.service', () => ({
  usersService: {
    findByEmail: jest.fn(),
    createClient: jest.fn(),
  },
}));

jest.mock('bcryptjs', () => ({
  compare: jest.fn(),
}));

import * as bcrypt from 'bcryptjs';
import { usersService } from 'modules/users/users.service';
import { AppError } from 'shared/http/app-error';
import { authService } from './auth.service';

const mockUsers = usersService as unknown as {
  findByEmail: jest.Mock;
  createClient: jest.Mock;
};

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('login falha com credenciais inválidas', async () => {
    mockUsers.findByEmail.mockResolvedValue(null);
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    await expect(
      authService.login({
        email: 'a@b.com',
        password: 'senha1234',
      }),
    ).rejects.toMatchObject({ status: 401 });
  });

  it('login devolve JWT e usuário', async () => {
    mockUsers.findByEmail.mockResolvedValue({
      id: 'u1',
      name: 'Ana',
      email: 'ana@lugarcerto.dev',
      role: 'CLIENT',
      passwordHash: 'hash',
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const result = await authService.login({
      email: 'ana@lugarcerto.dev',
      password: 'senha1234',
    });

    expect(result.tokenType).toBe('Bearer');
    expect(result.accessToken).toBeTruthy();
    expect(result.user).toEqual({
      id: 'u1',
      name: 'Ana',
      email: 'ana@lugarcerto.dev',
      role: 'CLIENT',
    });
  });

  it('register cria cliente e devolve sessão', async () => {
    mockUsers.createClient.mockResolvedValue({
      id: 'u2',
      name: 'Bruno',
      email: 'bruno@lugarcerto.dev',
      role: 'CLIENT',
    });

    const result = await authService.register({
      name: 'Bruno',
      email: 'bruno@lugarcerto.dev',
      password: 'senha1234',
    });

    expect(result.user.role).toBe('CLIENT');
    expect(result.accessToken).toBeTruthy();
  });

  it('buildAuthResponse propaga AppError de createClient', async () => {
    mockUsers.createClient.mockRejectedValue(
      new AppError(409, 'E-mail já cadastrado'),
    );

    await expect(
      authService.register({
        name: 'X',
        email: 'x@y.com',
        password: 'senha1234',
      }),
    ).rejects.toMatchObject({ status: 409 });
  });
});
