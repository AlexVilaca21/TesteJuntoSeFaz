jest.mock('config/env', () => ({
  env: {
    ticketQrSecret: 'test-qr-secret-for-specs',
  },
}));

import { qrCodeService } from './qr-code.service';

describe('QrCodeService', () => {
  it('assina e verifica payload válido', () => {
    const code = 'ABC123DEF456';
    const payload = qrCodeService.sign(code);

    expect(payload).toContain('.');
    expect(qrCodeService.verify(payload)).toBe(code);
  });

  it('rejeita payload adulterado', () => {
    const payload = qrCodeService.sign('CODEOK123456');
    const [code, signature] = payload.split('.');
    const tampered = `${code}.${signature.slice(0, -1)}x`;

    expect(qrCodeService.verify(tampered)).toBeNull();
  });

  it('rejeita formato inválido', () => {
    expect(qrCodeService.verify('sem-ponto')).toBeNull();
    expect(qrCodeService.verify('a.b.c')).toBeNull();
  });

  it('gera código e shareToken com tamanho esperado', () => {
    expect(qrCodeService.generateCode()).toHaveLength(12);
    expect(qrCodeService.generateShareToken()).toHaveLength(32);
  });
});
