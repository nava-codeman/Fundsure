import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Head from 'next/head';
import { motion } from 'framer-motion';
import { useRouter } from 'next/router';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import Modal from '../components/Modal';
import { HiMail, HiLockClosed, HiShieldCheck, HiEye, HiEyeOff, HiKey, HiArrowRight, HiUserGroup, HiHeart } from 'react-icons/hi';
import { FcGoogle } from 'react-icons/fc';

const formVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07, delayChildren: 0.15 },
  },
};

const fieldVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [pendingGoogleUser, setPendingGoogleUser] = useState(null);
  const [roleSubmitting, setRoleSubmitting] = useState(false);
  const { login, googleLogin, googleRegister } = useAuth();
  const router = useRouter();
  const emailRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem('fundsure_remembered_email');
    if (saved) {
      setForm((prev) => ({ ...prev, email: saved }));
      setRemember(true);
    }
    emailRef.current?.focus();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: '' });
  };

  const validate = () => {
    const errs = {};
    if (!form.email.trim()) errs.email = 'Email is required';
    else if (!validateEmail(form.email)) errs.email = 'Invalid email format';
    if (!form.password) errs.password = 'Password is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      if (remember) localStorage.setItem('fundsure_remembered_email', form.email);
      else localStorage.removeItem('fundsure_remembered_email');
      toast.success(`Welcome back, ${user.name}!`);
      if (user.role === 'admin') router.push('/admin/dashboard');
      else if (user.role === 'ngo') router.push('/ngo/dashboard');
      else router.push('/ngos');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      const result = await googleLogin();
      if (result.needsRole) {
        setPendingGoogleUser({ firebaseUser: result.firebaseUser, idToken: result.idToken });
        setShowRoleModal(true);
        return;
      }
      const user = result.user;
      toast.success(`Welcome, ${user.name}!`);
      if (user.role === 'admin') router.push('/admin/dashboard');
      else if (user.role === 'ngo') router.push('/ngo/dashboard');
      else router.push('/ngos');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Google sign-in failed');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleRoleSelect = async (role) => {
    if (!pendingGoogleUser) return;
    setRoleSubmitting(true);
    try {
      const user = await googleRegister(pendingGoogleUser.idToken, role);
      setShowRoleModal(false);
      setPendingGoogleUser(null);
      toast.success(`Welcome, ${user.name}!`);
      if (user.role === 'ngo') router.push('/ngo/dashboard');
      else router.push('/ngos');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Account creation failed');
    } finally {
      setRoleSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    router.push('/forgot-password');
  };

  const fillCredentials = (email, password) => {
    setForm({ email, password });
    setErrors({});
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head>
        <title>Sign In | FundSure</title>
        <meta name="description" content="Sign in to your FundSure account to manage donations, track NGO funds, or administer the platform." />
      </Head>
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <motion.div
          className="w-full max-w-md"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 relative overflow-hidden">
            <motion.div
              className="absolute -top-20 -right-20 w-40 h-40 bg-primary-50 rounded-full"
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 6, repeat: Infinity }}
            />

            <motion.div
              className="relative text-center mb-8"
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <motion.img
                src="/LOGO_FUNDSURE-removebg-preview.png"
                alt="FundSure Logo"
                className="h-16 w-16 mx-auto mb-4 object-contain"
                whileHover={{ rotate: [0, -5, 5, 0], scale: 1.05 }}
                transition={{ duration: 0.4 }}
              />
              <h1 className="heading-lg text-2xl text-gray-900">Welcome Back</h1>
              <p className="text-gray-500 mt-1">Sign in to your FundSure account</p>
            </motion.div>

            <motion.form
              onSubmit={handleSubmit}
              className="relative space-y-4"
              variants={formVariants}
              initial="hidden"
              animate="visible"
            >
              <motion.div variants={fieldVariants}>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <div className="relative">
                  <HiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    ref={emailRef}
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className={`input-field pl-10 ${errors.email ? 'ring-2 ring-red-300 border-red-400' : ''}`}
                  />
                </div>
                {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
              </motion.div>

              <motion.div variants={fieldVariants}>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <HiLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    className={`input-field pl-10 pr-10 ${errors.password ? 'ring-2 ring-red-300 border-red-400' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? <HiEyeOff className="w-5 h-5" /> : <HiEye className="w-5 h-5" />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password}</p>}
              </motion.div>

              <motion.div variants={fieldVariants} className="flex items-center justify-between">
                <label className="flex items-center space-x-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={() => setRemember(!remember)}
                    className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                  />
                  <span className="text-sm text-gray-600">Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-sm text-primary-600 hover:text-primary-700 font-medium hover:underline transition-colors"
                >
                  Forgot password?
                </button>
              </motion.div>

              <motion.div variants={fieldVariants}>
                <motion.button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full flex items-center justify-center space-x-2"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {loading ? (
                    <>
                      <div className="loading-dots"><span /><span /><span /></div>
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <HiArrowRight className="w-4 h-4" />
                    </>
                  )}
                </motion.button>
              </motion.div>
            </motion.form>

            <motion.div
              className="relative mt-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.45 }}
            >
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-white px-4 text-gray-400">or continue with</span>
              </div>
            </motion.div>

            <motion.div
              className="mt-6"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <motion.button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
                className="w-full flex items-center justify-center space-x-3 px-4 py-2.5 border border-gray-300 rounded-xl text-gray-700 font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
              >
                <FcGoogle className="w-5 h-5" />
                <span>{googleLoading ? 'Signing in...' : 'Sign in with Google'}</span>
              </motion.button>
            </motion.div>

            <motion.div
              className="mt-6 text-center text-sm text-gray-500"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.55 }}
            >
              Don&apos;t have an account?{' '}
              <Link href="/register" className="text-primary-600 font-medium hover:underline">
                Register here
              </Link>
            </motion.div>

            <motion.div
              className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-100"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <div className="flex items-center space-x-2 mb-3">
                <HiShieldCheck className="w-4 h-4 text-primary-500" />
                <p className="text-xs font-semibold text-gray-700">Test Credentials</p>
              </div>
              <div className="text-xs text-gray-500 space-y-1.5">
                {[
                  ['Admin', 'admin@fundsure.com', 'admin123'],
                  ['Donor', 'donor@example.com', 'password123'],
                  ['NGO', 'ngo1@example.com', 'password123'],
                ].map(([role, email, pass]) => (
                  <motion.button
                    key={role}
                    type="button"
                    onClick={() => fillCredentials(email, pass)}
                    className="w-full flex items-center justify-between p-1.5 rounded-lg hover:bg-white transition-colors cursor-pointer"
                    whileHover={{ x: 3 }}
                  >
                    <span className="font-medium text-gray-600">{role}:</span>
                    <span className="flex items-center space-x-1">
                      <HiKey className="w-3 h-3 text-gray-400" />
                      <span>{email}</span>
                    </span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>

      <Modal isOpen={showRoleModal} onClose={() => { if (!roleSubmitting) { setShowRoleModal(false); setPendingGoogleUser(null); } }} title="Choose Your Role" size="max-w-md">
        <div className="space-y-3">
          <p className="text-sm text-gray-500 text-center">Welcome{pendingGoogleUser?.firebaseUser?.name ? `, ${pendingGoogleUser.firebaseUser.name}` : ''}! Choose how you'd like to use FundSure.</p>
          <motion.button
            onClick={() => handleGoogleRoleSelect('donor')}
            disabled={roleSubmitting}
            className="w-full flex items-center space-x-4 p-4 rounded-xl border-2 border-gray-200 hover:border-primary-400 hover:bg-primary-50/50 transition-all disabled:opacity-50 text-left"
            whileHover={{ scale: 1.02, x: 4 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
              <HiHeart className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">Donor</p>
              <p className="text-sm text-gray-500">Browse NGOs and donate to causes you care about</p>
            </div>
          </motion.button>
          <motion.button
            onClick={() => handleGoogleRoleSelect('ngo')}
            disabled={roleSubmitting}
            className="w-full flex items-center space-x-4 p-4 rounded-xl border-2 border-gray-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-all disabled:opacity-50 text-left"
            whileHover={{ scale: 1.02, x: 4 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
              <HiUserGroup className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">NGO / Organization</p>
              <p className="text-sm text-gray-500">Register your NGO and create fund requests</p>
            </div>
          </motion.button>
          {roleSubmitting && (
            <div className="flex justify-center py-2">
              <div className="loading-dots"><span /><span /><span /></div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
