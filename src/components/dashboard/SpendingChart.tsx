import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { groupByCategory, Subscription } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { BarChart3 } from 'lucide-react';

interface SpendingChartProps {
  subscriptions: Subscription[];
}

const SpendingChart = ({ subscriptions }: SpendingChartProps) => {
  const [period, setPeriod] = useState<'3M' | '6M' | '1Y'>('3M');

  const categoryGroups = groupByCategory(subscriptions.filter((s) => s.status === 'active'));
  const periodMultiplier = period === '3M' ? 3 : period === '6M' ? 6 : 12;

  const data = Object.entries(categoryGroups)
    .map(([category, subs]) => ({
      name: category,
      value:
        subs.reduce((sum, sub) => {
          let monthlyAmount = sub.amount;
          if (sub.frequency === 'yearly') monthlyAmount = sub.amount / 12;
          else if (sub.frequency === 'weekly') monthlyAmount = sub.amount * 4.33;
          return sum + monthlyAmount;
        }, 0) * periodMultiplier,
    }))
    .sort((a, b) => b.value - a.value);

  const totalValue = data.reduce((sum, item) => sum + item.value, 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-card p-3 border border-white/10 bg-[#0b111e]/95 backdrop-blur-md shadow-2xl rounded-xl">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground/80 mb-1">
            {payload[0].payload.name}
          </p>
          <p className="font-mono tabular-nums font-bold text-base sm:text-lg text-primary">
            ${payload[0].value.toFixed(2)}
            <span className="text-xs text-muted-foreground font-sans font-normal ml-1">
              /{period.toLowerCase()}
            </span>
          </p>
        </div>
      );
    }
    return null;
  };

  const springTransition = { type: 'spring', stiffness: 400, damping: 30 };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2, ...springTransition }}
      className="glass-card p-4 sm:p-6 border border-white/[0.08] rounded-2xl relative overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 mb-5 sm:mb-7">
        <div>
          <h3 className="font-display font-semibold tracking-tight text-base sm:text-lg text-foreground">
            Spending Overview
          </h3>
          {totalValue > 0 && (
            <p className="text-xs text-muted-foreground mt-0.5 font-mono tabular-nums">
              ${totalValue.toFixed(0)} projected ({period})
            </p>
          )}
        </div>

        {/* Period Selector */}
        <div className="flex items-center gap-0.5 bg-white/5 p-1 rounded-xl border border-white/[0.06] shrink-0">
          {(['3M', '6M', '1Y'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={cn(
                'px-2.5 sm:px-3 py-1 text-xs font-medium rounded-lg transition-all relative',
                period === p ? 'text-foreground' : 'text-muted-foreground hover:text-foreground/80'
              )}
            >
              {period === p && (
                <motion.div
                  layoutId="period-indicator"
                  className="absolute inset-0 bg-white/10 rounded-lg border border-white/10"
                  transition={springTransition}
                />
              )}
              <span className="relative z-10">{p}</span>
            </button>
          ))}
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-[220px] sm:h-[260px] w-full flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-3">
            <BarChart3 className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground">No spending data</p>
          <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
            Your subscriptions will appear here categorized by type.
          </p>
        </div>
      ) : (
        <>
          <div
            className="h-[195px] sm:h-[230px] w-full overflow-x-auto no-scrollbar"
          >
            <div
              style={{
                minWidth: data.length > 5 ? `${data.length * 72}px` : '100%',
                height: '100%',
              }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="goldGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(43 57% 65%)" stopOpacity={0.85} />
                      <stop offset="100%" stopColor="hsl(43 57% 65%)" stopOpacity={0.2} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.05)"
                    vertical={false}
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: 'hsl(215 20% 55%)' }}
                    dy={8}
                    interval={0}
                    tickFormatter={(val) =>
                      val.length > 7 ? `${val.substring(0, 7)}..` : val
                    }
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: 'hsl(215 20% 55%)', fontFamily: 'monospace' }}
                    tickFormatter={(value) => `$${value}`}
                  />
                  <Tooltip
                    content={<CustomTooltip />}
                    cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                  />
                  <Bar dataKey="value" fill="url(#goldGradient)" radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {data.map((_, index) => (
                      <Cell key={`cell-${index}`} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Mobile & Scannable Category Breakdown (Copilot / Revolut Analytics pattern) */}
          <div className="mt-5 pt-4 border-t border-white/[0.06] space-y-2.5">
            {data.slice(0, 4).map((item) => {
              const pct = totalValue > 0 ? Math.round((item.value / totalValue) * 100) : 0;
              return (
                <div key={item.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-foreground/90 font-medium truncate pr-2">
                      {item.name}
                    </span>
                    <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                      <span className="text-muted-foreground/70 text-[11px]">{pct}%</span>
                      <span className="text-foreground font-semibold">
                        ${item.value.toFixed(0)}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.05] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-500"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </motion.div>
  );
};

export default SpendingChart;
