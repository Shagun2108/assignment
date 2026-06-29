# Osyte Interview POCs — Full Coverage Map

Three proof-of-concept applications covering all interview topics in Osyte's domain (portfolios, capital calls, NAV, asset hierarchies, liquidity).

## Projects

| # | Folder | Stack | Key Concepts |
|---|--------|-------|--------------|
| 1 | [osyte-assignment-1](./osyte-assignment-1) | NestJS + Zod + Drizzle | Config-driven plan tiers, feature guards, N+1 fix, JSON Schema endpoint |
| 2 | [osyte-assignment-2](./osyte-assignment-2) | GQLoom + GraphQL + Zod | DataLoaders, NAV subscriptions, field visibility plugin, asset hierarchy tree |
| 3 | [osyte-assignment-3](./osyte-assignment-3) | Microservices + Saga + Next.js | Capital call saga, AsyncLocalStorage context, service registry, dashboard |

## Quick Start

Each project is independent. From any folder:

```bash
npm install
npm run start:dev   # or see per-project README
```

## Assignment 1 — Portfolio Plan Engine

```bash
cd osyte-assignment-1 && npm install && npm run start:dev
# → http://localhost:3000/api
```

- `plan.config.json` — tier features validated at startup
- `POST /api/portfolios/:id/rebalance` — plan guard (403 basic, 501 institutional)
- `GET /api/meta/schema/portfolio` — live JSON Schema for forms
- Postman collection in `postman/`

## Assignment 2 — Holdings GraphQL

```bash
cd osyte-assignment-2 && npm install && npm run start:dev
# → http://localhost:3001/graphql
```

- GQLoom resolvers wired from Zod schemas
- `POST /valuations` triggers `navUpdated` subscription
- DataLoader test: `npm test`
- `graphql.config.json` — role-based field stripping

## Assignment 3 — Capital Call Saga

```bash
cd osyte-assignment-3 && npm install
npm run start:liquidity      # TCP 3001
npm run start:operations     # TCP 3002
npm run start:capital-call   # HTTP 3000
npm run start:dashboard      # http://localhost:3100/dashboard
```

- Saga orchestrator with 4 steps + compensation
- `portfolio-math.ts` reviewed first — `npm run test -w @osyte/dashboard`
- Docker: `docker compose up --build`
- See [CAPITAL_CALL_SAGA.md](./osyte-assignment-3/CAPITAL_CALL_SAGA.md)

## Topic Coverage

| Topic | A1 | A2 | A3 |
|-------|----|----|-----|
| Config-driven architecture | Plan tiers | Field visibility | Service registry |
| Zod across stack | REST + DB | GraphQL + DB | Service config |
| N+1 / DataLoader | REST batched query | GraphQL loaders | — |
| GraphQL subscriptions | — | NAV updates | — |
| Saga pattern | — | — | Capital calls |
| InvestorId propagation | — | — | AsyncLocalStorage |
| == vs === | — | — | portfolio-math.ts |
| Path / tree structure | — | Asset hierarchy | Collapsible tree UI |
