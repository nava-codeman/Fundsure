import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Head from 'next/head';
import { motion } from 'framer-motion';
import { donorAPI } from '../services/api';
import Navbar from '../components/Navbar';
import { HiCheck, HiClipboardCopy, HiHeart, HiArrowLeft } from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function Receipt() {
  const router = useRouter();
  const { transactionId } = router.query;
  const [donation, setDonation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!transactionId) return;
    donorAPI.getMyDonations()
      .then((res) => {
        const found = res.data.donations.find(d => d.transactionId === transactionId);
        setDonation(found || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [transactionId]);

  const copyId = () => {
    if (!transactionId) return;
    navigator.clipboard.writeText(transactionId);
    toast.success('Transaction ID copied');
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head><title>Donation Receipt | FundSure</title></Head>
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <motion.div
          className="w-full max-w-lg"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {loading ? (
            <div className="text-center py-12">
              <div className="spinner mx-auto" />
              <p className="text-gray-500 mt-4">Loading receipt...</p>
            </div>
          ) : donation ? (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
              <motion.div
                className="w-16 h-16 bg-accent-100 rounded-full flex items-center justify-center mx-auto mb-4"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                <HiCheck className="w-8 h-8 text-accent-600" />
              </motion.div>

              <h1 className="heading-lg text-2xl font-bold text-gray-900 mb-1">Donation Confirmed!</h1>
              <p className="text-gray-500 mb-6">Thank you for your generous support</p>

              <div className="bg-gray-50 rounded-xl p-6 mb-6 text-left space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500">Amount</span>
                  <span className="text-xl font-bold text-accent-600">₹{donation.amount.toLocaleString()}</span>
                </div>
                <div className="border-t border-gray-200" />
                <div className="flex justify-between">
                  <span className="text-gray-500">NGO</span>
                  <span className="font-medium text-gray-900">{donation.ngoName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Date</span>
                  <span className="text-gray-900">{new Date(donation.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="border-t border-gray-200" />
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Transaction ID</span>
                  <button onClick={copyId} className="flex items-center space-x-1 text-primary-600 hover:text-primary-700 text-sm font-medium">
                    <span className="font-mono">{donation.transactionId?.slice(0, 12)}...</span>
                    <HiClipboardCopy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <Link href="/donor/dashboard" className="btn-primary inline-flex items-center space-x-2">
                <HiHeart className="w-4 h-4" />
                <span>View My Donations</span>
              </Link>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
              <p className="text-gray-500 mb-4">Donation not found.</p>
              <Link href="/ngos" className="btn-primary inline-flex items-center space-x-2">
                <HiArrowLeft className="w-4 h-4" />
                <span>Browse NGOs</span>
              </Link>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
