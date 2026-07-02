import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Head from 'next/head';
import { useAuth } from '../../contexts/AuthContext';
import { ngoAPI } from '../../services/api';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import NGOCard from '../../components/NGOCard';
import NGOModal from '../../components/NGOModal';
import { SkeletonCard } from '../../components/LoadingSpinner';
import { HiSearch, HiFilter, HiOfficeBuilding, HiChevronLeft, HiChevronRight } from 'react-icons/hi';

const Pagination = ({ pagination, onPageChange }) => {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center space-x-3 mt-8">
      <motion.button onClick={() => onPageChange(pagination.page - 1)} disabled={pagination.page <= 1}
        className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
        whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
        <HiChevronLeft className="w-5 h-5" />
      </motion.button>
      <div className="flex items-center space-x-2">
        {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
          <motion.button key={p} onClick={() => onPageChange(p)}
            className={`w-9 h-9 rounded-lg text-sm font-medium transition-all ${
              p === pagination.page
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
            whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
            {p}
          </motion.button>
        ))}
      </div>
      <motion.button onClick={() => onPageChange(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages}
        className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
        whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
        <HiChevronRight className="w-5 h-5" />
      </motion.button>
    </div>
  );
};

export default function NGOsPage() {
  const { user } = useAuth();
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedNGO, setSelectedNGO] = useState(null);
  const [statusFilter, setStatusFilter] = useState('approved');
  const [sortBy, setSortBy] = useState('name');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 6;

  useEffect(() => {
    setLoading(true);
    setPage(1);
    ngoAPI.getAll({ status: statusFilter, limit: 100 })
      .then((res) => setNgos(res.data.ngos))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => { setPage(1); }, [sortBy]);

  const filteredNGOs = useMemo(() => {
    let result = ngos.filter((ngo) =>
      ngo.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      ngo.description.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      ngo.mission?.toLowerCase().includes(debouncedSearch.toLowerCase())
    );
    if (sortBy === 'name') result.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === 'funds') result.sort((a, b) => (b.totalFunds || 0) - (a.totalFunds || 0));
    else if (sortBy === 'newest') result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return result;
  }, [ngos, debouncedSearch, sortBy]);

  const totalPages = Math.ceil(filteredNGOs.length / PAGE_SIZE);
  const paginatedNGOs = filteredNGOs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const paginationObj = page ? {
    page,
    totalPages,
    total: filteredNGOs.length,
    limit: PAGE_SIZE,
  } : null;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head>
        <title>Browse NGOs | FundSure</title>
        <meta name="description" content="Discover and support verified non-profit organizations on FundSure. Browse approved NGOs, view fund requests, and donate." />
      </Head>
      <Navbar />
      <main className="flex-1">
        <motion.div
          className="bg-white border-b border-gray-100"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
            >
              <h1 className="heading-lg text-3xl font-bold text-gray-900 mb-2">Browse NGOs</h1>
              <p className="text-gray-500">Discover and support verified non-profit organizations</p>
            </motion.div>
          </div>
        </motion.div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <motion.div
            className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <div className="relative flex-1 max-w-md">
              <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <motion.input
                type="text"
                placeholder="Search..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="input-field pl-10 w-full"
                whileFocus={{ scale: 1.01 }}
                transition={{ type: 'spring', stiffness: 300 }}
              />
            </div>
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <HiFilter className="text-gray-400 w-4 h-4" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="input-field w-36 text-sm cursor-pointer"
                >
                  <option value="name">Name</option>
                  <option value="funds">Most Funds</option>
                  <option value="newest">Newest</option>
                </select>
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="input-field w-44 text-sm cursor-pointer"
              >
                <option value="approved">Verified NGOs</option>
                <option value="pending">Pending</option>
                <option value="pending_verification">Pending Verification</option>
                <option value="under_review">Under Review</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </motion.div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => <SkeletonCard key={i} />)}
            </div>
          ) : paginatedNGOs.length === 0 ? (
            <motion.div
              className="text-center py-24"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <HiOfficeBuilding className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">
                {debouncedSearch ? 'No NGOs match your search.' : 'No NGOs found in this category.'}
              </p>
            </motion.div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={statusFilter + sortBy + debouncedSearch}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                initial="hidden"
                animate="visible"
                exit="hidden"
                variants={{ visible: { transition: { staggerChildren: 0.04 } }, hidden: { transition: { staggerChildren: 0.02 } } }}
              >
                {paginatedNGOs.map((ngo, i) => (
                  <NGOCard key={ngo.id} ngo={ngo} onClick={setSelectedNGO} index={i} />
                ))}
              </motion.div>
            </AnimatePresence>
          )}
          {!loading && <Pagination pagination={paginationObj} onPageChange={setPage} />}
        </div>
      </main>
      <Footer />
      <NGOModal ngo={selectedNGO} isOpen={!!selectedNGO} onClose={() => setSelectedNGO(null)} currentUser={user} />
    </div>
  );
}
