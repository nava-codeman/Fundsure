import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Head from 'next/head';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import PasswordStrengthMeter from '../components/PasswordStrengthMeter';
import { HiUser, HiMail, HiLockClosed, HiBadgeCheck, HiUserGroup, HiEye, HiEyeOff, HiCheck, HiX } from 'react-icons/hi';

const formVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
};

const fieldVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
};

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function Register() {
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '', role: 'donor',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const router = useRouter();
  const nameRef = useRef(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: '' });
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched({ ...touched, [name]: true });
    validateField(name, form[name]);
  };

  const validateField = (name, value) => {
    let err = '';
    if (name === 'name' && !value.trim()) err = 'Name is required';
    if (name === 'email') {
      if (!value.trim()) err = 'Email is required';
      else if (!validateEmail(value)) err = 'Invalid email format';
    }
    if (name === 'password') {
      if (!value) err = 'Password is required';
      else if (value.length < 6) err = 'Minimum 6 characters';
    }
    if (name === 'confirmPassword') {
      if (!value) err = 'Please confirm your password';
      else if (value !== form.password) err = 'Passwords do not match';
    }
    setErrors((prev) => ({ ...prev, [name]: err }));
    return !err;
  };

  const validate = () => {
    const fields = ['name', 'email', 'password', 'confirmPassword'];
    const errs = {};
    fields.forEach((f) => {
      const e = validateField(f, form[f]);
      if (!e) errs[f] = errors[f] || 'Required';
    });
    setErrors(errs);
    setTouched(Object.fromEntries(fields.map((f) => [f, true])));
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const user = await register({
        name: form.name, email: form.email,
        password: form.password, role: form.role,
      });
      toast.success('Account created successfully!');
      router.push(user.role === 'ngo' ? '/ngo/dashboard' : '/ngos');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const passwordMatch = form.password && form.confirmPassword && form.password === form.confirmPassword;
  const passwordMismatch = form.confirmPassword && form.password !== form.confirmPassword;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head>
        <title>Create Account | FundSure</title>
        <meta name="description" content="Join FundSure as a donor or NGO to start transparent, impactful fund management." />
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
              className="absolute -top-20 -left-20 w-40 h-40 bg-primary-50 rounded-full"
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 7, repeat: Infinity }}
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
              <h1 className="heading-lg text-2xl text-gray-900">Create Account</h1>
              <p className="text-gray-500 mt-1">Join FundSure today</p>
            </motion.div>

            <motion.form
              onSubmit={handleSubmit}
              className="relative space-y-4"
              variants={formVariants}
              initial="hidden"
              animate="visible"
            >
              <motion.div variants={fieldVariants}>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <div className="relative">
                  <HiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    ref={nameRef}
                    type="text" name="name" value={form.name}
                    onChange={handleChange} onBlur={handleBlur}
                    placeholder="John Doe"
                    className={`input-field pl-10 ${touched.name && errors.name ? 'ring-2 ring-red-300 border-red-400' : ''}`}
                  />
                </div>
                {touched.name && errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
              </motion.div>

              <motion.div variants={fieldVariants}>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <div className="relative">
                  <HiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="email" name="email" value={form.email}
                    onChange={handleChange} onBlur={handleBlur}
                    placeholder="you@example.com"
                    className={`input-field pl-10 ${touched.email && errors.email ? 'ring-2 ring-red-300 border-red-400' : ''}`}
                  />
                </div>
                {touched.email && errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
              </motion.div>

              <motion.div variants={fieldVariants}>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <HiLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type={showPassword ? 'text' : 'password'} name="password" value={form.password}
                    onChange={handleChange} onBlur={handleBlur}
                    placeholder="Min. 6 characters"
                    className={`input-field pl-10 pr-10 ${touched.password && errors.password ? 'ring-2 ring-red-300 border-red-400' : ''}`}
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" tabIndex={-1}>
                    {showPassword ? <HiEyeOff className="w-5 h-5" /> : <HiEye className="w-5 h-5" />}
                  </button>
                </div>
                {touched.password && errors.password && <p className="mt-1 text-xs text-red-500">{errors.password}</p>}
                <PasswordStrengthMeter password={form.password} />
              </motion.div>

              <motion.div variants={fieldVariants}>
                <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                <div className="relative">
                  <HiLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'} name="confirmPassword"
                    value={form.confirmPassword} onChange={handleChange} onBlur={handleBlur}
                    placeholder="Repeat your password"
                    className={`input-field pl-10 pr-10 ${touched.confirmPassword && errors.confirmPassword ? 'ring-2 ring-red-300 border-red-400' : ''}`}
                  />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" tabIndex={-1}>
                    {showConfirmPassword ? <HiEyeOff className="w-5 h-5" /> : <HiEye className="w-5 h-5" />}
                  </button>
                </div>
                {touched.confirmPassword && errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-500">{errors.confirmPassword}</p>
                )}
                <AnimatePresence>
                  {form.confirmPassword && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-1.5 flex items-center space-x-1.5 text-xs"
                    >
                      {passwordMatch ? (
                        <><HiCheck className="w-3.5 h-3.5 text-accent-500" /><span className="text-accent-600">Passwords match</span></>
                      ) : passwordMismatch ? (
                        <><HiX className="w-3.5 h-3.5 text-red-500" /><span className="text-red-500">Passwords do not match</span></>
                      ) : null}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              <motion.div variants={fieldVariants}>
                <label className="block text-sm font-medium text-gray-700 mb-2">I want to register as</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { role: 'donor', icon: HiUserGroup, label: 'Donor' },
                    { role: 'ngo', icon: HiBadgeCheck, label: 'NGO' },
                  ].map(({ role, icon: Icon, label }) => (
                    <motion.button
                      key={role}
                      type="button"
                      onClick={() => setForm({ ...form, role })}
                      className={`p-3 rounded-xl border-2 text-center transition-all ${
                        form.role === role
                          ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-sm'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      <motion.div
                        animate={form.role === role ? { scale: [1, 1.15, 1] } : {}}
                        transition={{ duration: 0.3 }}
                      >
                        <Icon className="w-5 h-5 mx-auto mb-1" />
                      </motion.div>
                      <span className="text-sm font-medium">{label}</span>
                    </motion.button>
                  ))}
                </div>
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
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <span>Create Account</span>
                  )}
                </motion.button>
              </motion.div>
            </motion.form>

            <motion.div
              className="mt-6 text-center text-sm text-gray-500"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
            >
              Already have an account?{' '}
              <Link href="/login" className="text-primary-600 font-medium hover:underline">Sign in</Link>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
