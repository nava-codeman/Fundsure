const crypto = require('crypto');

const MERCHANT_ID = process.env.PHONEPE_MERCHANT_ID;
const SALT_KEY = process.env.PHONEPE_SALT_KEY;
const SALT_INDEX = process.env.PHONEPE_SALT_INDEX || '1';
const BASE_URL = (process.env.PHONEPE_BASE_URL || 'https://api-preprod.phonepe.com/apis/pg-sandbox').replace(/\/+$/, '');
const REDIRECT_URL = process.env.PHONEPE_REDIRECT_URL || 'http://localhost:3000/payment/callback';
const CALLBACK_URL = process.env.PHONEPE_CALLBACK_URL || 'http://localhost:5000/api/payment/callback';

const isConfigured = () => !!(MERCHANT_ID && SALT_KEY && SALT_KEY !== 'your-phonepe-salt-key');

function createChecksum(base64Payload, endpoint) {
  const hash = crypto.createHash('sha256').update(base64Payload + endpoint + SALT_KEY).digest('hex');
  return hash + '###' + SALT_INDEX;
}

exports.createPayment = async ({ merchantTransactionId, amount, donorId, ngoId, ngoName, fundRequestId }) => {
  if (!isConfigured()) {
    return { demo: true, merchantTransactionId, amount, ngoId, fundRequestId };
  }

  const payload = {
    merchantId: MERCHANT_ID,
    merchantTransactionId,
    merchantUserId: donorId,
    amount: Math.round(parseFloat(amount) * 100),
    redirectUrl: `${REDIRECT_URL}?transactionId=${merchantTransactionId}`,
    redirectMode: 'REDIRECT',
    callbackUrl: CALLBACK_URL,
    paymentInstrument: { type: 'PAY_PAGE' },
  };

  const endpoint = '/pg/v1/pay';
  const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64');
  const checksum = createChecksum(base64Payload, endpoint);

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-VERIFY': checksum,
    },
    body: JSON.stringify({ request: base64Payload }),
  });

  const data = await response.json();
  if (data.success && data.data && data.data.instrumentResponse && data.data.instrumentResponse.redirectInfo) {
    return { redirectUrl: data.data.instrumentResponse.redirectInfo.url, merchantTransactionId };
  }
  if (data.code === 'KEY_NOT_CONFIGURED') {
    return { demo: true, merchantTransactionId, amount, ngoId, fundRequestId };
  }
  throw new Error(data.message || 'PhonePe payment creation failed');
};

exports.checkStatus = async (merchantTransactionId) => {
  if (!isConfigured()) {
    return { demo: true, success: true, merchantTransactionId };
  }

  const endpoint = `/pg/v1/status/${MERCHANT_ID}/${merchantTransactionId}`;
  const checksum = crypto.createHash('sha256').update(endpoint + SALT_KEY).digest('hex') + '###' + SALT_INDEX;

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'GET',
    headers: { 'X-VERIFY': checksum, 'Content-Type': 'application/json' },
  });

  const data = await response.json();
  if (data.code === 'KEY_NOT_CONFIGURED') {
    return { demo: true, success: true, merchantTransactionId };
  }
  return {
    success: data.code === 'PAYMENT_SUCCESS',
    transactionId: data.data?.transactionId,
    amount: data.data?.amount ? data.data.amount / 100 : null,
    state: data.data?.state,
    response: data,
  };
};

exports.isConfigured = isConfigured;
