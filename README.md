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
- Credenciais só em variáveis de ambiente (nunca no repositório)

### O que é mock / simplificação deliberada (sandbox)

O sandbox da Juntos Se Faz **não persiste** cobranças do lado deles e **não move valor real**. Não há captura de cartão, boleto operacional nem hold/pré-autorização de saldo.

No checkout, o status pode ser **forçado na criação** (`pending` | `approved` | `declined` | `failed`), conforme a documentação do sandbox. Isso substitui um fluxo completo de “aguardar PIX pago / webhook / captura”.

| No LugarCerto hoje | Em produção tipicamente |
| --- | --- |
| `status: "approved"` / `"declined"` no body (sandbox) | Cliente paga de verdade; status vem do gateway/webhook |
| Pix retorna `pix_code` simulado (não pagável) | QR Pix real com expiração e confirmação |
| Sem hold de valor / captura parcial | Autorização + captura / cancelamento |
| Sem webhook obrigatório | Webhook ou polling confiável do status |

**Resumo:** a API do gateway é chamada de verdade no staging; o **comportamento financeiro** (aprovar/recusar) é o modelo reduzido do sandbox, e isso está documentado de propósito.

## Tecnologias

- **Backend:** Node.js, Express, TypeScript, Prisma, PostgreSQL
- **Auth:** JWT Bearer, bcrypt, papéis (`CLIENT`, `ORGANIZER`, `GATE`)
- **Extras:** Ticketmaster Discovery, QR HMAC, SSE do mapa de assentos, Helmet, rate limit

## Banco de dados

PostgreSQL dedicado ao LugarCerto
- banco / usuário / senha locais: `lugarcerto`
- container Docker: `lugarcerto-postgres`
- volume: `lugarcerto_postgres_data`

## Como rodar (backend)

Requisitos: Node 20+, Yarn 1, Docker (Postgres local).

```bash
cd backend
cp .env.example .env
# Preencha JWT_SECRET, TICKET_QR_SECRET e JUNTOS_SE_FAZ_TOKEN

yarn install
yarn docker:up
yarn prisma:deploy
yarn prisma:seed
yarn start:dev
```

API: `http://localhost:3000/api`

## Variáveis de ambiente

Veja `backend/.env.example`. Principais:

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | PostgreSQL do LugarCerto |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | Sessão |
| `TICKET_QR_SECRET` | Assinatura HMAC do QR |
| `JUNTOS_SE_FAZ_API_URL` | Base do gateway (padrão staging) |
| `JUNTOS_SE_FAZ_TOKEN` | Bearer do sandbox |
| `TICKETMASTER_API_KEY` | Catálogo do organizador (opcional para o seed) |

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
cd backend && yarn test
```

Cobertura focada em utilitários e fluxos críticos de ingresso (compartilhamento público sem vazamento de QR e validação na portaria).

## Uso de inteligência artificial

Ferramenta: **Cursor** (agente no editor), como apoio para estruturar módulos Express, integração com a documentação do gateway, testes e este README.

O código foi revisado, alinhado às regras do desafio (sandbox, JWT, persistência) e validado com `yarn build` / `yarn test`. Decisões de produto (mapa de assentos, papéis, DTO público sem QR, pagamento via sandbox, marca LugarCerto) foram definidas e conferidas manualmente.

## Estrutura

- `backend/` — API Express + Prisma  
- `frontend/` — (próxima etapa)
