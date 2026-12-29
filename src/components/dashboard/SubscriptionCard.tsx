import { motion } from 'framer-motion';
import { Subscription } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { Calendar, MoreHorizontal, PauseCircle, PlayCircle, Trash2, Mail, Landmark, PenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import BrandLogo from '@/components/dashboard/BrandLogo';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

function SourceIndicator({ source }: { source?: string | null }) {
  if (source === 'email') {
    return (
      <span className="flex items-center gap-1 text-[10px] text-blue-400/80 font-medium uppercase tracking-wider shrink-0">
        <Mail className="w-2.5 h-2.5" />
        Email
      </span>
    );
  }
  if (source === 'quiltt' || source === 'mono') {
    return (
      <span className="flex items-center gap-1 text-[10px] text-emerald-400/80 font-medium uppercase tracking-wider shrink-0">
        <Landmark className="w-2.5 h-2.5" />
        Bank
      </span>
    );
  }
  if (source === 'manual') {
    return (
      <span className="flex items-center gap-1 text-[10px] text-muted-foreground/60 font-medium uppercase tracking-wider shrink-0">
        <PenLine className="w-2.5 h-2.5" />
        Manual
      </span>
    );
  }
  return null;
}

interface SubscriptionCardProps {
  subscription: Subscription;
  delay?: number;
  onClick?: () => void;
}

const SubscriptionCard = ({ subscription, delay = 0, onClick }: SubscriptionCardProps) => {
  const queryClient = useQueryClient();

  const getDaysUntil = (dateString: string) => {
    const nextDate = new Date(dateString);
    const today = new Date();
    const diffTime = nextDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'today';
    if (diffDays === 1) return 'in 1d';
    if (diffDays < 0) return `${Math.abs(diffDays)}d ago`;
    return `in ${diffDays}d`;
  };

  const statusConfig = {
    active: { bg: 'bg-success/10', text: 'text-success', dot: 'bg-success' },
    paused: { bg: 'bg-warning/10', text: 'text-warning', dot: 'bg-warning' },
    suggested: { bg: 'bg-warning/10', text: 'text-warning', dot: 'bg-warning' },
    cancelled: { bg: 'bg-destructive/10', text: 'text-destructive', dot: 'bg-destructive' },
    trial: { bg: 'bg-primary/10', text: 'text-primary', dot: 'bg-primary' },
  };

  const currentStatus = statusConfig[subscription.status] || statusConfig.active;

  const handleToggleStatus = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const newStatus = subscription.status === 'active' ? 'paused' : 'active';
      const res = await fetch(`/api/subscriptions/${subscription.id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error();
      toast.success(`Subscription ${newStatus}`);
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    } catch {
      toast.error('Failed to update subscription');
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/subscriptions/${subscription.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error();
      toast.success('Subscription deleted');
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    } catch {
      toast.error('Failed to delete subscription');
    }
  };

  const springTransition = { type: 'spring', stiffness: 400, damping: 30 };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay, ...springTransition }}
      whileHover={{ backgroundColor: 'rgba(255,255,255,0.03)' }}
      whileTap={{ scale: 0.985 }}
      className="glass-card-hover p-3 sm:p-4 cursor-pointer group relative overflow-hidden flex items-center justify-between gap-2.5 sm:gap-4 border border-white/[0.06] rounded-xl"
      onClick={onClick}
    >
      {/* Active Indicator Bar */}
      {subscription.status === 'active' && (
        <div className="absolute left-0 top-3 bottom-3 w-0.5 rounded-full bg-success" />
      )}

      {/* Left side */}
      <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
        <BrandLogo
          logo={subscription.logo}
          color={subscription.color}
          size="md"
          className="sm:w-12 sm:h-12"
        />
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="font-semibold tracking-tight text-sm sm:text-base text-foreground truncate">
              {subscription.merchant}
            </h3>
            <span className={cn('sm:hidden w-1.5 h-1.5 rounded-full shrink-0', currentStatus.dot)} />
          </div>
          <div className="flex items-center gap-2 mt-0.5 min-w-0 flex-wrap">
            <div className="flex items-center gap-1 text-[10px] sm:text-xs text-muted-foreground/70 uppercase tracking-wider font-medium shrink-0">
              <Calendar className="w-3 h-3" />
              <span>{getDaysUntil(subscription.nextBillingDate)}</span>
            </div>
            <SourceIndicator source={subscription.detectionSource} />
          </div>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2 sm:gap-5 shrink-0">
        {/* Status Badge (desktop) */}
        <div
          className={cn(
            'hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-medium tracking-wide uppercase',
            currentStatus.bg,
            currentStatus.text
          )}
        >
          <span className={cn('w-1.5 h-1.5 rounded-full', currentStatus.dot)} />
          {subscription.status}
        </div>

        {/* Amount & Frequency */}
        <div className="flex flex-col items-end">
          <span className="font-mono tabular-nums font-bold text-base sm:text-lg text-foreground leading-tight">
            ${subscription.amount.toFixed(2)}
          </span>
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground/60">
            /{subscription.frequency === 'yearly' ? 'yr' : subscription.frequency === 'weekly' ? 'wk' : 'mo'}
          </span>
        </div>

        {/* Actions Dropdown */}
        <div className="relative w-8 h-8 flex items-center justify-center shrink-0 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Subscription options"
                className="h-8 w-8 shrink-0 bg-white/[0.03] sm:bg-background/50 backdrop-blur-sm border border-white/5 hover:bg-white/10"
              >
                <MoreHorizontal className="w-4 h-4 text-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="bg-popover/95 backdrop-blur-xl border-white/10 shadow-2xl rounded-xl"
            >
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  onClick?.();
                }}
              >
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleToggleStatus}>
                {subscription.status === 'active' ? (
                  <>
                    <PauseCircle className="mr-2 h-4 w-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <PlayCircle className="mr-2 h-4 w-4" />
                    {subscription.status === 'suggested' ? 'Confirm' : 'Resume'}
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-white/5" />
              <DropdownMenuItem
                onClick={handleDelete}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {subscription.status === 'suggested' ? 'Dismiss' : 'Delete'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </motion.div>
  );
};

export default SubscriptionCard;
