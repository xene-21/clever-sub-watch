import { useEffect, useState } from 'react';
import { LiquidGlassLogo } from '@/components/liquid-glass-logo';

export function StartupSplash() {
  const [phase, setPhase] = useState<'playing' | 'fading' | 'done'>(() => {
    if (typeof window !== 'undefined') {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        return 'done';
      }
    }
    return 'playing';
  });

  useEffect(() => {
    if (phase !== 'playing') return;

    // Wait for the LiquidGlassLogo drop + glass reveal (logoFinishTime = 1.8s)
    // to settle cleanly onto the gold mark before fading into the app.
    const fadeTimer = window.setTimeout(() => setPhase('fading'), 2300);
    return () => window.clearTimeout(fadeTimer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'fading') return;
    const doneTimer = window.setTimeout(() => setPhase('done'), 450);
    return () => window.clearTimeout(doneTimer);
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div
      onClick={() => setPhase('fading')}
      role="presentation"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#080D16] transition-opacity duration-500 ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="w-full max-w-[480px] px-6 flex items-center justify-center">
        <LiquidGlassLogo
          logo="/subpilot-logo.png?v=4"
          ending="logo"
          theme="dark"
          background="#080D16"
          tileColor="#0E1525"
          logoColor="original"
          style={{ height: 480 }}
        />
      </div>
    </div>
  );
}
