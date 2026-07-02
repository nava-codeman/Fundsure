const express = require('express');
const router = express.Router();
const ngoController = require('../controllers/ngoController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/roles');
const upload = require('../middleware/upload');
const { ngoRegistrationValidation, fundRequestValidation } = require('../middleware/validate');

router.get('/', ngoController.getAllNGOs);
router.post('/register', authenticate, authorize('ngo'), ngoRegistrationValidation, ngoController.registerNGO);
router.get('/my/profile', authenticate, authorize('ngo'), ngoController.getMyNGO);
router.get('/my/dashboard', authenticate, authorize('ngo'), ngoController.getDashboard);
router.post('/fund-request', authenticate, authorize('ngo'), fundRequestValidation, ngoController.submitFundRequest);
router.get('/my/fund-requests', authenticate, authorize('ngo'), ngoController.getMyFundRequests);
router.get('/my/requests/status', authenticate, authorize('ngo'), ngoController.trackRequestStatus);
router.put('/profile', authenticate, authorize('ngo'), ngoController.updateNGOProfile);
router.post('/documents/upload', authenticate, authorize('ngo'), upload.array('documents', 5), ngoController.uploadDocuments);
router.get('/documents', authenticate, authorize('ngo'), ngoController.getMyDocuments);
router.put('/fund-request/:id', authenticate, authorize('ngo'), ngoController.updateFundRequest);
router.delete('/fund-request/:id', authenticate, authorize('ngo'), ngoController.deleteFundRequest);
router.get('/:id', ngoController.getNGOById);

module.exports = router;
