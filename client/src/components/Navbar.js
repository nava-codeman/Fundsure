import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { HiMenu, HiX, HiLogout, HiUser, HiHome, HiOfficeBuilding, HiChartBar, HiCog, HiKey } from 'react-icons/hi';

const linkVariants = {
  hover: { scale: 1.05 },
  tap: { scale: 0.95 },
};

const mobileItem = {
  hidden: { opacity: 0, x: -20 },
  visible: (i) => ({
    opacity: 1, x: 0,
    transition: { delay: i * 0.05, type: 'spring', stiffness: 300, damping: 25 },
  }),
};

const menuVariants = {
  hidden: { height: 0, opacity: 0 },
  visible: {
    height: 'auto', opacity: 1,
    transition: { duration: 0.3, ease: 'easeInOut' },
  },
  exit: {
    height: 0, opacity: 0,
    transition: { duration: 0.2, ease: 'easeInOut' },
  },
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [router.pathname]);

  const navLinks = () => {
    const links = [{ label: 'Home', href: '/', icon: HiHome }];

    if (!user) {
      links.push({ label: 'NGOs', href: '/ngos', icon: HiOfficeBuilding });
      links.push({ label: 'Login', href: '/login', icon: HiUser });
      links.push({ label: 'Register', href: '/register', icon: HiUser });
    } else {
      links.push({ label: 'NGOs', href: '/ngos', icon: HiOfficeBuilding });
      if (user.role === 'donor') {
        links.push({ label: 'My Donations', href: '/donor/dashboard', icon: HiChartBar });
      } else if (user.role === 'ngo') {
        links.push({ label: 'Dashboard', href: '/ngo/dashboard', icon: HiChartBar });
      } else if (user.role === 'admin') {
        links.push({ label: 'Admin Panel', href: '/admin/dashboard', icon: HiChartBar });
      }
    }
    return links;
  };

  const isActive = (href) => router.pathname === href;

  return (
    <nav className={`sticky top-0 z-40 transition-all duration-300 ${scrolled ? 'bg-white/80 backdrop-blur-lg border-b border-primary-100 shadow-glow-lg' : 'bg-white/90 backdrop-blur-sm border-b border-gray-100/50'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20">
          <motion.div className="flex items-center space-x-2" whileTap={{ scale: 0.97 }}>
            <Link href="/" className="flex items-center space-x-2">
              <motion.img
                src="/LOGO_FUNDSURE-removebg-preview.png"
                alt="FundSure Logo"
                className="h-16 w-16 object-contain"
                whileHover={{ rotate: 5, scale: 1.1 }}
                transition={{ type: 'spring', stiffness: 400 }}
              />
              <span className="hidden sm:inline text-xl font-bold text-gray-900 font-heading">FundSure</span>
            </Link>
          </motion.div>

          <div className="hidden md:flex items-center space-x-1.5">
            {navLinks().map((link) => (
              <motion.div
                key={link.href}
                variants={linkVariants}
                whileHover="hover"
                whileTap="tap"
              >
                <Link
                  href={link.href}
                  className={`flex items-center space-x-1.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive(link.href)
                      ? 'bg-primary-500 text-white shadow-glow'
                      : 'text-gray-600 hover:text-primary-600 hover:bg-primary-50/50'
                  }`}
                >
                  <link.icon className="w-4 h-4" />
                  <span>{link.label}</span>
                </Link>
              </motion.div>
            ))}
            {user && (
              <motion.div
                className="flex items-center space-x-2 ml-3 pl-3 border-l border-gray-200"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
              >
                <Link href="/profile" className="flex items-center space-x-2">
                  <motion.div
                    className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center cursor-pointer"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    <span className="text-primary-700 font-semibold text-sm">
                      {user.name?.charAt(0).toUpperCase()}
                    </span>
                  </motion.div>
                  <div className="hidden lg:block">
                    <p className="text-sm font-medium text-gray-900">{user.name}</p>
                    <p className="text-xs text-gray-500 capitalize">{user.role}</p>
                  </div>
                </Link>
                <Link href="/profile" className="flex items-center space-x-1 px-2 py-2 text-sm text-gray-400 hover:text-primary-500 transition-colors rounded-lg hover:bg-primary-50" title="Profile">
                  <HiCog className="w-4 h-4" />
                </Link>
                <motion.button
                  onClick={logout}
                  className="flex items-center space-x-1 px-3 py-2 text-sm text-gray-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <HiLogout className="w-4 h-4" />
                  <span className="hidden lg:inline">Logout</span>
                </motion.button>
              </motion.div>
            )}
          </div>

          <motion.button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100"
            whileTap={{ scale: 0.9 }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={isOpen ? 'close' : 'menu'}
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                {isOpen ? <HiX className="w-6 h-6" /> : <HiMenu className="w-6 h-6" />}
              </motion.div>
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            variants={menuVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="md:hidden overflow-hidden border-t border-gray-100/50 bg-white/95 backdrop-blur-md shadow-lg"
          >
            <div className="px-4 py-3 space-y-1">
              {navLinks().map((link, i) => (
                <motion.div
                  key={link.href}
                  custom={i}
                  variants={mobileItem}
                  initial="hidden"
                  animate="visible"
                >
                  <Link
                    href={link.href}
                    onClick={() => setIsOpen(false)}
                    className={`flex items-center space-x-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      isActive(link.href)
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-gray-600 hover:text-primary-600 hover:bg-primary-50'
                    }`}
                  >
                    <link.icon className="w-4 h-4" />
                    <span>{link.label}</span>
                  </Link>
                </motion.div>
              ))}
              {user && (
                <motion.div
                  className="pt-2 mt-2 border-t border-gray-100"
                  custom={navLinks().length}
                  variants={mobileItem}
                  initial="hidden"
                  animate="visible"
                >
                  <Link href="/profile" className="flex items-center space-x-3 px-3 py-2">
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                      <span className="text-primary-700 font-semibold text-sm">
                        {user.name?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{user.name}</p>
                      <p className="text-xs text-gray-500 capitalize">{user.role}</p>
                    </div>
                  </Link>
                  <Link href="/profile" className="flex items-center space-x-2 px-3 py-2.5 text-sm text-gray-600 hover:bg-primary-50 rounded-lg w-full transition-all">
                    <HiCog className="w-4 h-4" />
                    <span>Profile Settings</span>
                  </Link>
                  <button
                    onClick={logout}
                    className="flex items-center space-x-2 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-lg w-full transition-all"
                  >
                    <HiLogout className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
