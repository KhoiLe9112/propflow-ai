"use client";

import { Heart } from "lucide-react";
import { SUPPORTED_CITIES } from "@/data/seedListings";
import type { ListingSortBy, PropertyType } from "@/domain/types";
import { cn, PROPERTY_TYPE_LABELS } from "@/lib/formatters";
import type { SearchFilterState } from "@/components/layout/AppProviders";

interface FilterBarProps {
  filters: SearchFilterState;
  savedCount: number;
  onChange: (patch: Partial<SearchFilterState>) => void;
  onClearAll: () => void;
}

const MAX_PRICE_OPTIONS = [
  { label: "Any Price", value: "" },
  { label: "Up to $100K", value: "100000" },
  { label: "Up to $500K", value: "500000" },
  { label: "Up to $650K", value: "650000" },
  { label: "Up to $750K", value: "750000" },
  { label: "Up to $850K", value: "850000" },
  { label: "Up to $1M", value: "1000000" },
  { label: "Up to $1.5M", value: "1500000" },
];

const BEDS_OPTIONS = [
  { label: "Any Beds", value: "" },
  { label: "1+ Beds", value: "1" },
  { label: "2+ Beds", value: "2" },
  { label: "3+ Beds", value: "3" },
  { label: "4+ Beds", value: "4" },
  { label: "5+ Beds", value: "5" },
];

const BATHS_OPTIONS = [
  { label: "Any Baths", value: "" },
  { label: "1+ Baths", value: "1" },
  { label: "1.5+ Baths", value: "1.5" },
  { label: "2+ Baths", value: "2" },
  { label: "3+ Baths", value: "3" },
];

const HOME_TYPES: PropertyType[] = ["SINGLE_FAMILY", "CONDO", "TOWNHOUSE", "MULTI_FAMILY"];

const SORT_OPTIONS: Array<{ label: string; value: ListingSortBy }> = [
  { label: "Sort: Featured", value: "featured" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
  { label: "Newest Listings", value: "newest" },
  { label: "Most Bedrooms", value: "beds_desc" },
  { label: "Largest Living Area", value: "sqft_desc" },
];

const pillSelectClass = (active: boolean) =>
  cn(
    "h-9 shrink-0 cursor-pointer rounded-full border px-3 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-ink-primary/20",
    active
      ? "border-primary bg-primary text-[var(--on-primary)]"
      : "border-line-strong bg-card text-ink-primary hover:bg-sunken",
  );

export function FilterBar({ filters, savedCount, onChange, onClearAll }: FilterBarProps) {
  const hasActiveFilter = Boolean(
    filters.city ||
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined ||
      filters.minBeds !== undefined ||
      filters.minBaths !== undefined ||
      filters.minSqft !== undefined ||
      filters.status ||
      filters.savedOnly ||
      filters.propertyTypes?.length ||
      filters.amenities?.length ||
      filters.q,
  );

  return (
    <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
      {/* City */}
      <select
        id="filter-city"
        name="city"
        aria-label="Filter by city"
        value={filters.city ?? ""}
        onChange={(e) => onChange({ city: e.target.value || undefined })}
        className={pillSelectClass(Boolean(filters.city))}
      >
        <option value="" className="bg-card text-ink-primary">
          All Cities
        </option>
        {SUPPORTED_CITIES.map((city) => (
          <option key={city} value={city} className="bg-card text-ink-primary">
            {city}
          </option>
        ))}
      </select>

      {/* Max Price */}
      <select
        id="filter-max-price"
        name="maxPrice"
        aria-label="Filter by max price"
        value={filters.maxPrice !== undefined ? String(filters.maxPrice) : ""}
        onChange={(e) =>
          onChange({ maxPrice: e.target.value ? Number(e.target.value) : undefined })
        }
        className={pillSelectClass(filters.maxPrice !== undefined)}
      >
        {MAX_PRICE_OPTIONS.map((opt) => (
          <option key={opt.label} value={opt.value} className="bg-card text-ink-primary">
            {opt.label}
          </option>
        ))}
      </select>

      {/* Beds */}
      <select
        id="filter-beds"
        name="minBeds"
        aria-label="Filter by minimum bedrooms"
        value={filters.minBeds !== undefined ? String(filters.minBeds) : ""}
        onChange={(e) =>
          onChange({ minBeds: e.target.value ? Number(e.target.value) : undefined })
        }
        className={pillSelectClass(filters.minBeds !== undefined)}
      >
        {BEDS_OPTIONS.map((opt) => (
          <option key={opt.label} value={opt.value} className="bg-card text-ink-primary">
            {opt.label}
          </option>
        ))}
      </select>

      {/* Baths */}
      <select
        id="filter-baths"
        name="minBaths"
        aria-label="Filter by minimum bathrooms"
        value={filters.minBaths !== undefined ? String(filters.minBaths) : ""}
        onChange={(e) =>
          onChange({ minBaths: e.target.value ? Number(e.target.value) : undefined })
        }
        className={pillSelectClass(filters.minBaths !== undefined)}
      >
        {BATHS_OPTIONS.map((opt) => (
          <option key={opt.label} value={opt.value} className="bg-card text-ink-primary">
            {opt.label}
          </option>
        ))}
      </select>

      {/* Home Type */}
      <select
        id="filter-home-type"
        name="propertyType"
        aria-label="Filter by home type"
        value={filters.propertyTypes?.[0] ?? ""}
        onChange={(e) =>
          onChange({
            propertyTypes: e.target.value ? [e.target.value as PropertyType] : undefined,
          })
        }
        className={pillSelectClass(Boolean(filters.propertyTypes?.length))}
      >
        <option value="" className="bg-card text-ink-primary">
          Home Type
        </option>
        {HOME_TYPES.map((type) => (
          <option key={type} value={type} className="bg-card text-ink-primary">
            {PROPERTY_TYPE_LABELS[type]}
          </option>
        ))}
      </select>

      {/* Saved toggle */}
      <button
        type="button"
        aria-pressed={Boolean(filters.savedOnly)}
        onClick={() => onChange({ savedOnly: !filters.savedOnly })}
        className={cn(
          "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition",
          filters.savedOnly
            ? "border-accent bg-accent text-[var(--on-accent)]"
            : "border-line-strong bg-card text-ink-primary hover:bg-sunken",
        )}
      >
        <Heart className={cn("h-3.5 w-3.5", filters.savedOnly ? "fill-current" : "")} />
        <span className="tabular-nums-lining">Saved ({savedCount})</span>
      </button>

      {/* Sort */}
      <select
        id="filter-sort"
        name="sortBy"
        aria-label="Sort listings"
        value={filters.sortBy}
        onChange={(e) => onChange({ sortBy: e.target.value as ListingSortBy })}
        className={pillSelectClass(filters.sortBy !== "featured")}
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-card text-ink-primary">
            {opt.label}
          </option>
        ))}
      </select>

      {hasActiveFilter && (
        <button
          type="button"
          onClick={onClearAll}
          className="h-9 shrink-0 px-2.5 text-xs font-semibold text-accent-text hover:underline"
        >
          Reset
        </button>
      )}
    </div>
  );
}
