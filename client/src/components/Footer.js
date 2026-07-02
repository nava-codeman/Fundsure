import Link from 'next/link';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { useAuth } from '../contexts/AuthContext';

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: 'easeOut' },
  }),
};

export default function Footer() {
  const { user } = useAuth();
  const [ref, inView] = useInView({ triggerOnce: true, threshold: 0.1 });

  const quickLinks = [
    { label: 'Browse NGOs', href: '/ngos' },
    !user && { label: 'Login', href: '/login' },
    !user && { label: 'Register', href: '/register' },
    user?.role === 'donor' && { label: 'My Donations', href: '/donor/dashboard' },
    user?.role === 'ngo' && { label: 'NGO Dashboard', href: '/ngo/dashboard' },
    user?.role === 'admin' && { label: 'Admin Panel', href: '/admin/dashboard' },
    user && { label: 'My Profile', href: '/profile' },
  ].filter(Boolean);

  return (
    <footer ref={ref} className="bg-gray-900 text-gray-400 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <motion.div
            className="col-span-1 md:col-span-2"
            variants={fadeUp}
            initial="hidden"
            animate={inView ? 'visible' : 'hidden'}
            custom={0}
          >
            <div className="flex items-center space-x-3 mb-4">
              <motion.img
                src="/LOGO_FUNDSURE-removebg-preview.png"
                alt="FundSure Logo"
                className="h-9 w-9 object-contain brightness-0 invert"
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.6 }}
              />
              <span className="font-heading text-xl font-bold text-white">FundSure</span>
            </div>
            <p className="text-sm leading-relaxed max-w-md">
              A transparent platform connecting donors with verified NGOs.
              Every contribution is tracked, every impact is visible.
            </p>
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate={inView ? 'visible' : 'hidden'}
            custom={1}
          >
            <h3 className="text-white font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              {quickLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="inline-block hover:text-white transition-colors"
                  >
                    <motion.span
                      whileHover={{ x: 4 }}
                      transition={{ type: 'spring', stiffness: 300 }}
                    >
                      {item.label}
                    </motion.span>
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate={inView ? 'visible' : 'hidden'}
            custom={2}
          >
            <h3 className="text-white font-semibold mb-4">Contact</h3>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center space-x-2">
                <span>support@fundsure.com</span>
              </li>
              <li className="flex items-center space-x-2">
                <span>1-800-FUNDSURE</span>
              </li>
              <li className="flex items-center space-x-2">
                <span>Mumbai, India</span>
              </li>
            </ul>
          </motion.div>
        </div>

        <motion.div
          className="border-t border-gray-800 mt-8 pt-8 text-center text-sm"
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ delay: 0.6 }}
        >
          <p>&copy; {new Date().getFullYear()} FundSure. All rights reserved.</p>
        </motion.div>
      </div>
    </footer>
  );
}
