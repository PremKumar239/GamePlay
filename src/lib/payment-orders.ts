import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type pg from 'pg';
import { db, query } from '@/lib/db';
import { loadPaymentConfig, toMinorUnits } from '@/config/payment.config';
import { decidePaymentOutcome } from '@/lib/payment-decision';
import { getOrderStatus, type MeezanStatusResponse } from '@/services/meezanPayment.service';

export type PayableOrder = {
  id: number;
  order_number: string;
  total: number;
  payment_status: string;
  payment_method: string;
  gateway_order_id: string | null;
  gateway_order_number: string | null;
  checkout_token_hash: string | null;
  customer_email: string | null;
};

let schemaReady: Promise<void> | null = null;

export function hashCheckoutToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function newCheckoutToken() {
  return randomBytes(24).toString('base64url');
}

export function checkoutTokenMatches(token: string, hash: string | null) {
  if (!token || !hash) return false;
  const actual = Buffer.from(hashCheckoutToken(token));
  const expected = Buffer.from(hash);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function ensurePaymentSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      await query(`alter table public.orders drop constraint if exists orders_payment_status_check`);
      await query(`alter table public.orders add constraint orders_payment_status_check check (payment_status in ('unpaid', 'pending', 'paid', 'failed', 'needs_review', 'refunded'))`);
      await query(`alter table public.orders add column if not exists gateway_order_id text`);
      await query(`alter table public.orders add column if not exists gateway_order_number text`);
      await query(`alter table public.orders add column if not exists paid_at timestamptz`);
      await query(`alter table public.orders add column if not exists payment_started_at timestamptz`);
      await query(`alter table public.orders add column if not exists checkout_token_hash text`);
      await query(`alter table public.orders add column if not exists confirmation_sent_at timestamptz`);
      await query(`alter table public.orders add column if not exists stock_reduced_at timestamptz`);
      await query(`create unique index if not exists orders_gateway_order_id_uidx on public.orders (gateway_order_id) where gateway_order_id is not null`);
      await query(`create index if not exists orders_payment_pending_idx on public.orders (payment_status, payment_started_at) where payment_status = 'pending'`);
    })().catch(error => {
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}

export async function loadOrderByNumber(orderNumber: string) {
  const result = await query<PayableOrder>(
    `select id, order_number, total, payment_status, payment_method, gateway_order_id, gateway_order_number, checkout_token_hash, customer_email
     from orders where order_number = $1`,
    [orderNumber],
  );
  const row = result.rows[0];
  if (!row) return null;
  return { ...row, id: Number(row.id), total: Number(row.total) };
}

export async function loadOrderByGatewayId(gatewayOrderId: string) {
  const result = await query<PayableOrder>(
    `select id, order_number, total, payment_status, payment_method, gateway_order_id, gateway_order_number, checkout_token_hash, customer_email
     from orders where gateway_order_id = $1`,
    [gatewayOrderId],
  );
  const row = result.rows[0];
  if (!row) return null;
  return { ...row, id: Number(row.id), total: Number(row.total) };
}

export async function saveGatewayAttempt(orderId: number, gatewayOrderId: string, gatewayOrderNumber: string) {
  await query(
    `update orders
     set gateway_order_id = $1, gateway_order_number = $2, payment_status = 'pending', payment_method = 'card', payment_started_at = now()
     where id = $3 and payment_status not in ('paid', 'needs_review')`,
    [gatewayOrderId, gatewayOrderNumber, orderId],
  );
}

async function reduceStockOnce(client: pg.PoolClient, orderId: number) {
  const items = await client.query<{ product_id: number | null; quantity: number }>(
    'select product_id, quantity from order_items where order_id = $1',
    [orderId],
  );
  for (const item of items.rows) {
    if (item.product_id == null) continue;
    await client.query(
      'update products set stock = greatest(0, stock - $1) where id = $2',
      [Number(item.quantity), Number(item.product_id)],
    );
  }
}

export async function markOrderPaid(orderId: number) {
  const client = await db().connect();
  try {
    await client.query('begin');
    const updated = await client.query<{ id: number }>(
      `update orders
       set payment_status = 'paid', paid_at = coalesce(paid_at, now()), status = case when status = 'pending' then 'confirmed' else status end
       where id = $1 and payment_status = 'pending'
       returning id`,
      [orderId],
    );
    if (!updated.rows[0]) {
      await client.query('commit');
      return { changed: false };
    }
    const stock = await client.query<{ stock_reduced_at: Date | null }>('select stock_reduced_at from orders where id = $1 for update', [orderId]);
    if (!stock.rows[0]?.stock_reduced_at) {
      await reduceStockOnce(client, orderId);
      await client.query('update orders set stock_reduced_at = now() where id = $1 and stock_reduced_at is null', [orderId]);
    }
    await client.query('commit');
    return { changed: true };
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}

export async function markOrderFailed(orderId: number) {
  const result = await query(
    `update orders set payment_status = 'failed' where id = $1 and payment_status = 'pending'`,
    [orderId],
  );
  return { changed: (result.rowCount ?? 0) > 0 };
}

export async function markOrderNeedsReview(orderId: number) {
  const result = await query(
    `update orders set payment_status = 'needs_review' where id = $1 and payment_status = 'pending'`,
    [orderId],
  );
  return { changed: (result.rowCount ?? 0) > 0 };
}

export async function markConfirmationSent(orderId: number) {
  const result = await query(
    `update orders set confirmation_sent_at = now() where id = $1 and payment_status = 'paid' and confirmation_sent_at is null returning id`,
    [orderId],
  );
  return Boolean(result.rows[0]);
}

export async function applyGatewayStatus(order: PayableOrder, status: MeezanStatusResponse) {
  const config = loadPaymentConfig();
  const decision = decidePaymentOutcome(order.payment_status, status, order.total, config.currencyCode);
  if (decision === 'unchanged') {
    if (order.payment_status === 'paid') return 'paid' as const;
    if (order.payment_status === 'needs_review') return 'needs_review' as const;
    return 'pending' as const;
  }
  if (decision === 'paid') {
    await markOrderPaid(order.id);
    await markConfirmationSent(order.id);
    return 'paid' as const;
  }
  if (decision === 'needs_review') {
    console.error('Meezan payment needs review: orderStatus is paid but amount or currency does not match', {
      gatewayOrderId: order.gateway_order_id,
      orderNumber: order.order_number,
      expectedAmountMinor: toMinorUnits(order.total),
      gatewayAmount: status.amount,
      expectedCurrency: config.currencyCode,
      gatewayCurrency: status.currency,
    });
    await markOrderNeedsReview(order.id);
    return 'needs_review' as const;
  }
  if (decision === 'failed') {
    await markOrderFailed(order.id);
    return 'failed' as const;
  }
  return 'pending' as const;
}

export async function settleReturnedPayment(gatewayOrderId: string) {
  await ensurePaymentSchema();
  const status = await getOrderStatus({ orderId: gatewayOrderId });
  let order = await loadOrderByGatewayId(gatewayOrderId);
  if (!order && status.orderNumber) {
    const byAttempt = await query<PayableOrder>(
      `select id, order_number, total, payment_status, payment_method, gateway_order_id, gateway_order_number, checkout_token_hash, customer_email
       from orders where gateway_order_number = $1`,
      [status.orderNumber],
    );
    const row = byAttempt.rows[0];
    order = row ? { ...row, id: Number(row.id), total: Number(row.total) } : null;
  }
  if (!order) return { outcome: 'missing' as const, orderNumber: '' };
  const outcome = await applyGatewayStatus(order, status);
  return { outcome, orderNumber: order.order_number };
}

const RECONCILE_LOCK_KEY = 88112233;
const PENDING_AFTER_MS = 15 * 60 * 1000;
const EXPIRE_AFTER_MS = 24 * 60 * 60 * 1000;

export async function reconcilePendingPayments() {
  const config = loadPaymentConfig();
  if (!config.enabled) return;
  await ensurePaymentSchema();
  /** Advisory locks are session-scoped, so hold one pooled client for the whole job. */
  const client = await db().connect();
  try {
    const lock = await client.query<{ locked: boolean }>('select pg_try_advisory_lock($1) as locked', [RECONCILE_LOCK_KEY]);
    if (!lock.rows[0]?.locked) return;
    try {
      const pending = await client.query<PayableOrder & { payment_started_at: Date | null; created_at: Date }>(
        `select id, order_number, total, payment_status, payment_method, gateway_order_id, gateway_order_number, checkout_token_hash, customer_email, payment_started_at, created_at
         from orders
         where payment_status = 'pending' and gateway_order_id is not null
           and coalesce(payment_started_at, created_at) < now() - interval '15 minutes'`,
      );
      for (const row of pending.rows) {
        const order = { ...row, id: Number(row.id), total: Number(row.total) };
        try {
          const status = await getOrderStatus(order.gateway_order_id ? { orderId: order.gateway_order_id } : { orderNumber: order.gateway_order_number ?? '' });
          const outcome = await applyGatewayStatus(order, status);
          const started = new Date(row.payment_started_at ?? row.created_at).getTime();
          if (outcome === 'pending' && Date.now() - started >= EXPIRE_AFTER_MS) {
            await markOrderFailed(order.id);
          }
        } catch (error) {
          console.error('Payment reconciliation failed for', order.order_number, error instanceof Error ? error.message : error);
          const started = new Date(row.payment_started_at ?? row.created_at).getTime();
          if (Date.now() - started >= EXPIRE_AFTER_MS) await markOrderFailed(order.id);
        }
      }
    } finally {
      await client.query('select pg_advisory_unlock($1)', [RECONCILE_LOCK_KEY]);
    }
  } finally {
    client.release();
  }
}

let reconcileTimer: ReturnType<typeof setInterval> | null = null;

export function startPaymentReconciliation() {
  if (reconcileTimer) return;
  const config = loadPaymentConfig();
  if (!config.enabled) return;
  const run = () => {
    void reconcilePendingPayments().catch(error => {
      console.error('Payment reconciliation job failed', error instanceof Error ? error.message : error);
    });
  };
  run();
  reconcileTimer = setInterval(run, 10 * 60 * 1000);
  reconcileTimer.unref?.();
}

export { PENDING_AFTER_MS };
