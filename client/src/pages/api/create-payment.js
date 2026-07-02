import crypto from 'crypto';

const MERCHANT_ID = process.env.PHONEPE_MERCHANT_ID || 'PGTESTPAYUAT86';
const SALT_KEY = process.env.PHONEPE_SALT_KEY || '96434309-7796-489d-8924-ab56988a6076';
const SALT_INDEX = process.env.PHONEPE_SALT_INDEX || '1';
const BASE_URL = (process.env.PHONEPE_BASE_URL || 'https://api-preprod.phonepe.com/apis/pg-sandbox').replace(/\/+$/, '');
const REDIRECT_URL = process.env.PHONEPE_REDIRECT_URL || 'http://localhost:3000/payment/callback';
const CALLBACK_URL = process.env.PHONEPE_CALLBACK_URL || 'http://localhost:5000/api/payment/callback';

function createChecksum(base64Payload, endpoint) {
  const hash = crypto.createHash('sha256').update(base64Payload + endpoint + SALT_KEY).digest('hex');
  return hash + '###' + SALT_INDEX;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed', allowed: 'POST' });
  }

  try {
    const { ngoId, amount, fundRequestId } = req.body;

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const token = authHeader.split(' ')[1];
    let donorId;
    try {
      const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
      donorId = payload.id;
    } catch {
      return res.status(401).json({ message: 'Invalid token' });
    }

    const merchantTransactionId = 'FS' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 8).toUpperCase();

    const payPayload = {
      merchantId: MERCHANT_ID,
      merchantTransactionId,
      merchantUserId: donorId,
      amount: Math.round(parseFloat(amount) * 100),
      redirectUrl: `${REDIRECT_URL}?transactionId=${merchantTransactionId}`,
      redirectMode: 'REDIRECT',
      callbackUrl: CALLBACK_URL,
      paymentInstrument: { type: 'PAY_PAGE' },
    };

    const base64Payload = Buffer.from(JSON.stringify(payPayload)).toString('base64');
    const endpoint = '/pg/v1/pay';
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
      return res.status(200).json({
        redirectUrl: data.data.instrumentResponse.redirectInfo.url,
        merchantTransactionId,
      });
    }

    if (data.code === 'KEY_NOT_CONFIGURED') {
      return res.status(200).json({
        demo: true,
        merchantTransactionId,
        amount,
        ngoId,
        fundRequestId,
        message: 'PhonePe sandbox credentials not configured — using demo mode',
      });
    }

    console.error('PhonePe API error:', data);
    return res.status(400).json({
      message: data.message || 'PhonePe payment initiation failed',
      code: data.code,
    });
  } catch (error) {
    console.error('Create payment error:', error);
    return res.status(200).json({
      demo: true,
      merchantTransactionId: 'FS' + Date.now().toString(36).toUpperCase(),
      message: 'PhonePe unavailable — using demo mode',
    });
  }
}
