import { describe, expect, it } from 'vitest';
import { formatMoney, formatVenueLabel, resolveMediaUrl } from '@/lib/format';

describe('format helpers', () => {
  it('formata dinheiro em BRL', () => {
    expect(formatMoney(180, 'BRL')).toMatch(/R\$\s?180,00/);
  });

  it('monta rótulo de venue', () => {
    expect(
      formatVenueLabel({
        name: 'Galpão',
        city: 'São Paulo',
        stateCode: 'SP',
      }),
    ).toBe('Galpão · São Paulo/SP');
  });

  it('resolve URL relativa do banner', () => {
    expect(resolveMediaUrl('/uploads/banners/a.png')).toBe(
      'http://localhost:3000/uploads/banners/a.png',
    );
  });
});
