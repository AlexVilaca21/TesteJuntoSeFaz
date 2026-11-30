import { describe, expect, it } from 'vitest';
import {
  mockAuthResponse,
  mockCatalogEvent,
  mockGateEvent,
  mockMyTicket,
  mockPaymentApproved,
  mockSeating,
  mockSharedTicket,
  mockValidateOk,
} from '@/test/mocks/data';

/**
 * Contrato dos mocks do fluxo feliz:
 * catálogo → assentos → pagamento → ingresso → compartilhamento → portaria.
 */
describe('fluxo mockado (contrato de dados)', () => {
  it('auth devolve bearer', () => {
    expect(mockAuthResponse.tokenType).toBe('Bearer');
    expect(mockAuthResponse.user.role).toBe('CLIENT');
  });

  it('evento publicado tem preço', () => {
    expect(mockCatalogEvent.status).toBe('published');
    expect(mockCatalogEvent.priceRanges[0]?.min).toBeGreaterThan(0);
  });

  it('mapa tem assentos disponíveis e vendidos', () => {
    const statuses = mockSeating.rows.flatMap((row) =>
      row.seats.map((seat) => seat.status),
    );
    expect(statuses).toContain('AVAILABLE');
    expect(statuses).toContain('SOLD');
  });

  it('pagamento aprovado gera ingresso com QR e shareToken', () => {
    expect(mockPaymentApproved.status).toBe('APPROVED');
    expect(mockPaymentApproved.tickets[0]?.qrPayload).toBeTruthy();
    expect(mockPaymentApproved.tickets[0]?.shareToken).toHaveLength(32);
  });

  it('DTO compartilhado não inclui QR/código', () => {
    expect(mockSharedTicket).not.toHaveProperty('qrPayload');
    expect(mockSharedTicket).not.toHaveProperty('qrImage');
    expect(mockSharedTicket).not.toHaveProperty('code');
    expect(mockSharedTicket).not.toHaveProperty('shareToken');
    expect(mockMyTicket.qrPayload).toBeTruthy();
  });

  it('portaria valida e marca usado', () => {
    expect(mockGateEvent.validCount).toBeGreaterThan(0);
    expect(mockValidateOk.result).toBe('VALID');
    expect(mockValidateOk.ticket?.status).toBe('USED');
  });
});
