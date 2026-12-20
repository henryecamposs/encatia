import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'success' | 'flash' | 'asphalt' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'urban-btn border-transparent bg-primary text-primary-foreground shadow-[0_5px_12px_rgba(201,52,14,0.22)] hover:bg-primary-hover font-bold',
  success:
    'urban-btn border-transparent bg-success text-success-foreground shadow-[0_5px_12px_rgba(11,122,86,0.2)] hover:bg-success-hover font-bold',
  flash:
    'urban-btn border-transparent bg-accent-flash text-accent-flash-foreground shadow-[0_5px_12px_rgba(217,4,41,0.2)] hover:bg-accent-flash-hover font-bold',
  asphalt:
    'urban-btn border-transparent bg-asphalt text-asphalt-foreground hover:opacity-95 font-bold',
  outline:
    'urban-btn border-border bg-card text-card-foreground hover:bg-muted font-semibold',
  ghost:
    'border border-transparent bg-transparent text-foreground hover:bg-muted font-semibold transition-colors',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-xs rounded-[11px] gap-1.5',
  md: 'h-11 px-4 text-sm rounded-[12px] gap-2',
  lg: 'h-12 px-5 text-[15px] rounded-[13px] gap-2',
  icon: 'h-10 w-10 rounded-[12px] p-0 justify-center',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
