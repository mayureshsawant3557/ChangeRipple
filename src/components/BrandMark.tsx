interface BrandMarkProps {
  compact?: boolean;
  className?: string;
}

export function BrandMark({ compact = false, className = '' }: BrandMarkProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="26"
          height="26"
          rx="7"
          className="fill-[#121A2A] dark:fill-[#121A2A] stroke-[#263247]"
          strokeWidth="1.2"
        />
        <circle cx="9.5" cy="14" r="3" fill="#22D3EE" />
        <path
          d="M14.5 9.2C17.2 10.6 18.8 12.1 18.8 14C18.8 15.9 17.2 17.4 14.5 18.8"
          stroke="#8B5CF6"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M18.2 6.8C21.3 8.8 22.8 11.2 22.8 14C22.8 16.8 21.3 19.2 18.2 21.2"
          stroke="#8B5CF6"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="20.4" cy="9.2" r="1.5" fill="#F1F5F9" />
        <circle cx="20.4" cy="18.8" r="1.5" fill="#22D3EE" />
      </svg>
      {!compact && (
        <span className="font-semibold tracking-tight text-[15px] text-[var(--text-primary)]">
          Change<span className="text-[var(--accent-primary)]">Ripple</span>
        </span>
      )}
    </span>
  );
}
