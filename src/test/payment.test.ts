import { describe, expect, it } from 'vitest';
import { isPaidOrderStatus, toMinorUnits } from '@/config/payment.config';
import { paymentMatchesOrder } from '@/services/meezanPayment.service';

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

  it('requires matching amount and currency before marking paid', () => {
    expect(paymentMatchesOrder({ orderStatus: 2, amount: 150000, currency: '586' }, 1500, '586')).toBe(true);
    expect(paymentMatchesOrder({ orderStatus: 2, amount: 100, currency: '586' }, 1500, '586')).toBe(false);
    expect(paymentMatchesOrder({ orderStatus: 2, amount: 150000, currency: '840' }, 1500, '586')).toBe(false);
    expect(paymentMatchesOrder({ orderStatus: 6, amount: 150000, currency: '586' }, 1500, '586')).toBe(false);
  });
});
