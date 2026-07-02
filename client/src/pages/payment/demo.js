import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { motion } from 'framer-motion';
import Navbar from '../../components/Navbar';
import { ngoAPI } from '../../services/api';
import { HiShieldCheck, HiLockClosed, HiCheck } from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function DemoPayment() {
  const router = useRouter();
  const { ngoId, amount, ngoName } = router.query;
  const [step, setStep] = useState('form');
  const [attempt, setAttempt] = useState(1);
  const [ngo, setNgo] = useState(null);

  useEffect(() => {
    if (ngoId) {
      ngoAPI.getById(ngoId).then(r => setNgo(r.data.ngo)).catch(() => {});
    }
  }, [ngoId]);

  const handlePay = () => {
    setStep('processing');
    setTimeout(() => setStep('processing2'), 1000);
    setTimeout(() => setStep('success'), 2500);
  };

  const handleDone = () => {
    const txnId = 'DEMO-' + Date.now().toString(36).toUpperCase();
    sessionStorage.setItem('pending_donation', JSON.stringify({
      ngoId, amount: parseFloat(amount),
    }));
    router.push(`/payment/callback?transactionId=${txnId}`);
    toast.success('Redirecting to dashboard...');
  };

  if (!amount) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-gray-500">Invalid payment request.</p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head><title>PhonePe Payment Demo | FundSure</title></Head>
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <motion.div
          className="w-full max-w-md"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {/* PhonePe header */}
            <div className="bg-purple-700 px-6 py-4 flex items-center space-x-3">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                <span className="text-purple-700 font-bold text-lg">P</span>
              </div>
              <div>
                <h2 className="text-white font-semibold text-lg">PhonePe</h2>
                <p className="text-purple-200 text-xs">Demo Payment Gateway</p>
              </div>
            </div>

            {step === 'form' && (
              <motion.div className="p-6 space-y-4" initial={{ opacity: 1 }}>
                <div className="text-center">
                  <p className="text-gray-500 text-sm">Paying</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{ngoName || 'NGO'}</p>
                </div>

                <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Amount</span>
                    <span className="font-bold text-gray-900 text-lg">₹{parseFloat(amount).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Demo Mode</span>
                    <span className="text-purple-600 font-medium text-xs bg-purple-100 px-2 py-0.5 rounded-full">SIMULATED</span>
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-4">
                  <p className="text-xs text-gray-400 mb-3 flex items-center space-x-1">
                    <HiLockClosed className="w-3 h-3" />
                    <span>Demo simulation — no real payment will be charged</span>
                  </p>
                  <motion.button
                    onClick={handlePay}
                    className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 rounded-xl transition-all"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    Pay ₹{parseFloat(amount).toLocaleString()}
                  </motion.button>
                </div>
              </motion.div>
            )}

            {step === 'processing' && (
              <motion.div className="p-6 text-center space-y-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-700 rounded-full animate-spin mx-auto" />
                <p className="text-gray-700 font-medium">Connecting to UPI...</p>
                <p className="text-sm text-gray-400">Attempt {attempt}/3</p>
              </motion.div>
            )}

            {step === 'processing2' && (
              <motion.div className="p-6 text-center space-y-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-700 rounded-full animate-spin mx-auto" />
                <p className="text-gray-700 font-medium">Processing payment...</p>
                <div className="flex justify-center space-x-1 text-sm text-gray-400">
                  <HiShieldCheck className="w-4 h-4 text-green-500" />
                  <span>UPI PIN verified</span>
                </div>
              </motion.div>
            )}

            {step === 'success' && (
              <motion.div className="p-6 text-center space-y-4" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                <motion.div
                  className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                >
                  <HiCheck className="w-8 h-8 text-green-600" />
                </motion.div>
                <p className="text-xl font-bold text-gray-900">Payment Successful!</p>
                <p className="text-sm text-gray-500">₹{parseFloat(amount).toLocaleString()} paid via UPI</p>
                <motion.button
                  onClick={handleDone}
                  className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 rounded-xl transition-all mt-4"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Continue
                </motion.button>
              </motion.div>
            )}
          </div>

          <p className="text-center text-xs text-gray-400 mt-4">
            This is a demo simulation of the PhonePe payment flow.
            {!process.env.NEXT_PUBLIC_PHONEPE_MERCHANT_ID && (
              <> Set <span className="font-mono bg-gray-100 px-1 rounded">PHONEPE_MERCHANT_ID</span> in .env to use the real API.</>
            )}
          </p>
        </motion.div>
      </main>
    </div>
  );
}
