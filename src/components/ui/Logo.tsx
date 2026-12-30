import { cn } from "@/lib/formatters";

interface LogoProps {
  inverted?: boolean;
  compact?: boolean;
  className?: string;
}

export function Logo({ inverted = false, compact = false, className }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="64"
          height="64"
          rx="16"
          fill={inverted ? "#F5F2EE" : "var(--brand-primary)"}
        />
        <path
          d="M16 31.5L32 18L48 31.5"
          stroke={inverted ? "#1A1816" : "var(--on-primary)"}
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M21 29.5V46C21 47.1046 21.8954 48 23 48H41C42.1046 48 43 47.1046 43 46V29.5"
          stroke={inverted ? "#1A1816" : "var(--on-primary)"}
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="36.5" r="5" fill="#C42B27" />
        <path
          d="M45 14L46.3 17.7L50 19L46.3 20.3L45 24L43.7 20.3L40 19L43.7 17.7L45 14Z"
          fill="#F07167"
        />
      </svg>
      <span className="inline-flex items-center gap-1.5 font-display text-[17px] font-bold tracking-tight">
        <span className={inverted ? "text-white" : "text-ink-primary"}>PropFlow</span>
        {!compact && (
          <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--on-accent)]">
            AI
          </span>
        )}
      </span>
    </span>
  );
}
