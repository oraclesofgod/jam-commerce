# JAM — Jomi's Aura & Mart

A premium, inventory-owning commerce platform for the Nigerian market, architected for international expansion.

## Product surfaces
- **Storefront:** editorial luxury shopping experience, product discovery, cart and checkout.
- **Control Room:** desktop-first operations for catalogue, inventory, orders, customers and analytics.
- **Commerce core:** shared domain logic, payment orchestration, fulfilment and audit history.

## Engineering principles
- GitHub is the source of truth; no website-builder lock-in.
- Server-authoritative pricing, stock and payment state.
- No simulated payment confirmations or client-trusted order totals.
- Progressive enhancement: rich motion where capable, usable fallbacks everywhere.
- Performance, accessibility, security and maintainability are release requirements.
- Brand assets (including the final logo) remain replaceable and are not hard-coded into layouts.

## Initial architecture
The repository is an npm-workspaces monorepo. The first application is `apps/storefront`. The admin application and shared packages will be added as their domain boundaries are implemented.

## Local development
Requirements: Node.js 20.9+ and npm.

```bash
npm install
npm run dev
```

The storefront runs at http://localhost:3000.

## Current status
Foundation phase. No live payments, production database, customer accounts or production deployment are configured yet. Those will be implemented and verified before launch.
