# Capital Call Saga — Step & Compensation Matrix

| Step | Action | Service | Compensate | Compensation Action |
|------|--------|---------|------------|---------------------|
| 1 | `ValidateLiquidity` | LiquidityService (TCP) | — | No compensation (read-only) |
| 2 | `ReserveCash` | LiquidityService (TCP) | `ReleaseCashReservation` | Unlocks reserved cash |
| 3 | `NotifyOperations` | OperationsService (TCP) | `CancelOperationsTask` | Cancels ops workflow task |
| 4 | `RecordCommitment` | CapitalCallService (local DB) | `DeleteCommitmentRecord` | Removes commitment row |

## Saga States

```
INITIATED → STEP_1_COMPLETE → STEP_2_COMPLETE → STEP_3_COMPLETE → CONFIRMED
                ↓ (failure)         ↓                  ↓
           COMPENSATING → COMPENSATED
                ↓ (unrecoverable)
              FAILED
```

## Failure Example

Step 3 (`NotifyOperations`) fails:

1. Orchestrator enters `COMPENSATING`
2. Calls Step 2 compensate: `ReleaseCashReservation`
3. Returns error to caller with `sagaId`

## Recovery Job

`@Cron('*/20 * * * * *')` — every 20 seconds, queries sagas stuck in `INITIATED` or `STEP_*_COMPLETE` for > 60 seconds and triggers compensation (crash recovery simulation).

## Inter-Service Metadata

Every TCP message carries:

```json
{
  "investorId": "inv-001",
  "sagaId": "saga-uuid",
  "correlationId": "corr-uuid",
  "initiatedBy": "user-001"
}
```

Extracted by `InvestorContextInterceptor` into `AsyncLocalStorage`.

## Config-Driven Service Registry

`services.config.json` — adding a downstream service requires config change only:

```json
{
  "services": {
    "liquidity": { "host": "localhost", "port": 3001, "timeout": 5000, "retries": 2 },
    "operations": { "host": "localhost", "port": 3002, "timeout": 3000, "retries": 1 }
  }
}
```

If LiquidityService is unreachable beyond `timeout` ms:

```json
{ "error": "LiquidityService unavailable", "sagaId": "..." }
```
