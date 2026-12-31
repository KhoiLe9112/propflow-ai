"use client";

import dynamic from "next/dynamic";
import type { Listing } from "@/domain/types";

const DynamicLeafletMap = dynamic(
  () => import("@/components/map/LeafletMap").then((mod) => mod.LeafletMap),
  {
    ssr: false,
    loading: () => (
      <div className="pf-skeleton flex h-full min-h-[420px] w-full items-center justify-center rounded-2xl border border-line text-sm font-medium text-ink-muted">
        Loading interactive map...
      </div>
    ),
  },
);

export interface MapProviderProps {
  listings: Listing[];
  theme: "light" | "dark";
  hoveredId: string | null;
  hoveredCardId?: string | null;
  selectedId: string | null;
  onHoverListing: (id: string | null) => void;
  onSelectListing: (id: string | null) => void;
  onViewDetails: (listing: Listing, fromMapPin: boolean) => void;
}

/**
 * Map provider abstraction.
 * Phase 1 uses Leaflet + OpenStreetMap direct tiles ($0, no API key required, no watermark).
 * Future adapter switch: NEXT_PUBLIC_MAP_PROVIDER=google (with NEXT_PUBLIC_GOOGLE_MAPS_API_KEY).
 */
export function MapProvider(props: MapProviderProps) {
  return <DynamicLeafletMap {...props} />;
}
