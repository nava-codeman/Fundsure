const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const phonepe = require('../config/phonepe');

exports.createPayment = async (req, res) => {
  try {
    const { ngoId, amount, fundRequestId } = req.body;
    const donorId = req.userId;

    const ngo = await db.findById('ngos', ngoId);
    if (!ngo) return res.status(404).json({ message: 'NGO not found' });
    if (ngo.status !== 'approved') return res.status(400).json({ message: 'NGO is not yet approved' });

    const merchantTransactionId = 'FS' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substr(2, 6).toUpperCase();

    if (!phonepe.isConfigured()) {
      return res.json({
        demo: true,
        merchantTransactionId,
        ngoId,
        amount: parseFloat(amount),
        fundRequestId,
      });
    }

    const result = await phonepe.createPayment({
      merchantTransactionId,
      amount: parseFloat(amount),
      donorId,
      ngoId,
      ngoName: ngo.name,
      fundRequestId,
    });

    res.json(result);
  } catch (error) {
    console.error('PhonePe payment error:', error);
    res.status(500).json({ message: 'Failed to initiate payment', error: error.message });
  }
};

exports.handleCallback = async (req, res) => {
  try {
    const response = req.body.response ? JSON.parse(Buffer.from(req.body.response, 'base64').toString()) : null;
    if (!response) return res.status(200).send('OK');

    const merchantTransactionId = response.data?.merchantTransactionId;
    if (!merchantTransactionId) return res.status(200).send('OK');

    const donorId = response.data?.merchantUserId;
    const amount = response.data?.amount ? response.data.amount / 100 : 0;
    const ngoId = response.data?.metadata?.ngoId;

    if (response.code === 'PAYMENT_SUCCESS' && ngoId && amount > 0) {
      await processDonation(null, null, donorId, ngoId, amount, null);
    }
    res.status(200).send('OK');
  } catch (error) {
    console.error('PhonePe callback error:', error);
    res.status(200).send('OK');
  }
};

exports.verifyPayment = async (req, res) => {
  try {
    const { transactionId } = req.query;
    if (!transactionId) return res.status(400).json({ message: 'Transaction ID required' });

    if (!phonepe.isConfigured()) {
      return res.json({ success: true, demo: true, message: 'Demo mode — donation would be recorded' });
    }

    const status = await phonepe.checkStatus(transactionId);
    res.json(status);
  } catch (error) {
    console.error('PhonePe verify error:', error);
    res.status(500).json({ message: 'Failed to verify payment', error: error.message });
  }
};

exports.recordDonation = async (req, res) => {
  try {
    const { ngoId, amount, fundRequestId, transactionId: clientTxnId } = req.body;
    const donorId = req.userId;
    await processDonation(req, res, donorId, ngoId, parseFloat(amount), fundRequestId);
  } catch (error) {
    console.error('Record donation error:', error);
    res.status(500).json({ message: 'Failed to record donation', error: error.message });
  }
};

async function processDonation(req, res, donorId, ngoId, amount, fundRequestId) {
  const ngo = await db.findById('ngos', ngoId);
  if (!ngo) {
    if (res) return res.status(404).json({ message: 'NGO not found' });
    return;
  }

  let targetRequest = null;
  if (fundRequestId) {
    targetRequest = await db.findById('fundRequests', fundRequestId);
    if (!targetRequest || targetRequest.ngoId !== ngoId) {
      if (res) return res.status(404).json({ message: 'Fund request not found for this NGO' });
      return;
    }
    if (targetRequest.status !== 'approved') {
      if (res) return res.status(400).json({ message: 'Can only donate to approved fund requests' });
      return;
    }
  }

  const donation = await db.create('donations', {
    donorId,
    ngoId,
    ngoName: ngo.name,
    fundRequestId: fundRequestId || null,
    amount: parseFloat(amount),
    transactionId: uuidv4(),
  });

  const newTotalFunds = (ngo.totalFunds || 0) + parseFloat(amount);
  await db.update('ngos', ngoId, { totalFunds: newTotalFunds });

  if (targetRequest) {
    const newRaised = (targetRequest.amountRaised || 0) + parseFloat(amount);
    await db.update('fundRequests', fundRequestId, { amountRaised: newRaised });
  }

  const donor = await db.findById('users', donorId);
  await db.create('transactions', {
    type: 'donation',
    amount: parseFloat(amount),
    donorId,
    donorName: donor ? donor.name : 'Anonymous',
    ngoId,
    ngoName: ngo.name,
    description: `Donation of ₹${amount} to ${ngo.name}`,
    status: 'completed',
  });

  if (res) {
    res.status(201).json({
      message: 'Donation successful!',
      donation: { ...donation, ngoName: ngo.name },
    });
  }
}
