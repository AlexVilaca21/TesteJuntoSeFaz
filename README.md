# LugarCerto

Plataforma de eventos e ingressos: o lugar certo, na hora certa, com pagamento via gateway **Juntos Se Faz** (sandbox).

O organizador monta o cartaz (Ticketmaster ou evento próprio), o cliente escolhe o assento, paga e recebe o QR. Na entrada, a portaria valida uma vez.

**App publicado:** [https://lugarcerto-web.onrender.com/](https://lugarcerto-web.onrender.com/)  
**API:** [https://lugarcerto-api.onrender.com/api](https://lugarcerto-api.onrender.com/api) · Health: [/api/health](https://lugarcerto-api.onrender.com/api/health) · Swagger: [/api/docs](https://lugarcerto-api.onrender.com/api/docs)

Contas de avaliação no ar (senha `senha123`): `organizador@lugarcerto.dev` · `cliente@lugarcerto.dev` · `portaria@lugarcerto.dev`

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
# Preencha JWT_SECRET, TICKET_QR_SECRET, WEBHOOK_SECRET, JUNTOS_SE_FAZ_TOKEN e TICKETMASTER_API_KEY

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

## Fluxo de ponta a ponta

O LugarCerto liga três papéis em sequência: o **organizador** monta o cartaz, o **cliente** compra o assento e a **portaria** valida o QR na entrada.

```mermaid
flowchart LR
  org[Organizador] --> cartaz[Evento no cartaz]
  cartaz --> cliente[Cliente escolhe assentos]
  cliente --> pay[Pagamento gateway]
  pay -->|aprovado| tickets[Ingressos + QR]
  tickets --> gate[Portaria valida 1x]
```

### 1. Organizador publica o evento

1. Entra com `organizador@lugarcerto.dev` / `senha123` e abre `/organizador`.
2. Duas formas de colocar no cartaz:
   - **Criar evento** próprio (nome, data, local, preço, capacidade e banner).
   - **Buscar no Ticketmaster**, clicar em Publicar e confirmar data/local/preço/capacidade.
3. Também dá para **editar** ou **remover** (remoção só se ainda não houver vendas).
4. No backend isso vira um `PublishedEvent` com assentos gerados (`AVAILABLE`). Sem estar no cartaz, o cliente **não compra**.

APIs: `POST /api/organizer/events`, `POST /api/organizer/events/custom`, `PATCH /api/organizer/events/:id`.

### 2. Cliente navega o catálogo e escolhe o lugar

1. Em `/` vê eventos do Ticketmaster + os do cartaz local (seed/custom).
2. Abre o detalhe (`/eventos/[id]`) e clica em **Comprar ingresso**.
3. Se não estiver logado, vai para `/login` e volta ao fluxo.
4. Em `/eventos/[id]/assentos` escolhe até N lugares no mapa (atualizado em tempo real via SSE).
5. Continua para `/eventos/[id]/pagamento` com os assentos guardados na sessão do navegador.

APIs: `GET /api/events`, `GET /api/events/:id`, `GET /api/events/:id/seating`, `GET /api/events/:id/seating/stream`.

### 3. Pagamento no gateway (sandbox)

1. No checkout escolhe método (`pix` / `card` / `boleto`) e, no sandbox, o **status simulado** (`approved` por padrão, ou `pending` / `declined` / `failed`).
2. O front chama `POST /api/reservations` (atalho que cria o pagamento).
3. O backend:
   - valida assentos livres;
   - chama o gateway Juntos Se Faz de verdade (`POST /payments`);
   - grava `Reservation` + `Payment` no Postgres;
   - se o status já vier `approved`, marca assentos como `SOLD`, emite ingressos com QR HMAC e notifica o mapa via SSE.
4. Se o status for `pending`:
   - a tela mostra o pagamento aguardando;
   - o sandbox **não dispara webhook real**;
   - o cliente usa **Simular webhook** (`POST /api/payments/:id/simulate-webhook`) — o mesmo handler de `POST /api/webhooks/juntosefaz`.
5. Com aprovação, o cliente vê QR / código e o total; assentos vendidos somem do mapa para os outros.

### 4. Ingressos, histórico e compartilhamento

1. Em `/meus-ingressos` o cliente vê pagamentos e ingressos com QR.
2. Pode **copiar o link de compartilhamento** (`/ingresso/[token]`).
3. A página pública e `GET /api/tickets/shared/:token` mostram só evento, assento e titular — **sem QR, sem código e sem token de entrada**.

### 5. Portaria valida na entrada

1. Entra com `portaria@lugarcerto.dev` / `senha123` e abre `/portaria`.
2. Escolhe o evento, cola o payload do QR ou digita o código.
3. `POST /api/gate/validate` (ou `/api/tickets/validate`) marca o ingresso como `USED` **uma vez**.
4. Segunda leitura retorna `ALREADY_USED`.

### Caminho feliz rápido (seed)

Com API + front + seed rodando:

1. Login como **cliente** → evento **Abertura LugarCerto — Noite no Galpão** → 1–2 assentos → pagar com status `approved`.
2. Conferir QR em `/meus-ingressos`.
3. Login como **portaria** → validar o QR → sucesso; validar de novo → já usado.

Swagger interativo: `http://localhost:3000/api/docs`.

## Variáveis de ambiente

Modelos versionados (copie e preencha):

- Backend: [`backend/.env.example`](backend/.env.example) → `cp .env.example .env`
- Frontend: [`frontend/.env.example`](frontend/.env.example) → `cp .env.example .env.local`

### Backend (`backend/.env.example`)

| Variável | Uso | No example |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL (local Docker ou Neon) | valor local pronto |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | Sessão | valor local pronto |
| `TICKET_QR_SECRET` | Assinatura HMAC do QR | valor local pronto |
| `WEBHOOK_SECRET` | Header `X-Webhook-Secret` do webhook | valor local pronto |
| `FRONTEND_ORIGIN` | CORS do front | `http://localhost:3001` |
| `JUNTOS_SE_FAZ_API_URL` | Base do gateway (staging) | URL padrão |
| `JUNTOS_SE_FAZ_TOKEN` | Bearer do sandbox | **preencher** (painel Juntos Se Faz) |
| `TICKETMASTER_API_KEY` | Catálogo Ticketmaster | **preencher** (opcional se só usar o seed) |
| `PORT` / `NODE_ENV` / `BCRYPT_ROUNDS` / `POSTGRES_*` | Servidor e Docker Compose | valores locais |

### Frontend (`frontend/.env.example`)

| Variável | Uso | No example |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Base da API | `http://localhost:3000/api` (Render: `https://lugarcerto-api.onrender.com/api`) |

## Autenticação

1. `POST /api/auth/register` ou `POST /api/users` — cria conta (`role` opcional: `CLIENT` | `ORGANIZER` | `GATE`) e devolve JWT  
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

## Decisões do projeto

Tudo abaixo foi escolhido de propósito para o desafio: produto claro, sandbox honesto.

### Ideia e regras de negócio

- **Marca LugarCerto** — plataforma de eventos/ingressos (“o lugar certo, na hora certa”), não um CRUD genérico de pagamento.
- **Três papéis JWT:** `CLIENT` (compra), `ORGANIZER` (cartaz), `GATE` (entrada). No cadastro dá para escolher o tipo de conta (demo/desafio); o seed continua com as contas de avaliação prontas.
- **Cartaz local obrigatório para comprar** — o catálogo pode mostrar Ticketmaster, mas a venda só existe depois que o evento está publicado (assentos no Postgres). Eventos TM podem ser materializados no cartaz na hora da compra quando fizer sentido.
- **Mapa de assentos** — capacidade entre 12 e 144; assentos `AVAILABLE` / `SOLD`; atualização ao vivo com **SSE**.
- **Ingresso com QR HMAC** — código assinado com `TICKET_QR_SECRET`; validação única na portaria (`VALID` → `USED`).
- **Compartilhamento seguro** — link público sem QR, sem código e sem `shareToken` no payload (só exibição).
- **Sandbox explícito** — status forçado no checkout + `simulate-webhook`, porque o staging da Juntos Se Faz não dispara callback real nem move dinheiro.

### Fluxo de compra (UX)

Decisão: **não** juntar detalhe + mapa + pagamento na mesma tela. Fluxo em etapas:

1. Catálogo → 2. Detalhe → 3. Assentos → 4. Pagamento → 5. Meus ingressos → 6. Portaria

Motivo: cada tela tem um job só (escolher evento, escolher lugar, pagar, usar QR).

### Layout e identidade visual (front)

- **Tipografia:** Syne (`font-display`) para marca/títulos; Manrope para texto; **IBM Plex Sans** (`font-price`) só para valores em R$ (números mais legíveis que a display).
- **Cores CSS vars:** canvas claro, tinta escura, accent `ember` (laranja), `teal` de apoio — evita o “tema roxo genérico” de UI gerada.
- **Atmosfera** no auth/site (gradientes + grid suave), não fundo chapado.
- **Sem cards no hero do catálogo** — lista/grade de eventos como conteúdo principal; cards só onde a interação pede (ex.: item clicável do catálogo).
- **Contraste** reforçado em textos secundários e bordas (`ink/70`, `line`) para leitura.
- **Selects e inputs** estilizados (`SelectField`, `DateTimeInput` próprio, `FilePicker` com clipe laranja) no lugar dos controles nativos feios do browser.
- **Resumo de assentos/pagamento** em painel lateral no desktop; empilha no mobile.

### Debounce, loader e feedback

- **Debounce 450ms** na busca do catálogo e do organizador (`useDebouncedValue`) — evita spam na Ticketmaster a cada tecla.
- **Loader no clique do evento** (`opening` no `EventCard`) — trava multi-clique e mostra “Abrindo…” enquanto navega.
- **Botões com `loading`** em submit (login, pagar, publicar, validar, simular webhook).
- **Rascunho do organizador** no `sessionStorage` — ao atualizar a página, o formulário volta; só o arquivo de banner precisa ser anexado de novo.
- **Assentos selecionados** também em `sessionStorage` entre mapa e checkout.

### Tecnologias

| Camada | Escolha | Por quê |
| --- | --- | --- |
| API | Express 5 + TypeScript | leve, explícito, fácil de auditar |
| ORM / DB | Prisma + PostgreSQL (Docker) | schema versionado, seed, tipos |
| Auth | JWT + bcrypt + papéis | requisito diferencial + rotas protegidas |
| Validação | class-validator / class-transformer | DTOs por rota |
| Gateway | Juntos Se Faz (sandbox) | integração real HTTP + comportamento financeiro simulado |
| Catálogo | Ticketmaster Discovery | conteúdo real de eventos + cartaz local |
| Front | Next.js App Router + Tailwind | SSR/SPA híbrido, DX boa |
| Forms | React Hook Form + Zod | login/cadastro tipados |
| Docs API | Swagger UI em `/api/docs` | diferencial de documentação |
| Testes back | Jest + mocks | serviços/middlewares sem DB real |
| Testes front | Vitest + Testing Library + mocks | libs e contrato do fluxo |

### Estrutura do backend

Organização por **domínio** (`src/modules/*`), não por tipo técnico solto:

```
backend/src/
  config/          env tipado
  middlewares/     auth, validate, rate-limit, webhook-auth, errors
  modules/
    auth/          login, register, JWT
    users/         perfil
    events/        catálogo, seating, SSE
    payments/      create, refresh, approve/decline, webhook, simulate
    reservations/  atalho de checkout usado pelo front
    tickets/       QR, share público, cancel, validate
    organizer/     cartaz TM + custom + edit + banner
    gate/          lista eventos + validate
    service/       Ticketmaster + Juntos Se Faz (HTTP)
    prisma/        client + retry de conexão
  routes/          montagem HTTP
  docs/            OpenAPI + Swagger
  shared/          erros, utils (seat-layout, catalog-price…)
```

Rotas sob `/api`; uploads de banner em `/uploads`; Swagger fora do rate-limit agressivo da UI de docs.

### Estrutura do frontend

```
frontend/src/
  app/(auth)/      login, cadastro
  app/(site)/      home, evento, assentos, pagamento,
                   meus-ingressos, organizador, portaria, ingresso/[token]
  components/      UI + fluxos (catalog, seating, checkout, organizer, gate…)
  hooks/           useDebouncedValue
  lib/api/         cliente tipado por domínio
  lib/auth/        storage JWT, schemas Zod, session/assentos
  lib/organizer/   draft-cache
  test/mocks/      dados mockados do fluxo feliz
  types/           contratos TS alinhados à API
```

### Testes unitários

```bash
cd backend && yarn test    # Jest
cd frontend && yarn test   # Vitest
```

**Backend (Jest + mocks de Prisma/gateway):**

| Área | O que cobre |
| --- | --- |
| Auth | login falha/sucesso, register, JWT |
| Middlewares | Bearer obrigatório, papel 403, webhook secret |
| QR | sign/verify, rejeita payload adulterado |
| Payments | create aprovado, webhook approve/decline, simulate dono |
| Organizer | listar, publicar, unpublish com/sem vendas |
| Tickets | share público sem QR, validate, already used |
| Utils | seat-layout, catalog-price, concurrency, connect-retry |

**Frontend (Vitest + mocks):**

| Área | O que cobre |
| --- | --- |
| Schemas Zod | login/cadastro |
| Session | assentos no storage, next seguro (anti open-redirect) |
| Draft organizador | persist/restore |
| API client | Bearer + `ApiError` |
| Format | dinheiro, venue, media URL |
| Shared ticket UI | dados públicos, sem QR |
| `flow.mocks` | contrato do caminho feliz (auth → pay → share → gate) |

## Deploy no Render

O LugarCerto **já está no ar** no mesmo modelo do Elite Ingressos: **dois Web Services** no [Render](https://dashboard.render.com) + **Postgres no [Neon](https://console.neon.tech)**.

| Serviço | URL |
| --- | --- |
| Site (Next.js) | [https://lugarcerto-web.onrender.com/](https://lugarcerto-web.onrender.com/) |
| API (Express) | [https://lugarcerto-api.onrender.com/api](https://lugarcerto-api.onrender.com/api) |
| Health | [https://lugarcerto-api.onrender.com/api/health](https://lugarcerto-api.onrender.com/api/health) |
| Swagger | [https://lugarcerto-api.onrender.com/api/docs](https://lugarcerto-api.onrender.com/api/docs) |
| Repo | [github.com/alexvilaca21/testejuntosefaz](https://github.com/alexvilaca21/testejuntosefaz) |

Blueprint: [`render.yaml`](render.yaml).

- **API** `lugarcerto-api`: Node 20, `yarn build` + `yarn prisma:deploy` no build, `yarn start:prod`
- **Web** `lugarcerto-web`: Node 20 (Next.js, não Static Site), `yarn build` + `yarn start`
- Diff vs Elite: front Vite estático → aqui Next com Web Service; `preDeployCommand` não existe no plano free (migrate no `buildCommand`)
- TypeScript / `@types` / Tailwind ficam em `dependencies` (e `YARN_PRODUCTION=false`) para o install do Render com `NODE_ENV=production` não quebrar o build

No plano grátis a API dorme após ~15 min sem acesso. O primeiro hit pode demorar até um minuto; os seguintes saem rápido.

### Percorrer o fluxo no ar

1. Abra [https://lugarcerto-web.onrender.com/](https://lugarcerto-web.onrender.com/) (aguarde cold start se for o primeiro acesso).
2. Login **organizador** → publique/crie evento se precisar.
3. Login **cliente** → escolha assentos → pagamento sandbox (`approved` ou `pending` + simular webhook).
4. Em **Meus ingressos**, copie o **código** (ou payload do QR) para a portaria.
5. Login **portaria** → valide o código → segunda leitura deve ser “já utilizado”.

Contas: ver [Contas de seed](#contas-de-seed) (`senha123`).

### Como publicar / republicar

1. Banco **novo** no [Neon](https://console.neon.tech) (não reutilizar o do Elite). **Connect** → connection string **pooled** (`…-pooler…neon.tech`).
2. [Render → Blueprint](https://dashboard.render.com/blueprints/new) → repo `AlexVilaca21/TesteJuntoSeFaz` → `render.yaml` na raiz.
3. Secrets:
   - **API:** `DATABASE_URL`, `TICKETMASTER_API_KEY`, `JWT_SECRET`, `TICKET_QR_SECRET`, `JUNTOS_SE_FAZ_TOKEN`, `WEBHOOK_SECRET`, `FRONTEND_ORIGIN=https://lugarcerto-web.onrender.com`
   - **Web:** `NEXT_PUBLIC_API_URL=https://lugarcerto-api.onrender.com/api` (bake-time no build do Next)
4. Schema/seed: no PC, `backend/.env` com o Neon → `yarn prisma:deploy` e `yarn prisma:seed` (o deploy da API também roda `prisma:deploy` no build).
5. Smoke: health, login seed, compra sandbox, código na portaria.

### Limitações do free tier

- Cold start ~1 min após idle (502 no primeiro acesso — espere e recarregue).
- Disco efêmero: banners em `/uploads` somem em redeploy (eventos Ticketmaster/seed seguem ok).
- Se a URL da API mudar, rebuild do front (`NEXT_PUBLIC_API_URL`).
- Não use `preDeployCommand` no plano free — o Render rejeita o Blueprint.

## Uso de inteligência artificial

Ferramenta: **Cursor** (agente no editor).

Usada para: acelerar a escrita e o refino do código (tipagem e revisão de fluxos), integração com a doc do gateway, mapa/SSE, webhook, Swagger, testes e README.

**Não** usada como “código cego”: decisões de produto (etapas do fluxo, papéis, DTO público sem QR, status de sandbox visível, tipografia de preço, debounce/loader) foram definidas e revisadas manualmente. Validação com `yarn test` (back/front), tipagem e uso local da API/Swagger.
