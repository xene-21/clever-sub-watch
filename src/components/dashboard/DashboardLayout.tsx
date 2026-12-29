import { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import DashboardSidebar from './Sidebar';
import MobileBottomNav from './MobileBottomNav';
import { LogOut, Settings, ArrowLeft, Link2 } from 'lucide-react';
import { SubpilotLogo } from '@/components/SubpilotLogo';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

function getPageMeta(pathname: string): { title: string; showBack: boolean } {
  if (pathname === '/dashboard') return { title: 'Overview', showBack: false };
  if (pathname === '/dashboard/subscriptions') return { title: 'Subscriptions', showBack: false };
  if (pathname.startsWith('/dashboard/subscriptions/')) return { title: 'Subscription', showBack: true };
  if (pathname.startsWith('/dashboard/insights')) return { title: 'AI Insights', showBack: false };
  if (pathname.startsWith('/dashboard/connect')) return { title: 'Connections', showBack: false };
  if (pathname.startsWith('/dashboard/settings')) return { title: 'Settings', showBack: true };
  return { title: 'Subpilot', showBack: false };
}

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const [userName, setUserName] = useState('User');
  const [userEmail, setUserEmail] = useState('');
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.get('/auth/me')
      .then((res) => {
        if (cancelled) return;
        if (res?.user?.name) {
          setUserName(res.user.name);
          localStorage.setItem('userName', res.user.name);
        }
        if (res?.user?.email) {
          setUserEmail(res.user.email);
        }
        setAllowed(true);
      })
      .catch(() => {
        if (cancelled) return;
        localStorage.removeItem('userName');
        navigate('/login', { replace: true });
      });
    return () => {
      cancelled = true;
    };
  }, [location.pathname, navigate]);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout', {});
      localStorage.removeItem('userName');
      toast.success('Signed out successfully');
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
      navigate('/');
    }
  };

  if (!allowed) {
    return <div className="min-h-screen bg-background" />;
  }

  const pageMeta = getPageMeta(location.pathname);
  const isChatRoute = location.pathname.startsWith('/dashboard/insights');

  return (
    <div className="min-h-screen bg-background flex">
      {/* Contextual Mobile Top Bar (Mercury / Revolut style) */}
      <header className="md:hidden fixed top-0 left-0 right-0 pt-[env(safe-area-inset-top)] bg-[#080d16]/88 backdrop-blur-2xl border-b border-white/[0.08] z-40">
        <div className="h-14 flex items-center justify-between px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {pageMeta.showBack ? (
              <button
                type="button"
                onClick={() => navigate(-1)}
                aria-label="Go back"
                className="w-9 h-9 -ml-1.5 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-foreground active:scale-95 transition-transform"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <Link to="/dashboard" className="w-8 h-8 rounded-xl bg-[#0B111E] border border-primary/35 flex items-center justify-center shadow-[0_0_16px_hsl(43_57%_65%/0.25)] shrink-0">
                <SubpilotLogo variant="gold" className="w-5 h-5" />
              </Link>
            )}
            <div className="flex flex-col min-w-0">
              <span className="font-display text-base font-semibold tracking-tight text-foreground truncate leading-tight">
                {pageMeta.title}
              </span>
              {!pageMeta.showBack && (
                <span className="text-[10px] text-muted-foreground/70 font-medium tracking-wider uppercase leading-none mt-0.5">
                  Subpilot
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/dashboard/settings"
              aria-label="Settings"
              className="w-9 h-9 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-muted-foreground hover:text-foreground active:scale-95 transition-all"
            >
              <Settings className="w-4 h-4" />
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/25 to-accent/20 border border-primary/30 flex items-center justify-center shrink-0 active:scale-95 transition-transform"
                >
                  <span className="text-xs font-semibold text-primary">{userName.charAt(0).toUpperCase()}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60 mt-2 rounded-2xl border-white/10 bg-[#0a1120]/95 backdrop-blur-xl shadow-2xl p-1.5">
                <DropdownMenuLabel className="px-3 py-2.5">
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-white truncate">{userName}</span>
                    {userEmail && (
                      <span className="text-xs font-normal text-muted-foreground truncate mt-0.5">{userEmail}</span>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem onClick={() => navigate('/dashboard/connect')} className="gap-2.5 py-2.5 px-3 rounded-xl cursor-pointer">
                  <Link2 className="w-4 h-4 text-muted-foreground" />
                  <span>Connected Accounts</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/dashboard/settings')} className="gap-2.5 py-2.5 px-3 rounded-xl cursor-pointer">
                  <Settings className="w-4 h-4 text-muted-foreground" />
                  <span>Account Settings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:bg-destructive/10 focus:text-destructive gap-2.5 py-2.5 px-3 rounded-xl cursor-pointer">
                  <LogOut className="w-4 h-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <DashboardSidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
      />

      {/* Main Content */}
      <main
        className={cn(
          "flex-1 min-w-0 w-full pt-[calc(3.5rem+env(safe-area-inset-top))] md:pt-0 min-h-screen transition-[margin] duration-300",
          !isChatRoute && "pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0",
          collapsed ? "md:ml-20" : "md:ml-64"
        )}
      >
        <Outlet />
      </main>

      <MobileBottomNav />
    </div>
  );
}
