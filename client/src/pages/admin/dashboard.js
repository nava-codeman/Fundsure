import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Head from 'next/head';
import Link from 'next/link';
import { useAuth } from '../../contexts/AuthContext';
import { adminAPI } from '../../services/api';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import LoadingSpinner from '../../components/LoadingSpinner';
import ConfirmDialog from '../../components/ConfirmDialog';
import toast from 'react-hot-toast';
import {
  HiChartBar, HiOfficeBuilding, HiUserGroup, HiCurrencyDollar,
  HiDocumentText, HiDownload, HiCheck, HiX, HiBan, HiRefresh,
  HiSearch, HiShieldCheck, HiClock, HiBadgeCheck, HiExclamation,
  HiFilter, HiDotsVertical, HiEye, HiUserCircle, HiMail,
  HiCalendar, HiTrendingUp, HiArrowUp, HiArrowDown,
} from 'react-icons/hi';

const fadeSlide = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

const statCardVariants = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: (i) => ({
    opacity: 1, scale: 1,
    transition: { delay: i * 0.06, type: 'spring', stiffness: 200, damping: 18 },
  }),
};

const rowVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: (i) => ({
    opacity: 1, x: 0,
    transition: { delay: i * 0.025, duration: 0.2 },
  }),
};

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: HiChartBar, desc: 'Platform overview & quick actions' },
  { id: 'ngos', label: 'NGOs', icon: HiOfficeBuilding, desc: 'Manage NGO registrations & verification' },
  { id: 'users', label: 'Users', icon: HiUserGroup, desc: 'View & manage platform users' },
  { id: 'requests', label: 'Requests', icon: HiDocumentText, desc: 'Approve or reject fund requests' },
  { id: 'transactions', label: 'Transactions', icon: HiCurrencyDollar, desc: 'All donation & fund transactions' },
  { id: 'reports', label: 'Reports', icon: HiDownload, desc: 'Platform analytics & export data' },
];

function CountUp({ value, suffix = '', prefix = '', duration = 1200 }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef(null);
  const raf = useRef(null);

  useEffect(() => {
    if (raf.current) cancelAnimationFrame(raf.current);
    const from = display;
    if (from === value) return;
    let start;
    const animate = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.floor(from + (value - from) * eased));
      if (p < 1) raf.current = requestAnimationFrame(animate);
    };
    raf.current = requestAnimationFrame(animate);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [value, duration]);

  return <span ref={ref}>{prefix}{display.toLocaleString()}{suffix}</span>;
}

function StatusBadge({ status, size = 'sm' }) {
  const map = {
    approved: { cls: 'badge-approved', label: 'Verified' },
    pending: { cls: 'badge-pending', label: 'Pending' },
    pending_verification: { cls: 'badge-pending-verification', label: 'Pending Verification' },
    under_review: { cls: 'badge-under-review', label: 'Under Review' },
    rejected: { cls: 'badge-rejected', label: 'Rejected' },
    completed: { cls: 'badge-approved', label: 'Completed' },
    donation: { cls: 'bg-green-100 text-green-700', label: 'Donation' },
    fund_request: { cls: 'bg-blue-100 text-blue-700', label: 'Fund Request' },
    admin: { cls: 'bg-purple-100 text-purple-700', label: 'Admin' },
    donor: { cls: 'bg-green-100 text-green-700', label: 'Donor' },
    ngo: { cls: 'bg-blue-100 text-blue-700', label: 'NGO' },
  };
  const s = map[status] || { cls: 'badge-pending', label: status };
  return <span className={`${s.cls} ${size === 'xs' ? 'text-[10px] px-2 py-0.5' : ''}`}>{s.label}</span>;
}

function ActionButton({ icon: Icon, onClick, color, label }) {
  return (
    <motion.button
      onClick={onClick}
      className={`p-1.5 rounded-lg transition-all ${color}`}
      whileHover={{ scale: 1.12 }}
      whileTap={{ scale: 0.85 }}
      title={label}
    >
      <Icon className="w-4 h-4" />
    </motion.button>
  );
}

function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <motion.div className="text-center py-16 bg-white rounded-xl border border-gray-100" variants={fadeSlide} initial="hidden" animate="visible">
      <Icon className="w-14 h-14 text-gray-300 mx-auto mb-4" />
      <p className="text-gray-500 font-medium text-lg">{title}</p>
      <p className="text-sm text-gray-400 mt-1 mb-4">{message}</p>
      {action && action}
    </motion.div>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [ngos, setNgos] = useState([]);
  const [users, setUsers] = useState([]);
  const [fundRequests, setFundRequests] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, type: null, id: null, extra: null });
  const [searchQueries, setSearchQueries] = useState({ ngos: '', users: '', requests: '', transactions: '' });
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const searchRef = useRef(null);

  const loadReports = useCallback(async () => {
    setReportLoading(true);
    try {
      const res = await adminAPI.getReports();
      setReportData(res.data);
    } catch {} finally {
      setReportLoading(false);
    }
  }, []);

  const handleExportCSV = async () => {
    try {
      const res = await adminAPI.getReports({ type: 'csv' });
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fundsure-report-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Report exported!');
    } catch {
      toast.error('Failed to export report');
    }
  };

  useEffect(() => {
    if (activeTab === 'reports' && !reportData) loadReports();
  }, [activeTab, reportData, loadReports]);

  const loadData = useCallback(async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setRefreshing(true);
    else setLoading(true);
    try {
      const [statsRes, ngoRes, userRes, reqRes, txRes] = await Promise.all([
        adminAPI.getDashboard(),
        adminAPI.getNGOs({}),
        adminAPI.getUsers(),
        adminAPI.getFundRequests({}),
        adminAPI.getTransactions(),
      ]);
      setStats(statsRes.data.stats);
      setNgos(ngoRes.data.ngos || []);
      setUsers(userRes.data.users || []);
      setFundRequests(reqRes.data.fundRequests || []);
      setTransactions(txRes.data.transactions || []);
      setLastUpdated(new Date());
    } catch {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    const interval = setInterval(() => loadData(true), 30000);
    return () => clearInterval(interval);
  }, [loadData]);

  const handleVerifyNGO = async (id) => {
    try { await adminAPI.verifyNGO(id); toast.success('NGO moved to Under Review'); loadData(); }
    catch { toast.error('Failed to verify NGO'); }
  };

  const handleApproveNGO = async (id) => {
    try { await adminAPI.approveNGO(id); toast.success('NGO verified!'); loadData(); }
    catch { toast.error('Failed to approve NGO'); }
  };

  const confirmRejectNGO = (id, name) => {
    setConfirmDialog({ isOpen: true, type: 'reject-ngo', id, extra: name });
  };

  const handleRejectNGO = async () => {
    try {
      await adminAPI.rejectNGO(confirmDialog.id);
      toast.success('NGO rejected');
      setConfirmDialog({ isOpen: false, type: null, id: null, extra: null });
      loadData();
    } catch {
      toast.error('Failed to reject NGO');
    }
  };

  const handleApproveUser = async (id) => {
    try { await adminAPI.approveUser(id); toast.success('User approved!'); loadData(); }
    catch { toast.error('Failed to approve user'); }
  };

  const confirmRejectUser = (id, name) => {
    setConfirmDialog({ isOpen: true, type: 'reject-user', id, extra: name });
  };

  const handleRejectUser = async () => {
    try {
      await adminAPI.rejectUser(confirmDialog.id);
      toast.success('User rejected');
      setConfirmDialog({ isOpen: false, type: null, id: null, extra: null });
      loadData();
    } catch {
      toast.error('Failed to reject user');
    }
  };

  const handleApproveRequest = async (id) => {
    try { await adminAPI.approveFundRequest(id); toast.success('Fund request approved!'); loadData(); }
    catch { toast.error('Failed to approve request'); }
  };

  const confirmRejectRequest = (id, title) => {
    setConfirmDialog({ isOpen: true, type: 'reject-request', id, extra: title });
  };

  const handleRejectRequest = async () => {
    try {
      await adminAPI.rejectFundRequest(confirmDialog.id);
      toast.success('Fund request rejected');
      setConfirmDialog({ isOpen: false, type: null, id: null, extra: null });
      loadData();
    } catch {
      toast.error('Failed to reject request');
    }
  };

  const confirmToggleUser = (id, action) => {
    setConfirmDialog({ isOpen: true, type: action === 'deactivate' ? 'deactivate-user' : 'activate-user', id });
  };

  const handleToggleUser = async () => {
    const { type, id } = confirmDialog;
    try {
      if (type === 'deactivate-user') {
        await adminAPI.deactivateUser(id);
        toast.success('User deactivated');
      } else {
        await adminAPI.activateUser(id);
        toast.success('User activated');
      }
      setConfirmDialog({ isOpen: false, type: null, id: null, extra: null });
      loadData();
    } catch {
      toast.error('Failed to update user status');
    }
  };

  const filteredNGOs = useMemo(() => {
    const q = searchQueries.ngos.toLowerCase();
    return ngos.filter(n =>
      !q || n.name?.toLowerCase().includes(q) ||
      n.userName?.toLowerCase().includes(q) ||
      n.registrationNumber?.toLowerCase().includes(q)
    );
  }, [ngos, searchQueries.ngos]);

  const filteredUsers = useMemo(() => {
    const q = searchQueries.users.toLowerCase();
    return users.filter(u => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      return !q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
    });
  }, [users, searchQueries.users, roleFilter, statusFilter]);

  const filteredRequests = useMemo(() => {
    const q = searchQueries.requests.toLowerCase();
    return fundRequests.filter(fr =>
      !q || fr.title?.toLowerCase().includes(q) ||
      fr.ngoName?.toLowerCase().includes(q) ||
      fr.description?.toLowerCase().includes(q)
    );
  }, [fundRequests, searchQueries.requests]);

  const filteredTransactions = useMemo(() => {
    const q = searchQueries.transactions.toLowerCase();
    return transactions.filter(tx =>
      !q || tx.description?.toLowerCase().includes(q) ||
      tx.ngoName?.toLowerCase().includes(q) ||
      tx.donorName?.toLowerCase().includes(q)
    );
  }, [transactions, searchQueries.transactions]);

  const pendingNGOs = ngos.filter(n => n.status === 'pending' || n.status === 'pending_verification');
  const pendingRequests = fundRequests.filter(fr => fr.status === 'pending');
  const recentDonations = transactions.filter(tx => tx.type === 'donation').slice(0, 6);

  const confirmDialogProps = useMemo(() => {
    const { type, extra } = confirmDialog;
    switch (type) {
      case 'reject-ngo':
        return { title: 'Reject NGO', message: `Are you sure you want to reject "${extra || 'this NGO'}"? This action cannot be undone.`, confirmText: 'Reject', onConfirm: handleRejectNGO };
      case 'reject-user':
        return { title: 'Reject User', message: `Are you sure you want to reject "${extra || 'this user'}"? They will not be able to log in.`, confirmText: 'Reject', onConfirm: handleRejectUser };
      case 'reject-request':
        return { title: 'Reject Fund Request', message: `Are you sure you want to reject "${extra || 'this request'}"? This action cannot be undone.`, confirmText: 'Reject', onConfirm: handleRejectRequest };
      case 'deactivate-user':
        return { title: 'Deactivate User', message: 'This will disable the user account. They will not be able to log in.', confirmText: 'Deactivate', onConfirm: handleToggleUser };
      case 'activate-user':
        return { title: 'Activate User', message: 'This will re-enable the user account.', confirmText: 'Activate', onConfirm: handleToggleUser };
      default:
        return { title: '', message: '', confirmText: '', onConfirm: () => {} };
    }
  }, [confirmDialog]);

  if (loading) return <><Navbar /><LoadingSpinner fullScreen text="Loading admin panel..." /></>;

  return (
    <ProtectedRoute roles={['admin']}>
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Head>
          <title>Admin Panel | FundSure</title>
          <meta name="description" content="Admin panel for managing NGOs, users, fund requests, and platform transactions on FundSure." />
        </Head>
        <Navbar />

        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="heading-lg text-2xl sm:text-3xl font-bold text-gray-900">
                  {TABS.find(t => t.id === activeTab)?.label || 'Admin'}
                </h1>
                <p className="text-sm text-gray-500 mt-0.5">
                  {TABS.find(t => t.id === activeTab)?.desc}
                </p>
              </div>
              <div className="flex items-center space-x-3">
                {lastUpdated && (
                  <span className="hidden sm:flex items-center space-x-1.5 text-xs text-gray-400 bg-white px-3 py-1.5 rounded-full border border-gray-100">
                    <HiClock className="w-3 h-3" />
                    <span>{lastUpdated.toLocaleTimeString()}</span>
                  </span>
                )}
                <motion.button
                  onClick={() => loadData(true)}
                  disabled={refreshing}
                  className="btn-secondary text-sm py-2 px-3 flex items-center space-x-1.5"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <HiRefresh className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Refresh</span>
                </motion.button>
              </div>
            </div>

            {/* Tab bar */}
            <div className="flex space-x-1 bg-white rounded-xl p-1 border border-gray-100 mb-6 overflow-x-auto shadow-sm">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const badge = tab.id === 'ngos' ? pendingNGOs.length :
                  tab.id === 'requests' ? pendingRequests.length : null;
                return (
                  <motion.button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex items-center space-x-2 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex-shrink-0 ${
                      isActive ? 'bg-primary-600 text-white shadow-sm' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                    whileHover={{ scale: isActive ? 1 : 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    layout
                  >
                    <tab.icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                    {badge != null && badge > 0 && (
                      <span className={`ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
                        isActive ? 'bg-white/20 text-white' : 'bg-red-100 text-red-600'
                      }`}>
                        {badge}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div key={activeTab} variants={fadeSlide} initial="hidden" animate="visible" exit="exit">
                {/* ========== DASHBOARD TAB ========== */}
                {activeTab === 'dashboard' && stats && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {[
                        { label: 'Total Users', value: stats.totalUsers, icon: HiUserGroup, color: 'text-blue-600', bg: 'bg-blue-100', change: '+12%' },
                        { label: 'Total NGOs', value: stats.totalNGOs, icon: HiOfficeBuilding, color: 'text-emerald-600', bg: 'bg-emerald-100', change: '+3' },
                        { label: 'Total Funds', value: stats.totalFunds, icon: HiCurrencyDollar, color: 'text-purple-600', bg: 'bg-purple-100', prefix: '₹' },
                        { label: 'Donations', value: stats.totalDonations, icon: HiBadgeCheck, color: 'text-accent-600', bg: 'bg-accent-100' },
                      ].map((item, i) => (
                        <motion.div key={item.label} className="glass-panel rounded-2xl p-5 hover:shadow-md"
                          variants={statCardVariants} initial="hidden" animate="visible" custom={i} whileHover={{ y: -2 }}>
                          <div className="flex items-center justify-between mb-3">
                            <div className={`p-2.5 rounded-xl ${item.bg}`}>
                              <item.icon className={`w-5 h-5 ${item.color}`} />
                            </div>
                            {item.change && (
                              <span className="flex items-center space-x-0.5 text-[11px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                                <HiArrowUp className="w-3 h-3" />
                                <span>{item.change}</span>
                              </span>
                            )}
                          </div>
                          <p className="stat-value text-2xl font-bold text-gray-900">
                            {item.prefix || ''}<CountUp value={typeof item.value === 'number' ? item.value : 0} />
                          </p>
                          <p className="text-xs text-gray-500 mt-1">{item.label}</p>
                        </motion.div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      {/* NGO Status */}
                      <motion.div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-5" variants={fadeSlide}>
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="heading-md font-semibold text-gray-900">NGO Verification Pipeline</h3>
                          <button onClick={() => setActiveTab('ngos')} className="text-xs text-primary-600 hover:underline font-medium">View all</button>
                        </div>
                        <div className="space-y-3">
                          {[
                            { label: 'Verified', value: stats.approvedNGOs, color: 'bg-accent-500', count: stats.approvedNGOs },
                            { label: 'Under Review', value: stats.underReviewNGOs || 0, color: 'bg-blue-400', count: stats.underReviewNGOs || 0 },
                            { label: 'Pending Verification', value: stats.pendingNGOs || 0, color: 'bg-purple-400', count: stats.pendingNGOs || 0 },
                          ].map(({ label, value, color, count }) => {
                            const pct = stats.totalNGOs > 0 ? (value / stats.totalNGOs) * 100 : 0;
                            return (
                              <div key={label} className="group">
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="text-sm text-gray-600 group-hover:text-gray-900 transition-colors">{label}</span>
                                  <span className="text-sm font-semibold text-gray-900">{count}</span>
                                </div>
                                <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                                  <motion.div className={`${color} h-2.5 rounded-full`}
                                    initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                                    transition={{ duration: 1, ease: 'easeOut' }} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </motion.div>

                      {/* Quick Actions */}
                      <motion.div className="bg-white rounded-2xl border border-gray-100 p-5" variants={fadeSlide}>
                        <h3 className="heading-md font-semibold text-gray-900 mb-4">Quick Actions</h3>
                        <div className="space-y-2.5">
                          <motion.button onClick={() => setActiveTab('ngos')}
                            className="w-full flex items-center justify-between p-3 bg-amber-50 rounded-xl hover:bg-amber-100 transition-colors text-left"
                            whileHover={{ x: 3 }} whileTap={{ scale: 0.99 }}>
                            <div className="flex items-center space-x-3">
                              <HiExclamation className="w-5 h-5 text-amber-600" />
                              <div>
                                <p className="text-sm font-medium text-amber-800">Pending NGOs</p>
                                <p className="text-xs text-amber-600">{pendingNGOs.length} waiting for review</p>
                              </div>
                            </div>
                            <span className="text-lg font-bold text-amber-700">{pendingNGOs.length}</span>
                          </motion.button>

                          <motion.button onClick={() => setActiveTab('requests')}
                            className="w-full flex items-center justify-between p-3 bg-blue-50 rounded-xl hover:bg-blue-100 transition-colors text-left"
                            whileHover={{ x: 3 }} whileTap={{ scale: 0.99 }}>
                            <div className="flex items-center space-x-3">
                              <HiDocumentText className="w-5 h-5 text-blue-600" />
                              <div>
                                <p className="text-sm font-medium text-blue-800">Pending Requests</p>
                                <p className="text-xs text-blue-600">{pendingRequests.length} needing approval</p>
                              </div>
                            </div>
                            <span className="text-lg font-bold text-blue-700">{pendingRequests.length}</span>
                          </motion.button>

                          <motion.button onClick={handleExportCSV}
                            className="w-full flex items-center justify-between p-3 bg-purple-50 rounded-xl hover:bg-purple-100 transition-colors text-left"
                            whileHover={{ x: 3 }} whileTap={{ scale: 0.99 }}>
                            <div className="flex items-center space-x-3">
                              <HiDownload className="w-5 h-5 text-purple-600" />
                              <div>
                                <p className="text-sm font-medium text-purple-800">Export Report</p>
                                <p className="text-xs text-purple-600">Download CSV summary</p>
                              </div>
                            </div>
                            <HiArrowDown className="w-4 h-4 text-purple-600" />
                          </motion.button>
                        </div>
                      </motion.div>
                    </div>

                    {/* Recent Donations */}
                    {recentDonations.length > 0 && (
                      <motion.div className="bg-white rounded-2xl border border-gray-100 p-5" variants={fadeSlide}>
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="heading-md font-semibold text-gray-900">Recent Donations</h3>
                          <button onClick={() => setActiveTab('transactions')} className="text-xs text-primary-600 hover:underline font-medium">View all</button>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-gray-100">
                                <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Donor</th>
                                <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">NGO</th>
                                <th className="text-right px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Amount</th>
                                <th className="text-right px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                              </tr>
                            </thead>
                            <tbody>
                              {recentDonations.map((tx, i) => (
                                <motion.tr key={tx.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors"
                                  variants={rowVariants} initial="hidden" animate="visible" custom={i}>
                                  <td className="px-3 py-2.5 text-sm text-gray-900 font-medium">{tx.donorName || 'Anonymous'}</td>
                                  <td className="px-3 py-2.5 text-sm text-gray-600">{tx.ngoName}</td>
                                  <td className="px-3 py-2.5 text-sm font-display font-semibold text-accent-600 text-right">₹{tx.amount?.toLocaleString()}</td>
                                  <td className="px-3 py-2.5 text-sm text-gray-500 text-right">{tx.createdAt ? new Date(tx.createdAt).toLocaleDateString() : '-'}</td>
                                </motion.tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </motion.div>
                    )}
                  </div>
                )}

                {/* ========== NGOS TAB ========== */}
                {activeTab === 'ngos' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="relative w-full sm:w-72">
                        <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input type="text" placeholder="Search by name, user, or reg number..."
                          value={searchQueries.ngos} onChange={e => setSearchQueries(s => ({ ...s, ngos: e.target.value }))}
                          className="input-field pl-9 py-2 text-sm w-full" />
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-500">
                        <span className="hidden sm:inline">{filteredNGOs.length} of {ngos.length} NGOs</span>
                      </div>
                    </div>

                    {filteredNGOs.length === 0 ? (
                      <EmptyState icon={HiOfficeBuilding} title="No NGOs found"
                        message={searchQueries.ngos ? 'Try a different search term.' : 'NGOs will appear here once they register.'} />
                    ) : (
                      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="bg-gray-50/80 border-b border-gray-100">
                                {['NGO', 'Registered By', 'Status', 'Total Funds', 'Actions'].map(h => (
                                  <th key={h} className={`text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider ${h === 'Actions' ? 'text-right' : ''}`}>{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {filteredNGOs.map((item, i) => (
                                <motion.tr key={item.id}
                                  className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors"
                                  variants={rowVariants} initial="hidden" animate="visible" custom={i}>
                                  <td className="px-4 py-3">
                                    <p className="font-medium text-gray-900">{item.name}</p>
                                    <p className="text-[11px] text-gray-400 font-mono">{item.registrationNumber || ''}</p>
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-600">{item.userName || 'Unknown'}</td>
                                  <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                                  <td className="px-4 py-3 font-display text-sm font-semibold text-gray-900">₹{(item.totalFunds || 0).toLocaleString()}</td>
                                  <td className="px-4 py-3 text-right">
                                    <div className="flex items-center justify-end space-x-1.5">
                                      {(item.status === 'pending' || item.status === 'pending_verification') && (
                                        <>
                                          <ActionButton icon={HiShieldCheck} onClick={() => handleVerifyNGO(item.id)}
                                            color="bg-blue-50 text-blue-600 hover:bg-blue-100" label="Start Review" />
                                          <ActionButton icon={HiX} onClick={() => confirmRejectNGO(item.id, item.name)}
                                            color="bg-red-50 text-red-500 hover:bg-red-100" label="Reject" />
                                        </>
                                      )}
                                      {item.status === 'under_review' && (
                                        <>
                                          <ActionButton icon={HiCheck} onClick={() => handleApproveNGO(item.id)}
                                            color="bg-emerald-50 text-emerald-600 hover:bg-emerald-100" label="Approve" />
                                          <ActionButton icon={HiX} onClick={() => confirmRejectNGO(item.id, item.name)}
                                            color="bg-red-50 text-red-500 hover:bg-red-100" label="Reject" />
                                        </>
                                      )}
                                    </div>
                                  </td>
                                </motion.tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ========== USERS TAB ========== */}
                {activeTab === 'users' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="relative w-full sm:w-72">
                        <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input type="text" placeholder="Search by name or email..."
                          value={searchQueries.users} onChange={e => setSearchQueries(s => ({ ...s, users: e.target.value }))}
                          className="input-field pl-9 py-2 text-sm w-full" />
                      </div>
                      <div className="flex items-center space-x-2">
                        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
                          className="input-field py-2 text-sm w-28 cursor-pointer">
                          <option value="all">All Roles</option>
                          <option value="donor">Donors</option>
                          <option value="ngo">NGOs</option>
                          <option value="admin">Admins</option>
                        </select>
                        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                          className="input-field py-2 text-sm w-32 cursor-pointer">
                          <option value="all">All Status</option>
                          <option value="approved">Approved</option>
                          <option value="pending">Pending</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </div>
                    </div>

                    {filteredUsers.length === 0 ? (
                      <EmptyState icon={HiUserGroup} title="No users found" message="Try changing the filters." />
                    ) : (
                      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="bg-gray-50/80 border-b border-gray-100">
                                {['User', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map(h => (
                                  <th key={h} className={`text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider ${h === 'Actions' ? 'text-right' : ''}`}>{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {filteredUsers.map((item, i) => (
                                <motion.tr key={item.id}
                                  className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors"
                                  variants={rowVariants} initial="hidden" animate="visible" custom={i}>
                                  <td className="px-4 py-3">
                                    <div className="flex items-center space-x-2.5">
                                      <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                                        <span className="text-primary-700 font-semibold text-xs">{item.name?.charAt(0)}</span>
                                      </div>
                                      <p className="font-medium text-gray-900 text-sm">{item.name}</p>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-500">{item.email}</td>
                                  <td className="px-4 py-3"><StatusBadge status={item.role} /></td>
                                  <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                                  <td className="px-4 py-3 text-sm text-gray-500">{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '-'}</td>
                                  <td className="px-4 py-3 text-right">
                                    <div className="flex items-center justify-end space-x-1.5">
                                      {item.role === 'ngo' && item.status === 'pending' && (
                                        <>
                                          <ActionButton icon={HiCheck} onClick={() => handleApproveUser(item.id)}
                                            color="bg-emerald-50 text-emerald-600 hover:bg-emerald-100" label="Approve NGO" />
                                          <ActionButton icon={HiX} onClick={() => confirmRejectUser(item.id, item.name)}
                                            color="bg-red-50 text-red-500 hover:bg-red-100" label="Reject NGO" />
                                        </>
                                      )}
                                      {item.role !== 'admin' && item.status !== 'pending' && (
                                        item.status !== 'rejected' ? (
                                          <ActionButton icon={HiBan} onClick={() => confirmToggleUser(item.id, 'deactivate')}
                                            color="bg-red-50 text-red-500 hover:bg-red-100" label="Deactivate" />
                                        ) : (
                                          <ActionButton icon={HiRefresh} onClick={() => confirmToggleUser(item.id, 'activate')}
                                            color="bg-emerald-50 text-emerald-600 hover:bg-emerald-100" label="Activate" />
                                        )
                                      )}
                                    </div>
                                  </td>
                                </motion.tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ========== REQUESTS TAB ========== */}
                {activeTab === 'requests' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="relative w-full sm:w-72">
                        <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input type="text" placeholder="Search by title, NGO, or description..."
                          value={searchQueries.requests} onChange={e => setSearchQueries(s => ({ ...s, requests: e.target.value }))}
                          className="input-field pl-9 py-2 text-sm w-full" />
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-500">
                        <span className="hidden sm:inline">{filteredRequests.length} requests</span>
                        <span className="text-amber-600 font-medium">{pendingRequests.length} pending</span>
                      </div>
                    </div>

                    {filteredRequests.length === 0 ? (
                      <EmptyState icon={HiDocumentText} title="No fund requests"
                        message={searchQueries.requests ? 'Try a different search.' : 'NGOs have not submitted any fund requests yet.'} />
                    ) : (
                      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="bg-gray-50/80 border-b border-gray-100">
                                {['Title', 'NGO', 'Goal', 'Raised', 'Status', 'Actions'].map(h => (
                                  <th key={h} className={`text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider ${h === 'Actions' ? 'text-right' : ''}`}>{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {filteredRequests.map((item, i) => (
                                <motion.tr key={item.id}
                                  className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors"
                                  variants={rowVariants} initial="hidden" animate="visible" custom={i}>
                                  <td className="px-4 py-3">
                                    <p className="font-medium text-gray-900 text-sm">{item.title}</p>
                                    {item.deadline && (
                                      <p className="text-[11px] text-gray-400 mt-0.5">Deadline: {new Date(item.deadline).toLocaleDateString()}</p>
                                    )}
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-600">{item.ngoName}</td>
                                  <td className="px-4 py-3 font-display text-sm font-semibold text-gray-900">₹{item.amountNeeded?.toLocaleString()}</td>
                                  <td className="px-4 py-3">
                                    <div className="flex items-center space-x-2">
                                      <span className="font-display text-sm font-semibold text-accent-600">₹{(item.amountRaised || 0).toLocaleString()}</span>
                                      {item.amountNeeded > 0 && (
                                        <div className="w-16 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                                          <motion.div className="bg-accent-500 h-1.5 rounded-full"
                                            initial={{ width: 0 }} animate={{ width: `${Math.min((item.amountRaised / item.amountNeeded) * 100, 100)}%` }}
                                            transition={{ duration: 1 }} />
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                                  <td className="px-4 py-3 text-right">
                                    {item.status === 'pending' && (
                                      <div className="flex items-center justify-end space-x-1.5">
                                        <ActionButton icon={HiCheck} onClick={() => handleApproveRequest(item.id)}
                                          color="bg-emerald-50 text-emerald-600 hover:bg-emerald-100" label="Approve" />
                                        <ActionButton icon={HiX} onClick={() => confirmRejectRequest(item.id, item.title)}
                                          color="bg-red-50 text-red-500 hover:bg-red-100" label="Reject" />
                                      </div>
                                    )}
                                  </td>
                                </motion.tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ========== TRANSACTIONS TAB ========== */}
                {activeTab === 'transactions' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="relative w-full sm:w-72">
                        <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input type="text" placeholder="Search by description or name..."
                          value={searchQueries.transactions} onChange={e => setSearchQueries(s => ({ ...s, transactions: e.target.value }))}
                          className="input-field pl-9 py-2 text-sm w-full" />
                      </div>
                      <span className="text-sm text-gray-500">{filteredTransactions.length} transactions</span>
                    </div>

                    {filteredTransactions.length === 0 ? (
                      <EmptyState icon={HiCurrencyDollar} title="No transactions" message="Transactions will appear here once donations are made." />
                    ) : (
                      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="bg-gray-50/80 border-b border-gray-100">
                                {['Type', 'Description', 'Amount', 'Status', 'Date'].map(h => (
                                  <th key={h} className={`text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider`}>{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {filteredTransactions.map((item, i) => (
                                <motion.tr key={item.id}
                                  className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors"
                                  variants={rowVariants} initial="hidden" animate="visible" custom={i}>
                                  <td className="px-4 py-3"><StatusBadge status={item.type} /></td>
                                  <td className="px-4 py-3 text-sm text-gray-600 max-w-xs truncate">{item.description}</td>
                                  <td className="px-4 py-3 font-display text-sm font-semibold text-gray-900">₹{item.amount?.toLocaleString()}</td>
                                  <td className="px-4 py-3"><StatusBadge status={item.status === 'completed' ? 'approved' : 'pending'} /></td>
                                  <td className="px-4 py-3 text-sm text-gray-500">{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '-'}</td>
                                </motion.tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ========== REPORTS TAB ========== */}
                {activeTab === 'reports' && (
                  <div className="space-y-6">
                    <motion.div className="bg-white rounded-2xl border border-gray-100 p-5" variants={fadeSlide}>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                        <div>
                          <h3 className="heading-md font-semibold text-gray-900">Platform Reports</h3>
                          <p className="text-sm text-gray-500 mt-0.5">Summary of all platform activity</p>
                        </div>
                        <motion.button onClick={handleExportCSV} className="btn-primary flex items-center space-x-2 text-sm"
                          whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                          <HiDownload className="w-4 h-4" />
                          <span>Export CSV</span>
                        </motion.button>
                      </div>

                      {reportLoading ? (
                        <LoadingSpinner text="Generating report..." />
                      ) : reportData ? (
                        <>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                            {[
                              { label: 'Total Users', value: reportData.summary.totalUsers, icon: HiUserGroup, bg: 'bg-blue-50' },
                              { label: 'Total Donations', value: `₹${reportData.summary.totalFunds.toLocaleString()}`, icon: HiCurrencyDollar, bg: 'bg-emerald-50' },
                              { label: 'Verified NGOs', value: reportData.summary.approvedNGOs, icon: HiBadgeCheck, bg: 'bg-accent-50' },
                              { label: 'Active Donors', value: reportData.summary.donors, icon: HiUserGroup, bg: 'bg-purple-50' },
                            ].map((item, i) => (
                              <motion.div key={item.label} className={`${item.bg} rounded-xl p-4 text-center`}
                                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }}>
                                <item.icon className="w-6 h-6 mx-auto mb-2 text-gray-500" />
                                <p className="stat-value text-xl font-bold text-gray-900">{item.value}</p>
                                <p className="text-xs text-gray-500 mt-0.5">{item.label}</p>
                              </motion.div>
                            ))}
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                            <div>
                              <h4 className="font-semibold text-gray-900 mb-3">NGO Status Breakdown</h4>
                              <div className="space-y-2">
                                {[
                                  { label: 'Verified', value: reportData.summary.approvedNGOs, color: 'bg-accent-500' },
                                  { label: 'Pending', value: reportData.summary.pendingNGOs, color: 'bg-yellow-400' },
                                  { label: 'Rejected', value: reportData.summary.rejectedNGOs, color: 'bg-red-400' },
                                ].map(({ label, value, color }) => (
                                  <div key={label} className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg">
                                    <span className="text-sm text-gray-600">{label}</span>
                                    <div className="flex items-center space-x-2">
                                      <div className="w-24 bg-gray-200 rounded-full h-2 overflow-hidden">
                                        <motion.div className={`${color} h-2 rounded-full`}
                                          initial={{ width: 0 }}
                                          animate={{ width: `${reportData.summary.totalNGOs > 0 ? (value / reportData.summary.totalNGOs) * 100 : 0}%` }}
                                          transition={{ duration: 1 }} />
                                      </div>
                                      <span className="text-sm font-semibold text-gray-900 w-8 text-right">{value}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div>
                              <h4 className="font-semibold text-gray-900 mb-3">Fund Request Status</h4>
                              <div className="space-y-2">
                                {[
                                  { label: 'Approved', value: reportData.summary.approvedFundRequests, color: 'bg-accent-500' },
                                  { label: 'Pending', value: reportData.summary.pendingFundRequests, color: 'bg-yellow-400' },
                                  { label: 'Rejected', value: reportData.summary.rejectedFundRequests, color: 'bg-red-400' },
                                ].map(({ label, value, color }) => (
                                  <div key={label} className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg">
                                    <span className="text-sm text-gray-600">{label}</span>
                                    <div className="flex items-center space-x-2">
                                      <div className="w-24 bg-gray-200 rounded-full h-2 overflow-hidden">
                                        <motion.div className={`${color} h-2 rounded-full`}
                                          initial={{ width: 0 }}
                                          animate={{ width: `${reportData.summary.totalFundRequests > 0 ? (value / reportData.summary.totalFundRequests) * 100 : 0}%` }}
                                          transition={{ duration: 1 }} />
                                      </div>
                                      <span className="text-sm font-semibold text-gray-900 w-8 text-right">{value}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div>
                            <h4 className="font-semibold text-gray-900 mb-3">NGO Fund Distribution</h4>
                            <div className="space-y-1.5">
                              {reportData.ngoFundDistribution.length > 0 ? (
                                reportData.ngoFundDistribution.map((item, i) => {
                                  const max = reportData.ngoFundDistribution[0]?.amount || 1;
                                  const pct = (item.amount / max) * 100;
                                  return (
                                    <motion.div key={item.name} className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg"
                                      initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                                      <div className="flex items-center space-x-3 flex-1">
                                        <span className="text-sm font-medium text-gray-900 w-40 truncate">{item.name}</span>
                                        <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-xs overflow-hidden">
                                          <motion.div className="bg-gradient-to-r from-primary-400 to-accent-500 h-2 rounded-full"
                                            initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                                            transition={{ duration: 0.8, delay: i * 0.05 }} />
                                        </div>
                                      </div>
                                      <span className="font-display text-sm font-semibold text-accent-600 ml-3">₹{item.amount.toLocaleString()}</span>
                                    </motion.div>
                                  );
                                })
                              ) : (
                                <p className="text-sm text-gray-400 text-center py-4">No fund distribution data yet.</p>
                              )}
                            </div>
                          </div>

                          <p className="text-xs text-gray-400 mt-6">Generated: {new Date(reportData.generatedAt).toLocaleString()}</p>
                        </>
                      ) : (
                        <p className="text-gray-500 text-center py-8">Failed to load report data.</p>
                      )}
                    </motion.div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

        <ConfirmDialog
          isOpen={confirmDialog.isOpen}
          onClose={() => setConfirmDialog({ isOpen: false, type: null, id: null, extra: null })}
          {...confirmDialogProps}
          confirmClass="bg-red-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-red-700 transition-colors"
        />
      </div>
    </ProtectedRoute>
  );
}
