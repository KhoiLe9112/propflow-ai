import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/formatters";

interface DemoModeBadgeProps {
  compact?: boolean;
  className?: string;
}

export function DemoModeBadge({ compact = false, className }: DemoModeBadgeProps) {
  return (
    <span
      title="Demo Mode: No login required. Switch views with localStorage sample data — Spring Security + JWT RBAC ready for Phase 2."
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-warning-border bg-warning-bg px-2 py-0.5 text-[11px] font-semibold text-warning whitespace-nowrap",
        className,
      )}
    >
      <FlaskConical className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{compact ? "Demo" : "Demo Mode"}</span>
    </span>
  );
}
