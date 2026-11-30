import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest } from '@/lib/api/client';

describe('apiRequest', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('retorna JSON em sucesso', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ id: 'pay-1', status: 'APPROVED' }),
      }),
    );

    const data = await apiRequest<{ id: string }>('/payments/me', {
      token: 'mock.jwt.token',
    });

    expect(data.id).toBe('pay-1');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/payments/me'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer mock.jwt.token',
        }),
      }),
    );
  });

  it('lança ApiError em falha', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({
          statusCode: 401,
          code: 'UNAUTHORIZED',
          message: 'Não autenticado',
        }),
      }),
    );

    await expect(apiRequest('/payments/me')).rejects.toBeInstanceOf(ApiError);
  });
});
