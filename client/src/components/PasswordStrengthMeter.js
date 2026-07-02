import { motion } from 'framer-motion';
import { HiCheck, HiX } from 'react-icons/hi';

const requirements = [
  { label: 'At least 6 characters', test: (pw) => pw.length >= 6 },
  { label: 'Contains a number', test: (pw) => /\d/.test(pw) },
  { label: 'Contains uppercase letter', test: (pw) => /[A-Z]/.test(pw) },
  { label: 'Contains lowercase letter', test: (pw) => /[a-z]/.test(pw) },
  { label: 'Contains special character', test: (pw) => /[!@#$%^&*(),.?":{}|<>]/.test(pw) },
];

function getStrength(pw) {
  if (!pw) return { score: 0, label: '', color: 'bg-gray-200', textColor: 'text-gray-400' };
  const passed = requirements.filter((r) => r.test(pw)).length;
  if (passed <= 1) return { score: 20, label: 'Weak', color: 'bg-red-500', textColor: 'text-red-600' };
  if (passed === 2) return { score: 40, label: 'Fair', color: 'bg-orange-500', textColor: 'text-orange-600' };
  if (passed === 3) return { score: 60, label: 'Good', color: 'bg-yellow-500', textColor: 'text-yellow-600' };
  if (passed === 4) return { score: 80, label: 'Strong', color: 'bg-accent-500', textColor: 'text-accent-600' };
  return { score: 100, label: 'Very Strong', color: 'bg-accent-600', textColor: 'text-accent-600' };
}

export default function PasswordStrengthMeter({ password }) {
  const { score, label, color, textColor } = getStrength(password);

  if (!password) return null;

  return (
    <motion.div
      className="mt-2 space-y-2"
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden flex gap-0.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <motion.div
              key={i}
              className={`h-full flex-1 rounded-full ${i * 20 <= score ? color.split(' ')[0] : 'bg-gray-100'}`}
              initial={{ width: 0 }}
              animate={{ width: '100%' }}
              transition={{ delay: i * 0.05 }}
            />
          ))}
        </div>
        <span className={`text-xs font-medium ml-3 ${textColor} min-w-[70px] text-right`}>{label}</span>
      </div>
      <div className="grid grid-cols-1 gap-1">
        {requirements.map((req) => {
          const passed = req.test(password);
          return (
            <div key={req.label} className="flex items-center space-x-2 text-xs">
              {passed ? (
                <HiCheck className="w-3.5 h-3.5 text-accent-500" />
              ) : (
                <HiX className="w-3.5 h-3.5 text-gray-300" />
              )}
              <span className={passed ? 'text-accent-700' : 'text-gray-400'}>{req.label}</span>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
