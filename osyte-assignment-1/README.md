# Assignment 1 — Config-Driven Portfolio Plan & Feature Flag Engine

NestJS REST API demonstrating config-driven plan tiers, Zod validation across the stack, Drizzle ORM, and plan-feature guards.

## Setup

```bash
cd osyte-assignment-1
npm install
npm run start:dev
```

Server runs at `http://localhost:3000/api`.

Optional env vars:

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | HTTP port |
| `JWT_SECRET` | `osyte-dev-secret` | JWT signing secret |
| `DATABASE_URL` | `./data/osyte.db` | SQLite path |
| `PLAN_CONFIG_PATH` | `./plan.config.json` | Plan tier config |

## Plan Config Schema

`plan.config.json` is validated at startup with Zod. Invalid config aborts startup with field-level errors like:

```
plan.institutional.rateLimitPerMinute: expected number, got string
```

### Structure

```json
{
  "<tier>": {
    "features": ["rebalancing", "private_assets", ...],
    "maxPortfolios": 100,
    "rateLimitPerMinute": 500
  }
}
```

| Tier | Features | maxPortfolios | rateLimitPerMinute |
|------|----------|---------------|-------------------|
| `basic` | none | 3 | 30 |
| `professional` | rebalancing, private_assets | 20 | 100 |
| `institutional` | all four features | 100 | 500 |

Adding a feature to a tier = edit JSON only, zero code changes.

## API Endpoints

### Auth (dev helper)

**POST** `/api/auth/token`

Request:
```json
{ "accountTier": "institutional", "userId": "demo-user" }
```

Response:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "accountTier": "institutional"
}
```

Use `Authorization: Bearer <access_token>` on protected routes.

---

### GET `/api/portfolios`

Returns portfolios with nested `clientAccount` (name, tier). Uses batched query (N+1 fixed).

Response:
```json
[
  {
    "id": "pf-001",
    "name": "Core Equity",
    "clientAccountId": "acc-basic-001",
    "assetClassFocus": "equity",
    "targetAllocation": 60,
    "currency": "USD",
    "inceptionDate": "2024-01-15",
    "clientAccount": { "name": "Smith Family Office", "tier": "basic" }
  }
]
```

**GET** `/api/portfolios/debug/n-plus-one` — same shape but uses the N+1 buggy implementation (for comparison).

---

### POST `/api/portfolios`

Validated via `CreatePortfolioSchema` (Zod).

Request:
```json
{
  "name": "Growth Portfolio",
  "clientAccountId": "acc-inst-001",
  "assetClassFocus": "equity",
  "targetAllocation": 75,
  "currency": "USD",
  "inceptionDate": "2025-01-01"
}
```

Validation error response (400):
```json
{
  "message": "Validation failed",
  "errors": [{ "field": "targetAllocation", "message": "Number must be less than or equal to 100" }]
}
```

---

### POST `/api/portfolios/:id/rebalance`

Protected by `@RequireFeature('rebalancing')` + `PlanFeatureGuard`.

**Basic tier** (403):
```json
{
  "error": "Feature 'rebalancing' requires Professional plan or above. Current plan: basic."
}
```

**Institutional tier** (501):
```json
{
  "status": "not_implemented",
  "message": "Rebalancing engine coming soon"
}
```

---

### GET `/api/meta/schema/portfolio`

Returns live JSON Schema from Zod via `zod-to-json-schema` for dynamic frontend forms.

Response (truncated):
```json
{
  "type": "object",
  "properties": {
    "name": { "type": "string", "minLength": 1 },
    "assetClassFocus": { "type": "string", "enum": ["equity", "fixed_income", "multi_asset", "private"] },
    "targetAllocation": { "type": "number", "minimum": 0, "maximum": 100 }
  },
  "required": ["name", "clientAccountId", "assetClassFocus", "targetAllocation", "currency", "inceptionDate"]
}
```

## N+1 Before/After

| Version | Location | Queries for N portfolios |
|---------|----------|--------------------------|
| **Before (bug)** | `PortfolioService.findAllWithNPlusOne()` | 1 + N |
| **After (fixed)** | `PortfolioService.findAllBatched()` | 2 total |

Both methods exist in `portfolio.service.ts` with `// BUG: N+1` on the buggy version.

## Postman

Import `postman/portfolio-api.postman_collection.json`. Collection variables:
- `baseUrl`: `http://localhost:3000/api`
- `basicToken` / `institutionalToken`: auto-set by "Issue Token" requests

## Project Structure

```
src/
  config/          PlanConfigService + Zod schema
  portfolio/       Domain module, Zod DTOs, controller
  common/          ZodValidationPipe, PlanFeatureGuard
  meta/            JSON Schema endpoint
  database/        Drizzle schema + module
  auth/            JWT strategy + dev token endpoint
```
