# JAM Supabase foundation

## Current integration
- Static storefront remains on GitHub Pages.
- Browser SDK uses `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Never place a Supabase secret/service-role key in browser code, Git, or `NEXT_PUBLIC_*` variables.
- Customer-facing tables use Row Level Security (RLS).
- Order creation and payment confirmation are intentionally reserved for trusted server-side code (Supabase Edge Functions).

## Database migration
Apply `supabase/migrations/202612230001_initial_jam_schema.sql` in the Supabase Dashboard:
1. Open the JAM Supabase project.
2. Select **SQL Editor**.
3. Create a new query.
4. Paste the complete migration file and run it once.
5. Confirm the tables appear under **Table Editor**.

The migration creates customer profiles and addresses, categories, products and product images, admin membership, orders and order items, wishlists, marketing consent records, communication logs, and admin audit logs. It does not insert invented JAM products or customer data.

## First admin
Do not expose an admin-registration button. After the owner account has been created through Supabase Auth, provision the first admin membership from the SQL Editor using the account's exact Auth user UUID:

```sql
insert into public.admin_users (user_id, role)
values ('REPLACE_WITH_AUTH_USER_UUID', 'owner');
```

Only a trusted project operator should run this statement. Admin membership cannot be self-assigned through the customer browser.

## Important design constraints
- Monetary amounts are stored as integer kobo, not floating-point naira.
- Product catalogue rows are unpublished until JAM verifies real inventory and product details.
- Public users can read active categories and published products only.
- Customers can access only their own profile, addresses, wishlists, consents and orders.
- Customers cannot write order totals, payment state, stock quantities, or admin membership.
- Product images use storage paths; public/private bucket policy will be configured separately once the final image delivery model is chosen.
- This is the database foundation, not yet a live checkout or payment integration.
