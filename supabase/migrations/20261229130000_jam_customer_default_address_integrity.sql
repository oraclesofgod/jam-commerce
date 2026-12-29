-- Enforce at most one default delivery address per customer.
-- Existing rows were checked before applying this index; no duplicates existed.
create unique index if not exists customer_addresses_one_default_per_customer
on public.customer_addresses(customer_id)
where is_default = true;

comment on index public.customer_addresses_one_default_per_customer is
  'Ensures each JAM customer has at most one default delivery address.';
