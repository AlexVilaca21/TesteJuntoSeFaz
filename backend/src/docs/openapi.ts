const bearer = {
  type: 'http' as const,
  scheme: 'bearer',
  bearerFormat: 'JWT',
  description: 'Token obtido em POST /api/auth/login ou /api/auth/register',
};

const webhookSecret = {
  type: 'apiKey' as const,
  in: 'header' as const,
  name: 'X-Webhook-Secret',
  description: 'Segredo configurado em WEBHOOK_SECRET',
};

const errorSchema = {
  type: 'object' as const,
  properties: {
    statusCode: { type: 'integer' },
    code: { type: 'string' },
    message: { type: 'string' },
  },
};

const authResponse = {
  type: 'object' as const,
  properties: {
    accessToken: { type: 'string' },
    tokenType: { type: 'string', example: 'Bearer' },
    expiresIn: { type: 'string', example: '7d' },
    user: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        email: { type: 'string' },
        role: {
          type: 'string',
          enum: ['CLIENT', 'ORGANIZER', 'GATE'],
        },
      },
    },
  },
};

const paymentSchema = {
  type: 'object' as const,
  properties: {
    id: { type: 'string', format: 'uuid' },
    gatewayPaymentId: { type: 'string' },
    reservationId: { type: 'string' },
    status: {
      type: 'string',
      enum: ['PENDING', 'APPROVED', 'DECLINED', 'FAILED'],
    },
    reservationStatus: {
      type: 'string',
      enum: ['PENDING', 'PAID', 'REFUSED'],
    },
    amount: { type: 'number' },
    currency: { type: 'string' },
    method: { type: 'string' },
    reference: { type: 'string' },
    pixCode: { type: 'string', nullable: true },
    eventId: { type: 'string' },
    eventName: { type: 'string' },
    seats: { type: 'array', items: { type: 'object' } },
    tickets: { type: 'array', items: { type: 'object' } },
    message: { type: 'string' },
  },
};

function jsonBody(schema: Record<string, unknown>) {
  return {
    required: true,
    content: { 'application/json': { schema } },
  };
}

function jsonResponse(description: string, schema: Record<string, unknown>) {
  return {
    description,
    content: { 'application/json': { schema } },
  };
}

export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'LugarCerto API',
    version: '1.0.0',
    description: [
      'API de eventos e ingressos com pagamento via gateway **Juntos Se Faz** (sandbox).',
      '',
      '### Papéis JWT',
      '- `CLIENT` — compra, histórico, ingressos',
      '- `ORGANIZER` — cartaz / publicação',
      '- `GATE` — validação na portaria',
      '',
      '### Seed',
      '`cliente@lugarcerto.dev` / `organizador@lugarcerto.dev` / `portaria@lugarcerto.dev` — senha `senha123`',
    ].join('\n'),
  },
  servers: [{ url: '/api', description: 'API local' }],
  tags: [
    { name: 'Health' },
    { name: 'Auth' },
    { name: 'Users' },
    { name: 'Events' },
    { name: 'Venues' },
    { name: 'Attractions' },
    { name: 'Classifications' },
    { name: 'Suggest' },
    { name: 'Payments' },
    { name: 'Reservations' },
    { name: 'Tickets' },
    { name: 'Gate' },
    { name: 'Organizer' },
    { name: 'Webhooks' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: bearer,
      webhookSecret,
    },
    schemas: {
      Error: errorSchema,
      AuthResponse: authResponse,
      Payment: paymentSchema,
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        responses: {
          '200': jsonResponse('OK', {
            type: 'object',
            properties: { status: { type: 'string', example: 'ok' } },
          }),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login',
        requestBody: jsonBody({
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
          },
        }),
        responses: {
          '200': jsonResponse('Sessão', { $ref: '#/components/schemas/AuthResponse' }),
          '401': jsonResponse('Credenciais inválidas', { $ref: '#/components/schemas/Error' }),
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Cadastro + JWT (cliente, organizador ou portaria)',
        requestBody: jsonBody({
          type: 'object',
          required: ['name', 'email', 'password'],
          properties: {
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
            role: {
              type: 'string',
              enum: ['CLIENT', 'ORGANIZER', 'GATE'],
              default: 'CLIENT',
              description: 'Papel da conta (demo/desafio)',
            },
          },
        }),
        responses: {
          '201': jsonResponse('Conta criada', { $ref: '#/components/schemas/AuthResponse' }),
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Usuário autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': jsonResponse('Perfil', { type: 'object' }),
          '401': jsonResponse('Não autenticado', { $ref: '#/components/schemas/Error' }),
        },
      },
    },
    '/users': {
      post: {
        tags: ['Users'],
        summary: 'Criar conta (alias de register)',
        requestBody: jsonBody({
          type: 'object',
          required: ['name', 'email', 'password'],
          properties: {
            name: { type: 'string' },
            email: { type: 'string' },
            password: { type: 'string' },
            role: {
              type: 'string',
              enum: ['CLIENT', 'ORGANIZER', 'GATE'],
              default: 'CLIENT',
            },
          },
        }),
        responses: {
          '201': jsonResponse('Criado', { $ref: '#/components/schemas/AuthResponse' }),
        },
      },
    },
    '/users/me': {
      get: {
        tags: ['Users'],
        summary: 'Meu perfil',
        security: [{ bearerAuth: [] }],
        responses: { '200': jsonResponse('Perfil', { type: 'object' }) },
      },
      patch: {
        tags: ['Users'],
        summary: 'Atualizar perfil',
        security: [{ bearerAuth: [] }],
        requestBody: jsonBody({
          type: 'object',
          properties: {
            name: { type: 'string' },
            email: { type: 'string' },
            password: { type: 'string' },
          },
        }),
        responses: { '200': jsonResponse('Atualizado', { type: 'object' }) },
      },
    },
    '/events': {
      get: {
        tags: ['Events'],
        summary: 'Catálogo (Ticketmaster + cartaz local)',
        parameters: [
          { name: 'keyword', in: 'query', schema: { type: 'string' } },
          { name: 'city', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'size', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { '200': jsonResponse('Lista paginada', { type: 'object' }) },
      },
    },
    '/events/{id}': {
      get: {
        tags: ['Events'],
        summary: 'Detalhe do evento',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': jsonResponse('Evento', { type: 'object' }) },
      },
    },
    '/events/{id}/seating': {
      get: {
        tags: ['Events'],
        summary: 'Mapa de assentos',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': jsonResponse('Assentos', { type: 'object' }) },
      },
    },
    '/events/{id}/seating/stream': {
      get: {
        tags: ['Events'],
        summary: 'SSE do mapa de assentos',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          '200': {
            description: 'text/event-stream',
            content: { 'text/event-stream': { schema: { type: 'string' } } },
          },
        },
      },
    },
    '/events/{id}/images': {
      get: {
        tags: ['Events'],
        summary: 'Imagens do evento',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': jsonResponse('Imagens', { type: 'array', items: { type: 'object' } }) },
      },
    },
    '/venues': {
      get: {
        tags: ['Venues'],
        summary: 'Buscar locais (Ticketmaster)',
        parameters: [
          { name: 'keyword', in: 'query', schema: { type: 'string' } },
          { name: 'city', in: 'query', schema: { type: 'string' } },
        ],
        responses: { '200': jsonResponse('Locais', { type: 'object' }) },
      },
    },
    '/venues/{id}': {
      get: {
        tags: ['Venues'],
        summary: 'Detalhe do local',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': jsonResponse('Local', { type: 'object' }) },
      },
    },
    '/attractions': {
      get: {
        tags: ['Attractions'],
        summary: 'Buscar atrações',
        responses: { '200': jsonResponse('Atrações', { type: 'object' }) },
      },
    },
    '/attractions/{id}': {
      get: {
        tags: ['Attractions'],
        summary: 'Detalhe da atração',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': jsonResponse('Atração', { type: 'object' }) },
      },
    },
    '/classifications': {
      get: {
        tags: ['Classifications'],
        summary: 'Classificações Ticketmaster',
        responses: { '200': jsonResponse('Lista', { type: 'object' }) },
      },
    },
    '/suggest': {
      get: {
        tags: ['Suggest'],
        summary: 'Autocomplete Ticketmaster',
        parameters: [
          { name: 'keyword', in: 'query', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': jsonResponse('Sugestões', { type: 'object' }) },
      },
    },
    '/payments': {
      post: {
        tags: ['Payments'],
        summary: 'Criar pagamento no gateway + reserva local',
        security: [{ bearerAuth: [] }],
        requestBody: jsonBody({
          type: 'object',
          required: ['eventId', 'seatIds'],
          properties: {
            eventId: { type: 'string' },
            seatIds: {
              type: 'array',
              items: { type: 'string', format: 'uuid' },
              minItems: 1,
            },
            method: { type: 'string', enum: ['pix', 'card', 'boleto'] },
            status: {
              type: 'string',
              enum: ['pending', 'approved', 'declined', 'failed'],
              description: 'Status forçado no sandbox',
            },
          },
        }),
        responses: {
          '201': jsonResponse('Pagamento criado', { $ref: '#/components/schemas/Payment' }),
        },
      },
    },
    '/payments/me': {
      get: {
        tags: ['Payments'],
        summary: 'Histórico do cliente',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': jsonResponse('Lista', {
            type: 'array',
            items: { $ref: '#/components/schemas/Payment' },
          }),
        },
      },
    },
    '/payments/{id}': {
      get: {
        tags: ['Payments'],
        summary: 'Detalhe do pagamento',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          '200': jsonResponse('Pagamento', { $ref: '#/components/schemas/Payment' }),
        },
      },
    },
    '/payments/{id}/refresh': {
      post: {
        tags: ['Payments'],
        summary: 'Consulta gateway e sincroniza',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          '200': jsonResponse('Atualizado', { $ref: '#/components/schemas/Payment' }),
        },
      },
    },
    '/payments/{id}/approve': {
      post: {
        tags: ['Payments'],
        summary: 'Aprovar no sandbox do gateway',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          '200': jsonResponse('Aprovado', { $ref: '#/components/schemas/Payment' }),
        },
      },
    },
    '/payments/{id}/decline': {
      post: {
        tags: ['Payments'],
        summary: 'Recusar no sandbox do gateway',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          '200': jsonResponse('Recusado', { $ref: '#/components/schemas/Payment' }),
        },
      },
    },
    '/payments/{id}/simulate-webhook': {
      post: {
        tags: ['Payments'],
        summary: 'Simula webhook inbound (sandbox)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: jsonBody({
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['pending', 'approved', 'declined', 'failed'],
            },
          },
        }),
        responses: {
          '200': jsonResponse('Sincronizado', { $ref: '#/components/schemas/Payment' }),
        },
      },
    },
    '/reservations': {
      post: {
        tags: ['Reservations'],
        summary: 'Atalho de checkout (cria pagamento)',
        security: [{ bearerAuth: [] }],
        requestBody: jsonBody({
          type: 'object',
          required: ['eventId', 'seatIds'],
          properties: {
            eventId: { type: 'string' },
            seatIds: { type: 'array', items: { type: 'string' } },
            method: { type: 'string', enum: ['pix', 'card', 'boleto'] },
            status: {
              type: 'string',
              enum: ['pending', 'approved', 'declined', 'failed'],
            },
          },
        }),
        responses: { '200': jsonResponse('Reserva + pagamento', { type: 'object' }) },
      },
    },
    '/tickets/me': {
      get: {
        tags: ['Tickets'],
        summary: 'Meus ingressos (com QR)',
        security: [{ bearerAuth: [] }],
        responses: { '200': jsonResponse('Lista', { type: 'array', items: { type: 'object' } }) },
      },
    },
    '/tickets/shared/{token}': {
      get: {
        tags: ['Tickets'],
        summary: 'Ingresso compartilhado (sem QR/código)',
        parameters: [
          { name: 'token', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': jsonResponse('DTO público', { type: 'object' }) },
      },
    },
    '/tickets/validate': {
      post: {
        tags: ['Tickets'],
        summary: 'Validar ingresso (papel GATE)',
        security: [{ bearerAuth: [] }],
        requestBody: jsonBody({
          type: 'object',
          properties: {
            qrPayload: { type: 'string' },
            code: { type: 'string' },
            eventId: { type: 'string' },
          },
        }),
        responses: { '200': jsonResponse('Resultado', { type: 'object' }) },
      },
    },
    '/tickets/{id}': {
      get: {
        tags: ['Tickets'],
        summary: 'Detalhe do ingresso',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': jsonResponse('Ingresso', { type: 'object' }) },
      },
    },
    '/tickets/{id}/share': {
      post: {
        tags: ['Tickets'],
        summary: 'Obter/garantir shareToken',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': jsonResponse('Share', { type: 'object' }) },
      },
    },
    '/tickets/{id}/cancel': {
      post: {
        tags: ['Tickets'],
        summary: 'Cancelar ingresso',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': jsonResponse('Cancelado', { type: 'object' }) },
      },
    },
    '/gate/events': {
      get: {
        tags: ['Gate'],
        summary: 'Eventos para a portaria',
        security: [{ bearerAuth: [] }],
        responses: { '200': jsonResponse('Lista', { type: 'array', items: { type: 'object' } }) },
      },
    },
    '/gate/validate': {
      post: {
        tags: ['Gate'],
        summary: 'Validar na portaria',
        security: [{ bearerAuth: [] }],
        requestBody: jsonBody({
          type: 'object',
          properties: {
            qrPayload: { type: 'string' },
            code: { type: 'string' },
            eventId: { type: 'string' },
          },
        }),
        responses: { '200': jsonResponse('Resultado', { type: 'object' }) },
      },
    },
    '/organizer/catalog': {
      get: {
        tags: ['Organizer'],
        summary: 'Buscar Ticketmaster para publicar',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'keyword', in: 'query', schema: { type: 'string' } },
          { name: 'city', in: 'query', schema: { type: 'string' } },
        ],
        responses: { '200': jsonResponse('Catálogo', { type: 'object' }) },
      },
    },
    '/organizer/catalog/{id}': {
      get: {
        tags: ['Organizer'],
        summary: 'Detalhe no catálogo TM',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': jsonResponse('Evento', { type: 'object' }) },
      },
    },
    '/organizer/events': {
      get: {
        tags: ['Organizer'],
        summary: 'Listar cartaz',
        security: [{ bearerAuth: [] }],
        responses: { '200': jsonResponse('Eventos publicados', { type: 'array', items: { type: 'object' } }) },
      },
      post: {
        tags: ['Organizer'],
        summary: 'Publicar evento Ticketmaster',
        security: [{ bearerAuth: [] }],
        requestBody: jsonBody({
          type: 'object',
          required: ['ticketmasterId', 'startDate', 'venueName', 'unitPrice', 'capacity'],
          properties: {
            ticketmasterId: { type: 'string' },
            startDate: { type: 'string', example: '2026-10-01' },
            startTime: { type: 'string', example: '20:00' },
            venueName: { type: 'string' },
            venueCity: { type: 'string' },
            venueStateCode: { type: 'string', example: 'SP' },
            unitPrice: { type: 'number' },
            currency: { type: 'string', example: 'BRL' },
            capacity: { type: 'integer', minimum: 12, maximum: 144 },
          },
        }),
        responses: { '200': jsonResponse('Publicado', { type: 'object' }) },
      },
    },
    '/organizer/events/custom': {
      post: {
        tags: ['Organizer'],
        summary: 'Criar evento próprio (multipart + banner)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['name', 'startDate', 'venueName', 'unitPrice', 'capacity', 'banner'],
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  startDate: { type: 'string' },
                  startTime: { type: 'string' },
                  venueName: { type: 'string' },
                  venueCity: { type: 'string' },
                  venueStateCode: { type: 'string' },
                  unitPrice: { type: 'number' },
                  capacity: { type: 'integer' },
                  banner: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: { '200': jsonResponse('Criado', { type: 'object' }) },
      },
    },
    '/organizer/events/{id}': {
      get: {
        tags: ['Organizer'],
        summary: 'Detalhe do evento no cartaz',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': jsonResponse('Evento', { type: 'object' }) },
      },
      patch: {
        tags: ['Organizer'],
        summary: 'Editar evento do cartaz (multipart opcional)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  startDate: { type: 'string' },
                  startTime: { type: 'string' },
                  venueName: { type: 'string' },
                  venueCity: { type: 'string' },
                  venueStateCode: { type: 'string' },
                  unitPrice: { type: 'number' },
                  capacity: {
                    type: 'integer',
                    description: 'Só se não houver vendas',
                  },
                  banner: { type: 'string', format: 'binary' },
                },
              },
            },
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  startDate: { type: 'string' },
                  startTime: { type: 'string' },
                  venueName: { type: 'string' },
                  venueCity: { type: 'string' },
                  venueStateCode: { type: 'string' },
                  unitPrice: { type: 'number' },
                  capacity: { type: 'integer' },
                },
              },
            },
          },
        },
        responses: { '200': jsonResponse('Atualizado', { type: 'object' }) },
      },
      delete: {
        tags: ['Organizer'],
        summary: 'Remover do cartaz',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          '204': { description: 'Removido' },
          '409': jsonResponse('Há ingressos vendidos', { $ref: '#/components/schemas/Error' }),
        },
      },
    },
    '/webhooks/juntosefaz': {
      post: {
        tags: ['Webhooks'],
        summary: 'Webhook inbound do gateway',
        security: [{ webhookSecret: [] }],
        requestBody: jsonBody({
          type: 'object',
          required: ['status'],
          properties: {
            id: { type: 'string', description: 'gatewayPaymentId' },
            reference: { type: 'string' },
            status: {
              type: 'string',
              enum: ['pending', 'approved', 'declined', 'failed'],
            },
            method: { type: 'string' },
            pix_code: { type: 'string' },
            environment: { type: 'string' },
            simulated: { type: 'boolean' },
          },
        }),
        responses: {
          '200': jsonResponse('Recebido', {
            type: 'object',
            properties: {
              received: { type: 'boolean' },
              paymentId: { type: 'string' },
              status: { type: 'string' },
              reservationStatus: { type: 'string' },
              message: { type: 'string' },
            },
          }),
          '401': jsonResponse('Segredo inválido', { $ref: '#/components/schemas/Error' }),
        },
      },
    },
  },
};
