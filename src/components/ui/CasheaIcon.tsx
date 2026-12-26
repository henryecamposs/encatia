interface CasheaIconProps {
  className?: string;
}

export function CasheaIcon({ className = 'h-4 w-4' }: CasheaIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="24" height="24" rx="6" fill="#FFE600" />
      <path
        d="M15.8 9.2a4.6 4.6 0 0 0-3.6-1.7c-2.7 0-4.7 2-4.7 4.5s2 4.5 4.7 4.5c1.5 0 2.8-.6 3.6-1.7"
        stroke="#111827"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="16.4" cy="12" r="1.4" fill="#111827" />
    </svg>
  );
}
