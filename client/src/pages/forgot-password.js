import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Head from 'next/head';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import { authAPI } from '../services/api';
import { HiMail, HiArrowLeft, HiKey } from 'react-icons/hi';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const emailRef = useRef(null);

  useEffect(() => { emailRef.current?.focus(); }, []);

  const handleSendReset = async (e) => {
    e.preventDefault();
    if (!email.trim()) { toast.error('Enter your email'); return; }
    setLoading(true);
    try {
      await authAPI.forgotPassword({ email: email.trim() });
      setSent(true);
      toast.success('Reset link sent! Check console for the token (dev mode).');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send reset link');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!token || !newPassword) { toast.error('Enter the token and new password'); return; }
    if (newPassword.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (newPassword !== confirmPassword) { toast.error('Passwords do not match'); return; }
    setResetting(true);
    try {
      await authAPI.resetPassword({ email, token, newPassword });
      setResetDone(true);
      toast.success('Password reset successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setResetting(false);
    }
  };

  if (resetDone) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Head><title>Password Reset | FundSure</title></Head>
        <Navbar />
        <div className="flex-1 flex items-center justify-center px-4">
          <motion.div className="text-center max-w-md" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <HiKey className="w-16 h-16 text-accent-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Password Reset Complete</h1>
            <p className="text-gray-500 mb-6">You can now sign in with your new password.</p>
            <Link href="/login" className="btn-primary inline-flex items-center space-x-2">
              <span>Sign In</span>
            </Link>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head>
        <title>Forgot Password | FundSure</title>
      </Head>
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <motion.div
          className="w-full max-w-md"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <Link href="/login" className="flex items-center space-x-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6 transition-colors">
              <HiArrowLeft className="w-4 h-4" /><span>Back to login</span>
            </Link>

            <motion.img src="/LOGO_FUNDSURE-removebg-preview.png" alt="FundSure" className="h-16 w-16 mx-auto mb-4 object-contain"
              whileHover={{ rotate: [0, -5, 5, 0], transition: { duration: 0.4 } }} />
            <h1 className="text-2xl font-bold text-gray-900 text-center mb-2">Reset Password</h1>
            <p className="text-gray-500 text-center text-sm mb-8">
              {sent ? 'Enter the reset token from the server console and choose a new password.' : 'Enter your email to receive a password reset link.'}
            </p>

            {!sent ? (
              <form onSubmit={handleSendReset} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <div className="relative">
                    <HiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input ref={emailRef} type="email" value={email}
                      onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
                      className="input-field pl-10" required />
                  </div>
                </div>
                <motion.button type="submit" disabled={loading}
                  className="btn-primary w-full"
                  whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </motion.button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reset Token</label>
                  <input type="text" value={token} onChange={(e) => setToken(e.target.value)}
                    className="input-field" placeholder="Paste the token from server console" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                  <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                    className="input-field" placeholder="Min. 6 characters" minLength={6} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                  <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                    className="input-field" placeholder="Repeat new password" required />
                </div>
                <motion.button type="submit" disabled={resetting}
                  className="btn-primary w-full"
                  whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
                  {resetting ? 'Resetting...' : 'Reset Password'}
                </motion.button>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
