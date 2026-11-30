import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SharedTicketView } from '@/components/tickets/shared-ticket-view';
import { mockSharedTicket } from '@/test/mocks/data';

vi.mock('@/lib/api/tickets', () => ({
  getSharedTicket: vi.fn(),
}));

import { getSharedTicket } from '@/lib/api/tickets';

describe('SharedTicketView', () => {
  it('mostra dados públicos sem QR', async () => {
    vi.mocked(getSharedTicket).mockResolvedValue(mockSharedTicket);

    render(<SharedTicketView token={'a'.repeat(32)} />);

    await waitFor(() => {
      expect(
        screen.getByText('Abertura LugarCerto — Noite no Galpão'),
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/Titular: Cliente Ana/)).toBeInTheDocument();
    expect(screen.getByText(/Assento A1/)).toBeInTheDocument();
    expect(
      screen.getByText(/não exibe QR nem código de entrada/i),
    ).toBeInTheDocument();
    expect(screen.queryByAltText(/QR/i)).not.toBeInTheDocument();
  });

  it('mostra erro quando API falha', async () => {
    vi.mocked(getSharedTicket).mockRejectedValue(
      new Error('Ingresso não encontrado'),
    );

    render(<SharedTicketView token="invalid" />);

    await waitFor(() => {
      expect(
        screen.getByText(/Não foi possível carregar o ingresso compartilhado/i),
      ).toBeInTheDocument();
    });
  });
});
