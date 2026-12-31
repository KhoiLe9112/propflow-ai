"use client";

import { AlertTriangle, Info, List, Map as MapIcon, SearchX } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FilterChip, Listing } from "@/domain/types";
import {
  cn,
  formatAmenity,
  formatCompactPrice,
  formatNumber,
  LISTING_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
} from "@/lib/formatters";
import { filterAndSortListings } from "@/services/adapters/mock/mockListingAdapter";
import { useApp, type SearchFilterState } from "@/components/layout/AppProviders";
import { MapProvider } from "@/components/map/MapProvider";
import { AiSearchBar } from "@/components/search/AiSearchBar";
import { FilterBar } from "@/components/search/FilterBar";
import { FilterChips } from "@/components/search/FilterChips";
import { ListingCard } from "@/components/ui/ListingCard";
import { ListingCardSkeleton } from "@/components/ui/Skeletons";

function buildChipsFromFilters(filters: SearchFilterState): FilterChip[] {
  const chips: FilterChip[] = [];
  if (filters.city) chips.push({ key: "city", label: filters.city, value: filters.city });
  if (filters.minBeds !== undefined) {
    chips.push({ key: "minBeds", label: `${filters.minBeds}+ Beds`, value: String(filters.minBeds) });
  }
  if (filters.minBaths !== undefined) {
    chips.push({
      key: "minBaths",
      label: `${filters.minBaths}+ Baths`,
      value: String(filters.minBaths),
    });
  }
  if (filters.minPrice !== undefined) {
    chips.push({
      key: "minPrice",
      label: `Min ${formatCompactPrice(filters.minPrice)}`,
      value: String(filters.minPrice),
    });
  }
  if (filters.maxPrice !== undefined) {
    chips.push({
      key: "maxPrice",
      label: `Under ${formatCompactPrice(filters.maxPrice)}`,
      value: String(filters.maxPrice),
    });
  }
  if (filters.minSqft !== undefined) {
    chips.push({
      key: "minSqft",
      label: `${formatNumber(filters.minSqft)}+ sqft`,
      value: String(filters.minSqft),
    });
  }
  if (filters.status) {
    chips.push({
      key: "status",
      label: LISTING_STATUS_LABELS[filters.status],
      value: filters.status,
    });
  }
  if (filters.savedOnly) {
    chips.push({ key: "savedOnly", label: "Saved homes", value: "true" });
  }
  if (filters.propertyTypes?.length) {
    for (const pt of filters.propertyTypes) {
      chips.push({ key: "propertyType", label: PROPERTY_TYPE_LABELS[pt], value: pt });
    }
  }
  if (filters.amenities?.length) {
    for (const am of filters.amenities) {
      chips.push({ key: `amenity:${am}`, label: formatAmenity(am), value: am });
    }
  }
  if (filters.q) {
    chips.push({ key: "q", label: `Keyword: ${filters.q}`, value: filters.q });
  }
  return chips;
}

export function BuyView() {
  const {
    theme,
    allListings,
    savedIds,
    toggleSaved,
    filters,
    setFilters,
    clearFilters,
    aiResult,
    setAiResult,
    applyAiResult,
    openListing,
  } = useApp();

  const stickyBarRef = useRef<HTMLDivElement | null>(null);
  const [stickyBarHeight, setStickyBarHeight] = useState(148);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const [showSkeleton, setShowSkeleton] = useState(false);

  useEffect(() => {
    const el = stickyBarRef.current;
    if (!el) return;
    const update = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0) setStickyBarHeight(h);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const matchedListings = useMemo(
    () =>
      filterAndSortListings(allListings, {
        q: filters.q,
        city: filters.city,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        minBeds: filters.minBeds,
        minBaths: filters.minBaths,
        minSqft: filters.minSqft,
        propertyType: filters.propertyTypes,
        status: filters.status,
        amenities: filters.amenities,
        savedOnly: filters.savedOnly,
        savedIds,
        sortBy: filters.sortBy,
      }),
    [allListings, filters, savedIds],
  );

  const activeChips = useMemo(() => buildChipsFromFilters(filters), [filters]);

  const handleRemoveChip = (chip: FilterChip) => {
    setFilters((prev) => {
      const next: SearchFilterState = { ...prev };
      if (chip.key === "city") next.city = undefined;
      else if (chip.key === "minBeds") next.minBeds = undefined;
      else if (chip.key === "minBaths") next.minBaths = undefined;
      else if (chip.key === "minPrice") next.minPrice = undefined;
      else if (chip.key === "maxPrice") next.maxPrice = undefined;
      else if (chip.key === "minSqft") next.minSqft = undefined;
      else if (chip.key === "status") next.status = undefined;
      else if (chip.key === "savedOnly") next.savedOnly = undefined;
      else if (chip.key === "q") next.q = undefined;
      else if (chip.key === "propertyType") {
        const remaining = (prev.propertyTypes ?? []).filter((pt) => pt !== chip.value);
        next.propertyTypes = remaining.length > 0 ? remaining : undefined;
      } else if (chip.key.startsWith("amenity:")) {
        const remaining = (prev.amenities ?? []).filter((am) => am !== chip.value);
        next.amenities = remaining.length > 0 ? remaining : undefined;
      }
      return next;
    });

    setAiResult((prev) => {
      if (!prev) return null;
      const remainingChips = prev.chips.filter(
        (c) => !(c.key === chip.key && c.value === chip.value),
      );
      if (remainingChips.length === 0) {
        return null;
      }
      return {
        ...prev,
        chips: remainingChips,
        summary: `AI parsed ${remainingChips.length} active ${remainingChips.length === 1 ? "filter" : "filters"} from your query.`,
      };
    });
  };

  const handleSelectPin = (id: string | null) => {
    setSelectedPinId(id);
    if (id && mobileView === "list") {
      const el = document.getElementById(`card-${id}`);
      el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const handleOpenDetails = (listing: Listing, fromMapPin = false) => {
    const source = fromMapPin
      ? "MAP_PIN"
      : aiResult && aiResult.originalQuery
        ? "AI_SEARCH"
        : "ORGANIC_SEARCH";
    openListing(listing, source);
  };

  const triggerLoadingPreview = () => {
    setShowSkeleton(true);
    window.setTimeout(() => setShowSkeleton(false), 900);
  };

  const isLoading = allListings.length === 0 || showSkeleton;

  const mapTopOffset = 64 + stickyBarHeight + 16;

  return (
    <div className="min-h-[calc(100vh-64px)] bg-page">
      {/* Sticky AI Search & Filter Header */}
      <div
        ref={stickyBarRef}
        className="sticky top-16 z-30 border-b border-line-subtle bg-card/95 backdrop-blur-md"
      >
        <div className="mx-auto max-w-[1440px] space-y-2.5 px-4 py-3 sm:px-5">
          <div className="flex flex-col gap-2.5 2xl:flex-row 2xl:items-center">
            <AiSearchBar
              key={aiResult?.originalQuery ?? "empty"}
              initialValue={aiResult?.originalQuery ?? ""}
              variant="compact"
              onParsed={(res) => applyAiResult(res, false)}
              className="2xl:max-w-[440px]"
            />
            <div className="min-w-0 flex-1">
              <FilterBar
                filters={filters}
                savedCount={savedIds.length}
                onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
                onClearAll={clearFilters}
              />
            </div>
          </div>

          {/* Removable Chips */}
          {activeChips.length > 0 && (
            <FilterChips chips={activeChips} onRemove={handleRemoveChip} onClearAll={clearFilters} />
          )}

          {/* AI Parse Status Banner */}
          {aiResult && (
            <div
              role="status"
              className={cn(
                "flex items-start gap-2 rounded-xl border px-3 py-2 text-xs",
                aiResult.warnings.length > 0
                  ? "border-warning-border bg-warning-bg text-warning"
                  : "border-info-border bg-info-bg text-info",
              )}
            >
              {aiResult.warnings.length > 0 ? (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              ) : (
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              <div className="space-y-0.5">
                <p className="font-semibold">{aiResult.summary}</p>
                {aiResult.warnings.map((w) => (
                  <p key={w}>{w}</p>
                ))}
              </div>
            </div>
          )}

          {/* Mobile List / Map Toggle */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <p className="min-w-0 flex-1 truncate text-xs font-semibold text-ink-secondary tabular-nums-lining">
              {matchedListings.length === 0
                ? "No homes found"
                : matchedListings.length === 1
                  ? "1 home matches your search"
                  : `${matchedListings.length} homes match your search`}
            </p>
            <div
              role="group"
              aria-label="Mobile view switcher"
              className="inline-flex shrink-0 rounded-full border border-line-strong bg-sunken p-0.5"
            >
              <button
                type="button"
                aria-pressed={mobileView === "list"}
                onClick={() => setMobileView("list")}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition",
                  mobileView === "list"
                    ? "bg-primary text-[var(--on-primary)]"
                    : "text-ink-secondary",
                )}
              >
                <List className="h-3.5 w-3.5 shrink-0" />
                List view
              </button>
              <button
                type="button"
                aria-pressed={mobileView === "map"}
                onClick={() => setMobileView("map")}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition",
                  mobileView === "map"
                    ? "bg-primary text-[var(--on-primary)]"
                    : "text-ink-secondary",
                )}
              >
                <MapIcon className="h-3.5 w-3.5 shrink-0" />
                Map view
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Split-Screen Workspace */}
      <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-5">
        <div className="grid gap-5 lg:grid-cols-[54%_46%]">
          {/* Left Column: Listings Grid */}
          <div className={cn("min-w-0", mobileView === "map" && "hidden lg:block")}>
            <div className="mb-3 hidden items-center justify-between lg:flex">
              <h1 className="font-display text-lg font-bold text-ink-primary tabular-nums-lining">
                {matchedListings.length === 0
                  ? "No homes found"
                  : matchedListings.length === 1
                    ? "1 home matches your search"
                    : `${matchedListings.length} homes match your search`}
              </h1>
              <button
                type="button"
                onClick={triggerLoadingPreview}
                className="rounded-full border border-line bg-card px-3 py-1 text-[11px] font-semibold text-ink-secondary transition hover:bg-sunken hover:text-ink-primary"
              >
                Preview Skeleton
              </button>
            </div>

            {isLoading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <ListingCardSkeleton key={i} />
                ))}
              </div>
            ) : matchedListings.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-card px-6 py-16 text-center shadow-card">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sunken text-ink-muted">
                  <SearchX className="h-6 w-6" />
                </span>
                <h2 className="mt-4 font-display text-lg font-bold text-ink-primary">
                  No homes match your filters.
                </h2>
                <p className="mt-1 max-w-sm text-sm text-ink-secondary">
                  Try widening your price range, clearing a filter chip, or searching another city.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 h-10 rounded-full bg-primary px-5 text-sm font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {matchedListings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    isSaved={savedIds.includes(listing.id)}
                    isHighlighted={hoveredId === listing.id || selectedPinId === listing.id}
                    onToggleSave={toggleSaved}
                    onSelect={(item) => handleOpenDetails(item, false)}
                    onMouseEnter={() => {
                      setHoveredId(listing.id);
                      setHoveredCardId(listing.id);
                    }}
                    onMouseLeave={() => {
                      setHoveredId((prev) => (prev === listing.id ? null : prev));
                      setHoveredCardId((prev) => (prev === listing.id ? null : prev));
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Sticky Leaflet + OpenStreetMap Map */}
          <div
            style={
              {
                "--buy-map-top": `${mapTopOffset}px`,
                "--buy-map-h": `max(420px, calc(100vh - ${mapTopOffset + 20}px))`,
              } as React.CSSProperties
            }
            className={cn(
              "lg:sticky lg:top-[var(--buy-map-top)] lg:h-[var(--buy-map-h)]",
              mobileView === "list" ? "hidden lg:block" : "block h-[calc(100vh-240px)] min-h-[440px]",
            )}
          >
            <MapProvider
              listings={matchedListings}
              theme={theme}
              hoveredId={hoveredId}
              hoveredCardId={hoveredCardId}
              selectedId={selectedPinId}
              onHoverListing={setHoveredId}
              onSelectListing={handleSelectPin}
              onViewDetails={(listing, fromPin) => handleOpenDetails(listing, fromPin)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
