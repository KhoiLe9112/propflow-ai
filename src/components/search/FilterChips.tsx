"use client";

import { X } from "lucide-react";
import type { FilterChip } from "@/domain/types";

interface FilterChipsProps {
  chips: FilterChip[];
  onRemove: (chip: FilterChip) => void;
  onClearAll: () => void;
}

export function FilterChips({ chips, onRemove, onClearAll }: FilterChipsProps) {
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Active search filters">
      {chips.map((chip) => (
        <span
          key={`${chip.key}-${chip.value}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-primary-soft px-3 py-1 text-xs font-semibold text-ink-primary"
        >
          <span>{chip.label}</span>
          <button
            type="button"
            aria-label={`Remove filter ${chip.label}`}
            onClick={() => onRemove(chip)}
            className="rounded-full p-0.5 text-ink-secondary transition hover:bg-card hover:text-ink-primary"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="px-2 py-1 text-xs font-semibold text-accent-text underline-offset-2 transition hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}
