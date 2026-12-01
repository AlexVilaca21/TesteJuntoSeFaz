import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearSelectedSeats,
  getSelectedSeats,
  loginPathWithNext,
  homePathForRole,
  resolvePostLoginPath,
  saveSelectedSeats,
} from '@/lib/auth/session';

describe('auth session helpers', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('guarda e lê assentos selecionados', () => {
    saveSelectedSeats('evt-1', ['s1', 's2']);
    expect(getSelectedSeats('evt-1')).toEqual(['s1', 's2']);
    clearSelectedSeats('evt-1');
    expect(getSelectedSeats('evt-1')).toEqual([]);
  });

  it('monta login com next seguro', () => {
    expect(loginPathWithNext('/organizador')).toBe(
      '/login?next=%2Forganizador',
    );
  });

  it('bloqueia open redirect no pós-login', () => {
    expect(resolvePostLoginPath('https://evil.com')).toBe('/');
    expect(resolvePostLoginPath('//evil.com')).toBe('/');
    expect(resolvePostLoginPath('/meus-ingressos')).toBe('/meus-ingressos');
  });

  it('redireciona pelo papel quando não há next', () => {
    expect(homePathForRole('ORGANIZER')).toBe('/organizador');
    expect(homePathForRole('GATE')).toBe('/portaria');
    expect(homePathForRole('CLIENT')).toBe('/');
    expect(resolvePostLoginPath(null, 'ORGANIZER')).toBe('/organizador');
    expect(resolvePostLoginPath(null, 'GATE')).toBe('/portaria');
  });
});
