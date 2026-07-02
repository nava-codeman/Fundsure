import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Head from 'next/head';
import { motion } from 'framer-motion';
import { paymentAPI } from '../../services/api';
import Navbar from '../../components/Navbar';
import { HiCheck, HiX, HiHeart, HiArrowLeft } from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function PaymentCallback() {
  const router = useRouter();
  const { transactionId } = router.query;
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (!transactionId) return;
    const stored = sessionStorage.getItem('pending_donation');
    const pending = stored ? JSON.parse(stored) : null;

    paymentAPI.verifyPayment({ transactionId })
      .then(async (res) => {
        if (res.data.success || res.data.demo) {
          if (pending) {
            try {
              await paymentAPI.recordDonation({
                ngoId: pending.ngoId,
                amount: pending.amount,
                fundRequestId: pending.fundRequestId || null,
                transactionId,
              });
            } catch {}
            sessionStorage.removeItem('pending_donation');
          }
          setStatus('success');
          toast.success('Payment successful! Redirecting...');
          setTimeout(() => router.push('/donor/dashboard'), 2500);
        } else {
          setStatus('failed');
        }
      })
      .catch(() => setStatus('failed'));
  }, [transactionId]);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head><title>Payment {status === 'success' ? 'Successful' : status === 'failed' ? 'Failed' : 'Processing'} | FundSure</title></Head>
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <motion.div className="text-center max-w-md" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          {status === 'loading' ? (
            <div className="spinner mx-auto" />
          ) : status === 'success' ? (
            <>
              <motion.div className="w-16 h-16 bg-accent-100 rounded-full flex items-center justify-center mx-auto mb-4"
                initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300 }}>
                <HiCheck className="w-8 h-8 text-accent-600" />
              </motion.div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
              <p className="text-gray-500 mb-8">Your donation has been recorded. Thank you for your support!</p>
              <Link href="/donor/dashboard" className="btn-primary inline-flex items-center space-x-2">
                <HiHeart className="w-4 h-4" /><span>View My Donations</span>
              </Link>
            </>
          ) : (
            <>
              <motion.div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"
                initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300 }}>
                <HiX className="w-8 h-8 text-red-600" />
              </motion.div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Failed</h1>
              <p className="text-gray-500 mb-8">The payment was not completed. Please try again.</p>
              <Link href="/ngos" className="btn-primary inline-flex items-center space-x-2">
                <HiArrowLeft className="w-4 h-4" /><span>Try Again</span>
              </Link>
            </>
          )}
        </motion.div>
      </main>
    </div>
  );
}
