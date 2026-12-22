# JAM platform architecture

## Product boundaries

- `apps/storefront`: public customer experience.
- `apps/admin` (planned): private operations Control Room.
- `packages/domain` (planned): commerce rules and domain types.
- `packages/database` (planned): schema, migrations and persistence.
- `packages/ui` (planned): shared primitives where storefront/admin genuinely share interaction patterns.

## Runtime principles

1. Treat the browser as untrusted. Recalculate prices, discounts, shipping and stock on the server.
2. Payment providers are integrated through a provider-neutral payment boundary. Verify signed webhooks before marking an order paid.
3. Inventory changes are recorded as movements; avoid silent stock overwrites.
4. Keep admin authorization separate from customer authentication.
5. Load WebGL/3D only in experiences that need it; provide static media fallbacks.
6. Use motion intentionally. Respect reduced-motion preferences and maintain keyboard-accessible interactions.

## Initial release sequence

1. Visual foundation and responsive storefront shell.
2. Catalogue model, product discovery and product detail.
3. Cart, checkout orchestration and order lifecycle.
4. Inventory and fulfilment operations.
5. Admin Control Room, reporting and customer tools.
6. Nigerian payment and delivery integrations, then international expansion.

Production infrastructure and payment credentials are deliberately not configured in this foundation commit.
