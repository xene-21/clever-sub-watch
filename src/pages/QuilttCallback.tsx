import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, AlertCircle, Smartphone } from 'lucide-react';
import { SubpilotLogo } from '@/components/SubpilotLogo';
import { Button } from '@/components/ui/button';

const MOBILE_CALLBACK_BASE = 'subpilot://quiltt-callback';

export default function QuilttCallback() {
  const location = useLocation();

  const { hasError, errorMessage, appDeepLink } = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const err = params.get('error') || params.get('error_description');
    const search = location.search || '';
    return {
      hasError: Boolean(err),
      errorMessage: err,
      appDeepLink: `${MOBILE_CALLBACK_BASE}${search}`,
    };
  }, [location.search]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-white/6 py-4 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#0B111E] border border-primary/30 group-hover:shadow-glow transition-all">
              <SubpilotLogo variant="gold" className="w-5 h-5" />
            </div>
            <span className="font-display font-medium tracking-tight text-sm">SubPilot</span>
          </Link>
          <Link to="/dashboard/connect">
            <Button variant="ghost" size="sm" className="h-8 text-xs gap-1.5 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-3.5 h-3.5" />
              Web Dashboard
            </Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-card/60 backdrop-blur-xl p-8 text-center shadow-2xl space-y-6">
          <div
            className={`mx-auto flex items-center justify-center w-14 h-14 rounded-2xl border ${
              hasError
                ? 'bg-destructive/10 border-destructive/30 text-destructive'
                : 'bg-primary/10 border-primary/30 text-primary'
            }`}
          >
            {hasError ? <AlertCircle className="w-7 h-7" /> : <CheckCircle2 className="w-7 h-7" />}
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">
              {hasError ? 'Bank connection interrupted' : 'Returning to SubPilot...'}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {hasError
                ? errorMessage || 'The bank verification step did not finish. You can return to the SubPilot app and try again.'
                : 'Your bank authentication step completed. If the SubPilot mobile app did not reopen automatically, tap below to return or close this tab.'}
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <a href={appDeepLink} className="block">
              <Button className="w-full gap-2">
                <Smartphone className="w-4 h-4" />
                Open SubPilot App
              </Button>
            </a>
            <Link to="/dashboard/connect" className="block">
              <Button variant="outline" className="w-full">
                Continue on Web Instead
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
