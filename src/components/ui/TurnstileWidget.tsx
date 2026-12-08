import { useEffect, useId, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          action?: string;
          theme?: 'light' | 'dark' | 'auto';
          callback: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        },
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script';
const DEFAULT_SITE_KEY = '0x4AAAAAAGcHlbBGo7KtpLUH';

interface TurnstileWidgetProps {
  action: string;
  onVerify: (token: string) => void;
  onExpire?: () => void;
  resetSignal?: number;
}

export function TurnstileWidget({
  action,
  onVerify,
  onExpire,
  resetSignal = 0,
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const prevResetRef = useRef<number>(resetSignal);
  const id = useId().replace(/:/g, '');
  const [verifiedDemo, setVerifiedDemo] = useState(false);

  const siteKey =
    (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() || DEFAULT_SITE_KEY;

  const isLocalTest =
    import.meta.env.MODE === 'test' ||
    (typeof navigator !== 'undefined' && navigator.userAgent.includes('jsdom'));

  useEffect(() => {
    if (prevResetRef.current === resetSignal) return;
    prevResetRef.current = resetSignal;
    setVerifiedDemo(false);
    onVerify('');
    if (!isLocalTest && widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // ignore reset error
      }
    }
  }, [isLocalTest, onVerify, resetSignal]);

  useEffect(() => {
    if (isLocalTest) return;

    const mountWidget = () => {
      if (!containerRef.current || !window.turnstile) return;
      if (widgetIdRef.current) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
      }
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        action,
        theme: 'light',
        callback: (token) => onVerify(token),
        'expired-callback': () => {
          onVerify('');
          onExpire?.();
        },
        'error-callback': () => {
          onVerify('');
        },
      });
    };

    if (window.turnstile) {
      mountWidget();
      return () => {
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // ignore
          }
        }
      };
    }

    let script = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = TURNSTILE_SCRIPT_ID;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    script.addEventListener('load', mountWidget);
    return () => {
      script?.removeEventListener('load', mountWidget);
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
      }
    };
  }, [action, isLocalTest, onExpire, onVerify, siteKey]);

  if (isLocalTest) {
    return (
      <label
        htmlFor={`turnstile-demo-${id}`}
        className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-border-subtle bg-muted/40 px-3 py-2.5 text-xs font-bold text-foreground"
      >
        <span className="flex items-center gap-2">
          <input
            id={`turnstile-demo-${id}`}
            type="checkbox"
            checked={verifiedDemo}
            onChange={(e) => {
              const checked = e.target.checked;
              setVerifiedDemo(checked);
              onVerify(checked ? 'demo-turnstile-ok' : '');
            }}
            className="h-4 w-4 accent-primary"
          />
          No soy un robot (Cloudflare Turnstile)
        </span>
        <ShieldCheck className="h-4 w-4 text-success" />
      </label>
    );
  }

  return (
    <div className="space-y-1">
      <div ref={containerRef} className="min-h-[65px]" />
    </div>
  );
}
