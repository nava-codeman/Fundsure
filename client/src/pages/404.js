import Link from 'next/link';
import Head from 'next/head';
import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';

export default function Custom404() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head>
        <title>404 — Page Not Found | FundSure</title>
      <meta name="description" content="The page you are looking for does not exist or has been moved." />
      </Head>
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4">
        <motion.div
          className="text-center max-w-md"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <motion.img src="/LOGO_FUNDSURE-removebg-preview.png" alt="FundSure" className="h-16 w-16 mx-auto mb-6 object-contain"
            whileHover={{ rotate: [0, -5, 5, 0] }} transition={{ duration: 0.4 }} />
          <motion.div
            className="text-8xl font-bold text-primary-200 mb-4"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            404
          </motion.div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Page Not Found</h1>
          <p className="text-gray-500 mb-8">
            The page you are looking for does not exist or has been moved.
          </p>
          <div className="flex items-center justify-center space-x-3">
            <Link href="/" className="btn-primary">
              Go Home
            </Link>
            <button onClick={() => window.history.back()} className="btn-secondary">
              Go Back
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
