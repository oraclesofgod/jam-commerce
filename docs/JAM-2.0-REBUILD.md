# JAM 2.0 — Rebuild Plan

## Status
- Working branch: `rebuild/jam-2.0-foundation`
- Base: `design/neo-luxury-mobile-first`
- Production and existing storefront remain untouched.
- Supabase project: `jam-commerce` (`fbidnisbrbvgdzsdtkdl`), currently ACTIVE_HEALTHY.

## Architecture decision
Keep the existing Next.js 15 + React 19 + TypeScript application and its static export capability for the rebuild. The current application already uses `output: "export"`, unoptimized static images, and trailing-slash routes. Replacing Next.js with Vite solely to address iOS Safari connectivity would not solve a failure that occurs before the browser receives the HTML document. A framework migration would add risk without addressing the demonstrated failure layer.

The rebuild will replace/refactor the presentation layer in an isolated branch while retaining the static-export deployment model and the existing Supabase integration. Revisit the framework only if a concrete limitation is demonstrated during implementation.

## Data preservation
The existing Supabase database is retained. Initial read-only audit:
- Products: 22
- Categories: 6
- Customer profiles: 1
- Orders: 0
- Admin users: 1
- All 17 public application tables have RLS enabled.
- Existing migrations are present in the repository; hosted migration history currently reports `20261224234347_customer_profile_avatars`.

No production schema, customer data, products, orders, credentials, or hosting settings are changed by this rebuild branch.

## Known security work before launch
Supabase security checks report:
- Public execution grants on `handle_new_customer()`, `is_jam_admin()`, and `record_inventory_movement()`.
- Leaked-password protection is disabled.
- Multiple permissive SELECT policies exist on several commerce tables.

These require a reviewed, separately tracked security-hardening migration before production release. Do not blindly change SECURITY DEFINER functions; verify trigger dependencies and intended grants first.

## iOS-first release gates
1. Physical iPhone Safari smoke test on the deployed HTTPS URL.
2. Physical iPad Safari smoke test.
3. Android Chrome smoke test.
4. Desktop Safari, Chromium and Firefox checks.
5. Verify HTML, CSS, JS, fonts, image and Supabase requests independently.
6. Verify authentication/session persistence, catalog, product detail, bag, checkout, account, order tracking and admin workflows.
7. Confirm no horizontal overflow, no clipped controls, no hydration/runtime errors, no stale service-worker shell, and no blank/pre-content flash.
8. Validate PWA installation separately from ordinary Safari browsing.

Automated WebKit tests are useful but do not replace physical-device tests or hosting/DNS/TLS reachability checks.

## Implementation sequence
1. Establish a clean responsive design system and app shell.
2. Rebuild storefront and navigation.
3. Rebuild catalogue and product detail flows.
4. Rebuild customer account, bag and checkout flows.
5. Rebuild the responsive Control Room.
6. Add regression and device test coverage.
7. Complete security review and release verification before promotion.
