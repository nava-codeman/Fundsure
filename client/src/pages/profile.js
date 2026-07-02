import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { authAPI } from '../services/api';
import Navbar from '../components/Navbar';
import PasswordStrengthMeter from '../components/PasswordStrengthMeter';
import toast from 'react-hot-toast';
import { HiUser, HiMail, HiLockClosed, HiEye, HiEyeOff, HiSave, HiArrowLeft } from 'react-icons/hi';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const router = useRouter();
  const nameRef = useRef(null);

  const [profile, setProfile] = useState({ name: '', email: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    setProfile({ name: user.name || '', email: user.email || '' });
    nameRef.current?.focus();
  }, [user, router]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!profile.name.trim()) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      await updateProfile({ name: profile.name.trim(), email: profile.email.trim() });
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      toast.error('Fill in all password fields'); return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters'); return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Passwords do not match'); return;
    }
    setChangingPassword(true);
    try {
      await authAPI.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success('Password changed');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setChangingPassword(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head>
        <title>Profile | FundSure</title>
        <meta name="description" content="Manage your FundSure account profile, update personal information, and change your password." />
      </Head>
      <Navbar />
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-12">
        <motion.div initial="hidden" animate="visible" variants={fadeUp}>
          <button onClick={() => router.back()} className="flex items-center space-x-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6 transition-colors">
            <HiArrowLeft className="w-4 h-4" /><span>Back</span>
          </button>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-6">
            <div className="flex items-center space-x-4 mb-8">
              <motion.div
                className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center text-xl font-bold text-primary-600"
                whileHover={{ scale: 1.05 }}
              >
                {user.name?.charAt(0).toUpperCase()}
              </motion.div>
              <div>
                <h1 className="heading-lg text-2xl font-bold text-gray-900">Profile</h1>
                <p className="text-sm text-gray-500 capitalize">{user.role}</p>
              </div>
            </div>

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <div className="relative">
                  <HiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input ref={nameRef} type="text" value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="input-field pl-10" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <div className="relative">
                  <HiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input type="email" value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    className="input-field pl-10" />
                </div>
              </div>
              <motion.button type="submit" disabled={saving}
                className="btn-primary flex items-center space-x-2"
                whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
                <HiSave className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </motion.button>
            </form>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <h2 className="heading-md text-lg font-semibold text-gray-900 mb-6">Change Password</h2>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                <div className="relative">
                  <HiLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input type={showCurrent ? 'text' : 'password'} value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    className="input-field pl-10 pr-10" placeholder="Enter current password" />
                  <button type="button" onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" tabIndex={-1}>
                    {showCurrent ? <HiEyeOff className="w-5 h-5" /> : <HiEye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                <div className="relative">
                  <HiLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input type={showNew ? 'text' : 'password'} value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    className="input-field pl-10 pr-10" placeholder="Min. 6 characters" />
                  <button type="button" onClick={() => setShowNew(!showNew)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" tabIndex={-1}>
                    {showNew ? <HiEyeOff className="w-5 h-5" /> : <HiEye className="w-5 h-5" />}
                  </button>
                </div>
                <PasswordStrengthMeter password={passwordForm.newPassword} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                <div className="relative">
                  <HiLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input type={showConfirm ? 'text' : 'password'} value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    className="input-field pl-10 pr-10" placeholder="Repeat new password" />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" tabIndex={-1}>
                    {showConfirm ? <HiEyeOff className="w-5 h-5" /> : <HiEye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <motion.button type="submit" disabled={changingPassword}
                  className="btn-primary flex items-center space-x-2"
                  whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
                  <HiLockClosed className="w-4 h-4" />
                  <span>{changingPassword ? 'Updating...' : 'Update Password'}</span>
                </motion.button>
              </div>
            </form>
          </div>

          <div className="mt-6 text-center">
            <button onClick={logout} className="text-sm text-red-500 hover:text-red-600 hover:underline transition-colors">
              Sign out of your account
            </button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
