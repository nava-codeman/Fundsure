import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import Modal from './Modal';
import { ngoAPI, paymentAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
  HiOfficeBuilding, HiBadgeCheck, HiLocationMarker,
  HiGlobe, HiPhone, HiCurrencyDollar, HiHeart,
  HiClipboardCopy, HiCheck, HiSparkles, HiExternalLink,
} from 'react-icons/hi';

const PRESETS = [10, 25, 50, 100, 500];

const sectionVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: (i) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.08, duration: 0.4, ease: 'easeOut' },
  }),
};

const StatusBadge = ({ status }) => {
  const map = {
    approved: { cls: 'badge-approved', label: 'Verified' },
    pending: { cls: 'badge-pending', label: 'Pending' },
    pending_verification: { cls: 'badge-pending-verification', label: 'Pending Verification' },
    under_review: { cls: 'badge-under-review', label: 'Under Review' },
    rejected: { cls: 'badge-rejected', label: 'Rejected' },
  };
  const s = map[status] || { cls: 'badge-pending', label: status };
  return <span className={`${s.cls} inline-block mt-1`}>{s.label}</span>;
};

export default function NGOModal({ ngo, isOpen, onClose, currentUser }) {
  const [ngoDetails, setNgoDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [donateAmount, setDonateAmount] = useState('');
  const [donating, setDonating] = useState(false);
  const [lastDonation, setLastDonation] = useState(null);
  const [selectedFR, setSelectedFR] = useState(null);

  useEffect(() => {
    if (isOpen && ngo?.id) {
      setLoading(true);
      setDonateAmount('');
      setLastDonation(null);
      setSelectedFR(null);
      ngoAPI.getById(ngo.id)
        .then((res) => setNgoDetails(res.data))
        .catch(() => toast.error('Failed to load NGO details'))
        .finally(() => setLoading(false));
    }
  }, [isOpen, ngo?.id]);

  const handlePreset = (amount) => setDonateAmount(String(amount));

  const copyTransactionId = (id) => {
    navigator.clipboard.writeText(id);
    toast.success('Transaction ID copied to clipboard');
  };

  const handleDonate = async () => {
    if (!donateAmount || parseFloat(donateAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    setDonating(true);
    try {
      const payload = { ngoId: ngo.id, amount: parseFloat(donateAmount) };
      if (selectedFR) payload.fundRequestId = selectedFR.id;

      const res = await paymentAPI.createPayment(payload);

      if (res.data.demo) {
        const params = new URLSearchParams({
          ngoId: ngo.id, amount: donateAmount, ngoName: ngo.name,
          ...(selectedFR && { fundRequestId: selectedFR.id, fundRequestTitle: selectedFR.title }),
        });
        window.location.href = `/payment/demo?${params}`;
        return;
      } else if (res.data.redirectUrl) {
        sessionStorage.setItem('pending_donation', JSON.stringify({
          ngoId: ngo.id, amount: donateAmount, fundRequestId: selectedFR?.id,
        }));
        window.location.href = res.data.redirectUrl;
      } else {
        toast.error('Failed to initiate payment');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Donation failed');
    } finally {
      setDonating(false);
    }
  };

  if (!ngo) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="NGO Details" size="max-w-2xl">
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 rounded-full border-4 border-primary-200 animate-ping opacity-25" />
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary-600" style={{ animation: 'spin 0.8s linear infinite' }} />
          </div>
        </div>
      ) : ngoDetails ? (
        <motion.div className="space-y-6" initial="hidden" animate="visible">
          <motion.div className="flex items-start space-x-4" variants={sectionVariants} custom={0}>
            <motion.div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center flex-shrink-0"
              whileHover={{ rotate: [0, -10, 10, 0], transition: { duration: 0.5 } }}>
              <HiOfficeBuilding className="w-8 h-8 text-primary-600" />
            </motion.div>
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <h3 className="heading-lg text-xl font-bold text-gray-900">{ngoDetails.ngo.name}</h3>
                {ngoDetails.ngo.status === 'approved' && (
                  <motion.div initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 300 }}>
                    <HiBadgeCheck className="w-5 h-5 text-accent-500" />
                  </motion.div>
                )}
              </div>
              <p className="text-sm text-gray-500">{ngoDetails.user?.name}</p>
              <StatusBadge status={ngoDetails.ngo.status} />
            </div>
          </motion.div>

          <motion.div variants={sectionVariants} custom={1}>
            <h4 className="heading-md text-sm font-semibold text-gray-700 mb-2">About</h4>
            <p className="text-sm text-gray-600 leading-relaxed">{ngoDetails.ngo.description}</p>
          </motion.div>

          {ngoDetails.ngo.mission && (
            <motion.div variants={sectionVariants} custom={2}>
              <h4 className="heading-md text-sm font-semibold text-gray-700 mb-2">Mission</h4>
              <p className="text-sm text-gray-600 italic bg-primary-50/50 p-3 rounded-xl border border-primary-100">
                &ldquo;{ngoDetails.ngo.mission}&rdquo;
              </p>
            </motion.div>
          )}

          <motion.div className="grid grid-cols-2 gap-4" variants={sectionVariants} custom={3}>
            {ngoDetails.ngo.address && (
              <motion.div className="flex items-center space-x-2 text-sm text-gray-600" whileHover={{ x: 3 }}>
                <HiLocationMarker className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <span>{ngoDetails.ngo.address}</span>
              </motion.div>
            )}
            {ngoDetails.ngo.phone && (
              <motion.div className="flex items-center space-x-2 text-sm text-gray-600" whileHover={{ x: 3 }}>
                <HiPhone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <span>{ngoDetails.ngo.phone}</span>
              </motion.div>
            )}
            {ngoDetails.ngo.website && (
              <motion.div className="flex items-center space-x-2 text-sm text-gray-600" whileHover={{ x: 3 }}>
                <HiGlobe className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <a href={ngoDetails.ngo.website} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">Website</a>
              </motion.div>
            )}
            <motion.div className="flex items-center space-x-2 text-sm text-gray-600" whileHover={{ x: 3 }}>
              <HiCurrencyDollar className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <span>Reg: {ngoDetails.ngo.registrationNumber}</span>
            </motion.div>
          </motion.div>

          {ngoDetails.ngo.status === 'approved' && (
            <motion.div className="bg-gradient-to-br from-primary-50 to-blue-50 rounded-xl p-4 border border-primary-100" variants={sectionVariants} custom={4}>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-600">Total Funds Raised</span>
                <motion.span className="font-display text-lg font-bold text-primary-600"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, delay: 0.4 }}>
                  ₹{ngoDetails.ngo.totalFunds?.toLocaleString() || 0}
                </motion.span>
              </div>
              <div className="w-full bg-white/60 rounded-full h-2.5 overflow-hidden">
                <motion.div className="bg-gradient-to-r from-primary-400 to-primary-600 h-2.5 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min((ngoDetails.ngo.totalFunds || 0) / 100000 * 100, 100)}%` }}
                  transition={{ duration: 1.2, ease: 'easeOut' }} />
              </div>
            </motion.div>
          )}

          {ngoDetails.fundRequests?.length > 0 && (
            <motion.div variants={sectionVariants} custom={5}>
              <h4 className="heading-md text-sm font-semibold text-gray-700 mb-3">
                {ngoDetails.ngo.status === 'approved' ? 'Active Fund Requests' : 'Fund Requests'}
              </h4>
              <div className="space-y-3">
                {ngoDetails.fundRequests.filter(fr => currentUser?.role === 'donor' ? fr.status === 'approved' : true).map((fr, i) => (
                  <motion.div key={fr.id}
                    className={`border rounded-lg p-4 transition-all cursor-pointer ${
                      selectedFR?.id === fr.id
                        ? 'border-primary-400 bg-primary-50/50 shadow-sm'
                        : 'border-gray-200 hover:border-primary-200'
                    }`}
                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.1 }}
                    whileHover={{ x: 3 }}
                    onClick={() => setSelectedFR(selectedFR?.id === fr.id ? null : fr)}>
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center space-x-2">
                        {selectedFR?.id === fr.id && (
                          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                            <HiBadgeCheck className="w-4 h-4 text-primary-500" />
                          </motion.div>
                        )}
                        <h5 className="font-medium text-gray-900">{fr.title}</h5>
                      </div>
                      {currentUser?.role !== 'donor' && (
                        <span className={
                          fr.status === 'approved' ? 'badge-approved' :
                          fr.status === 'pending' ? 'badge-pending' : 'badge-rejected'
                        }>{fr.status}</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mb-3">{fr.description}</p>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Raised: <span className="font-display font-semibold text-accent-600">₹{fr.amountRaised?.toLocaleString() || 0}</span></span>
                      <span className="text-gray-500">Goal: <span className="font-display font-semibold">₹{fr.amountNeeded?.toLocaleString()}</span></span>
                    </div>
                    {fr.deadline && (
                      <p className="text-xs text-gray-400 mt-1">
                        Deadline: {new Date(fr.deadline).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </p>
                    )}
                    <div className="w-full bg-gray-100 rounded-full h-1.5 mt-2 overflow-hidden">
                      <motion.div className="bg-accent-500 h-1.5 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${fr.amountNeeded > 0 ? Math.min((fr.amountRaised / fr.amountNeeded) * 100, 100) : 0}%` }}
                        transition={{ duration: 1, delay: 0.5 + i * 0.1 }} />
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {currentUser?.role === 'donor' && ngoDetails.ngo.status === 'approved' && (
            <motion.div className="border-t border-gray-100 pt-6" variants={sectionVariants} custom={6}>
              <h4 className="heading-md text-sm font-semibold text-gray-700 mb-3">Support This NGO</h4>

              <div className="flex flex-wrap gap-2 mb-3">
                {PRESETS.map((amount) => (
                  <motion.button key={amount} type="button" onClick={() => handlePreset(amount)}
                    className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${
                      donateAmount === String(amount)
                        ? 'bg-primary-500 text-white border-primary-500 shadow-sm'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300 hover:text-primary-600'
                    }`} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    ₹{amount}
                  </motion.button>
                ))}
              </div>

              {selectedFR && (
                <p className="text-xs text-primary-600 font-medium mb-3">
                  Donating to: <span className="font-semibold">{selectedFR.title}</span>
                </p>
              )}
              <div className="flex items-center space-x-3">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">₹</span>
                  <input type="number" value={donateAmount}
                    onChange={(e) => setDonateAmount(e.target.value)}
                    placeholder="Custom amount" className="input-field pl-8" min="1" />
                </div>
                <motion.button onClick={handleDonate} disabled={donating || !donateAmount}
                  className="btn-accent whitespace-nowrap flex items-center space-x-2"
                  whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <HiHeart className="w-4 h-4" />
                  <span>{donating ? 'Processing...' : selectedFR ? 'Donate to Fund' : 'Donate to NGO'}</span>
                </motion.button>
              </div>

              <AnimatePresence>
                {lastDonation && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    className="mt-4 p-3 bg-accent-50 rounded-xl border border-accent-100">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-2">
                        <HiSparkles className="w-4 h-4 text-accent-500 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-accent-700">Donation Confirmed!</p>
                          <p className="text-xs text-accent-600 mt-0.5">TXN: {lastDonation.transactionId}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Link href={`/receipt?transactionId=${lastDonation.transactionId}`}
                          className="p-1.5 rounded-lg hover:bg-accent-100 text-accent-600 transition-colors"
                          title="View Receipt">
                          <HiExternalLink className="w-4 h-4" />
                        </Link>
                        <motion.button onClick={() => copyTransactionId(lastDonation.transactionId)}
                          className="p-1.5 rounded-lg hover:bg-accent-100 text-accent-600 transition-colors"
                          whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} title="Copy Transaction ID">
                          <HiClipboardCopy className="w-4 h-4" />
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </motion.div>
      ) : (
        <p className="text-center text-gray-500 py-10">Failed to load NGO details</p>
      )}
    </Modal>
  );
}
