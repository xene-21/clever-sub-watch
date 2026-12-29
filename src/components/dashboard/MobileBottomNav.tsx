import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LayoutDashboard, CreditCard, Plus, BrainCircuit, Link2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AddSubscriptionForm } from './AddSubscriptionForm';

const leftNavItems = [
  { icon: LayoutDashboard, label: 'Overview', href: '/dashboard', exact: true },
  { icon: CreditCard, label: 'Subs', href: '/dashboard/subscriptions', exact: false },
];

const rightNavItems = [
  { icon: BrainCircuit, label: 'AI Chat', href: '/dashboard/insights', exact: false },
  { icon: Link2, label: 'Connect', href: '/dashboard/connect', exact: false },
];

export default function MobileBottomNav() {
  const location = useLocation();

  const isItemActive = (href: string, exact: boolean) =>
    exact
      ? location.pathname === href
      : location.pathname === href || location.pathname.startsWith(`${href}/`);

  const renderTab = (item: { icon: typeof LayoutDashboard; label: string; href: string; exact: boolean }) => {
    const active = isItemActive(item.href, item.exact);
    const Icon = item.icon;

    return (
      <Link
        key={item.href}
        to={item.href}
        className="relative flex flex-col items-center justify-center h-full gap-1 py-1.5 select-none active:scale-95 transition-transform"
      >
        <div className="relative flex items-center justify-center w-11 h-7 rounded-full">
          {active && (
            <motion.div
              layoutId="mobile-bottom-nav-pill"
              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
              className="absolute inset-0 rounded-full bg-primary/15 border border-primary/25"
            />
          )}
          <Icon
            className={cn(
              'relative z-10 w-[19px] h-[19px] transition-colors',
              active ? 'text-primary' : 'text-muted-foreground'
            )}
          />
        </div>
        <span
          className={cn(
            'text-[10px] font-medium tracking-tight leading-none transition-colors',
            active ? 'text-foreground' : 'text-muted-foreground/80'
          )}
        >
          {item.label}
        </span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/[0.08] bg-[#080d16]/90 backdrop-blur-2xl pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_32px_rgba(0,0,0,0.45)]"
    >
      <div className="grid grid-cols-5 items-center h-16 max-w-md mx-auto px-1.5">
        {leftNavItems.map(renderTab)}

        {/* Prominent center quick-add button (Revolut / Copilot pattern) */}
        <div className="flex items-center justify-center h-full">
          <AddSubscriptionForm>
            <button
              type="button"
              aria-label="Add subscription"
              className="w-12 h-10 rounded-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground flex items-center justify-center shadow-[0_4px_20px_hsl(43_57%_65%/0.35)] hover:brightness-105 active:scale-95 transition-all border border-white/20"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </button>
          </AddSubscriptionForm>
        </div>

        {rightNavItems.map(renderTab)}
      </div>
    </nav>
  );
}
