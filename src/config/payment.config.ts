import { config as loadEnv } from 'dotenv';

loadEnv();

/** VERIFY: Meezan/RBS paid status. Change this constant if the bank PDF uses another code. */
export const MEEZAN_PAID_ORDER_STATUS = 2;

/** VERIFY: declined / reversed statuses treated as terminal failures during reconciliation. */
export const MEEZAN_FAILED_ORDER_STATUSES = [3, 6] as const;

/** VERIFY: PKR numeric ISO code. Override with MBL_CURRENCY_CODE. */
export const DEFAULT_MBL_CURRENCY_CODE = '586';

/** VERIFY: Rs. 1 = 100 minor units (paisa). */
export const MINOR_UNITS_PER_RUPEE = 100;

export const MEEZAN_REQUEST_TIMEOUT_MS = 15_000;
export const PAYMENT_REGISTER_PATH = 'register.do';
export const PAYMENT_STATUS_PATH = 'getOrderStatusExtended.do';
export const PAYMENT_LANGUAGE = 'en';

export type PaymentMode = 'live' | 'sandbox';

export type PaymentConfig = {
  enabled: boolean;
  mode: PaymentMode;
  baseUrl: string;
  username: string;
  password: string;
  currencyCode: string;
  appBaseUrl: string;
  frontendSuccessUrl: string;
  frontendFailureUrl: string;
  returnUrl: string;
  failUrl: string;
  gatewayHost: string;
};

let cached: PaymentConfig | null = null;
let startupLogged = false;

function env(name: string) {
  return (process.env[name] ?? '').trim();
}

function required(name: string, missing: string[]) {
  const value = env(name);
  if (!value) missing.push(name);
  return value;
}

function assertPaymentUrl(name: string, value: string, live: boolean) {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Payment config: ${name} must be a valid URL.`);
  }
  if (live && parsed.protocol !== 'https:') {
    throw new Error(`Payment config: ${name} must use https in live mode.`);
  }
  const localHttp = parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
  if (parsed.protocol !== 'https:' && !(localHttp && process.env['NODE_ENV'] !== 'production')) {
    throw new Error(`Payment config: ${name} must use https.`);
  }
  return parsed.toString().replace(/\/$/, '');
}

export function isGatewaySuccess(errorCode: unknown) {
  if (errorCode == null || errorCode === '') return true;
  return String(errorCode).trim() === '0';
}

export function trustProxyEnabled() {
  const raw = env('TRUST_PROXY').toLowerCase();
  if (raw === 'false' || raw === '0') return false;
  return true;
}

function joinUrl(base: string, path: string) {
  return `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
}

/** VERIFY: amount is sent in minor units as an integer. */
export function toMinorUnits(rupees: number) {
  if (!Number.isFinite(rupees) || rupees < 0) throw new Error('Order amount is invalid.');
  return Math.round(rupees * MINOR_UNITS_PER_RUPEE);
}

export function isPaidOrderStatus(status: unknown) {
  return Number(status) === MEEZAN_PAID_ORDER_STATUS;
}

export function isFailedOrderStatus(status: unknown) {
  return (MEEZAN_FAILED_ORDER_STATUSES as readonly number[]).includes(Number(status));
}

export function loadPaymentConfig(force = false): PaymentConfig {
  if (cached && !force) return cached;

  const enabled = env('PAYMENT_ENABLED').toLowerCase() === 'true';
  const modeRaw = env('MBL_MODE').toLowerCase();
  const mode: PaymentMode = modeRaw === 'live' ? 'live' : 'sandbox';
  const missing: string[] = [];

  if (enabled) {
    if (modeRaw !== 'live' && modeRaw !== 'sandbox') missing.push('MBL_MODE');
    if (mode === 'live') {
      required('MBL_BASE_URL_LIVE', missing);
      required('MBL_USERNAME_LIVE', missing);
      required('MBL_PASSWORD_LIVE', missing);
    } else {
      required('MBL_BASE_URL_SANDBOX', missing);
      required('MBL_USERNAME_SANDBOX', missing);
      required('MBL_PASSWORD_SANDBOX', missing);
    }
    required('MBL_CURRENCY_CODE', missing);
    required('APP_BASE_URL', missing);
    required('FRONTEND_SUCCESS_URL', missing);
    required('FRONTEND_FAILURE_URL', missing);
    if (missing.length) {
      throw new Error(`Payment config: missing ${missing.join(', ')}.`);
    }
  }

  const baseUrl = mode === 'live' ? env('MBL_BASE_URL_LIVE') : env('MBL_BASE_URL_SANDBOX');
  const username = mode === 'live' ? env('MBL_USERNAME_LIVE') : env('MBL_USERNAME_SANDBOX');
  const password = mode === 'live' ? env('MBL_PASSWORD_LIVE') : env('MBL_PASSWORD_SANDBOX');
  const live = mode === 'live';
  const appBaseUrl = enabled ? assertPaymentUrl('APP_BASE_URL', env('APP_BASE_URL'), live) : env('APP_BASE_URL');
  const frontendSuccessUrl = enabled ? assertPaymentUrl('FRONTEND_SUCCESS_URL', env('FRONTEND_SUCCESS_URL'), live) : env('FRONTEND_SUCCESS_URL');
  const frontendFailureUrl = enabled ? assertPaymentUrl('FRONTEND_FAILURE_URL', env('FRONTEND_FAILURE_URL'), live) : env('FRONTEND_FAILURE_URL');

  let gatewayHost = '';
  if (baseUrl) {
    try {
      gatewayHost = new URL(baseUrl).host;
    } catch {
      if (enabled) throw new Error(`Payment config: ${mode === 'live' ? 'MBL_BASE_URL_LIVE' : 'MBL_BASE_URL_SANDBOX'} must be a valid URL.`);
    }
  }

  cached = {
    enabled,
    mode,
    baseUrl,
    username,
    password,
    currencyCode: env('MBL_CURRENCY_CODE') || DEFAULT_MBL_CURRENCY_CODE,
    appBaseUrl,
    frontendSuccessUrl,
    frontendFailureUrl,
    returnUrl: appBaseUrl ? `${appBaseUrl}/api/payment/return` : '',
    failUrl: appBaseUrl ? `${appBaseUrl}/api/payment/fail` : '',
    gatewayHost,
  };
  if (enabled && live) {
    assertPaymentUrl('returnUrl', cached.returnUrl, true);
    assertPaymentUrl('failUrl', cached.failUrl, true);
  }
  return cached;
}

export function paymentStartupSummary(config = loadPaymentConfig()) {
  if (!config.enabled) return 'Payment mode: DISABLED';
  return `Payment mode: ${config.mode.toUpperCase()}, gateway host: ${config.gatewayHost}`;
}

export function logPaymentStartup() {
  if (startupLogged) return;
  startupLogged = true;
  const config = loadPaymentConfig();
  console.info(paymentStartupSummary(config));
}

export function paymentEndpoint(path: string, config = loadPaymentConfig()) {
  return joinUrl(config.baseUrl, path);
}

export function resetPaymentConfigCache() {
  cached = null;
  startupLogged = false;
}
