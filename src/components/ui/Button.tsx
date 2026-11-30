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
    'urban-btn bg-primary text-primary-foreground hover:bg-primary-hover font-bold',
  success:
    'urban-btn bg-success text-success-foreground hover:bg-success-hover font-bold',
  flash:
    'urban-btn bg-accent-flash text-accent-flash-foreground hover:bg-accent-flash-hover font-bold',
  asphalt:
    'urban-btn bg-asphalt text-asphalt-foreground hover:opacity-95 font-bold',
  outline:
    'urban-btn bg-card text-card-foreground hover:bg-muted font-semibold',
  ghost:
    'border border-transparent bg-transparent text-foreground hover:bg-muted font-semibold transition-colors',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-11 px-4 text-sm rounded-xl gap-2',
  lg: 'h-12 px-5 text-base rounded-xl gap-2',
  icon: 'h-10 w-10 rounded-xl p-0 justify-center',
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
