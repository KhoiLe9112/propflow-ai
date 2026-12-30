import type {
  LeadSource,
  LeadStatus,
  ListingStatus,
  PropertyType,
  TourTimeSlot,
} from "@/domain/types";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatCompactPrice(value: number): string {
  if (!Number.isFinite(value)) return "$0";
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `$${millions % 1 === 0 ? millions.toFixed(0) : millions.toFixed(2).replace(/0$/, "")}M`;
  }
  if (value >= 1_000) {
    return `$${Math.round(value / 1_000)}K`;
  }
  return formatCurrency(value);
}

export function formatNumber(value: number): string {
  return numberFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatShortDate(iso: string): string {
  if (!iso) return "";
  const parsed = iso.length === 10 ? new Date(`${iso}T12:00:00`) : new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function formatRelativeDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  const diffMs = Date.now() - parsed.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatShortDate(iso);
}

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  SINGLE_FAMILY: "House",
  CONDO: "Condo",
  TOWNHOUSE: "Townhouse",
  MULTI_FAMILY: "Multi-Family",
};

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  FOR_SALE: "For Sale",
  NEW_LISTING: "New Listing",
  PRICE_REDUCED: "Price Reduced",
  PENDING: "Pending",
};

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  SCHEDULED: "Scheduled",
  CLOSED: "Closed",
};

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  AI_SEARCH: "AI Search",
  AI_CHATBOT: "AI Chatbot",
  ORGANIC_SEARCH: "Organic Search",
  MAP_PIN: "Map Pin",
  REFERRAL: "Referral",
};

export const TIME_SLOT_LABELS: Record<TourTimeSlot, string> = {
  MORNING: "Morning (9–12)",
  AFTERNOON: "Afternoon (12–4)",
  EVENING: "Evening (4–7)",
};

export const AMENITY_LABELS: Record<string, string> = {
  backyard: "Backyard",
  pool: "Pool",
  garage: "Garage",
  home_office: "Home Office",
  patio: "Patio / Deck",
  solar_panels: "Solar Panels",
  ev_charger: "EV Charger",
  fireplace: "Fireplace",
};

export function formatAmenity(code: string): string {
  return (
    AMENITY_LABELS[code] ??
    code
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
