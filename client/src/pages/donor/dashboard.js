import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Head from 'next/head';
import { useAuth } from '../../contexts/AuthContext';
import { donorAPI, ngoAPI } from '../../services/api';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import LoadingSpinner from '../../components/LoadingSpinner';
import NGOModal from '../../components/NGOModal';
import { HiCurrencyDollar, HiHeart, HiOfficeBuilding, HiClock, HiArrowRight, HiSearch } from 'react-icons/hi';

const statCard = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, type: 'spring', stiffness: 200, damping: 20 },
  }),
};

const listItem = {
  hidden: { opacity: 0, x: -15 },
  visible: (i) => ({
    opacity: 1, x: 0,
    transition: { delay: i * 0.05, type: 'spring', stiffness: 200, damping: 25 },
  }),
};

const ProgressRing = ({ value, maxValue, color }) => {
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const percentage = maxValue > 0 ? Math.min((value / maxValue) * 100, 100) : 0;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative w-12 h-12 flex items-center justify-center flex-shrink-0">
      <svg className="w-12 h-12 transform -rotate-90">
        <circle cx="24" cy="24" r={radius} className="stroke-slate-100" strokeWidth="2.5" fill="transparent" />
        <motion.circle
          cx="24" cy="24" r={radius}
          className={color}
          strokeWidth="3"
          fill="transparent"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
      </svg>
      <span className="absolute text-[10px] font-bold text-gray-500">{Math.round(percentage)}%</span>
    </div>
  );
};

export default function DonorDashboard() {
  const { user } = useAuth();
  const [donations, setDonations] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedNGO, setSelectedNGO] = useState(null);

  useEffect(() => {
    Promise.all([
      donorAPI.getMyDonations(),
      ngoAPI.getAll({ status: 'approved' }),
    ])
      .then(([donRes, ngoRes]) => {
        setDonations(donRes.data.donations);
        setNgos(ngoRes.data.ngos);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const [fundRequests, setFundRequests] = useState([]);
  const [frSearch, setFrSearch] = useState('');
  const [frSearching, setFrSearching] = useState(false);

  useEffect(() => {
    if (frSearch.length >= 2) {
      setFrSearching(true);
      donorAPI.searchFundRequests({ search: frSearch })
        .then(res => setFundRequests(res.data.fundRequests || []))
        .catch(() => {})
        .finally(() => setFrSearching(false));
    } else {
      setFundRequests([]);
    }
  }, [frSearch]);

  const totalDonated = donations.reduce((sum, d) => sum + d.amount, 0);
  const ngoCount = new Set(donations.map((d) => d.ngoId)).size;

  if (loading) return <><Navbar /><LoadingSpinner fullScreen text="Loading dashboard..." /></>;

  return (
    <ProtectedRoute roles={['donor']}>
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Head>
          <title>Donor Dashboard | FundSure</title>
          <meta name="description" content="Track your donations, view supported NGOs, and discover new causes on FundSure." />
        </Head>
        <Navbar />
        <main className="flex-1">
          <motion.div
            className="bg-white border-b border-gray-100"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <motion.h1
                className="heading-lg text-3xl font-bold text-gray-900"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
              >
                Donor Dashboard
              </motion.h1>
              <motion.p
                className="font-heading text-gray-500 mt-1"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                Welcome back, {user?.name}
              </motion.p>
            </div>
          </motion.div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <motion.div
              className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
              initial="hidden"
              animate="visible"
            >
              {[
                { label: 'Total Donated', value: `₹${totalDonated.toLocaleString()}`, rawVal: totalDonated, maxVal: 10000, icon: HiCurrencyDollar, bg: 'bg-accent-50', color: 'text-accent-500', stroke: 'stroke-accent-500' },
                { label: 'Donations Made', value: donations.length, rawVal: donations.length, maxVal: 10, icon: HiHeart, bg: 'bg-primary-50', color: 'text-primary-500', stroke: 'stroke-primary-500' },
                { label: 'NGOs Supported', value: ngoCount, rawVal: ngoCount, maxVal: 5, icon: HiOfficeBuilding, bg: 'bg-purple-50', color: 'text-purple-500', stroke: 'stroke-purple-500' },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  className="glass-panel rounded-2xl p-6 flex items-center justify-between hover-glow-accent"
                  variants={statCard}
                  custom={i}
                  whileHover={{ y: -4 }}
                >
                  <div className="flex items-center space-x-4">
                    <motion.div className={`p-3 rounded-xl ${stat.bg}`} whileHover={{ scale: 1.1, rotate: [0, -5, 5, 0] }}>
                      <stat.icon className={`w-6 h-6 ${stat.color}`} />
                    </motion.div>
                    <div>
                      <p className="text-sm text-gray-500">{stat.label}</p>
                      <motion.p
                        className="stat-value text-2xl font-bold text-gray-900"
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 200, delay: 0.3 + i * 0.1 }}
                      >
                        {stat.value}
                      </motion.p>
                    </div>
                  </div>
                  <ProgressRing value={stat.rawVal} maxValue={stat.maxVal} color={stat.stroke} />
                </motion.div>
              ))}
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <h2 className="heading-md section-title">Your Donation History</h2>
                {donations.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-xl border border-gray-100">
                    <HiClock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No donations yet. Start supporting NGOs!</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {donations.map((donation, i) => (
                      <motion.div
                        key={donation.id}
                        className="card flex items-center justify-between cursor-default"
                        variants={listItem}
                        initial="hidden"
                        animate="visible"
                        custom={i}
                        whileHover={{ x: 4, borderColor: '#dbeafe' }}
                      >
                        <div className="flex items-center space-x-3">
                          <motion.div
                            className="w-10 h-10 bg-accent-100 rounded-full flex items-center justify-center"
                            whileHover={{ scale: 1.15 }}
                          >
                            <HiHeart className="w-5 h-5 text-accent-600" />
                          </motion.div>
                          <div>
                            <p className="font-medium text-gray-900">{donation.ngoName}</p>
                            <p className="text-xs text-gray-500">{new Date(donation.createdAt).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <motion.span
                          className="font-display text-lg font-bold text-accent-600"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.3 + i * 0.05 }}
                        >
                          ₹{donation.amount.toLocaleString()}
                        </motion.span>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <h2 className="heading-md section-title">Support More NGOs</h2>
                {ngos.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-xl border border-gray-100">
                    <HiOfficeBuilding className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No NGOs available yet.</p>
                  </div>
                ) : (
                <div className="grid grid-cols-1 gap-4">
                  {ngos.slice(0, 4).map((ngo, i) => (
                    <motion.div
                      key={ngo.id}
                      className="card flex items-center justify-between cursor-pointer"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.4 + i * 0.08 }}
                      whileHover={{ x: 4, borderColor: '#bfdbfe' }}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
                          <HiOfficeBuilding className="w-5 h-5 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{ngo.name}</p>
                          <p className="text-xs text-gray-500">₹{ngo.totalFunds?.toLocaleString() || 0} raised</p>
                        </div>
                      </div>
                      <motion.button
                        onClick={() => setSelectedNGO(ngo)}
                        className="btn-primary text-sm py-1.5 px-4 flex items-center space-x-1"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <span>Donate</span>
                        <HiArrowRight className="w-3 h-3" />
                      </motion.button>
                    </motion.div>
                  ))}
                </div>
                )}
              </motion.div>
            </div>

            <motion.div className="mb-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
              <h2 className="heading-md section-title">Search Fund Requests</h2>
              <div className="relative max-w-md mb-6">
                <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text" placeholder="Search by title, NGO, or description..."
                  value={frSearch} onChange={(e) => setFrSearch(e.target.value)}
                  className="input-field pl-10 w-full"
                />
              </div>
              {frSearch.length >= 2 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {frSearching ? (
                    <LoadingSpinner text="Searching..." />
                  ) : fundRequests.length === 0 ? (
                    <p className="text-gray-500 col-span-full text-center py-8">No fund requests found.</p>
                  ) : (
                    fundRequests.map((fr, i) => (
                      <motion.div
                        key={fr.id}
                        className="card cursor-pointer"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        whileHover={{ y: -3 }}
                        onClick={() => {
                          ngoAPI.getById(fr.ngoId).then(res => {
                            if (res.data.ngo) setSelectedNGO(res.data.ngo);
                          }).catch(() => {});
                        }}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">{fr.ngoName}</span>
                        </div>
                        <h3 className="font-semibold text-gray-900 mb-1">{fr.title}</h3>
                        <p className="text-sm text-gray-500 mb-3 line-clamp-2">{fr.description}</p>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-gray-500">Raised: <span className="font-display font-semibold text-accent-600">₹{(fr.amountRaised || 0).toLocaleString()}</span></span>
                          <span className="text-gray-500">Goal: <span className="font-display font-semibold">₹{fr.amountNeeded?.toLocaleString()}</span></span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                          <motion.div className="bg-accent-500 h-2 rounded-full" initial={{ width: 0 }}
                            animate={{ width: `${fr.amountNeeded > 0 ? Math.min((fr.amountRaised / fr.amountNeeded) * 100, 100) : 0}%` }}
                            transition={{ duration: 1 }} />
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              )}
            </motion.div>
          </div>
        </main>
        <NGOModal ngo={selectedNGO} isOpen={!!selectedNGO} onClose={() => setSelectedNGO(null)} currentUser={user} />
      </div>
    </ProtectedRoute>
  );
}
