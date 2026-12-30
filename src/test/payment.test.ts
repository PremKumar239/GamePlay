import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isGatewaySuccess, isPaidOrderStatus, resetPaymentConfigCache, toMinorUnits } from '@/config/payment.config';
import { decidePaymentOutcome } from '@/lib/payment-decision';
import { getOrderStatus, paymentMatchesOrder, registerOrder } from '@/services/meezanPayment.service';

function paymentEnv() {
  process.env['PAYMENT_ENABLED'] = 'true';
  process.env['MBL_MODE'] = 'sandbox';
  process.env['MBL_BASE_URL_SANDBOX'] = 'https://test-securepayment.meezanbank.com:9716/payment/rest/';
  process.env['MBL_USERNAME_SANDBOX'] = 'sandbox-user';
  process.env['MBL_PASSWORD_SANDBOX'] = 'sandbox-pass';
  process.env['MBL_CURRENCY_CODE'] = '586';
  process.env['APP_BASE_URL'] = 'https://gameplay.example';
  process.env['FRONTEND_SUCCESS_URL'] = 'https://gameplay.example/order-success';
  process.env['FRONTEND_FAILURE_URL'] = 'https://gameplay.example/order-failed';
  resetPaymentConfigCache();
}

describe('Meezan payment helpers', () => {
  it('converts rupees to integer minor units', () => {
    expect(toMinorUnits(1500)).toBe(150000);
    expect(toMinorUnits(1)).toBe(100);
  });

  it('treats only orderStatus 2 as paid', () => {
    expect(isPaidOrderStatus(2)).toBe(true);
    expect(isPaidOrderStatus('2')).toBe(true);
    expect(isPaidOrderStatus(0)).toBe(false);
    expect(isPaidOrderStatus(6)).toBe(false);
  });

  it('treats errorCode 0 and "0" as gateway success', () => {
    expect(isGatewaySuccess(0)).toBe(true);
    expect(isGatewaySuccess('0')).toBe(true);
    expect(isGatewaySuccess(5)).toBe(false);
    expect(isGatewaySuccess('5')).toBe(false);
  });

  it('requires matching amount and currency before marking paid', () => {
    expect(paymentMatchesOrder({ orderStatus: 2, amount: 150000, currency: '586' }, 1500, '586')).toBe(true);
    expect(paymentMatchesOrder({ orderStatus: 2, amount: 100, currency: '586' }, 1500, '586')).toBe(false);
    expect(paymentMatchesOrder({ orderStatus: 2, amount: 150000, currency: '840' }, 1500, '586')).toBe(false);
    expect(paymentMatchesOrder({ orderStatus: 6, amount: 150000, currency: '586' }, 1500, '586')).toBe(false);
  });
});

describe('Meezan payment decisions', () => {
  it('marks a matching paid gateway response as paid', () => {
    expect(decidePaymentOutcome('pending', { orderStatus: 2, amount: 150000, currency: '586' }, 1500, '586')).toBe('paid');
  });

  it('marks a declined gateway response as failed', () => {
    expect(decidePaymentOutcome('pending', { orderStatus: 6, amount: 150000, currency: '586' }, 1500, '586')).toBe('failed');
  });

  it('sends an amount or currency mismatch to needs_review instead of failed', () => {
    expect(decidePaymentOutcome('pending', { orderStatus: 2, amount: 100, currency: '586' }, 1500, '586')).toBe('needs_review');
    expect(decidePaymentOutcome('pending', { orderStatus: 2, amount: 150000, currency: '840' }, 1500, '586')).toBe('needs_review');
  });

  it('does not change an already paid or needs_review order on a repeated return', () => {
    expect(decidePaymentOutcome('paid', { orderStatus: 2, amount: 150000, currency: '586' }, 1500, '586')).toBe('unchanged');
    expect(decidePaymentOutcome('needs_review', { orderStatus: 2, amount: 100, currency: '586' }, 1500, '586')).toBe('unchanged');
  });
});

describe('Meezan gateway parsing', () => {
  beforeEach(() => {
    paymentEnv();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetPaymentConfigCache();
  });

  it('accepts register.do success when errorCode is the number 0', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      errorCode: 0,
      orderId: 'gw-1',
      formUrl: 'https://bank.example/pay',
    }), { status: 200 })));
    await expect(registerOrder({ orderNumber: 'GP-00001-1', amountRupees: 1500, description: 'test' })).resolves.toEqual({
      orderId: 'gw-1',
      formUrl: 'https://bank.example/pay',
    });
  });

  it('accepts register.do success when errorCode is the string "0"', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      errorCode: '0',
      orderId: 'gw-2',
      formUrl: 'https://bank.example/pay',
    }), { status: 200 })));
    await expect(registerOrder({ orderNumber: 'GP-00001-2', amountRupees: 1500, description: 'test' })).resolves.toEqual({
      orderId: 'gw-2',
      formUrl: 'https://bank.example/pay',
    });
  });

  it('accepts getOrderStatusExtended.do when errorCode is "0" or 0', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      errorCode: '0',
      orderStatus: 2,
      amount: 150000,
      currency: '586',
    }), { status: 200 })));
    await expect(getOrderStatus({ orderId: 'gw-1' })).resolves.toMatchObject({ orderStatus: 2, amount: 150000 });

    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      errorCode: 0,
      orderStatus: 6,
      amount: 150000,
      currency: '586',
    }), { status: 200 })));
    await expect(getOrderStatus({ orderId: 'gw-1' })).resolves.toMatchObject({ orderStatus: 6 });
  });
});

describe('Live payment URLs', () => {
  afterEach(() => {
    resetPaymentConfigCache();
    process.env['MBL_MODE'] = 'sandbox';
    process.env['APP_BASE_URL'] = 'https://gameplay.example';
  });

  it('refuses live return and fail URLs that are not https', async () => {
    process.env['PAYMENT_ENABLED'] = 'true';
    process.env['MBL_MODE'] = 'live';
    process.env['MBL_BASE_URL_LIVE'] = 'https://acquiring.meezanbank.com/payment/rest/';
    process.env['MBL_USERNAME_LIVE'] = 'live-user';
    process.env['MBL_PASSWORD_LIVE'] = 'live-pass';
    process.env['MBL_CURRENCY_CODE'] = '586';
    process.env['APP_BASE_URL'] = 'http://localhost:8080';
    process.env['FRONTEND_SUCCESS_URL'] = 'http://localhost:8080/order-success';
    process.env['FRONTEND_FAILURE_URL'] = 'http://localhost:8080/order-failed';
    resetPaymentConfigCache();
    const { loadPaymentConfig } = await import('@/config/payment.config');
    expect(() => loadPaymentConfig(true)).toThrow(/https in live mode/);
  });
});
