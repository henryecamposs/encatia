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
  flash: 'flash-stamp font-display tracking-wide font-extrabold px-2.5 py-0.5 rounded-[8px] text-sm',
  vip: 'bg-amber-tint text-cashea-ink border border-[color:var(--brand-border)] font-display tracking-wider font-extrabold px-2.5 py-0.5 rounded-full text-[11px]',
  primary: 'bg-primary text-primary-foreground border border-transparent font-bold px-2.5 py-0.5 rounded-full text-xs',
  open: 'bg-green-tint text-success font-bold px-2.5 py-0.5 rounded-full text-xs inline-flex items-center gap-1.5',
  closed: 'bg-muted text-muted-foreground font-semibold px-2.5 py-0.5 rounded-full text-xs inline-flex items-center gap-1.5',
  verified: 'bg-blue-tint text-blue border border-transparent font-bold px-2.5 py-0.5 rounded-full text-xs inline-flex items-center gap-1',
  payment: 'bg-soft-2 text-ink-2 border border-border font-semibold px-2.5 py-0.5 rounded-full text-[11px]',
  muted: 'bg-muted text-muted-foreground font-semibold px-2.5 py-0.5 rounded-full text-xs',
  warning: 'bg-amber-tint text-cashea-ink border border-transparent font-bold px-2.5 py-0.5 rounded-full text-xs',
};

export function Badge({ variant = 'muted', className = '', children }: BadgeProps) {
  return (
    <span className={`inline-flex items-center ${BADGE_CLASSES[variant]} ${className}`}>
      {children}
    </span>
  );
}
