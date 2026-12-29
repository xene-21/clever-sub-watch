import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Subscription } from '@/lib/mock-data';
import { X, Calendar, TrendingUp, AlertTriangle, ArrowUpRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import BrandLogo from '@/components/dashboard/BrandLogo';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { useIsMobile } from '@/hooks/use-mobile';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

interface SubscriptionDetailProps {
  subscription: Subscription | null;
  onClose: () => void;
}

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const computeHistory = (
  startDate: string | undefined,
  lastBillingDate: string | null | undefined,
  billingCycle: string,
  amount: number
) => {
  if (!startDate) return [];
  const start = new Date(startDate);
  const end = lastBillingDate ? new Date(lastBillingDate) : new Date();
  const entries = [];
  const current = new Date(start);

  while (current <= end) {
    entries.push({
      date: current.toISOString().split('T')[0],
      amount,
    });
    switch (billingCycle) {
      case 'weekly':
        current.setDate(current.getDate() + 7);
        break;
      case 'monthly':
        current.setMonth(current.getMonth() + 1);
        break;
      case 'quarterly':
        current.setMonth(current.getMonth() + 3);
        break;
      case 'yearly':
        current.setFullYear(current.getFullYear() + 1);
        break;
      default:
        current.setMonth(current.getMonth() + 1);
    }
  }
  return entries.reverse();
};

const SubscriptionDetail = ({ subscription, onClose }: SubscriptionDetailProps) => {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [cancelling, setCancelling] = useState(false);

  const handleMarkCancelled = async () => {
    if (!subscription || subscription.status === 'cancelled') return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/subscriptions/${subscription.id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      if (!res.ok) throw new Error();
      toast.success(`${subscription.merchant} marked as cancelled`);
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      onClose();
    } catch {
      toast.error('Failed to update subscription');
    } finally {
      setCancelling(false);
    }
  };

  const renderDetails = (sub: Subscription) => {
    const computedHistory = computeHistory(
      sub.startDate,
      sub.lastBillingDate,
      sub.frequency,
      sub.amount
    );
    const averageCharge =
      computedHistory.length === 0
        ? sub.amount
        : computedHistory.reduce((sum, h) => sum + h.amount, 0) / computedHistory.length;

    const unitLabel =
      sub.frequency === 'yearly'
        ? 'year'
        : sub.frequency === 'weekly'
        ? 'week'
        : sub.frequency === 'quarterly'
        ? 'quarter'
        : 'month';

    return (
      <>
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[#0a101d]/95 backdrop-blur-xl border-b border-white/10 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            {!isMobile ? (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close details"
                className="p-2 -ml-2 rounded-lg hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            ) : (
              <span className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                Subscription Details
              </span>
            )}
            <div className="flex items-center gap-2 ml-auto">
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1 border-white/10 bg-white/[0.04] hover:bg-white/10 text-xs"
                onClick={() => {
                  onClose();
                  navigate(`/dashboard/subscriptions/${sub.id}`);
                }}
              >
                Full Page
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="h-8 text-xs"
                disabled={sub.status === 'cancelled' || cancelling}
                onClick={handleMarkCancelled}
              >
                {cancelling ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : sub.status === 'cancelled' ? (
                  'Cancelled'
                ) : (
                  'Mark Cancelled'
                )}
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <BrandLogo
                logo={sub.logo}
                color={sub.color}
                size="lg"
                className="w-12 h-12 sm:w-16 sm:h-16 !rounded-2xl"
              />
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-bold truncate">
                  {sub.merchant}
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground capitalize truncate">
                  {sub.category} &middot; {sub.status}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-foreground">
                ${sub.amount.toFixed(2)}
              </p>
              <p className="text-[11px] text-muted-foreground capitalize">
                /{unitLabel}
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* Quick stats */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="glass-card p-3.5 sm:p-4">
              <p className="text-muted-foreground text-xs sm:text-sm mb-1">Current Amount</p>
              <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold">
                ${sub.amount.toFixed(2)}
              </p>
              <p className="text-[11px] sm:text-xs text-muted-foreground capitalize">
                per {unitLabel}
              </p>
            </div>
            <div className="glass-card p-3.5 sm:p-4">
              <p className="text-muted-foreground text-xs sm:text-sm mb-1">Average Charge</p>
              <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold">
                ${averageCharge.toFixed(2)}
              </p>
              <p className="text-[11px] sm:text-xs text-muted-foreground">based on history</p>
            </div>
          </div>

          {/* Next billing */}
          <div className="glass-card p-4">
            <div className="flex items-center gap-2.5 mb-1.5">
              <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
              <span className="text-sm font-medium">Next Billing Date</span>
            </div>
            <p className="text-lg sm:text-xl font-display font-semibold">
              {formatDate(sub.nextBillingDate)}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              You'll be charged ${sub.amount.toFixed(2)}
            </p>
          </div>

          {/* Status alerts */}
          {sub.status === 'trial' && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-warning/10 border border-warning/20">
              <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-sm text-warning">Trial Period Active</p>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  This subscription is currently in a trial period. You'll be charged on the next billing date.
                </p>
              </div>
            </div>
          )}

          {sub.status === 'paused' && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-white/[0.04] border border-white/10">
              <AlertTriangle className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-sm">Subscription Paused</p>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  This subscription appears to be paused. No recent charges detected.
                </p>
              </div>
            </div>
          )}

          {/* Payment history */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
              <h3 className="font-medium text-sm sm:text-base">Payment History</h3>
            </div>

            {sub.detectionSource === 'email' ? (
              <div className="text-center py-6 space-y-1 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                <p className="text-muted-foreground text-sm px-4">
                  History isn't available for email-detected subscriptions.
                </p>
                <p className="text-muted-foreground/70 text-xs px-4">
                  Connect your bank account to see real transaction history.
                </p>
              </div>
            ) : computedHistory.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground mb-2">
                  Estimated based on billing cycle
                </p>
                {computedHistory.map((payment, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/[0.05]"
                  >
                    <span className="text-xs sm:text-sm text-muted-foreground">
                      {formatDate(payment.date)}
                    </span>
                    <span className="font-mono tabular-nums font-medium text-sm">
                      ${payment.amount.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm text-center py-6 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                No payment history available yet.
              </p>
            )}
          </div>
        </div>
      </>
    );
  };

  if (isMobile) {
    return (
      <Drawer open={!!subscription} onOpenChange={(open) => !open && onClose()}>
        <DrawerContent>
          <div className="overflow-y-auto max-h-[85dvh]">
            {subscription && renderDetails(subscription)}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <AnimatePresence>
      {subscription && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="fixed right-0 top-0 h-screen w-full max-w-lg bg-[#0a101d] border-l border-white/10 z-50 overflow-y-auto shadow-2xl"
          >
            {renderDetails(subscription)}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default SubscriptionDetail;
