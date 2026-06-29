# Assignment 2 — Multi-Asset Holdings GraphQL API

GQLoom + NestJS + Zod + Drizzle POC with DataLoaders, NAV subscriptions, and config-driven field visibility.

## Setup

```bash
cd osyte-assignment-2
npm install
npm run start:dev
```

| Service | URL |
|---------|-----|
| GraphQL | `http://localhost:3001/graphql` |
| Valuations REST | `http://localhost:3001/valuations` |

## GraphQL Config (`graphql.config.json`)

Validated at startup. Controls field visibility per role:

```json
{
  "fieldVisibility": {
    "Holding.costBasis": ["admin", "portfolio_manager"],
    "Holding.unrealizedPnl": ["admin", "portfolio_manager"],
    "Asset.internalRating": ["admin"]
  }
}
```

A `viewer` role querying `costBasis` receives `null` (field stripped by plugin).

## GraphQL Operations

### Query — portfolios with nested holdings

```graphql
query {
  portfolios {
    id
    name
    holdings {
      id
      quantity
      costBasis
      unrealizedPnl
      asset {
        name
        assetType
        internalRating
        currentValuation {
          nav
          valuationDate
        }
      }
    }
  }
}
```

### Query — asset class hierarchy

```graphql
query {
  assetClassHierarchy(portfolioId: "port-001") {
    name
    path
    children {
      name
      path
      children { name path }
    }
  }
}
```

### Mutation — create holding

```graphql
mutation {
  createHolding(input: {
    portfolioId: "port-001"
    assetId: "asset-001"
    quantity: 500
    costBasis: 250
    weight: 0.2
  }) {
    id
    weight
  }
}
```

### Subscription — live NAV updates

```graphql
subscription {
  navUpdated(portfolioId: "port-001") {
    portfolioId
    assetId
    newNav
    estimatedPortfolioImpact
    timestamp
  }
}
```

Trigger via REST:

**POST** `/valuations`
```json
{ "assetId": "asset-001", "nav": 280.25 }
```

Response:
```json
{ "assetId": "asset-001", "nav": 280.25, "valuationDate": "2025-06-25" }
```

Subscribers receive validated payload. Malformed payloads are logged and dropped.

## DataLoader Test

```bash
npm test
```

Asserts: 5 portfolios × 10 holdings = 50 resolver calls but only **1 asset query** and **1 valuation query**.

## Zod as Single Type Layer

| Schema | Used For |
|--------|----------|
| `AssetTypeSchema` | Zod enum → GraphQL enum → Drizzle column |
| `CreateHoldingInputSchema` | GQLoom mutation input |
| `UpdateAllocationInputSchema` | GQLoom mutation input |
| `NavUpdatedPayloadSchema` | Subscription publish validation |

## Architecture

```
src/
  graphql/
    loom-schemas.ts       Zod → GQLoom types
    gql-loom.resolver.ts  Resolvers (no @nestjs/graphql decorators)
    loaders/              AssetLoader + ValuationLoader
    plugins/              Field visibility stripping
  hierarchy/              buildHierarchyTree (path-tree)
  valuation/              NAV REST + PubSub publish
```

## Playground Screenshot

After starting the server, open GraphQL Playground, run the `navUpdated` subscription for `port-001`, then POST a new valuation to `/valuations` — the subscription receives the live update.
