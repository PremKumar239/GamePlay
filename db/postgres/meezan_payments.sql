-- Meezan Bank online payment fields for GAME PLAY orders.
-- Run once on local Postgres and on the VPS database. Safe to re-run.

alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders
  add constraint orders_payment_status_check
  check (payment_status in ('unpaid', 'pending', 'paid', 'failed', 'needs_review', 'refunded'));

alter table public.orders add column if not exists gateway_order_id text;
alter table public.orders add column if not exists gateway_order_number text;
alter table public.orders add column if not exists paid_at timestamptz;
alter table public.orders add column if not exists payment_started_at timestamptz;
alter table public.orders add column if not exists checkout_token_hash text;
alter table public.orders add column if not exists confirmation_sent_at timestamptz;
alter table public.orders add column if not exists stock_reduced_at timestamptz;

create unique index if not exists orders_gateway_order_id_uidx
  on public.orders (gateway_order_id)
  where gateway_order_id is not null;

create index if not exists orders_payment_pending_idx
  on public.orders (payment_status, payment_started_at)
  where payment_status = 'pending';
