import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, RefreshCw, XCircle, Loader2, AlertCircle, Tag, Clock, Landmark } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

import BrandLogo from '@/components/dashboard/BrandLogo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getBrandInfo } from '@/lib/brands';

// ─── Types ────────────────────────────────────────────────────────────────────

interface HistoryEntry {
  date: string;
  amount: number;
}

interface SubscriptionDetail {
  id: string;
  merchant: string;
  logo: string;
  color: string;
  amount: number;
  frequency: string;
  category: string;
  status: string;
  startDate: string;
  lastBillingDate: string | null;
  nextBillingDate: string;
  detectionSource: string;
  bankName?: string | null;
  history: HistoryEntry[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function computeHistory(
  startDate: string,
  lastBillingDate: string | null,
  billingCycle: string,
  amount: number
): HistoryEntry[] {
  const start = new Date(startDate);
  const end = lastBillingDate ? new Date(lastBillingDate) : new Date();
  const entries: HistoryEntry[] = [];
  const current = new Date(start);

  while (current <= end) {
    entries.push({
      date: current.toISOString().split('T')[0],
      amount,
    });
    switch (billingCycle) {
      case 'weekly':    current.setDate(current.getDate() + 7);   break;
      case 'monthly':   current.setMonth(current.getMonth() + 1); break;
      case 'quarterly': current.setMonth(current.getMonth() + 3); break;
      case 'yearly':    current.setFullYear(current.getFullYear() + 1); break;
      default:          current.setMonth(current.getMonth() + 1);
    }
  }
  return entries.reverse(); // most recent first
}

function formatDate(dateStr: string, short = false) {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric', month: short ? 'short' : 'long', year: 'numeric',
  });
}

function daysUntil(dateStr: string) {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const SubscriptionDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: sub, isLoading, isError } = useQuery<SubscriptionDetail>({
    queryKey: ['subscription', id],
    queryFn: async () => {
      const res = await fetch(`/api/subscriptions/${id}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Unable to load details.');
      const data = await res.json();
      // Enrich logo + color if not explicitly set
      const hasExplicitLogo = data.logo && data.logo !== '📦';
      if (!hasExplicitLogo) {
        const brand = getBrandInfo(data.merchant);
        data.logo = brand.logo;
        data.color = brand.color;
      }
      return data;
    },
  });

  const handleMarkCancelled = async () => {
    try {
      const res = await fetch(`/api/subscriptions/${id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      if (!res.ok) throw new Error();
      toast.success('Subscription marked as cancelled.');
      queryClient.invalidateQueries({ queryKey: ['subscription', id] });
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    } catch {
      toast.error('Failed to update subscription.');
    }
  };

  const handleNotASubscription = async () => {
    try {
      const res = await fetch(`/api/subscriptions/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error();
      toast.success('Removed from subscriptions.');
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      navigate('/dashboard/subscriptions');
    } catch {
      toast.error('Failed to remove subscription.');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <main className="p-4 md:p-8 flex items-center justify-center h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </main>
      </div>
    );
  }

  if (isError || !sub) {
    return (
      <div className="min-h-screen bg-background">
        <main className="p-4 md:p-8">
          <div className="glass-card p-10 text-center">
            <AlertCircle className="w-10 h-10 mx-auto text-destructive mb-3" />
            <p className="text-muted-foreground">Unable to load details.</p>
            <Button variant="outline" className="mt-4" onClick={() => navigate(-1)}>
              Go Back
            </Button>
          </div>
        </main>
      </div>
    );
  }

  const history = computeHistory(sub.startDate, sub.lastBillingDate, sub.frequency, sub.amount);
  const days = daysUntil(sub.nextBillingDate);

  return (
    <div className="min-h-screen bg-background">
      <main className="p-4 md:p-8 max-w-4xl mx-auto">
        {/* Back button (desktop; mobile uses contextual top header back button) */}
        <motion.button
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate('/dashboard/subscriptions')}
          className="hidden md:flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
          id="back-to-subscriptions"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Back to Subscriptions</span>
        </motion.button>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 sm:p-6 mb-4 sm:mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6"
        >
          <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
            <BrandLogo logo={sub.logo} color={sub.color} size="lg" />
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold truncate">{sub.merchant}</h1>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-1.5">
                <Badge
                  variant="outline"
                  className={
                    sub.status === 'active'
                      ? 'bg-green-500/10 text-green-500 border-green-500/20'
                      : sub.status === 'paused'
                      ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                      : 'bg-red-500/10 text-red-500 border-red-500/20'
                  }
                >
                  {sub.status}
                </Badge>
                <Badge variant="outline" className="capitalize text-muted-foreground">
                  {sub.frequency}
                </Badge>
                {sub.detectionSource !== 'manual' && (
                  <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20 text-xs">
                    Auto-detected
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Price */}
          <div className="flex sm:block items-baseline justify-between pt-3 sm:pt-0 border-t sm:border-t-0 border-white/[0.06] sm:text-right shrink-0">
            <p className="text-2xl sm:text-3xl font-bold font-display font-mono tabular-nums">${sub.amount.toFixed(2)}</p>
            <p className="text-xs sm:text-sm text-muted-foreground capitalize">per {sub.frequency.replace('ly', '')}</p>
          </div>
        </motion.div>

        {/* Billing info cards */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6"
        >
          <div className="glass-card p-3.5 sm:p-5">
            <div className="flex items-center gap-1.5 sm:gap-2 text-muted-foreground text-xs sm:text-sm mb-1.5 sm:mb-2">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              Last Charge
            </div>
            <p className="font-semibold text-sm sm:text-base">
              {sub.lastBillingDate ? formatDate(sub.lastBillingDate, true) : formatDate(sub.startDate, true)}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 font-mono tabular-nums">${sub.amount.toFixed(2)}</p>
          </div>

          <div className="glass-card p-3.5 sm:p-5">
            <div className="flex items-center gap-1.5 sm:gap-2 text-muted-foreground text-xs sm:text-sm mb-1.5 sm:mb-2">
              <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              Next Charge
            </div>
            <p className="font-semibold text-sm sm:text-base">{formatDate(sub.nextBillingDate, true)}</p>
            <p className={`text-xs sm:text-sm mt-0.5 font-medium ${days <= 3 ? 'text-destructive' : days <= 7 ? 'text-yellow-500' : 'text-muted-foreground'}`}>
              {days === 0 ? 'Today' : days < 0 ? 'Overdue' : `In ${days} day${days === 1 ? '' : 's'}`}
            </p>
          </div>

          <div className="glass-card p-3.5 sm:p-5">
            <div className="flex items-center gap-1.5 sm:gap-2 text-muted-foreground text-xs sm:text-sm mb-1.5 sm:mb-2">
              <Tag className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              Category
            </div>
            <p className="font-semibold text-sm sm:text-base truncate">{sub.category}</p>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 truncate">
              Since {formatDate(sub.startDate, true)}
            </p>
          </div>

          <div className="glass-card p-3.5 sm:p-5">
            <div className="flex items-center gap-1.5 sm:gap-2 text-muted-foreground text-xs sm:text-sm mb-1.5 sm:mb-2">
              <Landmark className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              Bank Account
            </div>
            <p className="font-semibold text-sm sm:text-base truncate" title={sub.bankName || 'Connected Bank'}>
              {sub.bankName || 'Connected Bank'}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 truncate">
              {sub.detectionSource === 'mono'
                ? 'Mono Account'
                : sub.detectionSource === 'quiltt'
                ? 'Open Banking'
                : sub.detectionSource === 'email'
                ? 'Email Sync'
                : 'Manual Entry'}
            </p>
          </div>
        </motion.div>

        {/* Transaction history */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-4 sm:p-6 mb-5 sm:mb-6"
        >
          <h2 className="font-display text-base sm:text-lg font-semibold mb-3 sm:mb-4">Payment History</h2>

          {/* Email-detected subs only have one confirmed data point — skip synthetic history */}
          {sub.detectionSource === 'email' ? (
            <div className="text-center py-6 space-y-1">
              <p className="text-muted-foreground text-sm">
                Payment history isn't available for email-detected subscriptions.
              </p>
              <p className="text-muted-foreground text-xs">
                Connect your bank account for full transaction history.
              </p>
            </div>
          ) : history.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-6">No payment history available.</p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground mb-3">
                Estimated history based on billing cycle
              </p>
              {history.map((entry, i) => (
                <motion.div
                  key={entry.date}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i }}
                  className="flex items-center justify-between gap-2 py-3 border-b border-border/50 last:border-0"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-2 h-2 rounded-full bg-primary/60 shrink-0" />
                    <span className="text-xs sm:text-sm truncate">{formatDate(entry.date)}</span>
                    {i === 0 && (
                      <Badge variant="outline" className="text-[10px] sm:text-xs text-muted-foreground shrink-0">
                        Most recent
                      </Badge>
                    )}
                  </div>
                  <span className="font-mono tabular-nums font-medium text-sm shrink-0">${entry.amount.toFixed(2)}</span>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
        >
          <Button
            variant="outline"
            onClick={handleMarkCancelled}
            disabled={sub.status === 'cancelled'}
            className="gap-2 h-11 sm:h-10 w-full sm:w-auto"
            id="mark-cancelled-btn"
          >
            <XCircle className="w-4 h-4" />
            Mark as Cancelled
          </Button>
          <Button
            variant="ghost"
            onClick={handleNotASubscription}
            className="gap-2 h-11 sm:h-10 w-full sm:w-auto text-muted-foreground hover:text-destructive"
            id="not-a-subscription-btn"
          >
            <RefreshCw className="w-4 h-4" />
            Not a Subscription
          </Button>
        </motion.div>
      </main>
    </div>
  );
};

export default SubscriptionDetail;
