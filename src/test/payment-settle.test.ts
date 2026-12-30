import { beforeEach, describe, expect, it, vi } from 'vitest';

const query = vi.fn();
const connect = vi.fn();

vi.mock('@/lib/db', () => ({
  query: (...args: unknown[]) => query(...args),
  db: () => ({ connect }),
}));

describe('Payment settlement', () => {
  beforeEach(() => {
    query.mockReset();
    connect.mockReset();
    process.env['PAYMENT_ENABLED'] = 'true';
    process.env['MBL_MODE'] = 'sandbox';
    process.env['MBL_BASE_URL_SANDBOX'] = 'https://test-securepayment.meezanbank.com:9716/payment/rest/';
    process.env['MBL_USERNAME_SANDBOX'] = 'sandbox-user';
    process.env['MBL_PASSWORD_SANDBOX'] = 'sandbox-pass';
    process.env['MBL_CURRENCY_CODE'] = '586';
    process.env['APP_BASE_URL'] = 'https://gameplay.example';
    process.env['FRONTEND_SUCCESS_URL'] = 'https://gameplay.example/order-success';
    process.env['FRONTEND_FAILURE_URL'] = 'https://gameplay.example/order-failed';
  });

  it('sets needs_review and does not reduce stock when a paid response has the wrong amount', async () => {
    const { resetPaymentConfigCache } = await import('@/config/payment.config');
    resetPaymentConfigCache();
    query.mockResolvedValue({ rows: [], rowCount: 1 });
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { applyGatewayStatus } = await import('@/lib/payment-orders');
    const outcome = await applyGatewayStatus({
      id: 12,
      order_number: 'GP-00012',
      total: 1500,
      payment_status: 'pending',
      payment_method: 'card',
      gateway_order_id: 'gw-mismatch',
      gateway_order_number: 'GP-00012-1',
      checkout_token_hash: 'hash',
      customer_email: 'ali@example.com',
    }, { orderStatus: 2, amount: 100, currency: '586' });

    expect(outcome).toBe('needs_review');
    expect(connect).not.toHaveBeenCalled();
    expect(query).toHaveBeenCalledWith(expect.stringContaining("payment_status = 'needs_review'"), [12]);
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('amount or currency does not match'),
      expect.objectContaining({ gatewayOrderId: 'gw-mismatch' }),
    );
    error.mockRestore();
  });

  it('does not mark paid or reduce stock again when the return URL is repeated', async () => {
    const { resetPaymentConfigCache } = await import('@/config/payment.config');
    resetPaymentConfigCache();
    const { applyGatewayStatus } = await import('@/lib/payment-orders');
    const outcome = await applyGatewayStatus({
      id: 12,
      order_number: 'GP-00012',
      total: 1500,
      payment_status: 'paid',
      payment_method: 'card',
      gateway_order_id: 'gw-paid',
      gateway_order_number: 'GP-00012-1',
      checkout_token_hash: 'hash',
      customer_email: 'ali@example.com',
    }, { orderStatus: 2, amount: 150000, currency: '586' });

    expect(outcome).toBe('paid');
    expect(connect).not.toHaveBeenCalled();
    expect(query).not.toHaveBeenCalled();
  });
});
