import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearSelectedSeats,
  getSelectedSeats,
  loginPathWithNext,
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
});
