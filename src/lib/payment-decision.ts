import { isFailedOrderStatus, isPaidOrderStatus } from '@/config/payment.config';
import { paymentMatchesOrder, type MeezanStatusResponse } from '@/services/meezanPayment.service';

export type PaymentDecision = 'paid' | 'failed' | 'needs_review' | 'pending' | 'unchanged';

export function decidePaymentOutcome(
  currentStatus: string,
  gateway: MeezanStatusResponse,
  orderTotalRupees: number,
  currencyCode: string,
): PaymentDecision {
  if (currentStatus === 'paid' || currentStatus === 'needs_review' || currentStatus === 'refunded') return 'unchanged';
  if (isPaidOrderStatus(gateway.orderStatus)) {
    return paymentMatchesOrder(gateway, orderTotalRupees, currencyCode) ? 'paid' : 'needs_review';
  }
  if (isFailedOrderStatus(gateway.orderStatus)) return 'failed';
  return 'pending';
}
