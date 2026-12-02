import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  inputClassName?: string;
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className = '', inputClassName = '', ...props }, ref) => {
    const [visible, setVisible] = useState(false);

    return (
      <div className={`relative ${className}`}>
        <input
          ref={ref}
          type={visible ? 'text' : 'password'}
          className={`h-10 w-full rounded-xl border-2 border-border bg-card pr-10 pl-3 text-sm text-foreground focus:border-primary focus:outline-none ${inputClassName}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Ocultar contraseña' : 'Ver contraseña'}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    );
  },
);

PasswordInput.displayName = 'PasswordInput';
