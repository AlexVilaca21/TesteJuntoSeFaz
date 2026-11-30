import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearOrganizerDraft,
  loadOrganizerDraft,
  saveOrganizerDraft,
} from '@/lib/organizer/draft-cache';

describe('organizer draft cache', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('persiste e restaura rascunho', () => {
    saveOrganizerDraft({
      showCreate: true,
      keyword: 'pitbull',
      custom: {
        name: 'Show Teste',
        description: '',
        startDate: '2026-10-01',
        startTime: '20:00',
        venueName: 'Arena',
        venueCity: 'SP',
        venueStateCode: 'SP',
        unitPrice: '120',
        capacity: '48',
      },
      draft: null,
    });

    const loaded = loadOrganizerDraft();
    expect(loaded?.showCreate).toBe(true);
    expect(loaded?.custom.name).toBe('Show Teste');
    expect(loaded?.keyword).toBe('pitbull');
  });

  it('limpa rascunho', () => {
    saveOrganizerDraft({
      showCreate: true,
      keyword: '',
      custom: {
        name: 'X',
        description: '',
        startDate: '',
        startTime: '',
        venueName: '',
        venueCity: '',
        venueStateCode: '',
        unitPrice: '80',
        capacity: '48',
      },
      draft: null,
    });
    clearOrganizerDraft();
    expect(loadOrganizerDraft()).toBeNull();
  });
});
