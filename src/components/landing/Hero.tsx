import { motion } from 'framer-motion';
import { ArrowRight, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

export function Hero() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: "spring", stiffness: 300, damping: 24 }
    }
  };

  return (
    <section className="relative min-h-[100dvh] flex flex-col items-center justify-center pt-24 pb-14 sm:pt-28 sm:pb-16 overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,hsl(43_57%_65%/0.15),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle,hsl(215_20%_55%/0.15)_1px,transparent_1px)] [background-size:32px_32px] opacity-50" />
        
        {/* Orbs */}
        <motion.div 
          animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-0 left-0 sm:left-1/4 w-[28rem] sm:w-[40rem] h-[28rem] sm:h-[40rem] bg-primary/10 rounded-full blur-[100px] -z-10 mix-blend-screen"
        />
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          className="absolute bottom-0 right-0 sm:right-1/4 w-[24rem] sm:w-[35rem] h-[24rem] sm:h-[35rem] bg-blue-500/10 rounded-full blur-[100px] -z-10 mix-blend-screen"
        />
      </div>

      <motion.div 
        className="container relative z-10 max-w-5xl mx-auto px-4 flex flex-col items-center text-center"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        {/* Announcement Badge */}
        <motion.div variants={itemVariants} className="mb-6 sm:mb-8 mt-2 md:mt-0">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/20 bg-background/50 backdrop-blur-sm shadow-glow cursor-pointer hover:bg-background/80 transition-colors">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-xs font-medium text-foreground/90">Now with AI-powered detection</span>
          </div>
        </motion.div>

        {/* H1 */}
        <motion.h1 variants={itemVariants} className="max-w-4xl text-[2.25rem] sm:text-5xl md:text-7xl lg:text-8xl font-display font-bold tracking-tighter leading-[1.08] mb-5 sm:mb-6">
          <span className="block text-foreground">Stop Paying for</span>
          <span className="block gradient-text pb-2">Subscriptions You Forgot</span>
        </motion.h1>

        {/* Subtext */}
        <motion.p variants={itemVariants} className="max-w-xl text-sm sm:text-lg text-muted-foreground/80 mb-7 sm:mb-10 leading-relaxed px-2 sm:px-0">
          Subpilot connects to your bank and automatically surfaces every recurring charge — then uses AI to tell you what's worth keeping.
        </motion.p>

        {/* CTAs */}
        <motion.div variants={itemVariants} className="w-full max-w-xs sm:max-w-none sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 mb-5 sm:mb-6">
          <Link to="/signup" className="w-full sm:w-auto">
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button size="lg" className="w-full sm:w-auto h-12 sm:h-11 px-6 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 shadow-glow flex items-center justify-center gap-2 group rounded-xl sm:rounded-lg">
                Get Started Free
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </motion.div>
          </Link>
          
          <Link to="/dashboard" className="w-full sm:w-auto">
            <Button variant="ghost" size="lg" className="w-full sm:w-auto h-12 sm:h-11 px-6 text-sm font-medium bg-white/[0.03] sm:bg-transparent hover:bg-white/5 border border-white/10 sm:border-transparent hover:border-white/10 flex items-center justify-center gap-2 rounded-xl sm:rounded-lg">
              <Play className="w-4 h-4" />
              View Demo
            </Button>
          </Link>
        </motion.div>

        <motion.p variants={itemVariants} className="text-xs text-muted-foreground/50 mb-8 sm:mb-12">
          Free 14-day trial &middot; No credit card required
        </motion.p>

        {/* Social Proof */}
        <motion.div variants={itemVariants} className="flex items-center justify-center gap-3.5 sm:gap-4 mb-10 sm:mb-16">
          <div className="flex -space-x-3">
            {[
              { bg: 'bg-blue-500', initials: 'JD' },
              { bg: 'bg-purple-500', initials: 'SA' },
              { bg: 'bg-emerald-500', initials: 'MJ' },
              { bg: 'bg-orange-500', initials: 'TK' },
            ].map((avatar, i) => (
              <div key={i} className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-background flex items-center justify-center text-[10px] font-bold text-white shadow-sm ${avatar.bg}`}>
                {avatar.initials}
              </div>
            ))}
          </div>
          <p className="text-xs sm:text-sm font-medium text-muted-foreground">
            Trusted by <span className="text-foreground">50,000+</span> users
          </p>
        </motion.div>

        {/* UI Mockup Card */}
        <motion.div 
          variants={itemVariants}
          className="w-full max-w-2xl mx-auto glass-card border border-primary/20 backdrop-blur-xl rounded-2xl overflow-hidden shadow-2xl shadow-black/50 animate-float relative"
        >
          {/* Card Header */}
          <div className="p-4 sm:p-6 border-b border-white/5 bg-white/[0.02]">
            <div className="flex items-center justify-between mb-1.5 sm:mb-2">
              <h3 className="text-xs sm:text-sm font-medium text-muted-foreground">Monthly Spend</h3>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] sm:text-xs font-medium text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">Live</span>
              </div>
            </div>
            <div className="font-mono tabular-nums text-3xl sm:text-4xl font-bold tracking-tight text-foreground text-left">
              $127.94
            </div>
          </div>
          
          {/* Card Body (Rows) */}
          <div className="p-2.5 sm:p-4 flex flex-col gap-1 text-left">
            {[
              { name: 'Netflix', amount: '$15.99', date: 'Monthly on 12th', color: 'bg-red-500' },
              { name: 'Spotify', amount: '$9.99', date: 'Monthly on 15th', color: 'bg-green-500' },
              { name: 'Figma', amount: '$15.00', date: 'Monthly on 22nd', color: 'bg-purple-500' },
            ].map((sub, i) => (
              <div key={i} className="flex items-center justify-between p-2.5 sm:p-3 rounded-xl hover:bg-white/5 transition-colors cursor-default group gap-3">
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center bg-white/5 border border-white/10 group-hover:scale-105 transition-transform shrink-0">
                    <div className={`w-3 h-3 rounded-full ${sub.color}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-foreground truncate">{sub.name}</div>
                    <div className="text-[11px] sm:text-xs text-muted-foreground truncate">{sub.date}</div>
                  </div>
                </div>
                <div className="font-mono tabular-nums font-medium text-sm text-foreground shrink-0">
                  {sub.amount}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}

export default Hero;
