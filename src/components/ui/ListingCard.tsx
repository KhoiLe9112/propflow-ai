"use client";

import { Heart } from "lucide-react";
import { estimateDefaultMonthlyPayment } from "@/domain/mortgage";
import type { Listing } from "@/domain/types";
import {
  cn,
  formatCurrency,
  formatNumber,
  LISTING_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
} from "@/lib/formatters";
import { SafeImage } from "@/components/ui/SafeImage";

interface ListingCardProps {
  listing: Listing;
  isSaved: boolean;
  isHighlighted?: boolean;
  onToggleSave: (id: string) => void;
  onSelect: (listing: Listing) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export function ListingCard({
  listing,
  isSaved,
  isHighlighted = false,
  onToggleSave,
  onSelect,
  onMouseEnter,
  onMouseLeave,
}: ListingCardProps) {
  const estMonthly = estimateDefaultMonthlyPayment(listing);

  return (
    <article
      id={`card-${listing.id}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onFocus={onMouseEnter}
      onBlur={onMouseLeave}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-card-hover",
        isHighlighted
          ? "border-2 border-accent ring-2 ring-accent/20"
          : "border-line-subtle",
      )}
    >
      {/* Image */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-sunken">
        <button
          type="button"
          onClick={() => onSelect(listing)}
          aria-label={`View details for ${listing.title}`}
          className="block h-full w-full text-left focus:outline-none"
        >
          <SafeImage
            src={listing.images[0]}
            alt={listing.title}
            className="h-full w-full transition duration-300 group-hover:scale-[1.03]"
          />
        </button>

        {/* Status badge */}
        <span
          className={cn(
            "pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-sm",
            listing.status === "NEW_LISTING" && "border-positive-border bg-positive-bg text-positive",
            listing.status === "PRICE_REDUCED" && "border-warning-border bg-warning-bg text-warning",
            listing.status === "FOR_SALE" && "border-[#D3CFCA] bg-white text-[#1A1816]",
            listing.status === "PENDING" && "border-line-strong bg-sunken text-ink-secondary",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              listing.status === "PRICE_REDUCED"
                ? "bg-warning"
                : listing.status === "PENDING"
                  ? "bg-ink-muted"
                  : "bg-positive",
            )}
          />
          {LISTING_STATUS_LABELS[listing.status]}
        </span>

        {/* Save heart */}
        <button
          type="button"
          aria-pressed={isSaved}
          aria-label={isSaved ? `Unsave ${listing.title}` : `Save ${listing.title}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(listing.id);
          }}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:scale-105 hover:bg-black/60"
        >
          <Heart className={cn("h-4 w-4", isSaved ? "fill-[#F07167] text-[#F07167]" : "")} />
        </button>
      </div>

      {/* Body */}
      <button
        type="button"
        onClick={() => onSelect(listing)}
        className="flex flex-1 flex-col p-4 text-left focus:outline-none"
      >
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-display text-xl font-extrabold tracking-tight text-ink-primary tabular-nums-lining">
            {formatCurrency(listing.price)}
          </p>
          <span className="text-[11px] font-semibold text-ink-muted">
            {PROPERTY_TYPE_LABELS[listing.propertyType]}
          </span>
        </div>

        <p className="mt-0.5 text-xs font-medium text-ink-secondary tabular-nums-lining">
          <strong>{listing.beds}</strong> bd · <strong>{listing.baths}</strong> ba ·{" "}
          <strong>{formatNumber(listing.sqft)}</strong> sqft · Est.{" "}
          {formatCurrency(estMonthly)}/mo
        </p>

        <p className="mt-2 truncate text-sm font-semibold text-ink-primary">{listing.title}</p>
        <p className="mt-0.5 truncate text-xs text-ink-muted">
          {listing.address}, {listing.city}, {listing.state} {listing.zipCode}
        </p>
      </button>
    </article>
  );
}
