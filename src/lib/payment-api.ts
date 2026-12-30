import { loadPaymentConfig, logPaymentStartup, trustProxyEnabled } from '@/config/payment.config';
import { MeezanPaymentError, registerOrder } from '@/services/meezanPayment.service';
import {
  checkoutTokenMatches,
  ensurePaymentSchema,
  loadOrderByNumber,
  saveGatewayAttempt,
  settleReturnedPayment,
  startPaymentReconciliation,
} from '@/lib/payment-orders';

const createAttempts = new Map<string, number[]>();
const CREATE_WINDOW_MS = 10 * 60 * 1000;
const CREATE_LIMIT = 8;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function redirect(url: string) {
  return new Response(null, { status: 302, headers: { Location: url } });
}

function clientIp(request: Request) {
  /** Caddy is the reverse proxy. Trust X-Forwarded-For only when TRUST_PROXY is enabled. */
  if (trustProxyEnabled()) {
    const forwarded = request.headers.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown';
    const realIp = request.headers.get('x-real-ip')?.trim();
    if (realIp) return realIp;
  }
  return 'unknown';
}

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (createAttempts.get(ip) ?? []).filter(at => now - at < CREATE_WINDOW_MS);
  if (recent.length >= CREATE_LIMIT) {
    createAttempts.set(ip, recent);
    return true;
  }
  recent.push(now);
  createAttempts.set(ip, recent);
  return false;
}

function frontendUrl(base: string, orderNumber: string, fallbackPath: string) {
  if (!base) {
    const fallback = new URL(fallbackPath, 'http://localhost');
    if (orderNumber) fallback.searchParams.set('order', orderNumber);
    return `${fallback.pathname}${fallback.search}`;
  }
  const url = new URL(base);
  if (orderNumber) url.searchParams.set('order', orderNumber);
  return url.toString();
}

async function parseBody(request: Request) {
  const text = await request.text();
  if (!text) return {};
  return JSON.parse(text) as Record<string, unknown>;
}

export async function handlePaymentApi(request: Request) {
  logPaymentStartup();
  startPaymentReconciliation();
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, '') || '/';
  const method = request.method.toUpperCase();
  const config = loadPaymentConfig();

  if (path === '/api/payment/public' && method === 'GET') {
    return json({ enabled: config.enabled });
  }

  if (path === '/api/payment/create' && method === 'POST') {
    if (!config.enabled) return json({ error: 'Online payment is unavailable.' }, 503);
    if (rateLimited(clientIp(request))) return json({ error: 'Too many payment attempts. Please wait and try again.' }, 429);
    await ensurePaymentSchema();
    const body = await parseBody(request);
    const orderNumber = String(body['orderNumber'] ?? '').trim();
    const checkoutToken = String(body['checkoutToken'] ?? '').trim();
    if (!orderNumber || !checkoutToken) return json({ error: 'Order reference is required.' }, 400);
    const order = await loadOrderByNumber(orderNumber);
    if (!order || !checkoutTokenMatches(checkoutToken, order.checkout_token_hash)) {
      return json({ error: 'This order cannot be paid online.' }, 403);
    }
    if (order.payment_status === 'paid') return json({ error: 'This order is already paid.' }, 409);
    if (order.payment_status === 'needs_review') return json({ error: 'This payment needs store review before another attempt.' }, 409);
    const attemptNumber = `${order.order_number}-${Date.now()}`;
    try {
      const registered = await registerOrder({
        orderNumber: attemptNumber,
        amountRupees: order.total,
        description: `GAME PLAY order ${order.order_number}`,
      });
      await saveGatewayAttempt(order.id, registered.orderId, attemptNumber);
      return json({ formUrl: registered.formUrl });
    } catch (error) {
      if (error instanceof MeezanPaymentError) {
        console.error(error.logDetail);
        return json({ error: error.customerMessage }, error.status);
      }
      throw error;
    }
  }

  if ((path === '/api/payment/return' || path === '/api/payment/fail') && method === 'GET') {
    const failure = frontendUrl(config.frontendFailureUrl, '', '/order-failed');
    if (!config.enabled) return redirect(failure);
    /** VERIFY: the bank appends orderId to returnUrl and failUrl. */
    const gatewayOrderId = (url.searchParams.get('orderId') || url.searchParams.get('orderid') || '').trim();
    if (!gatewayOrderId) return redirect(frontendUrl(config.frontendFailureUrl, '', '/order-failed'));
    try {
      const settled = await settleReturnedPayment(gatewayOrderId);
      if (settled.outcome === 'paid') return redirect(frontendUrl(config.frontendSuccessUrl, settled.orderNumber, '/order-success'));
      return redirect(frontendUrl(config.frontendFailureUrl, settled.orderNumber, '/order-failed'));
    } catch (error) {
      console.error('Payment return handling failed', error instanceof Error ? error.message : error);
      return redirect(frontendUrl(config.frontendFailureUrl, '', '/order-failed'));
    }
  }

  return null;
}
