import type { ReactNode } from 'react';

type BadgeVariant =
  | 'flash'
  | 'vip'
  | 'primary'
  | 'open'
  | 'closed'
  | 'verified'
  | 'payment'
  | 'muted'
  | 'warning';

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  flash: 'flash-stamp font-display tracking-wide uppercase font-extrabold px-2.5 py-0.5 rounded-md text-sm',
  vip: 'bg-warning text-warning-foreground border border-border font-display uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-md text-xs',
  primary: 'bg-primary text-primary-foreground border border-border font-bold px-2.5 py-0.5 rounded-md text-xs',
  open: 'bg-card text-foreground border border-border font-bold px-2.5 py-0.5 rounded-full text-xs inline-flex items-center gap-1.5',
  closed: 'bg-muted text-muted-foreground border border-border-subtle font-semibold px-2.5 py-0.5 rounded-full text-xs inline-flex items-center gap-1.5',
  verified: 'bg-success/15 text-foreground border border-success font-bold px-2 py-0.5 rounded-md text-xs inline-flex items-center gap-1',
  payment: 'bg-muted text-foreground border border-border-subtle font-semibold px-2 py-0.5 rounded-md text-[11px]',
  muted: 'bg-muted text-muted-foreground border border-border-subtle font-semibold px-2 py-0.5 rounded-md text-xs',
  warning: 'bg-warning/20 text-foreground border border-warning font-bold px-2 py-0.5 rounded-md text-xs',
};

export function Badge({ variant = 'muted', className = '', children }: BadgeProps) {
  return (
    <span className={`inline-flex items-center ${BADGE_CLASSES[variant]} ${className}`}>
      {children}
    </span>
  );
}
