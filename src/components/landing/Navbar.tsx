import { useState, useEffect } from 'react';
import { motion, useScroll, useMotionValueEvent, AnimatePresence } from 'framer-motion';
import { Menu, X, ChevronRight, Layers, Workflow, CreditCard } from 'lucide-react';
import { SubpilotLogo } from '@/components/SubpilotLogo';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export function Navbar() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setScrolled(latest > 20);
  });

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  return (
    <div className="fixed top-0 left-0 right-0 z-50 pt-[max(0.75rem,env(safe-area-inset-top))] px-3 sm:px-4 pointer-events-none">
      <motion.nav
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className={`pointer-events-auto max-w-2xl mx-auto rounded-full border transition-all duration-300 ${
          scrolled || mobileOpen
            ? 'border-white/20 bg-[#080d16]/90 backdrop-blur-2xl shadow-lg shadow-black/30'
            : 'border-white/10 bg-background/65 backdrop-blur-md'
        }`}
      >
        <div className="flex items-center justify-between h-12 sm:h-14 py-1.5 px-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#0B111E] border border-primary/30 group-hover:shadow-glow transition-all">
              <SubpilotLogo variant="gold" className="w-5 h-5" />
            </div>
            <span className="font-display font-medium tracking-tight text-sm">Sub-Pilot</span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            <Link
              to="/features"
              className="text-[13px] font-medium text-muted-foreground/70 hover:text-foreground transition-colors"
            >
              Features
            </Link>
            <Link
              to="/how-it-works"
              className="text-[13px] font-medium text-muted-foreground/70 hover:text-foreground transition-colors"
            >
              How it works
            </Link>
            <Link
              to="/#features"
              className="text-[13px] font-medium text-muted-foreground/70 hover:text-foreground transition-colors"
            >
              Intelligence
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/login">
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs px-4 hidden sm:inline-flex text-muted-foreground hover:text-foreground"
              >
                Log in
              </Button>
            </Link>
            <Link to="/signup">
              <Button
                size="sm"
                className="h-8 text-xs px-3.5 sm:px-4 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 font-medium"
              >
                Get Started
              </Button>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="md:hidden w-8 h-8 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-foreground active:scale-95 transition-transform"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </motion.nav>

      {/* Mobile Floating Dropdown Drawer (Linear / Vercel style) */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-sm -z-10 pointer-events-auto"
            />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="md:hidden pointer-events-auto max-w-2xl mx-auto mt-2 rounded-2xl border border-white/15 bg-[#080d16]/95 backdrop-blur-2xl p-3 shadow-2xl"
            >
              <div className="space-y-1">
                {[
                  {
                    to: '/features',
                    icon: Layers,
                    title: 'Features',
                    desc: 'AI detection, alerts & analytics',
                  },
                  {
                    to: '/how-it-works',
                    icon: Workflow,
                    title: 'How it works',
                    desc: 'Connect securely in under 60s',
                  },
                  {
                    to: '/dashboard',
                    icon: CreditCard,
                    title: 'Dashboard',
                    desc: 'Manage your recurring spend',
                  },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl hover:bg-white/[0.05] active:bg-white/[0.08] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                        <item.icon className="w-4 h-4 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">{item.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{item.desc}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground/60 shrink-0" />
                  </Link>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5 mt-3 pt-3 border-t border-white/10">
                <Link to="/login" className="w-full">
                  <Button variant="outline" className="w-full h-10 rounded-xl border-white/10 bg-white/[0.04]">
                    Log in
                  </Button>
                </Link>
                <Link to="/signup" className="w-full">
                  <Button className="w-full h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold">
                    Get Started
                  </Button>
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Navbar;
