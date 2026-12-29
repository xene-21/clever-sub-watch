import { cn } from '@/lib/utils';

interface SubpilotLogoProps {
  className?: string;
  variant?: 'gold' | 'dark';
}

export function SubpilotLogo({ className, variant = 'gold' }: SubpilotLogoProps) {
  return (
    <img
      src={variant === 'dark' ? '/subpilot-logo-dark.png?v=4' : '/subpilot-logo.png?v=4'}
      alt="SubPilot"
      className={cn('object-contain select-none', className)}
      draggable={false}
    />
  );
}
