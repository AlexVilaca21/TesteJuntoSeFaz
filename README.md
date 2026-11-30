# LugarCerto

Plataforma de eventos e ingressos: o lugar certo, na hora certa, com pagamento via gateway **Juntos Se Faz** (sandbox).

O organizador monta o cartaz (Ticketmaster ou evento próprio), o cliente escolhe o assento, paga e recebe o QR. Na entrada, a portaria valida uma vez.

## Objetivo

Desafio técnico Full Stack Júnior: API + interface, integração com gateway em ambiente de testes, persistência, validação, autenticação JWT e documentação clara do que é real e do que é simulado.

## Gateway escolhido

**Juntos Se Faz** — [documentação](https://www.juntosefaz.com.br/gateway/docs)

- Base URL: `https://www.juntosefaz.com.br/gateway/api/v1`
- Autenticação: `Authorization: Bearer <JUNTOS_SE_FAZ_TOKEN>`
- Ambiente: **staging/sandbox** (sem dinheiro real)

### O que é integração real com o gateway

- Chamadas HTTP reais a `POST /payments`, `GET /payments/:id`, `POST /payments/:id/approve` e `POST /payments/:id/decline`
- Persistência local do pagamento (`Payment`) com `gatewayPaymentId`, status, `pix_code` (quando houver), referência e payload
- Consulta e atualização via `POST /api/payments/:id/refresh`
- **Webhook inbound** em `POST /api/webhooks/juntosefaz` (header `X-Webhook-Secret`)
- Credenciais só em variáveis de ambiente (nunca no repositório)

### Webhook de pagamento

Endpoint: `POST /api/webhooks/juntosefaz`

```http
X-Webhook-Secret: <WEBHOOK_SECRET>
Content-Type: application/json

{
  "id": "<gatewayPaymentId>",
  "reference": "<reference>",
  "status": "approved"
}
```

Com `approved`, o LugarCerto confirma a reserva, marca assentos e emite ingressos. O sandbox da Juntos Se Faz **não dispara** callback real; no app há `POST /api/payments/:id/simulate-webhook` (JWT cliente) para exercitar o mesmo handler.

### O que é mock / simplificação deliberada (sandbox)

O sandbox da Juntos Se Faz **não persiste** cobranças do lado deles e **não move valor real**. Não há captura de cartão, boleto operacional nem hold/pré-autorização de saldo.

No checkout, o status pode ser **forçado na criação** (`pending` | `approved` | `declined` | `failed`), conforme a documentação do sandbox. Com `pending`, o fluxo segue via webhook (real ou simulado).

| No LugarCerto hoje | Em produção tipicamente |
| --- | --- |
| `status` forçado na criação e/ou webhook simulado | Cliente paga de verdade; status vem do gateway/webhook |
| Pix retorna `pix_code` simulado (não pagável) | QR Pix real com expiração e confirmação |
| Sem hold de valor / captura parcial | Autorização + captura / cancelamento |
| Webhook inbound + simulação no sandbox | Webhook real do provedor |

**Resumo:** a API do gateway é chamada de verdade no staging; o **comportamento financeiro** (aprovar/recusar) é o modelo reduzido do sandbox, com endpoint de webhook pronto para o callback.

## Tecnologias

- **Backend:** Node.js, Express, TypeScript, Prisma, PostgreSQL
- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, React Hook Form + Zod
- **Auth:** JWT Bearer, bcrypt, papéis (`CLIENT`, `ORGANIZER`, `GATE`)
- **Extras:** Ticketmaster Discovery, QR HMAC, SSE do mapa de assentos, Helmet, rate limit

## Banco de dados

PostgreSQL dedicado ao LugarCerto
- banco / usuário / senha locais: `lugarcerto`
- container Docker: `lugarcerto-postgres`
- volume: `lugarcerto_postgres_data`

## Como rodar

Requisitos: Node 20+, Yarn 1, Docker (Postgres local).

### Backend

```bash
cd backend
cp .env.example .env
# Preencha JWT_SECRET, TICKET_QR_SECRET, JUNTOS_SE_FAZ_TOKEN e TICKETMASTER_API_KEY

yarn install
yarn docker:up
yarn prisma:deploy
yarn prisma:seed
yarn start:dev
```

API: `http://localhost:3000/api`  
Swagger: `http://localhost:3000/api/docs` (JSON em `/api/docs.json`)

### Frontend

```bash
cd frontend
cp .env.example .env.local
# NEXT_PUBLIC_API_URL=http://localhost:3000/api

yarn install
yarn dev
```

App: `http://localhost:3001`

Fluxos na UI:
- **Cliente** (`/` → evento → assentos → pagamento → `/meus-ingressos`)
- **Organizador** (`/organizador`) — busca Ticketmaster e publica no cartaz
- **Portaria** (`/portaria`) — valida código/QR uma vez

## Variáveis de ambiente

### Backend (`backend/.env.example`)

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | PostgreSQL do LugarCerto |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | Sessão |
| `TICKET_QR_SECRET` | Assinatura HMAC do QR |
| `JUNTOS_SE_FAZ_API_URL` | Base do gateway (padrão staging) |
| `JUNTOS_SE_FAZ_TOKEN` | Bearer do sandbox |
| `WEBHOOK_SECRET` | Segredo de `POST /api/webhooks/juntosefaz` |
| `TICKETMASTER_API_KEY` | Catálogo Ticketmaster |
| `FRONTEND_ORIGIN` | CORS (ex.: `http://localhost:3001`) |

### Frontend (`frontend/.env.example`)

| Variável | Uso |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base da API (ex.: `http://localhost:3000/api`) |

## Autenticação

1. `POST /api/auth/register` ou `POST /api/users` — cria cliente e devolve JWT  
2. `POST /api/auth/login` — devolve `accessToken`, `tokenType: "Bearer"`, `expiresIn`  
3. Nas rotas protegidas: `Authorization: Bearer <accessToken>`

## Pagamentos (API)

```http
POST /api/payments
Authorization: Bearer <token>
Content-Type: application/json

{
  "eventId": "seed-abertura-lugarcerto",
  "seatIds": ["<uuid>", "..."],
  "method": "pix",
  "status": "approved"
}
```

- `GET /api/payments/me` — histórico local  
- `GET /api/payments/:id` — detalhe  
- `POST /api/payments/:id/refresh` — consulta o gateway e sincroniza  
- `POST /api/payments/:id/approve` | `decline` — ações de sandbox  
- `POST /api/payments/:id/simulate-webhook` — simula callback do gateway  

## Ingressos e compartilhamento

- Dono autenticado: `GET /api/tickets/me` e `GET /api/tickets/:id` incluem `qrPayload` / `qrImage`
- Link público `GET /api/tickets/shared/:token`: **somente dados de exibição** (evento, data, local, assento, titular). **Não** devolve QR assinado, imagem do QR nem código de entrada
- Portaria: `POST /api/tickets/validate` ou `POST /api/gate/validate` (papel `GATE`)

## Contas de seed

Senha: `senha123`

| Papel | E-mail |
| --- | --- |
| Organizador | `organizador@lugarcerto.dev` |
| Cliente | `cliente@lugarcerto.dev` |
| Portaria | `portaria@lugarcerto.dev` |

Evento seed: **Abertura LugarCerto — Noite no Galpão**.

## Testes

```bash
# Backend (Jest + mocks)
cd backend && yarn test

# Frontend (Vitest + mocks)
cd frontend && yarn test
```

**Backend:** auth/JWT, webhook secret, QR HMAC, pagamento (create/webhook/simulate), organizador (list/publish/unpublish), ingressos (share sem QR + validação).

**Frontend:** schemas de auth, session/assentos, draft do organizador, cliente HTTP, formatadores, contrato dos mocks do fluxo e página pública de compartilhamento (sem QR).

## Uso de inteligência artificial

Ferramenta: **Cursor** (agente no editor), como apoio para estruturar módulos Express e Next.js, testes e este README.

O código foi revisado, alinhado às regras do desafio (sandbox, JWT, persistência, front) e validado com `yarn build` / `yarn test`. Decisões de produto (mapa de assentos, papéis, DTO público sem QR, pagamento via sandbox, marca LugarCerto) foram definidas e conferidas manualmente.

## Estrutura

```
backend/                 API Express + Prisma + Postgres
  src/modules/           domínio (auth, events, payments, tickets, organizer, gate…)
  src/routes/            HTTP
  src/docs/              OpenAPI + Swagger UI (/api/docs)
  prisma/                schema, migrations, seed
frontend/                Next.js App Router
  src/app/(site)/        catálogo, evento, assentos, pagamento, ingressos, organizador, portaria
  src/app/(auth)/        login e cadastro
  src/components/        UI e fluxos
  src/lib/api/           cliente HTTP tipado
```
