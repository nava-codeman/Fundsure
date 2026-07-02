const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/roles');
const { donateValidation } = require('../middleware/validate');

router.post('/create', authenticate, authorize('donor'), paymentController.createPayment);
router.post('/callback', paymentController.handleCallback);
router.get('/verify', authenticate, paymentController.verifyPayment);
router.post('/record', authenticate, authorize('donor'), donateValidation, paymentController.recordDonation);

module.exports = router;
