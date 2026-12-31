"use client";

import type { ApiConnectionStatus } from "@/domain/types";
import { cn } from "@/lib/formatters";

interface ApiStatusBadgeProps {
  status: ApiConnectionStatus;
  compact?: boolean;
  className?: string;
}

const STATUS_CONFIG: Record<
  ApiConnectionStatus,
  { label: string; compactLabel: string; dotClass: string; badgeClass: string; title: string }
> = {
  mock: {
    label: "Demo Data",
    compactLabel: "Demo",
    dotClass: "bg-[#8A4B08] dark:bg-[#FCD34D]",
    badgeClass: "border-warning-border bg-warning-bg text-warning",
    title: "Demo Data: Using local browser sample data (mock adapter).",
  },
  checking: {
    label: "Connecting…",
    compactLabel: "Sync",
    dotClass: "bg-ink-muted motion-safe:animate-pulse",
    badgeClass: "border-line bg-sunken text-ink-secondary",
    title: "Checking connection to PropFlow backend API…",
  },
  live: {
    label: "Live API",
    compactLabel: "Live",
    dotClass: "bg-[#1B5E3A] dark:bg-[#6EE7B7]",
    badgeClass: "border-positive-border bg-positive-bg text-positive",
    title: "Live API: Connected to Spring Boot backend (/api/v1).",
  },
  degraded: {
    label: "DB Degraded",
    compactLabel: "Degraded",
    dotClass: "bg-[#8A4B08] dark:bg-[#FCD34D]",
    badgeClass: "border-warning-border bg-warning-bg text-warning",
    title: "API is reachable, but the database connection is temporarily unavailable.",
  },
  offline: {
    label: "API Offline",
    compactLabel: "Offline",
    dotClass: "bg-[#991B1B] dark:bg-[#FCA5A5]",
    badgeClass: "border-[var(--error-border)] bg-danger-bg text-danger",
    title: "Backend API is unreachable. Check your server or switch to Demo Mode.",
  },
};

export function ApiStatusBadge({ status, compact = false, className }: ApiStatusBadgeProps) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span
      title={cfg.title}
      aria-live="polite"
      aria-label={cfg.title}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        cfg.badgeClass,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", cfg.dotClass)} aria-hidden="true" />
      <span>{compact ? cfg.compactLabel : cfg.label}</span>
    </span>
  );
}
