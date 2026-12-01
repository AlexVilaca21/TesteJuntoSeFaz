import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from '@/lib/auth/schemas';

describe('auth schemas', () => {
  it('aceita login válido', () => {
    const parsed = loginSchema.safeParse({
      email: 'cliente@lugarcerto.dev',
      password: 'senha123',
    });
    expect(parsed.success).toBe(true);
  });

  it('rejeita e-mail inválido', () => {
    const parsed = loginSchema.safeParse({
      email: 'nao-email',
      password: 'senha123',
    });
    expect(parsed.success).toBe(false);
  });

  it('exige senha com letra e número no cadastro', () => {
    const bad = registerSchema.safeParse({
      name: 'Ana',
      email: 'ana@lugarcerto.dev',
      password: 'abcdefgh',
      confirmPassword: 'abcdefgh',
    });
    expect(bad.success).toBe(false);

    const ok = registerSchema.safeParse({
      name: 'Ana',
      email: 'ana@lugarcerto.dev',
      password: 'senha123',
      confirmPassword: 'senha123',
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.role).toBe('CLIENT');
    }

    const organizer = registerSchema.safeParse({
      name: 'Org',
      email: 'org@lugarcerto.dev',
      password: 'senha123',
      confirmPassword: 'senha123',
      role: 'ORGANIZER',
    });
    expect(organizer.success).toBe(true);
    if (organizer.success) {
      expect(organizer.data.role).toBe('ORGANIZER');
    }
  });

  it('exige confirmação de senha igual', () => {
    const parsed = registerSchema.safeParse({
      name: 'Ana',
      email: 'ana@lugarcerto.dev',
      password: 'senha123',
      confirmPassword: 'outra123',
    });
    expect(parsed.success).toBe(false);
  });
});
