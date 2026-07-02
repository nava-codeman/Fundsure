const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const passwordController = require('../controllers/passwordController');
const authenticate = require('../middleware/auth');
const { registerValidation, loginValidation, updateProfileValidation, changePasswordValidation } = require('../middleware/validate');

router.post('/register', registerValidation, authController.register);
router.post('/login', loginValidation, authController.login);
router.post('/google', authController.googleLogin);
router.post('/google/register', authController.googleRegister);
router.get('/me', authenticate, authController.getMe);
router.put('/profile', authenticate, updateProfileValidation, authController.updateProfile);
router.put('/password', authenticate, changePasswordValidation, authController.changePassword);
router.post('/forgot-password', passwordController.forgotPassword);
router.put('/reset-password', passwordController.resetPassword);

module.exports = router;
