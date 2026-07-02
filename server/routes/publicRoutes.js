const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

router.get('/dashboard', publicController.getDashboardStats);
router.get('/fund-requests', publicController.getFundRequests);

module.exports = router;
