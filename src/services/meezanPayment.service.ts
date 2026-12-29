import {
  isPaidOrderStatus,
  loadPaymentConfig,
  MEEZAN_REQUEST_TIMEOUT_MS,
  PAYMENT_LANGUAGE,
  PAYMENT_REGISTER_PATH,
  PAYMENT_STATUS_PATH,
  paymentEndpoint,
  toMinorUnits,
  type PaymentConfig,
} from '@/config/payment.config';

export type MeezanRegisterRequest = {
  orderNumber: string;
  amountRupees: number;
  description: string;
};

export type MeezanRegisterResponse = {
  orderId?: string;
  formUrl?: string;
  errorCode?: string | number;
  errorMessage?: string;
};

export type MeezanStatusRequest = {
  orderId?: string;
  orderNumber?: string;
};

export type MeezanStatusResponse = {
  orderStatus?: string | number;
  orderNumber?: string;
  orderId?: string;
  amount?: string | number;
  currency?: string | number;
  errorCode?: string | number;
  errorMessage?: string;
};

export class MeezanPaymentError extends Error {
  readonly customerMessage: string;
  readonly logDetail: string;
  readonly status: number;

  constructor(customerMessage: string, logDetail: string, status = 502) {
    super(customerMessage);
    this.name = 'MeezanPaymentError';
    this.customerMessage = customerMessage;
    this.logDetail = logDetail;
    this.status = status;
  }
}

function gatewayErrorCode(value: unknown) {
  if (value == null || value === '') return 0;
  const code = Number(value);
  return Number.isFinite(code) ? code : 1;
}

function formBody(fields: Record<string, string>) {
  return new URLSearchParams(fields).toString();
}

async function postGateway(path: string, fields: Record<string, string>, retryNetwork: boolean, config: PaymentConfig) {
  const url = paymentEndpoint(path, config);
  const body = formBody({
    userName: config.username,
    password: config.password,
    ...fields,
  });

  const attempt = async () => {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(MEEZAN_REQUEST_TIMEOUT_MS),
    });
    const text = await response.text();
    let payload: Record<string, unknown> = {};
    try {
      payload = text ? JSON.parse(text) as Record<string, unknown> : {};
    } catch {
      throw new MeezanPaymentError(
        'The payment gateway returned an unexpected response.',
        `Non-JSON gateway response (${response.status}) from ${path}`,
      );
    }
    if (!response.ok) {
      throw new MeezanPaymentError(
        'The payment gateway is unavailable right now.',
        `HTTP ${response.status} from ${path}: ${text.slice(0, 300)}`,
      );
    }
    return payload;
  };

  try {
    return await attempt();
  } catch (error) {
    const network = error instanceof MeezanPaymentError ? false : true;
    if (retryNetwork && network) {
      try {
        return await attempt();
      } catch (retryError) {
        if (retryError instanceof MeezanPaymentError) throw retryError;
        throw new MeezanPaymentError(
          'The payment gateway timed out. Please try again.',
          `Network error calling ${path}: ${retryError instanceof Error ? retryError.message : 'unknown'}`,
        );
      }
    }
    if (error instanceof MeezanPaymentError) throw error;
    throw new MeezanPaymentError(
      'The payment gateway timed out. Please try again.',
      `Network error calling ${path}: ${error instanceof Error ? error.message : 'unknown'}`,
    );
  }
}

function assertGatewayOk(payload: Record<string, unknown>, action: string) {
  const code = gatewayErrorCode(payload['errorCode']);
  if (code !== 0) {
    const raw = String(payload['errorMessage'] ?? 'Gateway error');
    console.error(`Meezan ${action} failed`, { errorCode: payload['errorCode'], errorMessage: raw });
    throw new MeezanPaymentError('Online payment could not be started. Please try again or choose another method.', `${action} errorCode=${payload['errorCode']} errorMessage=${raw}`);
  }
}

export async function registerOrder(input: MeezanRegisterRequest, config = loadPaymentConfig()): Promise<{ orderId: string; formUrl: string }> {
  if (!config.enabled) {
    throw new MeezanPaymentError('Online payment is unavailable.', 'PAYMENT_ENABLED is false', 503);
  }
  /** VERIFY: register.do field names. Never retry this call — a second register can create a second bank order. */
  const payload = await postGateway(PAYMENT_REGISTER_PATH, {
    orderNumber: input.orderNumber,
    amount: String(toMinorUnits(input.amountRupees)),
    currency: config.currencyCode,
    returnUrl: config.returnUrl,
    failUrl: config.failUrl,
    description: input.description,
    language: PAYMENT_LANGUAGE,
  }, false, config) as MeezanRegisterResponse;

  assertGatewayOk(payload as Record<string, unknown>, 'register.do');
  const orderId = String(payload.orderId ?? '').trim();
  const formUrl = String(payload.formUrl ?? '').trim();
  if (!orderId || !formUrl) {
    console.error('Meezan register.do missing orderId or formUrl', { hasOrderId: Boolean(orderId), hasFormUrl: Boolean(formUrl), errorCode: payload['errorCode'] });
    throw new MeezanPaymentError('Online payment could not be started. Please try again.', 'register.do succeeded without orderId/formUrl');
  }
  return { orderId, formUrl };
}

export async function getOrderStatus(input: MeezanStatusRequest, config = loadPaymentConfig()): Promise<MeezanStatusResponse> {
  if (!input.orderId && !input.orderNumber) {
    throw new MeezanPaymentError('Payment status could not be checked.', 'getOrderStatus requires orderId or orderNumber', 400);
  }
  const fields: Record<string, string> = {};
  if (input.orderId) fields.orderId = input.orderId;
  else if (input.orderNumber) fields.orderNumber = input.orderNumber;

  /** VERIFY: getOrderStatusExtended.do accepts orderId (preferred) or orderNumber. Status checks may retry once on network error. */
  const payload = await postGateway(PAYMENT_STATUS_PATH, fields, true, config) as MeezanStatusResponse;
  const code = gatewayErrorCode(payload['errorCode']);
  if (code !== 0) {
    console.error('Meezan getOrderStatusExtended.do failed', { errorCode: payload['errorCode'], errorMessage: payload['errorMessage'] });
    throw new MeezanPaymentError('Payment status could not be confirmed yet.', `status errorCode=${payload['errorCode']} errorMessage=${payload['errorMessage'] ?? ''}`);
  }
  return payload;
}

export function paymentMatchesOrder(status: MeezanStatusResponse, orderTotalRupees: number, currencyCode: string) {
  if (!isPaidOrderStatus(status.orderStatus)) return false;
  const amount = Number(status.amount);
  const currency = String(status.currency ?? '');
  return Number.isFinite(amount) && amount === toMinorUnits(orderTotalRupees) && currency === currencyCode;
}
