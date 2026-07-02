const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const db = require('../config/db');

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });

    const user = await db.findOne('users', { email });
    if (!user) return res.status(200).json({ message: 'If that email exists, a reset link has been sent.' });

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpires = new Date(Date.now() + 3600000).toISOString();

    await db.update('users', user.id, { resetToken, resetExpires });

    console.log(`\n========================================`);
    console.log(`  PASSWORD RESET`);
    console.log(`  Email: ${email}`);
    console.log(`  Token: ${resetToken}`);
    console.log(`  Expires: ${resetExpires}`);
    console.log(`  Use: PUT /api/auth/reset-password with { email, token, newPassword }`);
    console.log(`========================================\n`);

    res.status(200).json({ message: 'If that email exists, a reset link has been sent.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Failed to process request', error: error.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, token, newPassword } = req.body;
    if (!email || !token || !newPassword) {
      return res.status(400).json({ message: 'Email, token, and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const user = await db.findOne('users', { email });
    if (!user) return res.status(400).json({ message: 'Invalid or expired reset token' });
    if (user.resetToken !== token) return res.status(400).json({ message: 'Invalid or expired reset token' });
    if (new Date(user.resetExpires) < new Date()) return res.status(400).json({ message: 'Reset token has expired' });

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(newPassword, salt);
    await db.update('users', user.id, { password: hashed, resetToken: null, resetExpires: null });

    res.status(200).json({ message: 'Password reset successfully. You can now login with your new password.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Failed to reset password', error: error.message });
  }
};
