# Assignment 3 — Capital Call Saga & Portfolio Dashboard

NestJS monorepo with 3 microservices + Next.js dashboard.

## Setup

```bash
cd osyte-assignment-3
npm install

# Terminal 1 — Liquidity (TCP 3001, HTTP 3101)
npm run start:liquidity

# Terminal 2 — Operations (TCP 3002)
npm run start:operations

# Terminal 3 — Capital Call gateway (HTTP 3000)
npm run start:capital-call

# Terminal 4 — Dashboard (http://localhost:3100)
npm run start:dashboard
```

### Docker Compose

```bash
docker compose up --build
```

## Services

| Service | Port | Protocol | Purpose |
|---------|------|----------|---------|
| CapitalCallService | 3000 | HTTP | Saga orchestrator + REST API |
| LiquidityService | 3001 | TCP | Cash validation & reservation |
| LiquidityService | 3101 | HTTP | `GET /liquidity/summary` |
| OperationsService | 3002 | TCP | Ops workflow tasks |
| Dashboard | 3100 | HTTP | Next.js monitoring UI |

## API Reference

### POST `/capital-calls` — Initiate saga

Request:
```json
{
  "callId": "call-001",
  "investorId": "inv-001",
  "fundName": "KKR Americas XII",
  "amount": 250000,
  "initiatedBy": "pm-user-01"
}
```

Success response:
```json
{ "sagaId": "uuid", "status": "CONFIRMED" }
```

Failure (LiquidityService down):
```json
{ "error": "LiquidityService unavailable", "sagaId": "uuid" }
```

Compensated failure (ops step fails with `SIMULATE_OPS_FAILURE=true`):
```json
{ "error": "Operations notification failed (simulated)" }
```
Saga status becomes `COMPENSATED` with rollback.

### GET `/capital-calls?status=IN_PROGRESS`

Response:
```json
[
  {
    "sagaId": "uuid",
    "callId": "call-001",
    "investorId": "inv-001",
    "fundName": "KKR Americas XII",
    "amount": 250000,
    "currentStep": 2,
    "status": "STEP_2_COMPLETE",
    "failureReason": null,
    "createdAt": "2025-06-25T12:00:00.000Z",
    "updatedAt": "2025-06-25T12:00:01.000Z"
  }
]
```

### GET `http://localhost:3101/liquidity/summary`

Response:
```json
[
  {
    "investorId": "inv-001",
    "availableAmount": 4750000,
    "reservedAmount": 250000,
    "lastUpdated": "2025-06-25T12:00:00.000Z"
  }
]
```

## Saga Documentation

See [CAPITAL_CALL_SAGA.md](./CAPITAL_CALL_SAGA.md) for step/compensation matrix.

## Dashboard (`/dashboard`)

Three panels:
1. **Capital Call Monitor** — polls every 4s, 4-step progress track
2. **Asset Class Hierarchy Explorer** — collapsible path tree (no library)
3. **Liquidity Snapshot** — table with loading/error/empty states

## portfolio-math.ts (Reviewed First)

Location: `apps/dashboard/src/utils/portfolio-math.ts`

```bash
npm run test -w @osyte/dashboard
```

- `computeWeightedReturn()` — uses Zod + `===` strict types
- `auditTypeCoercion()` — 8 annotated `==` vs `===` cases
- Test rejects stringified `"0.25"` weight

## Config-Driven Service Registry

`services.config.json` — Zod-validated at startup. Adding a service = config only.

## Tests

```bash
npm run test -w @osyte/capital-call-service   # InvestorContext propagation
npm run test -w @osyte/dashboard              # portfolio-math (8 cases)
```

## Project Structure

```
apps/
  capital-call-service/   HTTP gateway + saga orchestrator
  liquidity-service/      TCP + HTTP summary
  operations-service/     TCP workflow
  dashboard/              Next.js App Router
libs/
  shared/                 InvestorContext, types, interceptor
```
