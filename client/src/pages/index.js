import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Head from 'next/head';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { useAuth } from '../contexts/AuthContext';
import { ngoAPI, publicAPI } from '../services/api';
import useLiveDashboard from '../hooks/useLiveDashboard';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import NGOCard from '../components/NGOCard';
import NGOModal from '../components/NGOModal';
import { SkeletonCard } from '../components/LoadingSpinner';
import { HiShieldCheck, HiChartBar, HiUserGroup, HiSearch, HiArrowNarrowRight, HiRefresh } from 'react-icons/hi';

function useCountUp(end, duration = 2000, start = 0) {
  const [count, setCount] = useState(start);
  const [ref, inView] = useInView({ triggerOnce: false, threshold: 0.3 });
  const countRef = useRef(start);
  const rafRef = useRef(null);

  useEffect(() => {
    if (!inView) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const from = countRef.current;
    let startTime;
    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(from + (end - from) * eased);
      countRef.current = current;
      setCount(current);
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [inView, end, duration, start]);

  return [count, ref];
}

const heroVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15, delayChildren: 0.1 },
  },
};

const heroChild = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: 'easeOut' },
  }),
};

export default function Home() {
  const { user } = useAuth();
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedNGO, setSelectedNGO] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const { scrollY } = useScroll();
  const heroScale = useTransform(scrollY, [0, 400], [1, 0.98]);
  const heroOpacity = useTransform(scrollY, [0, 300], [1, 0.85]);
  const [ngosRef, ngosInView] = useInView({ triggerOnce: true, threshold: 0.05 });
  const [howRef, howInView] = useInView({ triggerOnce: true, threshold: 0.2 });
  const { data: liveData, loading: liveLoading } = useLiveDashboard();
  const [publicFundRequests, setPublicFundRequests] = useState([]);
  const [frLoading, setFrLoading] = useState(true);
  const [frRef, frInView] = useInView({ triggerOnce: true, threshold: 0.05 });

  useEffect(() => {
    publicAPI.getFundRequests({ status: 'approved' })
      .then(res => setPublicFundRequests(res.data.fundRequests || []))
      .catch(() => {})
      .finally(() => setFrLoading(false));
  }, []);

  useEffect(() => {
    ngoAPI.getAll({ status: 'approved' })
      .then((res) => setNgos(res.data.ngos))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      ngoAPI.getAll({ status: 'approved' })
        .then((res) => setNgos(res.data.ngos))
        .catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const filteredNGOs = ngos.filter((ngo) =>
    ngo.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ngo.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalFunds = ngos.reduce((s, n) => s + (n.totalFunds || 0), 0);
  const liveNGOs = liveData?.totalNGOs ?? ngos.length;
  const liveFunds = liveData?.totalFunds ?? totalFunds;
  const liveDonors = liveData?.totalDonors ?? 500;
  const [countNGOs, countNGOsRef] = useCountUp(liveNGOs);
  const [countFunds, countFundsRef] = useCountUp(liveFunds);
  const [countDonors, countDonorsRef] = useCountUp(liveDonors);

  const stats = [
    { label: 'Verified NGOs', value: countNGOs, icon: HiShieldCheck, color: 'text-accent-500', bg: 'bg-accent-100', ref: countNGOsRef, suffix: '' },
    { label: 'Total Donations', value: countFunds, icon: HiChartBar, color: 'text-primary-500', bg: 'bg-primary-100', ref: countFundsRef, prefix: '₹' },
    { label: 'Active Donors', value: countDonors, icon: HiUserGroup, color: 'text-purple-500', bg: 'bg-purple-100', ref: countDonorsRef, suffix: '+' },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Head>
        <title>FundSure — Transparent NGO Funding Platform</title>
        <meta name="description" content="FundSure connects donors with verified NGOs. Transparent fund tracking, real-time donation updates, and community-driven change." />
      </Head>
      <Navbar />
      <main className="flex-1 overflow-hidden">
        <motion.section
          className="relative text-white overflow-hidden min-h-[600px] lg:min-h-[700px] flex items-center"
          style={{ scale: heroScale, opacity: heroOpacity }}
        >
          <div className="absolute inset-0 bg-slate-950">
            <video
              autoPlay
              muted
              loop
              playsInline
              poster="/LOGO_FUNDSURE-removebg-preview.png"
              className="absolute inset-0 w-full h-full object-cover opacity-20"
            >
              <source src="/hero-video.mp4" type="video/mp4" />
            </video>
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/90 to-slate-950" />
            <div className="absolute inset-0 tech-grid-bg opacity-25 pointer-events-none" />
          </div>

          <motion.div
            className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28"
            variants={heroVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div className="max-w-3xl" variants={heroVariants}>
              <motion.div variants={heroChild} className="flex items-center space-x-3 mb-6">
                <motion.img src="/LOGO_FUNDSURE-removebg-preview.png" alt="FundSure" className="h-14 w-14 object-contain rounded-xl bg-white/10 p-2 backdrop-blur-sm shadow-glow"
                  whileHover={{ rotate: [0, -5, 5, 0], scale: 1.05 }} transition={{ duration: 0.4 }} />
                <span className="text-3xl font-bold text-white/90 font-heading">FundSure</span>
              </motion.div>
              <motion.p variants={heroChild} className="text-primary-400 font-semibold mb-4 tracking-wider uppercase text-sm">
                Transparency &bull; Trust &bull; Impact
              </motion.p>
              <motion.h1 variants={heroChild} className="heading-lg text-4xl lg:text-6xl leading-tight mb-6 text-white font-extrabold">
                Transparent Funding for{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-emerald-400 drop-shadow-glow">
                  Real Change
                </span>
              </motion.h1>
              <motion.p variants={heroChild} className="text-lg lg:text-xl text-primary-100/90 mb-8 leading-relaxed max-w-2xl">
                FundSure connects donors with verified NGOs, providing complete transparency
                on how every rupee is used. Together, we build a better world.
              </motion.p>
              <motion.div variants={heroChild} className="flex flex-wrap gap-4">
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    href="/ngos"
                    className="group bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold py-3.5 px-8 rounded-xl hover:shadow-glow transition-all inline-flex items-center space-x-2"
                  >
                    <span>Browse NGOs</span>
                    <HiArrowNarrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </motion.div>
                {!user && (
                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    <Link
                      href="/register"
                      className="group border-2 border-white/20 text-white font-semibold py-3.5 px-8 rounded-xl hover:bg-white/10 hover:border-white/40 transition-all inline-flex items-center space-x-2 backdrop-blur-sm"
                    >
                      <span>Get Started</span>
                      <HiArrowNarrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </motion.div>
                )}
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.section>

        <section className="relative -mt-10 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              className="flex items-center justify-end mb-3"
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center space-x-2 text-xs text-gray-400 bg-slate-900/90 border border-slate-800 backdrop-blur-sm px-3.5 py-1.5 rounded-full shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                </span>
                <span className="font-semibold text-white">Live Stats</span>
                {liveData?.lastUpdated && (
                  <span className="text-gray-400">
                    Updated {new Date(liveData.lastUpdated).toLocaleTimeString()}
                  </span>
                )}
              </div>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {stats.map((stat, i) => (
                <motion.div
                  key={stat.label}
                  ref={stat.ref}
                  className="glass-panel rounded-2xl p-6 flex items-center space-x-4 hover-glow-accent"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.12, type: 'spring', stiffness: 200, damping: 20 }}
                  whileHover={{ y: -4 }}
                >
                  <motion.div
                    className={`${stat.bg} p-3.5 rounded-xl`}
                    whileHover={{ scale: 1.1, rotate: [0, -5, 5, 0] }}
                    transition={{ duration: 0.3 }}
                  >
                    <stat.icon className={`w-6 h-6 ${stat.color}`} />
                  </motion.div>
                  <div>
                    <motion.p className="stat-value text-3xl font-bold text-gray-900">
                      {stat.prefix || ''}{stat.value?.toLocaleString()}{stat.suffix || ''}
                    </motion.p>
                    <p className="text-sm text-gray-500">{stat.label}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section ref={ngosRef} className="py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              className="flex flex-col md:flex-row md:items-center md:justify-between mb-10"
              initial={{ opacity: 0, y: 20 }}
              animate={ngosInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5 }}
            >
              <div>
                <motion.h2
                  className="text-3xl lg:text-4xl font-bold text-gray-900"
                  initial={{ opacity: 0, x: -20 }}
                  animate={ngosInView ? { opacity: 1, x: 0 } : {}}
                  transition={{ delay: 0.1 }}
                >
                  Verified NGOs
                </motion.h2>
                <motion.p
                  className="text-gray-500 mt-2"
                  initial={{ opacity: 0 }}
                  animate={ngosInView ? { opacity: 1 } : {}}
                  transition={{ delay: 0.2 }}
                >
                  Browse and support verified organizations making a difference
                </motion.p>
              </div>
              <motion.div
                className="relative mt-4 md:mt-0"
                initial={{ opacity: 0, x: 20 }}
                animate={ngosInView ? { opacity: 1, x: 0 } : {}}
                transition={{ delay: 0.3 }}
              >
                <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <motion.input
                  type="text"
                  placeholder="Search NGOs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-field pl-10 w-full md:w-80"
                  whileFocus={{ scale: 1.02 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                />
              </motion.div>
            </motion.div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
              </div>
            ) : filteredNGOs.length === 0 ? (
              <motion.div
                className="text-center py-20"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <p className="text-gray-400 text-lg">
                  {searchTerm ? 'No NGOs match your search.' : 'No NGOs registered yet.'}
                </p>
              </motion.div>
            ) : (
              <motion.div
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                initial="hidden"
                animate="visible"
                variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
              >
                {filteredNGOs.map((ngo, i) => (
                  <NGOCard key={ngo.id} ngo={ngo} onClick={setSelectedNGO} index={i} />
                ))}
              </motion.div>
            )}
          </div>
        </section>

        <section ref={howRef} className="bg-gray-50/80 py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.h2
              className="text-3xl lg:text-4xl font-bold text-center text-gray-900 mb-14"
              initial={{ opacity: 0, y: 20 }}
              animate={howInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5 }}
            >
              How It Works
            </motion.h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
              {[
                { step: '01', title: 'Browse NGOs', desc: 'Explore verified NGOs and their funding needs in real-time.' },
                { step: '02', title: 'Donate Securely', desc: 'Contribute directly to causes you care about with full transparency.' },
                { step: '03', title: 'Track Impact', desc: 'Monitor how your funds are used and the impact they create.' },
              ].map((item, i) => (
                <motion.div
                  key={item.step}
                  className="text-center group"
                  variants={fadeUp}
                  initial="hidden"
                  animate={howInView ? 'visible' : 'hidden'}
                  custom={i}
                >
                  <motion.div
                    className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-md shadow-gray-200/50 group-hover:shadow-xl transition-shadow border border-gray-100"
                    whileHover={{ scale: 1.08, rotate: [0, -5, 5, 0] }}
                    transition={{ duration: 0.4 }}
                  >
                    <span className="text-2xl font-bold text-primary-600">{item.step}</span>
                  </motion.div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3 group-hover:text-primary-600 transition-colors">{item.title}</h3>
                  <p className="text-gray-500 leading-relaxed">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section ref={frRef} className="py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={frInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5 }}
            >
              <h2 className="text-3xl lg:text-4xl font-bold text-center text-gray-900 mb-4">Active Fund Requests</h2>
              <p className="text-gray-500 text-center mb-12 max-w-2xl mx-auto">Browse funding needs from verified NGOs and support causes that matter to you.</p>
            </motion.div>
            {frLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
              </div>
            ) : publicFundRequests.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-gray-400 text-lg">No fund requests available yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {publicFundRequests.slice(0, 6).map((fr, i) => (
                  <motion.div
                    key={fr.id}
                    className="bg-white rounded-2xl shadow-md shadow-gray-200/50 border border-gray-100 p-6 hover:shadow-lg transition-all cursor-pointer"
                    initial={{ opacity: 0, y: 30 }}
                    animate={frInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ delay: i * 0.08, duration: 0.5 }}
                    whileHover={{ y: -4 }}
                    onClick={() => {
                      const ngo = ngos.find(n => n.id === fr.ngoId);
                      if (ngo) setSelectedNGO(ngo);
                    }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2.5 py-1 rounded-full">{fr.ngoName || 'NGO'}</span>
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-2">{fr.title}</h3>
                    <p className="text-sm text-gray-500 mb-4 line-clamp-2">{fr.description}</p>
                    {fr.deadline && (
                      <p className="text-xs text-gray-400 mb-2">
                        Deadline: {new Date(fr.deadline).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </p>
                    )}
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-500">Raised: <span className="font-display font-semibold text-accent-600">₹{(fr.amountRaised || 0).toLocaleString()}</span></span>
                      <span className="text-gray-500">Goal: <span className="font-display font-semibold">₹{fr.amountNeeded?.toLocaleString()}</span></span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                      <motion.div
                        className="bg-accent-500 h-2 rounded-full"
                        initial={{ width: 0 }}
                        animate={frInView ? { width: `${fr.amountNeeded > 0 ? Math.min((fr.amountRaised / fr.amountNeeded) * 100, 100) : 0}%` } : {}}
                        transition={{ duration: 1, delay: 0.3 + i * 0.05 }}
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
            <motion.div className="text-center mt-10" initial={{ opacity: 0 }} animate={frInView ? { opacity: 1 } : {}}>
              <Link href="/ngos" className="btn-primary inline-flex items-center space-x-2">
                <span>View All NGOs</span>
                <HiArrowNarrowRight className="w-4 h-4" />
              </Link>
            </motion.div>
          </div>
        </section>
      </main>

      <Footer />

      <NGOModal ngo={selectedNGO} isOpen={!!selectedNGO} onClose={() => setSelectedNGO(null)} currentUser={user} />
    </div>
  );
}
