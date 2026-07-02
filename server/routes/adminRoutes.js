const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/roles');

router.use(authenticate, authorize('admin'));

router.get('/users', adminController.getAllUsers);
router.put('/user/:id/approve', adminController.approveUser);
router.put('/user/:id/reject', adminController.rejectUser);
router.put('/user/:id/deactivate', adminController.deactivateUser);
router.put('/user/:id/activate', adminController.activateUser);
router.get('/ngos', adminController.getAllNGOs);
router.put('/ngo/:id/verify', adminController.verifyNGO);
router.put('/ngo/:id/approve', adminController.approveNGO);
router.put('/ngo/:id/reject', adminController.rejectNGO);
router.put('/user/:id/role', adminController.updateUserRole);
router.get('/fund-requests/review', adminController.reviewFundRequests);
router.get('/fund-requests', adminController.getAllFundRequests);
router.put('/fund-request/:id/approve', adminController.approveFundRequest);
router.put('/fund-request/:id/reject', adminController.rejectFundRequest);
router.get('/transactions', adminController.getAllTransactions);
router.get('/dashboard', adminController.getDashboardStats);
router.get('/reports', adminController.generateReports);

module.exports = router;
