import { motion } from 'framer-motion';
import { HiOfficeBuilding, HiBadgeCheck, HiLocationMarker } from 'react-icons/hi';

export default function NGOCard({ ngo, onClick, index = 0 }) {
  const progress = ngo.totalFunds > 0 ? Math.min((ngo.totalFunds / 100000) * 100, 100) : 0;

  return (
    <motion.div
      onClick={() => onClick?.(ngo)}
      className="card cursor-pointer group relative overflow-hidden"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, type: 'spring', stiffness: 200, damping: 20 }}
      whileHover={{ y: -4, boxShadow: '0 12px 40px rgba(0,0,0,0.08)' }}
      whileTap={{ scale: 0.98 }}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary-50/30 rounded-bl-[100px] -z-0" />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-3">
            <motion.div
              className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center"
              whileHover={{ scale: 1.1, backgroundColor: '#dbeafe' }}
              transition={{ type: 'spring', stiffness: 400 }}
            >
              <HiOfficeBuilding className="w-6 h-6 text-primary-600" />
            </motion.div>
            <div>
              <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">
                {ngo.name}
              </h3>
              <p className="text-xs text-gray-500">{ngo.userName || 'NGO'}</p>
            </div>
          </div>
          {ngo.status === 'approved' && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, delay: 0.2 }}
            >
              <HiBadgeCheck className="w-5 h-5 text-accent-500" />
            </motion.div>
          )}
        </div>

        <p className="text-sm text-gray-600 line-clamp-2 mb-4">{ngo.description}</p>

        {ngo.address && (
          <div className="flex items-center space-x-1 text-xs text-gray-400 mb-3">
            <HiLocationMarker className="w-3 h-3" />
            <span className="truncate">{ngo.address}</span>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Total Funds</span>
            <span className="font-display font-semibold text-gray-900">₹{ngo.totalFunds?.toLocaleString() || 0}</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <motion.div
              className="bg-primary-500 h-2 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }}
            />
          </div>
        </div>

        <motion.button
          className="mt-4 w-full btn-primary text-sm py-2 relative overflow-hidden"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
        >
          <span className="relative z-10">View Details</span>
          <motion.div
            className="absolute inset-0 bg-primary-700"
            initial={{ x: '-100%' }}
            whileHover={{ x: 0 }}
            transition={{ duration: 0.3 }}
          />
        </motion.button>
      </div>
    </motion.div>
  );
}
