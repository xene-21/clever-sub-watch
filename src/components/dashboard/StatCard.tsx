import { motion } from 'framer-motion';
import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon: LucideIcon;
  delay?: number;
}

const StatCard = ({ title, value, change, changeType = 'neutral', icon: Icon, delay = 0 }: StatCardProps) => {
  const isPositive = changeType === 'positive';
  const isNegative = changeType === 'negative';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30, delay }}
      whileHover={{ y: -2, scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      className="relative overflow-hidden p-3.5 sm:p-5 rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/[0.04] to-[#080d16]/70 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
    >
      <div className="flex items-start justify-between gap-2 mb-3 sm:mb-4 relative z-10">
        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-primary/15 border border-primary/20 flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4 text-primary" />
        </div>
        {change && (
          <span
            className={cn(
              'flex items-center gap-1 text-[11px] sm:text-xs font-medium px-1.5 sm:px-2 py-0.5 rounded-full shrink-0',
              isPositive && 'text-success bg-success/10',
              isNegative && 'text-destructive bg-destructive/10',
              changeType === 'neutral' && 'text-muted-foreground bg-white/5'
            )}
          >
            {isPositive && <TrendingUp className="w-3 h-3" />}
            {isNegative && <TrendingDown className="w-3 h-3" />}
            {changeType === 'neutral' && <Minus className="w-3 h-3" />}
            {change}
          </span>
        )}
      </div>

      <div className="relative z-10 min-w-0">
        <p className="text-muted-foreground text-xs sm:text-sm mb-0.5 sm:mb-1 tracking-tight truncate">
          {title}
        </p>
        <p className="font-mono tabular-nums text-lg sm:text-2xl font-bold tracking-tight text-white truncate">
          {value}
        </p>
      </div>

      {/* Faint watermark icon */}
      <Icon className="absolute -bottom-3 -right-3 sm:-bottom-4 sm:-right-4 w-16 h-16 sm:w-24 sm:h-24 text-white opacity-[0.04] pointer-events-none transform -rotate-12" />
    </motion.div>
  );
};

export default StatCard;
