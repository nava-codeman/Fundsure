const express = require('express');
const router = express.Router();
const donorController = require('../controllers/donorController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/roles');
const { donateValidation } = require('../middleware/validate');

router.get('/my-donations', authenticate, authorize('donor'), donorController.getMyDonations);
router.get('/fund-requests', authenticate, authorize('donor'), donorController.searchFundRequests);
router.get('/browse-ngos', authenticate, authorize('donor'), donorController.browseNGOs);

module.exports = router;
