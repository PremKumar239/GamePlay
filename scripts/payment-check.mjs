const mode = (process.env.MBL_MODE || '').trim().toLowerCase();
const enabled = (process.env.PAYMENT_ENABLED || '').trim().toLowerCase() === 'true';
const live = mode === 'live';
const baseUrl = live ? process.env.MBL_BASE_URL_LIVE : process.env.MBL_BASE_URL_SANDBOX;
const username = live ? process.env.MBL_USERNAME_LIVE : process.env.MBL_USERNAME_SANDBOX;
const password = live ? process.env.MBL_PASSWORD_LIVE : process.env.MBL_PASSWORD_SANDBOX;
const currency = process.env.MBL_CURRENCY_CODE || '586';

function hostOf(value) {
  try {
    return new URL(value).host;
  } catch {
    return '';
  }
}

if (!enabled) {
  console.log('Payment mode: DISABLED');
  process.exit(0);
}

if (mode !== 'live' && mode !== 'sandbox') {
  console.error('MBL_MODE must be live or sandbox.');
  process.exit(1);
}

if (!baseUrl || !username || !password) {
  console.error(`Missing ${live ? 'live' : 'sandbox'} gateway URL or credentials.`);
  process.exit(1);
}

const host = hostOf(baseUrl);
console.log(`Payment mode: ${mode.toUpperCase()}, gateway host: ${host}`);
console.log(`Currency code: ${currency}`);
console.log(`Username configured: ${username ? 'yes' : 'no'}`);

if (live) {
  const probe = await fetch(baseUrl, { method: 'GET', signal: AbortSignal.timeout(15000) }).catch(error => error);
  if (probe instanceof Error) {
    console.error(`Live gateway host is not reachable: ${probe.message}`);
    process.exit(1);
  }
  console.log(`Live host reachable (HTTP ${probe.status}). No test payment was created.`);
  process.exit(0);
}

const body = new URLSearchParams({
  userName: username,
  password,
  orderNumber: `CHECK-${Date.now()}`,
  amount: '100',
  currency,
  returnUrl: process.env.APP_BASE_URL ? `${process.env.APP_BASE_URL.replace(/\/$/, '')}/api/payment/return` : 'https://example.invalid/return',
  failUrl: process.env.APP_BASE_URL ? `${process.env.APP_BASE_URL.replace(/\/$/, '')}/api/payment/fail` : 'https://example.invalid/fail',
  description: 'GAME PLAY sandbox credential check',
  language: 'en',
});

const response = await fetch(`${baseUrl.replace(/\/$/, '')}/register.do`, {
  method: 'POST',
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body,
  signal: AbortSignal.timeout(15000),
});
const payload = await response.json().catch(() => ({}));
if (String(payload.errorCode ?? '0') !== '0' || !payload.formUrl) {
  console.error(`Sandbox register.do failed: errorCode=${payload.errorCode ?? 'none'} errorMessage=${payload.errorMessage ?? 'missing formUrl'}`);
  process.exit(1);
}
console.log('Sandbox register.do succeeded. formUrl received.');
